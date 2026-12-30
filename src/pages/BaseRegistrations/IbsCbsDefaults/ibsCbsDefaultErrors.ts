// src/pages/BaseRegistrations/IbsCbsDefaults/ibsCbsDefaultErrors.ts
// -----------------------------------------------------------------------------
// UT-001065 (R-A1) + fatia 01-C — leitura das recusas do `PUT /ibs-cbs-defaults` (FORMATO-01A, seção 5). Dois
// formatos chegam:
//   - validação do FormRequest (422): `errors` plano por campo (`{cst_uuid: ['…'], calc_cte: ['…']}`);
//   - exceção de regra (422): `code` estável (`ibs_cbs_default.pair_not_found | .legacy_pair_not_found |
//     .operation_not_found | .rpa_unavailable | .reason_required`) + `errors.fields.<campo>` = mensagens.
// A mensagem por campo vai para o campo certo da tela (CST sem classe, par fora de vigência e Operação de outra
// empresa chegam assim); o `code` só decide o texto quando a API não trouxe campo.
// -----------------------------------------------------------------------------

import { firstFieldMessage, parseFiscalApiError } from '@/utils/fiscalApiError';

import type { ModuleIbsCbsDefaults } from '@/@types/language/module-ibs-cbs-defaults';

export const IBS_CBS_DEFAULT_ERROR_CODES = {
  PAIR_NOT_FOUND: 'ibs_cbs_default.pair_not_found',
  LEGACY_PAIR_NOT_FOUND: 'ibs_cbs_default.legacy_pair_not_found',
  OPERATION_NOT_FOUND: 'ibs_cbs_default.operation_not_found',
  RPA_UNAVAILABLE: 'ibs_cbs_default.rpa_unavailable',
  REASON_REQUIRED: 'ibs_cbs_default.reason_required',
} as const;

/** Campos da tela que recebem mensagem do servidor (`documents` cobre as perguntas "Sim/Não" de `calc_*`). */
export type IbsCbsDefaultFormField =
  | 'cst_uuid'
  | 'classification_uuid'
  | 'legacy_cst_uuid'
  | 'legacy_classification_uuid'
  | 'outbound_operation'
  | 'inbound_operation'
  | 'nfe_in_own_only'
  | 'documents';

// Nome do campo na resposta da API → campo da tela.
const API_FIELD_TO_FORM: [string, IbsCbsDefaultFormField][] = [
  ['cst_uuid', 'cst_uuid'],
  ['classification_uuid', 'classification_uuid'],
  ['legacy_cst_uuid', 'legacy_cst_uuid'],
  ['legacy_classification_uuid', 'legacy_classification_uuid'],
  ['outbound_operation_uuid', 'outbound_operation'],
  ['inbound_operation_uuid', 'inbound_operation'],
  ['calc_nfe_in_own_only', 'nfe_in_own_only'],
  ['calc_nfe_out', 'documents'],
  ['calc_nfe_in', 'documents'],
  ['calc_cte', 'documents'],
  ['calc_nfse', 'documents'],
  ['calc_rpa', 'documents'],
  ['calc_purchase_order', 'documents'],
];

export interface IbsCbsDefaultApiProblem {
  // Texto para o diálogo de gravação (rodapé) ou para o campo do motivo.
  message: string;
  // `true` quando a recusa é do motivo (o diálogo mostra no campo do motivo).
  reason: boolean;
  // Mensagens por campo da tela.
  fields: Partial<Record<IbsCbsDefaultFormField, string>>;
}

interface ErrorTexts {
  text: ModuleIbsCbsDefaults;
  reasonRequired: string;
  forbidden: string;
}

export function readIbsCbsDefaultError(
  error: unknown,
  { text, reasonRequired, forbidden }: ErrorTexts
): IbsCbsDefaultApiProblem {
  const parsed = parseFiscalApiError(error);
  const fields: IbsCbsDefaultApiProblem['fields'] = {};

  if (parsed.code === IBS_CBS_DEFAULT_ERROR_CODES.REASON_REQUIRED) {
    return { message: reasonRequired, reason: true, fields };
  }
  const reasonMessage = firstFieldMessage(parsed, 'reason');
  if (reasonMessage) return { message: reasonMessage, reason: true, fields };

  API_FIELD_TO_FORM.forEach(([apiField, formField]) => {
    const message = firstFieldMessage(parsed, apiField);
    if (message && !fields[formField]) fields[formField] = message;
  });

  // Código estável sem campo na resposta: o texto do idioma vai para o campo mais provável.
  if (parsed.code === IBS_CBS_DEFAULT_ERROR_CODES.PAIR_NOT_FOUND && !hasPairField(fields)) {
    fields.classification_uuid = text.errors.pairNotFound;
  }
  if (parsed.code === IBS_CBS_DEFAULT_ERROR_CODES.LEGACY_PAIR_NOT_FOUND && !hasPairField(fields)) {
    fields.legacy_classification_uuid = text.errors.pairNotFound;
  }
  if (parsed.code === IBS_CBS_DEFAULT_ERROR_CODES.RPA_UNAVAILABLE && !fields.documents) {
    fields.documents = text.errors.rpaUnavailable;
  }

  const first = Object.values(fields)[0];
  if (first) return { message: first, reason: false, fields };
  if (parsed.status === 403) return { message: forbidden, reason: false, fields };
  return { message: parsed.message ?? text.errors.generic, reason: false, fields };
}

function hasPairField(fields: IbsCbsDefaultApiProblem['fields']): boolean {
  return !!(
    fields.cst_uuid ||
    fields.classification_uuid ||
    fields.legacy_cst_uuid ||
    fields.legacy_classification_uuid
  );
}
