// src/utils/fiscalValueOverride.ts
// -----------------------------------------------------------------------------
// Regra PURA da ALTERAÇÃO DE VALOR FISCAL NO ITEM da NF-e (ESP-15, regras 4 e 6 e aceite 9; onda F6 da fila
// fiscal, 03/12/2026). Portável. A tela e o simulador (`mocks/dev-api/handlers/nfeDemo.ts`) usam a mesma regra:
//   - alterar um valor fiscal do item (CFOP ou tributação) exige PERMISSÃO e MOTIVO; sem permissão, é impedido;
//   - o valor alterado ganha a etiqueta "Alterado" (C-01), com quem alterou e quando, e fica no histórico da nota;
//   - "Restaurar" volta ao valor que a ordem da tributação dá (Operação, exceção ou produto), sem motivo;
//   - trocar a Operação reaplica a regra e diz quais itens mudaram; valor alterado à mão NÃO é sobrescrito sem
//     confirmação (`operationChangeImpact`).
// 29/12/2026 (front oficial): entram a redução de base, o diferimento, o motivo da desoneração e o FCP do ICMS, cada
// um só nos CST que o aceitam (no CSOSN, só a redução), e o motivo da alteração tem de 15 a 255 caracteres.
// Quem pode alterar é decisão do dono (D-02; premissa PF6-2 em `docs/ux/funcionalidades/nfe-emissao.md`).
// -----------------------------------------------------------------------------

import type { TaxField, TaxValue } from './taxPrecedence';

/** Campos do ICMS que vêm do produto e podem ser ajustados no item (29/12/2026). */
export type IcmsAdjustField =
  | 'icms_reduction'
  | 'icms_deferral'
  | 'icms_exemption_reason'
  | 'fcp_rate';

export const ICMS_ADJUST_FIELDS: readonly IcmsAdjustField[] = [
  'icms_reduction',
  'icms_deferral',
  'icms_exemption_reason',
  'fcp_rate',
];

/** Campos fiscais do item que podem ser alterados na nota. */
export type OverridableField = 'cfop' | TaxField | IcmsAdjustField;

export const OVERRIDE_REASON_MIN = 15;
export const OVERRIDE_REASON_MAX = 255;

/** Percentuais de 0 a 100. */
const RATE_FIELDS: readonly OverridableField[] = [
  'icms_rate',
  'icms_reduction',
  'icms_deferral',
  'fcp_rate',
];

export const isRateField = (field: OverridableField): boolean => RATE_FIELDS.includes(field);

/** CST do ICMS que aceita cada ajuste. A redução de base passa em qualquer CST e no CSOSN. */
const ADJUST_CSTS: Partial<Record<IcmsAdjustField, readonly string[]>> = {
  icms_deferral: ['51'],
  icms_exemption_reason: ['20', '30', '40', '41', '50', '70', '90'],
  fcp_rate: ['00', '10', '20', '51', '70', '90'],
};

/** O CST (ou o CSOSN) do item aceita o ajuste? */
export function icmsAdjustApplies(
  field: IcmsAdjustField,
  icmsCst: TaxValue | undefined,
  csosn?: TaxValue | undefined
): boolean {
  const csts = ADJUST_CSTS[field];
  if (!csts) return true;
  if (filled(csosn) && !filled(icmsCst)) return false;
  return filled(icmsCst) && csts.includes(String(icmsCst).trim());
}

export const OVERRIDABLE_FIELDS: readonly OverridableField[] = [
  'cfop',
  'icms_cst',
  'icms_csosn',
  'icms_rate',
  ...ICMS_ADJUST_FIELDS,
  'pis_cst',
  'cofins_cst',
  'ipi_cst',
];

export interface FiscalValueOverride {
  value: TaxValue;
  reason: string;
  by: { name: string; at: string } | null;
}

export type FiscalOverrides = Partial<Record<OverridableField, FiscalValueOverride>>;

export type FiscalOverrideProblem =
  | 'permission'
  | 'reason'
  | 'reasonMin'
  | 'reasonMax'
  | 'value'
  | 'format'
  | 'exemptionReason'
  | 'unchanged'
  | 'rate';

function filled(value: TaxValue | undefined): boolean {
  return value !== null && value !== undefined && String(value).trim() !== '';
}

const same = (a: TaxValue | undefined, b: TaxValue | undefined) =>
  String(a ?? '').trim() === String(b ?? '').trim();

/** Motivo de 15 a 255 caracteres (a mesma regra da alteração de valor e do "Gerar financeiro"). */
export function overrideReasonProblem(
  reason: string | null | undefined
): 'reason' | 'reasonMin' | 'reasonMax' | null {
  const length = (reason ?? '').trim().length;
  if (length === 0) return 'reason';
  if (length < OVERRIDE_REASON_MIN) return 'reasonMin';
  if (length > OVERRIDE_REASON_MAX) return 'reasonMax';
  return null;
}

/**
 * Pode gravar o valor alterado? Na ordem: permissão, valor preenchido, formato (ou motivo de desoneração da lista do
 * CST), percentual válido, mudança e motivo.
 */
export function fiscalOverrideProblem(input: {
  canChange: boolean;
  field: OverridableField;
  /** Valor que a ordem da tributação dá (o que vale sem a alteração). */
  resolved: TaxValue;
  value: TaxValue;
  reason: string | null | undefined;
  /** Motivos de desoneração que o CST do item aceita. */
  allowedValues?: readonly string[];
}): FiscalOverrideProblem | null {
  if (!input.canChange) return 'permission';
  if (!filled(input.value)) return 'value';
  const value = String(input.value).trim();
  if (input.field === 'icms_exemption_reason') {
    if (input.allowedValues && !input.allowedValues.includes(value)) return 'exemptionReason';
  } else if (isRateField(input.field)) {
    const rate = Number(value.replace(',', '.'));
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) return 'rate';
    if (!/^\d{1,4}([.,]\d{1,4})?$/.test(value)) return 'format';
  } else if (!/^\d{1,4}$/.test(value)) return 'format';
  if (same(input.value, input.resolved)) return 'unchanged';
  return overrideReasonProblem(input.reason);
}

export interface EffectiveFiscalValue {
  field: OverridableField;
  value: TaxValue;
  /** O valor da ordem da tributação (para "Restaurar" e para a dica). */
  resolved: TaxValue;
  changed: boolean;
  override: FiscalValueOverride | null;
}

/** O valor que vai na nota: o alterado, se houver e for diferente; senão, o da ordem da tributação. */
export function effectiveFiscalValue(
  field: OverridableField,
  resolved: TaxValue,
  overrides: FiscalOverrides | null | undefined
): EffectiveFiscalValue {
  const override = overrides?.[field] ?? null;
  if (override && !same(override.value, resolved)) {
    return { field, value: override.value, resolved, changed: true, override };
  }
  return { field, value: resolved, resolved, changed: false, override: null };
}

/** Tira o campo das alterações ("Restaurar"). */
export function restoreFiscalValue(
  overrides: FiscalOverrides | null | undefined,
  field: OverridableField
): FiscalOverrides {
  const next: FiscalOverrides = { ...(overrides ?? {}) };
  delete next[field];
  return next;
}

export interface OperationChangeItem {
  key: string;
  name: string;
  /** Valores (já resolvidos) com a Operação atual e com a nova. */
  before: Partial<Record<OverridableField, TaxValue>>;
  after: Partial<Record<OverridableField, TaxValue>>;
  overrides: FiscalOverrides | null | undefined;
}

export interface OperationChangeImpact {
  /** Itens cujos valores mudam com a nova Operação (sem contar os alterados à mão). */
  changed: { key: string; name: string; fields: OverridableField[] }[];
  /** Itens com valor alterado à mão, que só são substituídos com confirmação. */
  manual: { key: string; name: string; fields: OverridableField[] }[];
}

/** O que muda ao trocar a Operação (ESP-15, regra 4): itens que mudam e valores alterados à mão. */
export function operationChangeImpact(
  items: readonly OperationChangeItem[]
): OperationChangeImpact {
  const changed: OperationChangeImpact['changed'] = [];
  const manual: OperationChangeImpact['manual'] = [];
  for (const item of items) {
    const manualFields = OVERRIDABLE_FIELDS.filter((field) => !!item.overrides?.[field]);
    const changedFields = OVERRIDABLE_FIELDS.filter(
      (field) =>
        !manualFields.includes(field) &&
        (field in item.before || field in item.after) &&
        !same(item.before[field], item.after[field])
    );
    if (changedFields.length > 0)
      changed.push({ key: item.key, name: item.name, fields: changedFields });
    if (manualFields.length > 0)
      manual.push({ key: item.key, name: item.name, fields: manualFields });
  }
  return { changed, manual };
}

/** Depois da confirmação: manter os valores alterados à mão, ou usar os da nova Operação (tira as alterações). */
export function applyOperationChange(
  overrides: FiscalOverrides | null | undefined,
  keepManual: boolean
): FiscalOverrides {
  return keepManual ? { ...(overrides ?? {}) } : {};
}
