// src/utils/productFiscalCompleteness.ts
// -----------------------------------------------------------------------------
// Regras PURAS da etapa fiscal do produto (ESP-11, T-09; onda F4 da fila fiscal, 03/12/2026). Portável: não
// depende de tela nem de mock. Usada pela etapa Fiscal do produto, pela lista ("incompletos para nota") e pelo
// simulador (`mocks/dev-api/handlers/productFiscalDemo.ts`), que recusa o mesmo que a tela, com a mesma frase
// (critério geral 11).
//
// ESP-11:
//   - regra 1: com "Este produto sai com nota fiscal?" = Sim, tipo de produto, NCM, origem e unidade tributável
//     passam a ser obrigatórios; com "Não", a etapa não é exigida (`requiredFields`);
//   - regra 2: mudar de Sim para Não nunca apaga sozinho — `stopFiscalUse` mantém os dados; apagar é
//     `clearClassification`, com confirmação reforçada na tela (C-05);
//   - regra 4 (e ESP-02, regra 4): todo código vem da lista; "0" ou vazio não valem como provisório
//     (`productFiscalProblems` usa `checkFiscalCode`);
//   - regra 5: "Pronto para nota" ou "Faltam N informações", com o que falta (`productFiscalCompleteness`);
//     código que saiu de vigência vira pendência (ESP-02, regra 6);
//   - regra 7: aplicar modelo e copiar de outro produto mostram a prévia antes e depois (`classificationChanges`);
//   - regra 9: código ANP obrigatório para combustível (`isFuelNcm`; critério de demonstração, premissa PF4-2).
// Decisão do dono (04/12/2026): o tipo de produto fiscal vem do Grupo de produto; o produto só guarda o próprio
// quando é diferente do grupo (`product_type` guardado = exceção, `null` = segue o grupo). As regras olham o tipo
// que vale (`withGroupType`); `ownProductType` diz o que o produto guarda. Desde 07/12/2026 (D-51) o grupo também
// dá a tributação padrão: `withGroupDefaults` (o que vale) e `ownFiscalValues` (o que o produto guarda).
// Premissas da onda (PF4-x) em `docs/ux/funcionalidades/produtos.md`.
// -----------------------------------------------------------------------------

import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';

import { type ChangeValue, diffFields, type FieldChange } from './changeLogRules';
import {
  checkFiscalCode,
  type FiscalCodeContext,
  type FiscalCodeEntry,
  type FiscalCodeKind,
  type FiscalCodeProblem,
  todayYmd,
} from './fiscalCodeRules';

/** Tipos de produto fiscal: lista fixa da plataforma, sem "Outros" (ESP-11, regra 3; ESP-03). */
export const PRODUCT_FISCAL_TYPES: readonly FiscalProductType[] = [
  'insumo',
  'producao_propria',
  'uso_consumo',
  'imobilizado',
  'servico',
];

/** A classificação fiscal do produto (o que a etapa Fiscal grava). */
export interface ProductFiscalClassification {
  /** "Este produto sai com nota fiscal (venda, remessa, devolução)?" */
  issues_invoice: boolean;
  /**
   * Tipo de produto fiscal. No que o produto guarda, é a exceção ao tipo do grupo (`null` = segue o grupo; decisão
   * do dono de 04/12/2026); nas regras e nas saídas para as outras telas, é o tipo que vale (`withGroupType`).
   */
  product_type: FiscalProductType | null;
  ncm: string | null;
  cest: string | null;
  origin: string | null;
  tax_unit: string | null;
  benefit_code: string | null;
  anp_code: string | null;
  /** Tributação do produto: vale quando a Operação não tem regra para a UF do emissor (D-02, alternativa a). */
  icms_cst: string | null;
  icms_csosn: string | null;
  icms_rate: number | null;
  pis_cst: string | null;
  cofins_cst: string | null;
  ipi_cst: string | null;
  /** Reforma tributária (Q-07): recolhida, "Ainda não obrigatório para você". */
  reform_cst: string | null;
  reform_class: string | null;
}

export type ProductFiscalField = Exclude<keyof ProductFiscalClassification, 'issues_invoice'>;

/** Ordem dos campos na tela, na lista do que falta e no histórico. */
export const PRODUCT_FISCAL_FIELDS: readonly ProductFiscalField[] = [
  'product_type',
  'ncm',
  'cest',
  'origin',
  'tax_unit',
  'benefit_code',
  'anp_code',
  'icms_cst',
  'icms_csosn',
  'icms_rate',
  'pis_cst',
  'cofins_cst',
  'ipi_cst',
  'reform_cst',
  'reform_class',
];

/** Campos de tributação do produto (seção avançada) e da reforma (seção recolhida). */
export const TAXATION_FIELDS: readonly ProductFiscalField[] = ['icms_cst', 'icms_csosn', 'icms_rate', 'pis_cst', 'cofins_cst', 'ipi_cst'];
export const REFORM_FIELDS: readonly ProductFiscalField[] = ['reform_cst', 'reform_class'];

/** De que lista oficial vem cada campo de código (C-02; ESP-02, regra 1: fonte única). */
export const PRODUCT_FISCAL_CODE_KINDS: Partial<Record<ProductFiscalField, FiscalCodeKind>> = {
  ncm: 'ncm',
  cest: 'cest',
  origin: 'origem',
  tax_unit: 'unidade_tributavel',
  benefit_code: 'beneficio',
  anp_code: 'anp',
  icms_cst: 'cst_icms',
  icms_csosn: 'csosn',
  pis_cst: 'cst_pis_cofins',
  cofins_cst: 'cst_pis_cofins',
  ipi_cst: 'cst_ipi',
  reform_cst: 'cst_ibs_cbs',
  reform_class: 'cclass_trib',
};

/**
 * Contexto de cada código (ESP-02, regra 3): a tributação do produto é a da SAÍDA (venda, remessa, devolução);
 * a situação do ICMS depende do regime do emissor — CST no regime normal, CSOSN no Simples Nacional.
 */
export const PRODUCT_FISCAL_CODE_CONTEXT: Partial<Record<ProductFiscalField, FiscalCodeContext>> = {
  icms_cst: { regime: 'normal' },
  icms_csosn: { regime: 'simples' },
  pis_cst: { direction: 'saida' },
  cofins_cst: { direction: 'saida' },
  ipi_cst: { direction: 'saida' },
};

export const EMPTY_PRODUCT_FISCAL: ProductFiscalClassification = {
  issues_invoice: false,
  product_type: null,
  ncm: null,
  cest: null,
  origin: null,
  tax_unit: null,
  benefit_code: null,
  anp_code: null,
  icms_cst: null,
  icms_csosn: null,
  icms_rate: null,
  pis_cst: null,
  cofins_cst: null,
  ipi_cst: null,
  reform_cst: null,
  reform_class: null,
};

/**
 * Combustível (ESP-11, regra 9): NCM dos óleos de petróleo (27.10: diesel, gasolina, lubrificantes) e do álcool
 * etílico (22.07). Critério de DEMONSTRAÇÃO até o especialista confirmar (premissa PF4-2).
 */
export const FUEL_NCM_PREFIXES: readonly string[] = ['2710', '2207'];

export function isFuelNcm(ncm: string | null | undefined): boolean {
  const digits = (ncm ?? '').replace(/\D/g, '');
  return FUEL_NCM_PREFIXES.some((prefix) => digits.startsWith(prefix));
}

const filled = (value: string | number | null | undefined) =>
  value !== null && value !== undefined && String(value).trim() !== '';

/**
 * O campo vale para este produto? Serviço não tem NCM, CEST, origem, código ANP nem IPI (premissa PF4-3); o
 * código ANP só vale para combustível. Campo que não vale fica fora da tela e da completude.
 */
export function fieldApplies(field: ProductFiscalField, fiscal: Pick<ProductFiscalClassification, 'product_type' | 'ncm'>): boolean {
  const service = fiscal.product_type === 'servico';
  if (service && (field === 'ncm' || field === 'cest' || field === 'origin' || field === 'anp_code' || field === 'ipi_cst')) {
    return false;
  }
  if (field === 'anp_code') return isFuelNcm(fiscal.ncm);
  return true;
}

/**
 * O tipo que vale para o produto: o próprio (exceção) ou, sem ele, o do grupo (decisão do dono de 04/12/2026).
 * As regras de completude, de campos e de Operações recebem a classificação já com o tipo que vale.
 */
export function withGroupType(
  fiscal: ProductFiscalClassification,
  groupType: FiscalProductType | null | undefined
): ProductFiscalClassification {
  return fiscal.product_type ? fiscal : { ...fiscal, product_type: groupType ?? null };
}

/**
 * Tributação padrão do grupo (decisão do dono D-51, 07/12/2026): o Grupo de produto tem, além do tipo, um modelo de
 * tributação (origem, unidade tributável e as situações e a alíquota de ICMS, PIS, COFINS e IPI). O produto herda e
 * só guarda a exceção (campo vazio = segue o grupo). NCM, CEST, ANP, benefício e GTIN são sempre do produto.
 */
export const GROUP_TAXATION_FIELDS = [
  'origin',
  'tax_unit',
  'icms_cst',
  'icms_csosn',
  'icms_rate',
  'pis_cst',
  'cofins_cst',
  'ipi_cst',
] as const satisfies readonly ProductFiscalField[];

export type GroupTaxationField = (typeof GROUP_TAXATION_FIELDS)[number];
export type GroupTaxation = Partial<Pick<ProductFiscalClassification, GroupTaxationField>>;

/** O que o grupo dá ao produto: o tipo e a tributação padrão. */
export interface GroupFiscalDefaults {
  product_type: FiscalProductType | null;
  taxation: GroupTaxation | null;
}

export const isGroupTaxationField = (field: string): field is GroupTaxationField =>
  (GROUP_TAXATION_FIELDS as readonly string[]).includes(field);

/** A classificação que vale: o tipo e cada campo da tributação são os do produto ou, vazios, os do grupo. */
export function withGroupDefaults(
  fiscal: ProductFiscalClassification,
  group: GroupFiscalDefaults | null | undefined
): ProductFiscalClassification {
  const typed = withGroupType(fiscal, group?.product_type);
  const taxation = group?.taxation;
  if (!taxation) return typed;
  const next: ProductFiscalClassification = { ...typed };
  for (const field of GROUP_TAXATION_FIELDS) {
    const groupValue = taxation[field];
    if (!filled(next[field]) && filled(groupValue)) (next as unknown as Record<string, unknown>)[field] = groupValue;
  }
  return next;
}

/** O campo vem do grupo? (o produto não guarda valor e o grupo define). */
export function valueFromGroup(
  field: ProductFiscalField,
  own: ProductFiscalClassification,
  group: GroupFiscalDefaults | null | undefined
): boolean {
  if (field === 'product_type') return !own.product_type && !!group?.product_type;
  if (!isGroupTaxationField(field)) return false;
  return !filled(own[field]) && filled(group?.taxation?.[field]);
}

/**
 * O que o produto guarda: o tipo e cada campo da tributação só quando são diferentes do grupo (igual ao do grupo
 * volta a seguir o grupo, como o tipo desde 04/12/2026, premissa PG-3).
 */
export function ownFiscalValues(
  chosen: ProductFiscalClassification,
  group: GroupFiscalDefaults | null | undefined
): ProductFiscalClassification {
  const next: ProductFiscalClassification = { ...chosen, product_type: ownProductType(chosen.product_type, group?.product_type) };
  const taxation = group?.taxation;
  if (!taxation) return next;
  for (const field of GROUP_TAXATION_FIELDS) {
    const groupValue = taxation[field];
    if (filled(groupValue) && filled(next[field]) && String(next[field]) === String(groupValue)) {
      (next as unknown as Record<string, unknown>)[field] = null;
    }
  }
  return next;
}

/** Os campos da tributação padrão que mudaram entre duas versões do modelo do grupo. */
export function groupTaxationChanges(before: GroupTaxation | null | undefined, after: GroupTaxation | null | undefined): GroupTaxationField[] {
  const norm = (value: unknown) => (filled(value as string | number | null | undefined) ? String(value) : '');
  return GROUP_TAXATION_FIELDS.filter((field) => norm(before?.[field]) !== norm(after?.[field]));
}

/** O que o produto guarda: o tipo escolhido só quando é diferente do grupo; igual ao do grupo, volta a seguir o grupo. */
export function ownProductType(
  chosen: FiscalProductType | null | undefined,
  groupType: FiscalProductType | null | undefined
): FiscalProductType | null {
  if (!chosen) return null;
  return groupType && chosen === groupType ? null : chosen;
}

/** Obrigatórios (ESP-11, regras 1 e 9): só com "sai com nota" = Sim. */
export function requiredFields(fiscal: ProductFiscalClassification): ProductFiscalField[] {
  if (!fiscal.issues_invoice) return [];
  const base: ProductFiscalField[] = ['product_type', 'ncm', 'origin', 'tax_unit', 'anp_code'];
  return base.filter((field) => fieldApplies(field, fiscal));
}

export type ProductFiscalProblem = 'required' | 'type' | 'rate' | FiscalCodeProblem;

export type ProductFiscalProblems = Partial<Record<ProductFiscalField, ProductFiscalProblem>>;

/**
 * Conferência da classificação (tela e simulador). Tipo de produto sempre da lista fixa; com "sai com nota" =
 * Sim, os obrigatórios preenchidos e todo código preenchido da lista, em vigência e do contexto. Com "Não", os
 * dados guardados não são conferidos (ficam fora de uso; ESP-11, regra 2). Objeto vazio = pode gravar.
 */
export function productFiscalProblems(
  fiscal: ProductFiscalClassification,
  entries: FiscalCodeEntry[],
  on: string = todayYmd()
): ProductFiscalProblems {
  const problems: ProductFiscalProblems = {};
  if (fiscal.product_type && !PRODUCT_FISCAL_TYPES.includes(fiscal.product_type)) problems.product_type = 'type';
  if (!fiscal.issues_invoice) return problems;

  requiredFields(fiscal).forEach((field) => {
    if (!filled(fiscal[field])) problems[field] = 'required';
  });

  PRODUCT_FISCAL_FIELDS.forEach((field) => {
    const kind = PRODUCT_FISCAL_CODE_KINDS[field];
    const value = fiscal[field];
    if (!kind || problems[field] || !filled(value) || !fieldApplies(field, fiscal)) return;
    const problem = checkFiscalCode(entries, kind, String(value), { ...PRODUCT_FISCAL_CODE_CONTEXT[field], on });
    if (problem) problems[field] = problem;
  });

  if (fiscal.icms_rate !== null && fiscal.icms_rate !== undefined) {
    const rate = Number(fiscal.icms_rate);
    if (Number.isNaN(rate) || rate < 0 || rate > 100) problems.icms_rate = 'rate';
  }
  return problems;
}

export const hasProductFiscalProblems = (problems: ProductFiscalProblems) => Object.keys(problems).length > 0;

export type ProductFiscalStatus = 'not_applicable' | 'ready' | 'incomplete';

/**
 * C-10 (ESP-11, regra 5): "Não sai com nota", "Pronto para nota" ou o que falta, na ordem da tela. Conta como
 * faltando o obrigatório vazio e o código que não vale mais (fora de vigência ou fora da lista).
 */
export function productFiscalCompleteness(
  fiscal: ProductFiscalClassification,
  entries: FiscalCodeEntry[],
  on: string = todayYmd()
): { status: ProductFiscalStatus; missing: ProductFiscalField[] } {
  if (!fiscal.issues_invoice) return { status: 'not_applicable', missing: [] };
  const problems = productFiscalProblems(fiscal, entries, on);
  const missing = PRODUCT_FISCAL_FIELDS.filter((field) => problems[field]);
  return { status: missing.length ? 'incomplete' : 'ready', missing };
}

/** Textos das recusas (do i18n da tela; o simulador usa os de PT-BR). */
export interface ProductFiscalProblemTexts {
  /** Frase por campo obrigatório (ex.: "Informe o NCM."). */
  required: Partial<Record<ProductFiscalField, string>>;
  type: string;
  rate: string;
  /** As mesmas do seletor C-02; `{date}` = último dia de vigência. */
  codes: Record<FiscalCodeProblem, string>;
}

/** A frase de um problema (mesma na tela e no simulador). */
export function productFiscalProblemMessage(
  field: ProductFiscalField,
  problem: ProductFiscalProblem,
  texts: ProductFiscalProblemTexts,
  entries: FiscalCodeEntry[] = [],
  value?: string | number | null
): string {
  if (problem === 'required') return texts.required[field] ?? texts.codes.unknown;
  if (problem === 'type') return texts.type;
  if (problem === 'rate') return texts.rate;
  const kind = PRODUCT_FISCAL_CODE_KINDS[field];
  const entry = kind && value ? entries.find((e) => e.kind === kind && e.code === String(value).trim()) : undefined;
  const until = entry?.valid_until ? entry.valid_until.split('-').reverse().join('/') : '';
  return texts.codes[problem].replace('{date}', until);
}

/** Todas as frases, por campo (a tela mostra cada uma no campo dela). */
export function productFiscalProblemMessages(
  fiscal: ProductFiscalClassification,
  problems: ProductFiscalProblems,
  texts: ProductFiscalProblemTexts,
  entries: FiscalCodeEntry[] = []
): Partial<Record<ProductFiscalField, string>> {
  const out: Partial<Record<ProductFiscalField, string>> = {};
  PRODUCT_FISCAL_FIELDS.forEach((field) => {
    const problem = problems[field];
    if (problem) out[field] = productFiscalProblemMessage(field, problem, texts, entries, fiscal[field]);
  });
  return out;
}

/** A primeira recusa, em frase (a do simulador, na ordem da tela); `null` = pode gravar. */
export function firstProductFiscalMessage(
  fiscal: ProductFiscalClassification,
  entries: FiscalCodeEntry[],
  texts: ProductFiscalProblemTexts,
  on: string = todayYmd()
): string | null {
  const problems = productFiscalProblems(fiscal, entries, on);
  const field = PRODUCT_FISCAL_FIELDS.find((f) => problems[f]);
  return field ? productFiscalProblemMessage(field, problems[field]!, texts, entries, fiscal[field]) : null;
}

/** Quantas informações da classificação estão preenchidas (a confirmação de "Não" diz o que deixa de ser usado). */
export function filledClassificationFields(fiscal: ProductFiscalClassification): ProductFiscalField[] {
  return PRODUCT_FISCAL_FIELDS.filter((field) => filled(fiscal[field]));
}

/** "Desativar o uso fiscal e manter os dados" (ESP-11, regra 2: o padrão). */
export function stopFiscalUse(fiscal: ProductFiscalClassification): ProductFiscalClassification {
  return { ...fiscal, issues_invoice: false };
}

/** "Apagar a classificação" (confirmação reforçada na tela; ESP-01, regra 4). */
export function clearClassification(): ProductFiscalClassification {
  return { ...EMPTY_PRODUCT_FISCAL };
}

/** Um modelo de tributação: só os campos que ele define. */
export type ProductFiscalTemplateValues = Partial<Omit<ProductFiscalClassification, 'issues_invoice'>>;

/** Aplicar modelo (ESP-11, regra 7): o que o modelo define substitui; o resto fica. O produto passa a sair com nota. */
export function applyFiscalTemplate(
  fiscal: ProductFiscalClassification,
  template: ProductFiscalTemplateValues
): ProductFiscalClassification {
  const next: ProductFiscalClassification = { ...fiscal, issues_invoice: true };
  PRODUCT_FISCAL_FIELDS.forEach((field) => {
    const value = template[field];
    if (value !== undefined && value !== null) (next as unknown as Record<string, unknown>)[field] = value;
  });
  return next;
}

/**
 * Copiar a classificação de outro produto (ESP-11, regra 7): tudo, inclusive "sai com nota". Com o produto de
 * destino (`current`), o tipo de produto fica o dele: o tipo vem do grupo de cada produto (decisão do dono de
 * 04/12/2026).
 */
export function copyFiscalClassification(
  source: ProductFiscalClassification,
  current?: ProductFiscalClassification
): ProductFiscalClassification {
  return current ? { ...source, product_type: current.product_type } : { ...source };
}

/** Os valores para o histórico e a prévia (chave do campo → valor). */
export function classificationValues(fiscal: ProductFiscalClassification): Record<string, ChangeValue> {
  const values: Record<string, ChangeValue> = { issues_invoice: fiscal.issues_invoice };
  PRODUCT_FISCAL_FIELDS.forEach((field) => {
    values[field] = fiscal[field] as ChangeValue;
  });
  return values;
}

/** Ordem do histórico e da prévia: a pergunta primeiro, depois os campos na ordem da tela. */
export const CLASSIFICATION_CHANGE_FIELDS: readonly string[] = ['issues_invoice', ...PRODUCT_FISCAL_FIELDS];

/** Prévia "antes e depois" (aplicar modelo, copiar, salvar): só o que muda. */
export function classificationChanges(before: ProductFiscalClassification, after: ProductFiscalClassification): FieldChange[] {
  return diffFields(classificationValues(before), classificationValues(after), [...CLASSIFICATION_CHANGE_FIELDS]);
}
