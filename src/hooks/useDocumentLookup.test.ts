// @vitest-environment jsdom
// Preenchimento do cadastro pelo CPF/CNPJ (29/12/2026, regra do front oficial). Serviços, CEP e avisos simulados.
import { renderHook } from '@testing-library/react';
import { AxiosError, AxiosHeaders } from 'axios';
import { useForm } from 'react-hook-form';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CnpjLookupResponseData, DocumentLookupMessages } from '@/@types/v2/Document/lookup';

const { person, cnpj, cep, toast } = vi.hoisted(() => ({ person: vi.fn(), cnpj: vi.fn(), cep: vi.fn(), toast: vi.fn() }));

vi.mock('@/services/v2/People/person-service', () => ({ getPersonByNif: person }));
vi.mock('@/services/v2/Document/document-lookup-service', () => ({ lookupCnpjByDocument: cnpj }));
vi.mock('@/hooks/useCepAddressAutofill', () => ({ autofillByCep: cep }));
vi.mock('@/components/ui/toaster', () => ({ toaster: { create: toast } }));

import { runDocumentLookup, useAutofillWriter, useDocumentLookup } from './useDocumentLookup';

const CPF = '529.982.247-25';
const CNPJ = '11.222.333/0001-81';

const t = (name: string) => ({ title: name, description: name });
const messages: DocumentLookupMessages = {
  personFound: t('personFound'),
  cnpjInvalid: t('cnpjInvalid'),
  cnpjNotFound: t('cnpjNotFound'),
  unavailable: t('unavailable'),
  rateLimited: t('rateLimited'),
  networkError: t('networkError'),
  cepAutofill: { invalidFormat: t('c1'), notFound: t('c2'), cityNotResolved: t('c3'), networkError: t('c4') },
};
const COMPANY: CnpjLookupResponseData = {
  cnpj: '11222333000181',
  nickname: ' ESCRITORIO MODELO LTDA ',
  name: null,
  street: 'Rua das Flores',
  number: '10',
  district: 'Centro',
  address: 'Rua das Flores, 10',
  zip_code: '01001000',
  email: 'contato@modelo.test',
  phone: '11987654321',
  city: { uuid: 'city-1', name: 'Cidade Modelo', state: { uf: 'SP' } },
};
const options = () => ({ messages, onPerson: vi.fn(), onCompany: vi.fn(), onCity: vi.fn() });
const failure = (status: number, data: unknown = {}) =>
  new AxiosError('x', 'ERR', undefined, undefined, { status, data, statusText: '', headers: {}, config: { headers: new AxiosHeaders() } });
const lastToast = () => toast.mock.calls.at(-1)?.[0].title;

beforeEach(() => vi.resetAllMocks());

describe('consulta pelo CPF/CNPJ', () => {
  it('não consulta em edição, com documento incompleto ou inválido; CNPJ inválido avisa', async () => {
    expect(await runDocumentLookup(CNPJ, { ...options(), enabled: false })).toBe('skipped');
    expect(await runDocumentLookup('123', options())).toBe('skipped');
    expect(await runDocumentLookup('529.982.247-24', options())).toBe('skipped');
    expect(toast).not.toHaveBeenCalled();
    expect(await runDocumentLookup('11.222.333/0001-82', options())).toBe('invalid');
    expect(lastToast()).toBe('cnpjInvalid');
    expect(person).not.toHaveBeenCalled();
  });

  it('pessoa cadastrada: preenche, avisa e não consulta a Receita', async () => {
    person.mockResolvedValue({ nickname: 'Contábil Modelo', name: 'Modelo', email: null, phone: '(11) 98765-4321', city: null });
    const handlers = options();
    expect(await runDocumentLookup(CNPJ, handlers)).toBe('person');
    expect(handlers.onPerson.mock.calls[0][0]).toMatchObject({ legalName: 'Contábil Modelo', tradeName: 'Modelo', email: '', city: null });
    expect(lastToast()).toBe('personFound');
    expect(cnpj).not.toHaveBeenCalled();
  });

  it('CPF sem cadastro não faz nada; CNPJ vai à Receita, com telefone e CEP já com máscara', async () => {
    person.mockResolvedValue(null);
    expect(await runDocumentLookup(CPF, options())).toBe('none');
    expect(cnpj).not.toHaveBeenCalled();
    cnpj.mockResolvedValue(COMPANY);
    const handlers = options();
    expect(await runDocumentLookup(CNPJ, handlers)).toBe('company');
    expect(handlers.onCompany.mock.calls[0][0]).toEqual({
      legalName: 'ESCRITORIO MODELO LTDA',
      tradeName: 'ESCRITORIO MODELO LTDA',
      email: 'contato@modelo.test',
      // A máscara do campo de telefone (`stringMaskSource.phone`) não põe espaço depois do DDD.
      phone: '(11)98765-4321',
      address: 'Rua das Flores',
      number: '10',
      district: 'Centro',
      zipCode: '01001-000',
      city: { value: 'city-1', label: 'Cidade Modelo — SP' },
    });
    expect(cep).not.toHaveBeenCalled();
    cnpj.mockResolvedValue({ ...COMPANY, city: null });
    await runDocumentLookup(CNPJ, handlers);
    expect(cep.mock.calls[0][0]).toBe('01001000');
  });

  it('cada falha tem o seu aviso', async () => {
    person.mockResolvedValue(null);
    cnpj.mockResolvedValue(null);
    expect(await runDocumentLookup(CNPJ, options())).toBe('not_found');
    expect(lastToast()).toBe('cnpjNotFound');
    for (const [error, title] of [
      [failure(422), 'cnpjInvalid'],
      [failure(429), 'rateLimited'],
      [failure(503, { code: 'CNPJ_LOOKUP_UNAVAILABLE' }), 'unavailable'],
      [failure(500), 'networkError'],
    ] as const) {
      cnpj.mockRejectedValue(error);
      expect(await runDocumentLookup(CNPJ, options())).toBe('failed');
      expect(lastToast()).toBe(title);
    }
  });

  it('não repete o mesmo documento; depois de falha, tenta de novo', async () => {
    const { result } = renderHook(() => useDocumentLookup());
    person.mockRejectedValueOnce(failure(500)).mockResolvedValue(null);
    expect(await result.current.handleDocumentBlur(CPF, options())).toBe('failed');
    expect(await result.current.handleDocumentBlur(CPF, options())).toBe('none');
    expect(await result.current.handleDocumentBlur(CPF, options())).toBe('skipped');
    expect(person).toHaveBeenCalledTimes(2);
  });
});

describe('escrita nos campos', () => {
  it('preenche o vazio, mantém o digitado, não apaga com vazio e troca o que ele mesmo preencheu', () => {
    const { result } = renderHook(() => {
      const form = useForm({ defaultValues: { name: '', email: '' } });
      // Assina o "alterado" do formulário, como a tela.
      void form.formState.dirtyFields;
      return { form, writer: useAutofillWriter(form) };
    });
    const { form, writer } = result.current;
    form.setValue('email', 'meu@email.test', { shouldDirty: true });
    writer.write('name', 'Primeira');
    writer.write('email', 'outro@email.test');
    expect(form.getValues()).toEqual({ name: 'Primeira', email: 'meu@email.test' });
    writer.write('name', '');
    expect(form.getValues('name')).toBe('Primeira');
    writer.write('name', 'Segunda');
    expect(form.getValues('name')).toBe('Segunda');
  });
});
