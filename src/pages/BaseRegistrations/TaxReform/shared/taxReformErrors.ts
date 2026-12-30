// src/pages/BaseRegistrations/TaxReform/shared/taxReformErrors.ts
// -----------------------------------------------------------------------------
// Fatia 05-G — leitura das recusas das tabelas da reforma (FORMATO-05, 6.5). Dois formatos chegam:
//   - validação do Request (422): `errors` plano por campo (`{ cbs_rate: ['…'], reason: ['…'] }`);
//   - exceção de regra: `code` estável — `tax_reform.reason_required` (422), `.not_found` (404), `.copy_not_ready` (409),
//     `.duplicate_key` (422), `.protected_row` (422), `.in_use` (422), `.owner_mismatch` (422), `.standard_readonly` (403),
//     `.status_not_allowed` (CST 5070 e Classe 5080 não têm situação), `.duplicate_recipient_combination` (422, 5120:
//     combinação das cinco marcas já existe; mensagem em `errors.fields.<marcador>`).
// A mensagem por campo vai para o campo certo do formulário (o nome da API pode ser o de entrada: `cst_code`, `uf`);
// o `code` só decide o texto quando a API não trouxe campo. Erro de chave repetida cai no campo-chave.
// -----------------------------------------------------------------------------

import { isAxiosError } from 'axios';

import { firstFieldMessage, parseFiscalApiError } from '@/utils/fiscalApiError';

import { type TaxReformField, formFieldFromApi } from './taxReformFields';

export const TAX_REFORM_ERROR_CODES = {
  REASON_REQUIRED: 'tax_reform.reason_required',
  NOT_FOUND: 'tax_reform.not_found',
  COPY_NOT_READY: 'tax_reform.copy_not_ready',
  DUPLICATE_KEY: 'tax_reform.duplicate_key',
  PROTECTED_ROW: 'tax_reform.protected_row',
  IN_USE: 'tax_reform.in_use',
  OWNER_MISMATCH: 'tax_reform.owner_mismatch',
  STANDARD_READONLY: 'tax_reform.standard_readonly',
  STATUS_NOT_ALLOWED: 'tax_reform.status_not_allowed',
  // Decisão do dono 19/12 ("A"): a combinação das cinco marcas da classificação do destinatário não repete (nem contra
  // inativa). Vem com a mensagem em `errors.fields.<primeiro marcador ligado>` (ordem is_taxpayer, is_rural_producer,
  // is_simples_national, is_cooperative, declares_presumed_credit; nenhum → is_taxpayer) e vai para o campo; o texto
  // próprio só vale sem campo.
  DUPLICATE_RECIPIENT_COMBINATION: 'tax_reform.duplicate_recipient_combination',
  // Decisão "A" (19/12/2026), 5110 por CFOP / Operação: referência inexistente (Operação, por exemplo) e chave que não
  // muda ao alterar (CFOP, Operação, par).
  REFERENCE_NOT_FOUND: 'tax_reform.reference_not_found',
  KEY_IMMUTABLE: 'tax_reform.key_immutable',
  // Decisão do dono 19/12 ("A"): "Desligar" CST da classe exclui o par só se não estiver em uso; em uso → 422 com
  // `errors.usages: [{ type, label, count }]` (ver `readTaxReformPairUsages`). Texto próprio na tela da classe.
  PAIR_IN_USE: 'tax_reform.pair_in_use',
  // Ajuste do dono 21/12: "Desligar" recusa o par padrão dos parâmetros (422). A tela mostra a mensagem da API.
  DEFAULT_PAIR_LOCKED: 'tax_reform.default_pair_locked',
} as const;

/** Um lugar onde o par CST x classe está em uso (`errors.usages` do 422 `tax_reform.pair_in_use`). */
export interface TaxReformPairUsage {
  type: string;
  label: string;
  count: number;
}

/**
 * Lê `errors.usages` da recusa `tax_reform.pair_in_use` (itens sem `label` são ignorados).
 * @param {unknown} error erro do axios
 * @return {TaxReformPairUsage[]} onde o par está em uso
 */
export function readTaxReformPairUsages(error: unknown): TaxReformPairUsage[] {
  if (!isAxiosError(error) || !error.response) return [];
  const body = (error.response.data ?? {}) as Record<string, unknown>;
  const errors = body.errors;
  if (!errors || typeof errors !== 'object' || Array.isArray(errors)) return [];
  const list = (errors as Record<string, unknown>).usages;
  if (!Array.isArray(list)) return [];
  return list
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .filter((item) => typeof item.label === 'string' && item.label !== '')
    .map((item) => ({
      type: String(item.type ?? ''),
      label: String(item.label),
      count:
        typeof item.count === 'number' && Number.isFinite(item.count)
          ? item.count
          : Number(item.count) || 0,
    }));
}

export interface TaxReformErrorTexts {
  reasonRequired: string;
  notFound: string;
  copyNotReady: string;
  duplicateKey: string;
  protectedRow: string;
  inUse: string;
  ownerMismatch: string;
  standardReadonly: string;
  statusNotAllowed: string;
  duplicateRecipientCombination: string;
  referenceNotFound: string;
  keyImmutable: string;
  forbidden: string;
  generic: string;
}

export interface TaxReformApiProblem {
  /** Texto do rodapé da confirmação (ou do aviso da tela). */
  message: string;
  /** `true` quando a recusa é do motivo: a confirmação mostra no campo do motivo. */
  reason: boolean;
  /** `true` quando a cópia da empresa ainda não está pronta (409). */
  copyNotReady: boolean;
  /** Mensagens por campo do formulário (nome do campo da tela). */
  fields: Record<string, string>;
  code: string | null;
  status: number | null;
}

const CODE_TEXT: Record<string, keyof TaxReformErrorTexts> = {
  [TAX_REFORM_ERROR_CODES.NOT_FOUND]: 'notFound',
  [TAX_REFORM_ERROR_CODES.COPY_NOT_READY]: 'copyNotReady',
  [TAX_REFORM_ERROR_CODES.DUPLICATE_KEY]: 'duplicateKey',
  [TAX_REFORM_ERROR_CODES.PROTECTED_ROW]: 'protectedRow',
  [TAX_REFORM_ERROR_CODES.IN_USE]: 'inUse',
  [TAX_REFORM_ERROR_CODES.OWNER_MISMATCH]: 'ownerMismatch',
  [TAX_REFORM_ERROR_CODES.STANDARD_READONLY]: 'standardReadonly',
  [TAX_REFORM_ERROR_CODES.STATUS_NOT_ALLOWED]: 'statusNotAllowed',
  [TAX_REFORM_ERROR_CODES.DUPLICATE_RECIPIENT_COMBINATION]: 'duplicateRecipientCombination',
  [TAX_REFORM_ERROR_CODES.REFERENCE_NOT_FOUND]: 'referenceNotFound',
  [TAX_REFORM_ERROR_CODES.KEY_IMMUTABLE]: 'keyImmutable',
};

/**
 * Lê a recusa de uma gravação.
 * @param {unknown} error erro do axios
 * @param {TaxReformField[]} fields campos do recurso (mapeia o nome da API para o campo da tela)
 * @param {TaxReformErrorTexts} texts textos do idioma
 * @return {TaxReformApiProblem} mensagem, campos e se é do motivo ou da cópia
 */
export function readTaxReformError(
  error: unknown,
  fields: TaxReformField[],
  texts: TaxReformErrorTexts
): TaxReformApiProblem {
  const parsed = parseFiscalApiError(error);
  const byField: Record<string, string> = {};
  const base = { code: parsed.code, status: parsed.status };

  if (parsed.code === TAX_REFORM_ERROR_CODES.REASON_REQUIRED) {
    return {
      ...base,
      message: texts.reasonRequired,
      reason: true,
      copyNotReady: false,
      fields: byField,
    };
  }
  const reasonMessage = firstFieldMessage(parsed, 'reason');
  if (reasonMessage) {
    return { ...base, message: reasonMessage, reason: true, copyNotReady: false, fields: byField };
  }

  Object.keys(parsed.fields).forEach((apiField) => {
    const target = formFieldFromApi(fields, apiField);
    const message = firstFieldMessage(parsed, apiField);
    if (target && message && !byField[target]) byField[target] = message;
  });

  const keyField = fields.find((field) => field.key);
  // Sem campo na resposta, a chave repetida cai no campo-chave; com campo (ex.: `starts_on`), vale só o que a API apontou.
  if (parsed.code === TAX_REFORM_ERROR_CODES.DUPLICATE_KEY && keyField && Object.keys(byField).length === 0) {
    byField[keyField.name] = texts.duplicateKey;
  }
  // A API também manda recusa de chave (Id fora do formato, Id que não existe no padrão da GB) em `errors.fields.key`:
  // sem campo com esse nome na tela, a mensagem vai para o campo-chave (a primeira chave do recurso).
  const keyMessage = firstFieldMessage(parsed, 'key');
  if (keyField && keyMessage && !byField[keyField.name]) byField[keyField.name] = keyMessage;

  const copyNotReady = parsed.code === TAX_REFORM_ERROR_CODES.COPY_NOT_READY;
  const first = Object.values(byField)[0];
  if (first) return { ...base, message: first, reason: false, copyNotReady, fields: byField };

  const known = parsed.code ? CODE_TEXT[parsed.code] : undefined;
  if (known)
    return { ...base, message: texts[known], reason: false, copyNotReady, fields: byField };
  if (parsed.status === 403) {
    return { ...base, message: texts.forbidden, reason: false, copyNotReady, fields: byField };
  }
  return {
    ...base,
    message: parsed.message ?? texts.generic,
    reason: false,
    copyNotReady,
    fields: byField,
  };
}

// A leitura (lista) voltou 409 de cópia não pronta?
export function isCopyNotReadyError(error: unknown): boolean {
  const parsed = parseFiscalApiError(error);
  return (
    parsed.code === TAX_REFORM_ERROR_CODES.COPY_NOT_READY ||
    (parsed.status === 409 && (parsed.code ?? '').startsWith('tax_reform.'))
  );
}

// A leitura voltou 403 (sem `tax-reform_view`)?
export function isForbiddenError(error: unknown): boolean {
  return parseFiscalApiError(error).status === 403;
}
