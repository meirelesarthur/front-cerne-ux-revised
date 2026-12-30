// src/pages/CadastrosBase/OperacoesFiscais/prototype/operationFiscalForm.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; ficha do front oficial em 29/12/2026; as regras são portáveis, os textos vêm do
// i18n) — o rascunho da ficha da Operação e a conferência PURA da gravação. A tela confere antes de abrir o diálogo; o
// simulador (`operationFiscalDemo.ts`) recusa o mesmo, com as mesmas frases (critério geral 11):
//   - Descrição obrigatória e única no cliente (sem acento, sem caixa, sem pontuação); Entrada/Saída e Tipo
//     obrigatórios;
//   - o resto da ficha: `operationRecordErrors` (`operationRecordRules.ts`);
//   - códigos: da lista oficial, em vigor e no contexto do campo (frases da C-02).
// Substituição tributária não impede mais gravar (o front oficial grava e a nota decide): a situação só fica marcada
// como "Indisponível" no seletor. Cada erro tem a chave do campo VISÍVEL que o mostra (`operationErrorTab`).
// -----------------------------------------------------------------------------

import {
  checkFiscalCode,
  describeFiscalCode,
  type FiscalCodeContext,
  type FiscalCodeEntry,
  type FiscalCodeKind,
  type FiscalCodeProblem,
  type FiscalDirection,
  type TaxRegime,
} from '@/utils/fiscalCodeRules';
import { type TaxField, taxFieldsFor } from '@/utils/taxPrecedence';

import type { OperationFiscalDetail, OperationFiscalEditable } from '@/pages/Fiscal/prototype/operationFiscalService';

import { UNSUPPORTED_CSOSN, UNSUPPORTED_ICMS_CST } from '../operationFiscalRules';
import {
  defaultPisCofins,
  defaultTaxErrorKey,
  emptyFourCfops,
  MAIN_CFOP_FIELDS,
  mainFieldScope,
  type OperationRecordFields,
  operationRecordErrors,
  type OperationRecordTexts,
  sanitizeRecord,
  SPECIAL_CFOP_SLOTS,
  type SpecialCfopKind,
  type SpecialCfopSlot,
  suggestedFinancialTax,
  suggestedSettings,
} from '../operationRecordRules';
import { normalizeOperationName, type OperationDirection } from '../operationRules';

/** Os campos de código da tributação e a lista oficial de cada um. */
export type TaxCodeField = Exclude<TaxField, 'icms_rate'>;

export const TAX_CODE_KIND: Record<TaxCodeField, FiscalCodeKind> = {
  icms_cst: 'cst_icms',
  icms_csosn: 'csosn',
  pis_cst: 'cst_pis_cofins',
  cofins_cst: 'cst_pis_cofins',
  ipi_cst: 'cst_ipi',
};

export const isTaxCodeField = (field: TaxField): field is TaxCodeField => field !== 'icms_rate';

/** Contexto do seletor (C-02) de cada campo: o regime decide CST × CSOSN; PIS, COFINS e IPI seguem a direção. */
export function taxCodeContext(field: TaxCodeField, regime: TaxRegime, direction: FiscalDirection | null): FiscalCodeContext {
  if (field === 'icms_cst' || field === 'icms_csosn') return { regime };
  return direction ? { direction } : {};
}

/** Contexto do seletor de CFOP da linha especial: exportação = 7xxx; os outros seguem a direção e o destino. */
export function specialCfopContext(kind: SpecialCfopKind, slot: SpecialCfopSlot, direction: FiscalDirection | null): FiscalCodeContext {
  const scope = kind === 'export' ? 'exterior' : slot.startsWith('inside') ? 'dentro' : 'fora';
  return { ...(direction ? { direction } : {}), scope };
}

/** Códigos de situação tributária de cenário que o Cerne não emite, por campo (substituição tributária). */
export function unsupportedCodesFor(field: TaxField): readonly string[] {
  if (field === 'icms_cst') return UNSUPPORTED_ICMS_CST;
  if (field === 'icms_csosn') return UNSUPPORTED_CSOSN;
  return [];
}

export type OperationFormErrors = Record<string, string>;

const filled = (value: unknown) => value !== null && value !== undefined && String(value).trim() !== '';
const ymdToBr = (ymd: string | null | undefined) => (ymd ? ymd.split('-').reverse().join('/') : '');

// ---- rascunho ---------------------------------------------------------------------------------------------------

/** O que a tela edita; Entrada/Saída, Tipo e Descrição podem estar vazios enquanto a pessoa preenche. */
export interface OperationDraft extends OperationRecordFields {
  name: string;
  is_enabled: boolean;
  direction: OperationDirection | null;
  operation_type_uuid: string | null;
  finality: string | null;
  financial_category_uuid: string | null;
  requires_purchase_order: boolean;
}

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export const draftOfOperation = (detail: OperationFiscalDetail): OperationDraft =>
  copy({
    name: detail.name,
    is_enabled: detail.is_enabled,
    direction: detail.direction,
    operation_type_uuid: detail.operation_type?.uuid ?? null,
    finality: detail.finality,
    financial_category_uuid: detail.financial_category?.uuid ?? null,
    requires_purchase_order: detail.requires_purchase_order,
    document_situation_code: detail.document_situation_code,
    settings: detail.settings,
    financial_tax: detail.financial_tax,
    pis_cofins: detail.pis_cofins,
    cfops: detail.cfops,
    special_cfops: detail.special_cfops,
    taxation: detail.taxation,
    message_lines: detail.message_lines,
  });

/** A ficha em branco de "Nova Operação", com os valores de partida do front oficial (documento regular). */
export const blankOperationDraft = (): OperationDraft => ({
  name: '',
  is_enabled: true,
  direction: null,
  operation_type_uuid: null,
  finality: null,
  financial_category_uuid: null,
  requires_purchase_order: false,
  document_situation_code: '00',
  settings: suggestedSettings(null),
  financial_tax: suggestedFinancialTax(null, false),
  pis_cofins: defaultPisCofins(),
  cfops: emptyFourCfops(),
  special_cfops: [],
  taxation: [],
  message_lines: [],
});

/** O que vai para a gravação (nada que não vale na direção, na finalidade ou no regime). */
export function operationPayload(draft: OperationDraft): OperationFiscalEditable {
  const { name, direction, operation_type_uuid, ...rest } = draft;
  return {
    ...rest,
    ...sanitizeRecord(draft, direction, draft.finality),
    name: name.trim(),
    ...(direction ? { direction } : {}),
    ...(operation_type_uuid ? { operation_type_uuid } : {}),
  };
}

// ---- conferência ------------------------------------------------------------------------------------------------

export interface OperationFormTexts {
  nameRequired: string;
  nameTaken: string;
  directionRequired: string;
  /** Frases do resto da ficha (`operationRecord.validation`). */
  record: OperationRecordTexts;
  /** Frases da C-02 (`fiscalKit.codeSelect.problems`), com "{date}". */
  codeProblems: Record<FiscalCodeProblem, string>;
}

/** O nome já existe no cliente? (sem acento, sem caixa, sem pontuação). */
export function isOperationNameTaken(name: string, otherNames: readonly string[]): boolean {
  const wanted = normalizeOperationName(name);
  return !!wanted && otherNames.some((other) => normalizeOperationName(other) === wanted);
}

/** Os códigos da ficha fora da lista, da vigência ou do contexto; lista vazia = a conferência espera ela carregar. */
export function operationCodeErrors(
  record: OperationRecordFields,
  direction: OperationDirection | null,
  finality: string | null,
  entries: FiscalCodeEntry[],
  problems: Record<FiscalCodeProblem, string>
): OperationFormErrors {
  const errors: OperationFormErrors = {};
  if (!entries.length) return errors;
  const check = (key: string, kind: FiscalCodeKind, code: unknown, context: FiscalCodeContext = {}) => {
    if (!filled(code) || errors[key]) return;
    const problem = checkFiscalCode(entries, kind, String(code), context);
    if (!problem) return;
    errors[key] = problems[problem].replace('{date}', ymdToBr(describeFiscalCode(entries, kind, String(code))?.entry.valid_until));
  };
  const byDirection: FiscalCodeContext = direction ? { direction } : {};

  check('finality', 'finalidade_nfe', finality);
  check('financial_tax.simples_return_cst', 'csosn', record.financial_tax.simples_return_cst, { regime: 'simples' });
  for (const field of MAIN_CFOP_FIELDS) check(`cfops.${field}`, 'cfop', record.cfops[field], { ...byDirection, scope: mainFieldScope(field) });
  for (const row of record.special_cfops) {
    for (const slot of SPECIAL_CFOP_SLOTS) check(`special_cfops.${row.kind}.${slot}`, 'cfop', row[slot], specialCfopContext(row.kind, slot, direction));
  }
  for (const row of record.pis_cofins.special_csts) {
    if (row.kind === 'simples_nacional') continue;
    check(`pis_cofins.special_csts.${row.kind}.pis_cst`, 'cst_pis_cofins', row.pis_cst, byDirection);
    check(`pis_cofins.special_csts.${row.kind}.cofins_cst`, 'cst_pis_cofins', row.cofins_cst, byDirection);
  }
  record.taxation.forEach((row, index) => {
    for (const field of taxFieldsFor(row.regime)) {
      if (!isTaxCodeField(field)) continue;
      const key = row.uf === null ? defaultTaxErrorKey(row.regime, field) : `taxation.${index}.${field}`;
      check(key, TAX_CODE_KIND[field], row.values[field], taxCodeContext(field, row.regime, direction));
    }
  });
  return errors;
}

/** Erros por campo visível; vazio = pode abrir o diálogo de gravação. */
export function operationFormErrors(
  draft: OperationDraft,
  context: { other_names: readonly string[]; entries: FiscalCodeEntry[] },
  texts: OperationFormTexts
): OperationFormErrors {
  const record = sanitizeRecord(draft, draft.direction, draft.finality);
  const errors: OperationFormErrors = {};
  if (!draft.name.trim()) errors.name = texts.nameRequired;
  else if (isOperationNameTaken(draft.name, context.other_names)) errors.name = texts.nameTaken;
  if (!draft.operation_type_uuid) errors.operation_type_uuid = texts.record.required;
  if (!draft.direction) errors.direction = texts.directionRequired;
  return {
    ...operationCodeErrors(record, draft.direction, draft.finality, context.entries, texts.codeProblems),
    ...operationRecordErrors(record, draft.direction, draft.finality, texts.record),
    ...errors,
  };
}

export const hasOperationFormErrors = (errors: OperationFormErrors) => Object.keys(errors).length > 0;
