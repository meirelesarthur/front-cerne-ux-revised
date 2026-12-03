// src/utils/fiscalValueOverride.ts
// -----------------------------------------------------------------------------
// Regra PURA da ALTERAÇÃO DE VALOR FISCAL NO ITEM da NF-e (ESP-15, regras 4 e 6 e aceite 9; onda F6 da fila
// fiscal, 03/12/2026). Portável. A tela e o simulador (`mocks/dev-api/handlers/nfeDemo.ts`) usam a mesma regra:
//   - alterar um valor fiscal do item (CFOP ou tributação) exige PERMISSÃO e MOTIVO; sem permissão, é impedido;
//   - o valor alterado ganha a etiqueta "Alterado" (C-01), com quem alterou e quando, e fica no histórico da nota;
//   - "Restaurar" volta ao valor que a ordem da tributação dá (Operação, exceção ou produto), sem motivo;
//   - trocar a Operação reaplica a regra e diz quais itens mudaram; valor alterado à mão NÃO é sobrescrito sem
//     confirmação (`operationChangeImpact`).
// Quem pode alterar é decisão do dono (D-02; premissa PF6-2 em `docs/ux/funcionalidades/nfe-emissao.md`).
// -----------------------------------------------------------------------------

import type { TaxField, TaxValue } from './taxPrecedence';

/** Campos fiscais do item que podem ser alterados na nota. */
export type OverridableField = 'cfop' | TaxField;

export const OVERRIDABLE_FIELDS: readonly OverridableField[] = [
  'cfop',
  'icms_cst',
  'icms_csosn',
  'icms_rate',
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

export type FiscalOverrideProblem = 'permission' | 'reason' | 'value' | 'unchanged' | 'rate';

const filled = (value: TaxValue | undefined): boolean =>
  value !== null && value !== undefined && String(value).trim() !== '';

const same = (a: TaxValue | undefined, b: TaxValue | undefined) =>
  String(a ?? '').trim() === String(b ?? '').trim();

/** Pode gravar o valor alterado? Na ordem: permissão, valor preenchido, alíquota válida, mudança e motivo. */
export function fiscalOverrideProblem(input: {
  canChange: boolean;
  field: OverridableField;
  /** Valor que a ordem da tributação dá (o que vale sem a alteração). */
  resolved: TaxValue;
  value: TaxValue;
  reason: string | null | undefined;
}): FiscalOverrideProblem | null {
  if (!input.canChange) return 'permission';
  if (!filled(input.value)) return 'value';
  if (input.field === 'icms_rate') {
    const rate = Number(String(input.value).replace(',', '.'));
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) return 'rate';
  }
  if (same(input.value, input.resolved)) return 'unchanged';
  if (!(input.reason ?? '').trim()) return 'reason';
  return null;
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
