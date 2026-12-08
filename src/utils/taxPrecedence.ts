// src/utils/taxPrecedence.ts
// -----------------------------------------------------------------------------
// Regras PURAS da ordem da tributação (ESP-08, regras 3 a 5 e aceites 4 e 5; ESP-10, regras 2 e 5; D-02
// alternativa a, Q-01; D-03 alternativa A). Onda F5 da fila fiscal (03/12/2026). Portável.
//
// Ordem única, campo a campo, do mais específico ao mais geral (decisão do dono, 07/12/2026; substitui a ordem de
// 04/12/2026, em que a exceção fiscal não mudava a nota):
//   1. a exceção fiscal em vigor que cobre o item → "Da exceção" (com o nome dela);
//   2. a regra da Operação para a UF do emissor → "Da Operação · UF";
//   3. o produto no emissor → "Do produto";
//   4. o grupo do produto → "Do grupo".
// Mais de uma exceção pode cobrir o mesmo item quando mexem em campos diferentes (o conflito só existe quando os
// campos se sobrepõem; `taxExceptionScope.ts`): cada campo fica com a exceção que o preenche.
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

export type TaxOrigin = 'exception' | 'operation' | 'product' | 'group';

export interface ResolvedTaxField {
  field: TaxField;
  value: TaxValue;
  origin: TaxOrigin;
  /** UF da regra da Operação (origem `operation`). */
  uf: string | null;
  /** A exceção que deu o valor (origem `exception`): nome para a dica da etiqueta e o caminho até ela. */
  exception?: { uuid: string; name: string } | null;
}

/** A exceção fiscal em vigor que cobre o item (quem chama filtra por data e escopo: `exceptionsFor`). */
export interface TaxExceptionValues {
  uuid: string;
  name: string;
  values: TaxValues;
}

export interface TaxResolutionInput {
  regime: TaxRegime;
  /** UF do emissor da nota. */
  issuer_uf: string | null;
  rules: OperationUfRule[];
  /** O que o produto guarda (a exceção dele ao grupo, ou tudo, quando o grupo não é informado). */
  product: TaxValues | null;
  /** A tributação padrão do grupo do produto (D-51); sem ela, o produto responde sozinho. */
  group?: TaxValues | null;
  /** As exceções em vigor que cobrem o item, na ordem em que valem (sem campos sobrepostos entre elas). */
  exceptions?: readonly TaxExceptionValues[];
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
  const group = input.group ?? {};
  const exceptions = input.exceptions ?? [];
  return taxFieldsFor(input.regime).map((field): ResolvedTaxField => {
    const exception = exceptions.find((candidate) => filled(candidate.values[field]));
    if (exception) {
      return {
        field,
        value: exception.values[field] as TaxValue,
        origin: 'exception',
        uf: null,
        exception: { uuid: exception.uuid, name: exception.name },
      };
    }
    const fromRule = rule?.values[field];
    if (rule && filled(fromRule)) {
      return { field, value: fromRule as TaxValue, origin: 'operation', uf: rule.uf };
    }
    if (!filled(product[field]) && filled(group[field])) {
      return { field, value: group[field] as TaxValue, origin: 'group', uf: null };
    }
    return { field, value: product[field] ?? null, origin: 'product', uf: null };
  });
}

/** Os campos de tributação que as duas listas de valores preenchem (base do conflito entre exceções). */
export function overlappingTaxFields(a: TaxValues | null | undefined, b: TaxValues | null | undefined): TaxField[] {
  return TAX_FIELDS.filter((field) => filled((a ?? {})[field]) && filled((b ?? {})[field]));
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
