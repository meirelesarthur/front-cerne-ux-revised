// src/pages/CadastrosBase/OperacoesFiscais/operationRecordRules.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026; as regras são portáveis, os dados não) — regras puras da ficha da OPERAÇÃO igual à do
// front oficial (que segue a OPER0030 do ERP): opções dos campos, valores de partida, os quatro CFOPs (contribuinte ×
// não contribuinte), CFOPs especiais por tipo, CST's especiais de PIS/COFINS, tributação por regime e por UF, e a
// conferência da gravação com a aba de cada erro. A tela e o simulador conferem por aqui (mesma regra, mesma frase).
// -----------------------------------------------------------------------------

import { cfopFacts, type TaxRegime } from '@/utils/fiscalCodeRules';
import type { OperationMessageLine } from '@/utils/noteMessageLinks';
import { duplicateLineIndexes } from '@/utils/noteMessageLinks';
import { type OperationUfRule, type TaxValues, taxFieldsFor } from '@/utils/taxPrecedence';

import type { OperationDirection } from './operationRules';

// ---- opções (códigos do ERP) -------------------------------------------------------------------------------------

export const DOCUMENT_SITUATION_CODES = ['00', '01', '02', '03', '04', '05', '06', '07', '08'] as const;
export const SERVICE_KINDS = ['1', '2', '3', '4'] as const;
export const PRICE_TYPE_CODES = [1, 2, 3, 4, 5, 6] as const;
export const STOCK_MOVEMENT_CODES = [3, 4] as const;
export const STOCK_CONTROL_CODES = [0, 1, 2, 3, 4, 5] as const;
export const SPED_PAYMENT_CODES = [0, 1, 2] as const;
export const DEBIT_NOTE_TYPES = ['01', '02', '03', '04', '05', '06', '07', '08'] as const;
export const CREDIT_NOTE_TYPES = ['01', '02', '03', '04', '05'] as const;
export const TAX_ORIGINS = ['L', 'E'] as const;
export const TAX_DIRECTIONS = ['E', 'S'] as const;
export const OPERATION_REGIMES: readonly TaxRegime[] = ['normal', 'simples'];

/** Finalidade da NF-e que pede o tipo de nota de débito (6) e o de crédito (5). */
export const DEBIT_NOTE_PURPOSE = '6';
export const CREDIT_NOTE_PURPOSE = '5';

/** CST de PIS/COFINS de operação tributada: com "Não", a nota sai tributada com valor zero (aviso, não bloqueia). */
export const TAXED_PIS_COFINS_CSTS: readonly string[] = ['01', '02', '03'];

// ---- o que a Operação guarda ------------------------------------------------------------------------------------

export interface OperationSettings {
  is_accounting: boolean;
  is_fiscal: boolean;
  is_fiscal_closing: boolean;
  requires_invoice_link: boolean;
  requires_order_link: boolean;
  requires_cte_link: boolean;
  requires_vehicle_link: boolean;
  service_kind: string | null;
  price_type: number;
  stock_movement_code: number;
  stock_control_code: number;
}

export interface OperationFinancialTax {
  sped_payment_code: number;
  generates_payable: boolean;
  generates_receivable: boolean;
  debit_note_type: string | null;
  credit_note_type: string | null;
  apportions_source: boolean;
  tax_origin: string | null;
  tax_direction: string | null;
  zero_simples_values: boolean;
  simples_return_cst: string | null;
  sends_to_reinf: boolean;
}

export type SpecialCstKind = 'simples_nacional' | 'autonomous_freight' | 'storage_service';
export const SPECIAL_CST_KINDS: readonly SpecialCstKind[] = ['simples_nacional', 'autonomous_freight', 'storage_service'];

/** CST especial de PIS/COFINS; no Simples Nacional o CST mora na tributação padrão do regime Simples. */
export interface OperationSpecialCst {
  kind: SpecialCstKind;
  calculates: boolean;
  pis_cst: string | null;
  cofins_cst: string | null;
}

export interface OperationPisCofins {
  calculates: boolean;
  special_csts: OperationSpecialCst[];
}

/** Os quatro CFOPs da ficha; vazio no "não contribuinte" repete o de contribuinte. */
export type MainCfopField = 'inside' | 'inside_non_contributor' | 'outside' | 'outside_non_contributor';
export const MAIN_CFOP_FIELDS: readonly MainCfopField[] = ['inside', 'inside_non_contributor', 'outside', 'outside_non_contributor'];
export type FourCfops = Record<MainCfopField, string | null>;

export type SpecialCfopKind = 'export' | 'receipt_invoice' | 'fuel' | 'st';
/** Na ordem em que o CFOP do item é escolhido. */
export const SPECIAL_CFOP_KINDS: readonly SpecialCfopKind[] = ['export', 'receipt_invoice', 'fuel', 'st'];
export type SpecialCfopSlot = 'inside_contributor' | 'inside_non_contributor' | 'outside_contributor' | 'outside_non_contributor';
export const SPECIAL_CFOP_SLOTS: readonly SpecialCfopSlot[] = [
  'inside_contributor',
  'inside_non_contributor',
  'outside_contributor',
  'outside_non_contributor',
];
export type OperationSpecialCfop = { kind: SpecialCfopKind } & Record<SpecialCfopSlot, string | null>;

/** Uma linha de tributação: `uf` vazia (`null`) = padrão do regime. */
export interface OperationTaxRow {
  regime: TaxRegime;
  uf: string | null;
  values: TaxValues;
}

/** A parte da ficha que veio do front oficial, junto do que a Operação já guardava. */
export interface OperationRecordFields {
  document_situation_code: string;
  settings: OperationSettings;
  financial_tax: OperationFinancialTax;
  pis_cofins: OperationPisCofins;
  cfops: FourCfops;
  special_cfops: OperationSpecialCfop[];
  taxation: OperationTaxRow[];
  message_lines: OperationMessageLine[];
}

const filled = (value: unknown): boolean => value !== null && value !== undefined && String(value).trim() !== '';
const digits = (code: unknown): string => (typeof code === 'string' ? code.replace(/\D/g, '') : '');
const CFOP = /^\d{4}$/;

// ---- valores de partida -----------------------------------------------------------------------------------------

export interface OperationTypeSuggestion {
  moves_stock: boolean;
  stock_with_third_party?: boolean;
  /** Devolução de venda ou de compra: nasce com "Vincula NF?" e "Rateio origem?" ligados. */
  is_return?: boolean;
}

/** O Tipo só sugere os valores ao criar; depois, trocar o Tipo não muda o que está gravado. */
export function suggestedSettings(type: OperationTypeSuggestion | null): OperationSettings {
  return {
    is_accounting: true,
    is_fiscal: true,
    is_fiscal_closing: true,
    requires_invoice_link: !!type?.is_return,
    requires_order_link: false,
    requires_cte_link: false,
    requires_vehicle_link: false,
    service_kind: null,
    price_type: 2,
    stock_movement_code: type?.moves_stock ? 3 : 4,
    stock_control_code: type?.stock_with_third_party ? 2 : 0,
  };
}

export function suggestedFinancialTax(
  direction: OperationDirection | null,
  generatesFinancial: boolean,
  isReturn = false
): OperationFinancialTax {
  return {
    sped_payment_code: 2,
    generates_payable: direction === 'entrada' && generatesFinancial,
    generates_receivable: direction === 'saida' && generatesFinancial,
    debit_note_type: null,
    credit_note_type: null,
    apportions_source: isReturn,
    tax_origin: null,
    tax_direction: null,
    zero_simples_values: false,
    simples_return_cst: null,
    sends_to_reinf: true,
  };
}

export const defaultPisCofins = (): OperationPisCofins => ({ calculates: true, special_csts: [] });
export const emptyFourCfops = (): FourCfops => ({ inside: null, inside_non_contributor: null, outside: null, outside_non_contributor: null });
export const emptySpecialCfop = (kind: SpecialCfopKind): OperationSpecialCfop => ({
  kind,
  inside_contributor: null,
  inside_non_contributor: null,
  outside_contributor: null,
  outside_non_contributor: null,
});

// ---- os quatro CFOPs --------------------------------------------------------------------------------------------

export const mainFieldScope = (field: MainCfopField): 'dentro' | 'fora' => (field.startsWith('inside') ? 'dentro' : 'fora');

/** O CFOP de não contribuinte quando ele fica vazio: repete o de contribuinte; 6101 vira 6107 e 6102 vira 6108. */
export function nonContributorCfop(field: 'inside' | 'outside', contributor: string | null | undefined): string | null {
  const code = digits(contributor);
  if (!CFOP.test(code)) return null;
  if (field === 'outside' && code === '6101') return '6107';
  if (field === 'outside' && code === '6102') return '6108';
  return code;
}

/**
 * Preenchimento ao escolher um CFOP: escreve só nos campos vazios ou que a própria sugestão preencheu antes; o que a
 * pessoa digitou não muda. Código de outra direção não sugere nada.
 */
export function autofillFourCfops(
  changed: MainCfopField,
  code: string | null,
  direction: OperationDirection | null,
  current: FourCfops,
  suggestedBefore: ReadonlySet<MainCfopField> = new Set()
): { cfops: FourCfops; suggested: MainCfopField[] } {
  const chosen = digits(code) || null;
  const next: FourCfops = { ...current, [changed]: chosen };
  const suggested: MainCfopField[] = [];
  const put = (field: MainCfopField, value: string | null) => {
    if (!value || field === changed || (filled(current[field]) && !suggestedBefore.has(field)) || next[field] === value) return;
    next[field] = value;
    suggested.push(field);
  };
  if (!chosen || !CFOP.test(chosen)) return { cfops: next, suggested };
  const facts = cfopFacts(chosen);
  if (direction && facts?.direction !== direction) return { cfops: next, suggested };
  if (changed === 'inside') {
    put('inside_non_contributor', nonContributorCfop('inside', chosen));
    if (direction) put('outside', `${direction === 'entrada' ? '2' : '6'}${chosen.slice(1)}`);
  }
  if (changed === 'inside' || changed === 'outside') put('outside_non_contributor', nonContributorCfop('outside', next.outside));
  return { cfops: next, suggested };
}

// ---- CFOPs especiais ---------------------------------------------------------------------------------------------

/** Os tipos que ainda cabem: um por tipo; Exportação só em saída. */
export function availableSpecialKinds(direction: OperationDirection | null, used: readonly SpecialCfopKind[]): SpecialCfopKind[] {
  return SPECIAL_CFOP_KINDS.filter((kind) => !used.includes(kind) && (kind !== 'export' || direction !== 'entrada'));
}

/** Inclui a linha já na ordem de escolha (Exportação, Cupom + nota, Combustíveis, Substituição tributária). */
export function withSpecialCfop(rows: readonly OperationSpecialCfop[], kind: SpecialCfopKind): OperationSpecialCfop[] {
  if (rows.some((row) => row.kind === kind)) return [...rows];
  const order = (k: SpecialCfopKind) => SPECIAL_CFOP_KINDS.indexOf(k);
  return [...rows, emptySpecialCfop(kind)].sort((a, b) => order(a.kind) - order(b.kind));
}

/** Escolher um código na linha de Exportação preenche as outras colunas vazias da linha. */
export function setSpecialCode(row: OperationSpecialCfop, slot: SpecialCfopSlot, code: string | null): OperationSpecialCfop {
  const chosen = digits(code) || null;
  const next = { ...row, [slot]: chosen };
  if (row.kind !== 'export' || !chosen || !chosen.startsWith('7')) return next;
  for (const other of SPECIAL_CFOP_SLOTS) if (!filled(next[other])) next[other] = chosen;
  return next;
}

/** O CFOP de exportação da Operação (primeira coluna preenchida da linha de Exportação), para a nota e a devolução. */
export function exportCfopOf(rows: readonly OperationSpecialCfop[]): string | null {
  const row = rows.find((candidate) => candidate.kind === 'export');
  return row ? (SPECIAL_CFOP_SLOTS.map((slot) => row[slot]).find(filled) ?? null) : null;
}

// ---- tributação -------------------------------------------------------------------------------------------------

export const defaultTaxRow = (rows: readonly OperationTaxRow[], regime: TaxRegime): OperationTaxRow | null =>
  rows.find((row) => row.regime === regime && row.uf === null) ?? null;

/** Grava um valor na tributação padrão do regime; sem a linha, ela nasce. */
export function setDefaultTaxValue(rows: readonly OperationTaxRow[], regime: TaxRegime, patch: TaxValues): OperationTaxRow[] {
  if (!defaultTaxRow(rows, regime)) return [...rows, { regime, uf: null, values: { ...patch } }];
  return rows.map((row) => (row.regime === regime && row.uf === null ? { ...row, values: { ...row.values, ...patch } } : row));
}

const cleanValues = (regime: TaxRegime, values: TaxValues): TaxValues => {
  const out: TaxValues = {};
  for (const field of taxFieldsFor(regime)) {
    const value = values[field];
    if (filled(value)) out[field] = field === 'icms_rate' ? Number(value) : String(value);
  }
  return out;
};

/**
 * A tributação que vale para cada UF de emissão: a regra por UF, campo a campo, por cima do padrão do regime. Sem
 * nenhuma das duas, a UF fica sem regra (vale o produto).
 */
export function effectiveUfRules(rows: readonly OperationTaxRow[], issuers: readonly { uf: string; regime: TaxRegime }[]): OperationUfRule[] {
  return issuers.flatMap(({ uf, regime }) => {
    const base = defaultTaxRow(rows, regime);
    const own = rows.find((row) => row.regime === regime && row.uf === uf);
    if (!base && !own) return [];
    const values = { ...cleanValues(regime, base?.values ?? {}), ...cleanValues(regime, own?.values ?? {}) };
    return Object.keys(values).length ? [{ uf, regime, values }] : [];
  });
}

/** CST tributado com o cálculo de PIS/COFINS em "Não": os códigos para o aviso amarelo (não bloqueia). */
export function taxedWithoutCalculation(pisCofins: OperationPisCofins, rows: readonly OperationTaxRow[]): string[] {
  const found = new Set<string>();
  const collect = (regime: TaxRegime) => {
    const values = defaultTaxRow(rows, regime)?.values ?? {};
    for (const cst of [values.pis_cst, values.cofins_cst]) if (filled(cst) && TAXED_PIS_COFINS_CSTS.includes(String(cst))) found.add(String(cst));
  };
  if (!pisCofins.calculates) collect('normal');
  if (pisCofins.special_csts.some((row) => row.kind === 'simples_nacional' && !row.calculates)) collect('simples');
  return [...found];
}

/** Quantas regras por UF têm CST de PIS/COFINS (aviso na aba PIS/COFINS). */
export const pisCofinsByUfCount = (rows: readonly OperationTaxRow[]): number =>
  rows.filter((row) => row.uf !== null && (filled(row.values.pis_cst) || filled(row.values.cofins_cst))).length;

// ---- o que vai para a gravação ----------------------------------------------------------------------------------

/** Limpa o que não vale na direção, na finalidade e no regime (nada escondido vai gravado). */
export function sanitizeRecord(record: OperationRecordFields, direction: OperationDirection | null, finality: string | null): OperationRecordFields {
  return {
    ...record,
    settings: { ...record.settings, service_kind: direction === 'entrada' ? record.settings.service_kind : null },
    financial_tax: {
      ...record.financial_tax,
      debit_note_type: finality === DEBIT_NOTE_PURPOSE ? record.financial_tax.debit_note_type : null,
      credit_note_type: finality === CREDIT_NOTE_PURPOSE ? record.financial_tax.credit_note_type : null,
    },
    taxation: record.taxation
      .map((row) => ({ ...row, values: cleanValues(row.regime, row.values) }))
      .filter((row) => row.uf !== null || Object.keys(row.values).length > 0),
  };
}

// ---- conferência ------------------------------------------------------------------------------------------------

export type OperationTab = 'settings' | 'financialTax' | 'cfop' | 'pisCofins' | 'messages' | 'taxation' | 'usage' | 'history';
/** Na ordem da tela; na criação só as seis primeiras. */
export const OPERATION_TABS: readonly OperationTab[] = ['settings', 'financialTax', 'cfop', 'pisCofins', 'messages', 'taxation', 'usage', 'history'];
export const OPERATION_FORM_TABS: readonly OperationTab[] = OPERATION_TABS.slice(0, 6);

/** Nome de cada aba no endereço (`?aba=`). */
export const OPERATION_TAB_SLUG: Record<OperationTab, string> = {
  settings: 'configuracoes',
  financialTax: 'financeiro-impostos',
  cfop: 'cfop',
  pisCofins: 'pis-cofins',
  messages: 'mensagens',
  taxation: 'tributacoes',
  usage: 'onde-e-usada',
  history: 'historico',
};
/** Endereços antigos que ainda podem estar salvos. */
const LEGACY_SLUGS: Record<string, OperationTab> = { dados: 'settings', tributacao: 'taxation' };

export function operationTabFromSlug(slug: string | null, visible: readonly OperationTab[]): OperationTab {
  const found = OPERATION_TABS.find((tab) => OPERATION_TAB_SLUG[tab] === slug) ?? (slug ? LEGACY_SLUGS[slug] : undefined);
  return found && visible.includes(found) ? found : visible[0];
}

/**
 * A aba do campo com erro; `null` = campo do cabeçalho. O CST de PIS/COFINS do padrão do regime mora na aba
 * PIS/COFINS; o da regra por UF, em Tributações.
 */
export function operationErrorTab(key: string): OperationTab | null {
  if (key.startsWith('settings.') || key === 'requires_purchase_order') return 'settings';
  if (key.startsWith('financial_tax.') || key === 'financial_category_uuid') return 'financialTax';
  if (key.startsWith('cfops.') || key.startsWith('special_cfops')) return 'cfop';
  if (key.startsWith('pis_cofins')) return 'pisCofins';
  if (key.startsWith('message_lines')) return 'messages';
  if (/^taxation\.\w+\.default\.(pis|cofins)_cst$/.test(key)) return 'pisCofins';
  if (key.startsWith('taxation')) return 'taxation';
  return null;
}

export const defaultTaxErrorKey = (regime: TaxRegime, field: string) => `taxation.${regime}.default.${field}`;

export interface OperationRecordTexts {
  required: string;
  cfopFormat: string;
  cfopDirection: string;
  cfopExportRange: string;
  cfopExportImport: string;
  specialDuplicated: string;
  specialRowEmpty: string;
  specialExportEntry: string;
  rate: string;
  duplicatedTaxation: string;
  messageRequired: string;
  duplicatedMessage: string;
  debitNoteRequired: string;
  creditNoteRequired: string;
  freightCstRequired: string;
  duplicatedSpecialCst: string;
}

/** Erros por campo visível (chaves de `operationErrorTab`); vazio = pode gravar. */
export function operationRecordErrors(
  record: OperationRecordFields,
  direction: OperationDirection | null,
  finality: string | null,
  texts: OperationRecordTexts
): Record<string, string> {
  const errors: Record<string, string> = {};
  const add = (key: string, message: string) => {
    if (!errors[key]) errors[key] = message;
  };

  if (!record.document_situation_code) add('document_situation_code', texts.required);
  if (finality === DEBIT_NOTE_PURPOSE && !record.financial_tax.debit_note_type) add('financial_tax.debit_note_type', texts.debitNoteRequired);
  if (finality === CREDIT_NOTE_PURPOSE && !record.financial_tax.credit_note_type) add('financial_tax.credit_note_type', texts.creditNoteRequired);

  for (const field of MAIN_CFOP_FIELDS) {
    const code = record.cfops[field];
    const key = `cfops.${field}`;
    if (!filled(code)) {
      if (field === 'inside' || field === 'outside') add(key, texts.required);
      continue;
    }
    if (!CFOP.test(digits(code))) add(key, texts.cfopFormat);
    else if (direction) {
      const facts = cfopFacts(String(code));
      if (facts?.direction !== direction || facts.scope !== mainFieldScope(field)) add(key, texts.cfopDirection);
    }
  }

  const kinds = new Set<SpecialCfopKind>();
  for (const row of record.special_cfops) {
    const base = `special_cfops.${row.kind}`;
    if (kinds.has(row.kind)) add(base, texts.specialDuplicated);
    kinds.add(row.kind);
    if (row.kind === 'export' && direction === 'entrada') add(base, texts.specialExportEntry);
    if (!SPECIAL_CFOP_SLOTS.some((slot) => filled(row[slot]))) add(base, texts.specialRowEmpty);
    for (const slot of SPECIAL_CFOP_SLOTS) {
      const code = digits(row[slot]);
      if (!code) continue;
      const key = `${base}.${slot}`;
      if (!CFOP.test(code)) add(key, texts.cfopFormat);
      else if (row.kind === 'export') {
        if (code.startsWith('3')) add(key, texts.cfopExportImport);
        else if (!code.startsWith('7')) add(key, texts.cfopExportRange);
      } else if (direction) {
        const facts = cfopFacts(code);
        const scope = slot.startsWith('inside') ? 'dentro' : 'fora';
        if (facts?.direction !== direction || facts.scope !== scope) add(key, texts.cfopDirection);
      }
    }
  }

  const cstKinds = new Set<SpecialCstKind>();
  for (const row of record.pis_cofins.special_csts) {
    const base = `pis_cofins.special_csts.${row.kind}`;
    if (cstKinds.has(row.kind)) add(base, texts.duplicatedSpecialCst);
    cstKinds.add(row.kind);
    if (row.kind === 'simples_nacional') continue;
    if (!filled(row.pis_cst)) add(`${base}.pis_cst`, texts.freightCstRequired);
    if (!filled(row.cofins_cst)) add(`${base}.cofins_cst`, texts.freightCstRequired);
  }

  const seen = new Set<string>();
  record.taxation.forEach((row, index) => {
    const base = row.uf === null ? `taxation.${row.regime}.default` : `taxation.${index}`;
    if (row.uf !== null && !filled(row.uf)) add(`${base}.uf`, texts.required);
    const id = `${row.regime}|${row.uf ?? ''}`;
    if ((row.uf === null || filled(row.uf)) && seen.has(id)) add(`${base}.uf`, texts.duplicatedTaxation);
    seen.add(id);
    const rate = row.values.icms_rate;
    if (row.regime === 'normal' && filled(rate)) {
      const value = Number(rate);
      if (!Number.isFinite(value) || value < 0 || value > 100) add(`${base}.icms_rate`, texts.rate);
    }
  });

  record.message_lines.forEach((line, index) => {
    if (!filled(line.message_uuid)) add(`message_lines.${index}.message_uuid`, texts.messageRequired);
  });
  for (const index of duplicateLineIndexes(record.message_lines)) add(`message_lines.${index}.uf`, texts.duplicatedMessage);

  return errors;
}
