// src/hooks/useDocumentLookup.ts
// Preenche o cadastro pelo CPF/CNPJ (29/12/2026, regra do front oficial). Primeiro uso: Contador.
//   1) documento válido: procura a pessoa já cadastrada no contratante; achou, a tela preenche e avisa;
//   2) não achou e é CNPJ: consulta a Receita pela API; sem a cidade, tenta pelo CEP;
//   3) CPF sem cadastro: nada acontece (preenchimento à mão, sem erro);
//   4) CNPJ inválido, não encontrado, indisponível ou sem rede: aviso, e o preenchimento à mão segue livre.
// Nunca troca o que a pessoa digitou (`useAutofillWriter`) e não repete a consulta do mesmo documento.

import { useRef } from 'react';

import { isAxiosError } from 'axios';

import { toaster } from '@/components/ui/toaster';

import { autofillByCep } from '@/hooks/useCepAddressAutofill';

import { isValidCpfCnpj, normalizeDocument } from '@/utils/masks/document';
import { stringMaskSource } from '@/utils/masks/maskSource';

import { API_ERROR_CODES } from '@/constants/api-error-codes';

import { lookupCnpjByDocument } from '@/services/v2/Document/document-lookup-service';
import { getPersonByNif } from '@/services/v2/People/person-service';

import type { Option } from '@/@types/option';
import type {
  CnpjLookupResponseData,
  DocumentCommonValues,
  DocumentLookupMessages,
  DocumentToastMessage,
} from '@/@types/v2/Document/lookup';
import type { PersonListItem } from '@/@types/v2/People';

import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

export type DocumentLookupResult = 'skipped' | 'invalid' | 'person' | 'company' | 'none' | 'not_found' | 'failed';

export interface DocumentLookupOptions {
  /** `false` (edição ou só leitura): não consulta. */
  enabled?: boolean;
  onPerson: (values: DocumentCommonValues) => void;
  onCompany: (values: DocumentCommonValues) => void;
  /** Cidade achada pelo CEP, quando a Receita não a trouxe. */
  onCity: (city: Option<string>) => void;
  messages: DocumentLookupMessages;
}

const digitsOf = (value?: string | null) => (value ?? '').replace(/\D/g, '');
const masked = (kind: 'phone' | 'cep', value?: string | null) => {
  const digits = digitsOf(value);
  return digits ? stringMaskSource[kind].format(digits) : '';
};
const cityOption = (city?: { uuid?: string | null; name: string; state?: { uf?: string | null } | null } | null): Option<string> | null =>
  city?.uuid ? { value: city.uuid, label: [city.name, city.state?.uf].filter(Boolean).join(' — ') } : null;

export function personValues(person: PersonListItem): DocumentCommonValues {
  return {
    legalName: person.nickname ?? '',
    tradeName: person.name ?? '',
    email: person.email ?? '',
    phone: person.phone ?? '',
    address: person.address ?? '',
    number: person.number ?? '',
    district: person.district ?? '',
    zipCode: person.zip_code ?? '',
    city: cityOption(person.city),
  };
}

export function companyValues(company: CnpjLookupResponseData): DocumentCommonValues {
  const legalName = company.nickname?.trim() ?? '';
  return {
    legalName,
    // A Receita costuma vir sem nome fantasia: usa a razão social (o campo segue editável).
    tradeName: company.name?.trim() || legalName,
    email: company.email?.trim() ?? '',
    phone: masked('phone', company.phone),
    address: company.street?.trim() ?? '',
    number: company.number?.trim() ?? '',
    district: company.district?.trim() ?? '',
    zipCode: masked('cep', company.zip_code),
    city: cityOption(company.city),
  };
}

function notify(type: 'warning' | 'error', message: DocumentToastMessage) {
  toaster.create({ type, title: message.title, description: message.description });
}

function notifyCnpjError(error: unknown, messages: DocumentLookupMessages) {
  const response = isAxiosError(error) ? error.response : undefined;
  const code = (response?.data as { code?: unknown } | undefined)?.code;
  if (response?.status === 422) return notify('warning', messages.cnpjInvalid);
  if (response?.status === 429) return notify('warning', messages.rateLimited);
  if (response?.status === 503 && code === API_ERROR_CODES.CNPJ_LOOKUP_UNAVAILABLE) return notify('warning', messages.unavailable);
  return notify('error', messages.networkError);
}

/** Uma consulta completa. Sempre resolve: erro vira aviso, nunca exceção. */
export async function runDocumentLookup(rawDocument: string, options: DocumentLookupOptions): Promise<DocumentLookupResult> {
  const { enabled = true, messages } = options;
  const document = normalizeDocument(rawDocument ?? '');
  const isCnpj = document.length === 14;
  if (!enabled || (!isCnpj && document.length !== 11)) return 'skipped';
  if (!isValidCpfCnpj(document)) {
    // CPF inválido: o campo já mostra o erro.
    if (!isCnpj) return 'skipped';
    notify('warning', messages.cnpjInvalid);
    return 'invalid';
  }

  try {
    const person = await getPersonByNif(document);
    if (person) {
      options.onPerson(personValues(person));
      notify('warning', messages.personFound);
      return 'person';
    }
  } catch {
    notify('error', messages.networkError);
    return 'failed';
  }
  if (!isCnpj) return 'none';

  let company: CnpjLookupResponseData | null;
  try {
    company = await lookupCnpjByDocument(document);
  } catch (error) {
    notifyCnpjError(error, messages);
    return 'failed';
  }
  if (!company) {
    notify('warning', messages.cnpjNotFound);
    return 'not_found';
  }

  const values = companyValues(company);
  options.onCompany(values);
  const cep = digitsOf(company.zip_code);
  if (!values.city && cep.length === 8) {
    // Só a cidade interessa: o endereço já veio da Receita.
    await autofillByCep(cep, { onAddress: () => undefined, onCity: options.onCity, messages: messages.cepAutofill });
  }
  return 'company';
}

export function useDocumentLookup() {
  const lastDocument = useRef('');

  async function handleDocumentBlur(rawDocument: string, options: DocumentLookupOptions): Promise<DocumentLookupResult> {
    const document = normalizeDocument(rawDocument ?? '');
    if (!document || document === lastDocument.current) return 'skipped';
    // Marca antes de consultar, para o segundo "sair do campo" não repetir; com falha, o próximo tenta de novo.
    lastDocument.current = document;
    const result = await runDocumentLookup(rawDocument, options);
    if ((result === 'failed' || result === 'invalid') && lastDocument.current === document) lastDocument.current = '';
    return result;
  }

  return { handleDocumentBlur };
}

const plain = (value: unknown) =>
  value && typeof value === 'object' ? (value as Option<string>).value : (value ?? null);

/**
 * Escreve nos campos ligados em `fields`. Não apaga com valor vazio nem troca o que a pessoa digitou; o que o próprio
 * preenchimento escreveu, e ninguém mexeu, pode ser trocado por um novo documento.
 */
export function useAutofillWriter<TForm extends FieldValues>(
  form: Pick<UseFormReturn<TForm>, 'getFieldState' | 'getValues' | 'setValue'>
) {
  const filled = useRef<Record<string, unknown>>({});

  function write(name: Path<TForm>, value: unknown) {
    if (value === '' || value === null || value === undefined) return;
    const current = form.getValues(name) as unknown;
    const empty = current === '' || current === null || current === undefined;
    if (!empty && form.getFieldState(name).isDirty && plain(current) !== plain(filled.current[name])) return;
    form.setValue(name, value as never, { shouldDirty: true, shouldValidate: true });
    filled.current[name] = value;
  }

  function writeMapped(fields: Partial<Record<keyof DocumentCommonValues, Path<TForm>>>, values: DocumentCommonValues) {
    (Object.keys(fields) as (keyof DocumentCommonValues)[]).forEach((key) => {
      const name = fields[key];
      if (name) write(name, values[key]);
    });
  }

  return { write, writeMapped };
}
