// src/utils/taxPrecedence.ts
// -----------------------------------------------------------------------------
// Regras PURAS da ordem da tributação (ESP-08, regras 3 a 5 e aceites 4 e 5; ESP-10, regras 2 e 5; D-02
// alternativa a, Q-01; D-03 alternativa A). Onda F5 da fila fiscal (03/12/2026). Portável.
//
// Ordem única, campo a campo (premissa PF5-1):
//   1. a exceção fiscal ativa que vale para o item (Regras Fiscais), nos campos que ela define → "Da exceção";
//   2. a regra da Operação para a UF do emissor → "Da Operação · UF";
//   3. o produto → "Do produto".
// O CFOP não entra aqui: vem sempre da Operação (`cfopScenario`). Uma Operação serve aos emissores de várias UFs
// (uma regra por UF; aceite 4); a UF sem regra usa o produto (aceite 5).
// -----------------------------------------------------------------------------

import type { TaxRegime } from './fiscalCodeRules';

/** Os campos de tributação da Operação, da exceção e do produto. */
export type TaxField = 'icms_cst' | 'icms_csosn' | 'icms_rate' | 'pis_cst' | 'cofins_cst' | 'ipi_cst';

export type TaxValue = string | number | null;

export type TaxValues = Partial<Record<TaxField, TaxValue>>;

export const TAX_FIELDS: readonly TaxField[] = ['icms_cst', 'icms_csosn', 'icms_rate', 'pis_cst', 'cofins_cst', 'ipi_cst'];

/** CST do ICMS que pedem alíquota (tributada integralmente e com redução de base). */
const ICMS_TAXED = ['00', '20'];

/** Os campos que valem para o regime: CST do ICMS e alíquota no normal; CSOSN no Simples. */
export function taxFieldsFor(regime: TaxRegime): TaxField[] {
  return regime === 'normal'
    ? ['icms_cst', 'icms_rate', 'pis_cst', 'cofins_cst', 'ipi_cst']
    : ['icms_csosn', 'pis_cst', 'cofins_cst', 'ipi_cst'];
}

/** Os campos obrigatórios de uma tributação completa no regime (o IPI é opcional; a alíquota só quando tributa). */
export function requiredTaxFields(regime: TaxRegime, values: TaxValues): TaxField[] {
  if (regime === 'simples') return ['icms_csosn', 'pis_cst', 'cofins_cst'];
  const cst = values.icms_cst ? String(values.icms_cst) : null;
  return ['icms_cst', ...(cst && ICMS_TAXED.includes(cst) ? (['icms_rate'] as TaxField[]) : []), 'pis_cst', 'cofins_cst'];
}

const filled = (value: TaxValue | undefined) => value !== null && value !== undefined && String(value).trim() !== '';

/** Os campos obrigatórios que faltam (vazio = completa). */
export function missingTaxFields(regime: TaxRegime, values: TaxValues | null | undefined): TaxField[] {
  const current = values ?? {};
  return requiredTaxFields(regime, current).filter((field) => !filled(current[field]));
}

/** A tributação está completa para o regime? */
export function isTaxationComplete(regime: TaxRegime, values: TaxValues | null | undefined): boolean {
  return missingTaxFields(regime, values).length === 0;
}

/** Só os campos do regime (o resto some da gravação e da comparação). */
export function pickRegimeFields(regime: TaxRegime, values: TaxValues | null | undefined): TaxValues {
  const current = values ?? {};
  return Object.fromEntries(taxFieldsFor(regime).map((field) => [field, current[field] ?? null])) as TaxValues;
}

/** Regra da Operação para uma UF de emissão. */
export interface OperationUfRule {
  uf: string;
  /** Regime dos emissores da UF (decide CST × CSOSN). */
  regime: TaxRegime;
  values: TaxValues;
}

/** Exceção que vale para o item (só os campos que ela define entram). */
export interface ApplicableException {
  uuid: string;
  name: string;
  values: TaxValues;
}

export type TaxOrigin = 'exception' | 'operation' | 'product';

export interface ResolvedTaxField {
  field: TaxField;
  value: TaxValue;
  origin: TaxOrigin;
  /** UF da regra da Operação (origem `operation`). */
  uf: string | null;
  /** Nome da exceção (origem `exception`). */
  exception_name: string | null;
}

export interface TaxResolutionInput {
  regime: TaxRegime;
  /** UF do emissor da nota. */
  issuer_uf: string | null;
  rules: OperationUfRule[];
  product: TaxValues | null;
  exception?: ApplicableException | null;
}

/** A regra da Operação para a UF do emissor (`null` quando a UF não tem regra). */
export function ruleForUf(rules: OperationUfRule[], uf: string | null): OperationUfRule | null {
  if (!uf) return null;
  return rules.find((rule) => rule.uf === uf.toUpperCase()) ?? null;
}

/**
 * Tributação do item, campo a campo, com a origem de cada valor (C-01). Só os campos do regime do emissor.
 */
export function resolveTaxation(input: TaxResolutionInput): ResolvedTaxField[] {
  const rule = ruleForUf(input.rules, input.issuer_uf);
  const product = input.product ?? {};
  return taxFieldsFor(input.regime).map((field) => {
    const fromException = input.exception?.values[field];
    if (filled(fromException)) {
      return { field, value: fromException as TaxValue, origin: 'exception', uf: null, exception_name: input.exception?.name ?? null };
    }
    const fromRule = rule?.values[field];
    if (rule && filled(fromRule)) {
      return { field, value: fromRule as TaxValue, origin: 'operation', uf: rule.uf, exception_name: null };
    }
    return { field, value: product[field] ?? null, origin: 'product', uf: null, exception_name: null };
  });
}

/**
 * Origem de um valor da regra por UF dentro da própria Operação (C-01): igual ao padrão do regime do modelo =
 * "Padrão do pacote"; diferente = "Alterado por você".
 */
export function ruleValueOrigin(value: TaxValue | undefined, packageDefault: TaxValue | undefined): 'package' | 'changed' {
  const norm = (v: TaxValue | undefined) => (filled(v) ? String(v) : '');
  return norm(value) === norm(packageDefault) ? 'package' : 'changed';
}

/** A regra por UF nasce do padrão do regime do modelo (premissa PF5-2): só os campos do regime. */
export function ruleFromPackage(uf: string, regime: TaxRegime, packageDefaults: Partial<Record<TaxRegime, TaxValues | null>>): OperationUfRule {
  return { uf: uf.toUpperCase(), regime, values: pickRegimeFields(regime, packageDefaults[regime] ?? {}) };
}

/** Os campos em que a regra difere do padrão do pacote (para "Restaurar padrão" e "Comparar com o modelo"). */
export function changedTaxFields(rule: OperationUfRule, packageDefaults: Partial<Record<TaxRegime, TaxValues | null>>): TaxField[] {
  const base = packageDefaults[rule.regime] ?? {};
  return taxFieldsFor(rule.regime).filter((field) => ruleValueOrigin(rule.values[field], base[field]) === 'changed');
}
