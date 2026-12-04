// src/pages/CadastrosBase/OperacoesFiscais/operationFiscalRules.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; as regras são portáveis, os dados não) — regras puras da Operação
// completa (ESP-08, regras 1, 5, 6, 9, 11 e 12; ESP-13, regras 3 e 4; T-05, T-06):
//   - grupos de intenção da lista (os 9 da T-05, nesta ordem);
//   - modelo, cópia renomeada ou Operação própria (T-05, critério de aceite);
//   - completude (C-10): CFOP dos campos do cenário, finalidade da NF-e e uma regra completa para cada UF dos
//     emissores (premissa PF5-3: indicativa, não bloqueia a gravação; a UF sem regra usa o produto);
//   - frases dos efeitos (ESP-08, regra 6);
//   - prontidão do modelo por regime (ESP-13, regra 4) e cenário que o Cerne não emite (ESP-08, regra 12).
// -----------------------------------------------------------------------------

import { type CfopScenario, type CfopScenarioField, cfopFieldProblem, cfopScenarioFields } from '@/utils/cfopScenario';
import { cfopFacts, type TaxRegime } from '@/utils/fiscalCodeRules';
import { isTaxationComplete, type OperationUfRule, ruleForUf, type TaxValues } from '@/utils/taxPrecedence';

import { movesStockWithThirdParty, type OperationDirection, type OperationTypeRule } from './operationRules';

/** Grupos de intenção da lista (T-05), na ordem da tela. */
export const INTENT_GROUPS = [
  'vender',
  'comprar',
  'remessas',
  'parceria',
  'armazem',
  'ativo',
  'devolucoes',
  'bonificacoes',
  'outras',
] as const;

export type IntentGroup = (typeof INTENT_GROUPS)[number];

export const isIntentGroup = (value: unknown): value is IntentGroup => (INTENT_GROUPS as readonly unknown[]).includes(value);

/** Como a Operação se relaciona com o modelo: igual ao modelo, cópia renomeada ou própria (sem modelo). */
export type OperationOriginKind = 'template' | 'renamed' | 'own';

export function operationOriginKind(name: string, templateName: string | null | undefined): OperationOriginKind {
  if (!templateName) return 'own';
  return name.trim().toLowerCase() === templateName.trim().toLowerCase() ? 'template' : 'renamed';
}

/** O que falta para a Operação ficar pronta (C-10). */
export type OperationMissing = { kind: 'cfop'; field: CfopScenarioField } | { kind: 'finality' } | { kind: 'uf_rule'; uf: string };

export interface IssuerUf {
  uf: string;
  regime: TaxRegime;
}

export interface OperationCompletenessInput {
  direction: OperationDirection;
  cfop: CfopScenario;
  finality: string | null;
  uf_rules: OperationUfRule[];
  /** As UFs (e o regime) dos emissores do cliente. */
  issuer_ufs: IssuerUf[];
}

/** O que falta, na ordem da tela: CFOP, finalidade e tributação por UF. */
export function operationMissing(input: OperationCompletenessInput): OperationMissing[] {
  const missing: OperationMissing[] = [];
  for (const field of cfopScenarioFields(input.direction, input.cfop.export_enabled)) {
    if (cfopFieldProblem(input.cfop[field], field, input.direction)) missing.push({ kind: 'cfop', field });
  }
  if (!input.finality) missing.push({ kind: 'finality' });
  const seen = new Set<string>();
  for (const { uf, regime } of input.issuer_ufs) {
    if (seen.has(uf)) continue;
    seen.add(uf);
    const rule = ruleForUf(input.uf_rules, uf);
    if (!rule || !isTaxationComplete(rule.regime ?? regime, rule.values)) missing.push({ kind: 'uf_rule', uf });
  }
  return missing;
}

/**
 * Chave da frase de cada efeito (ESP-08, regra 6): o que acontece ao emitir ou lançar a nota. Estoque com terceiro
 * (presunção 3, 04/12/2026): a remessa passa a produção para o estoque com terceiro sem baixar o patrimônio
 * (`stockToThirdParty`); o retorno a devolve ao estoque da fazenda (`stockFromThirdParty`).
 */
export type EffectSentence =
  | 'receivable'
  | 'payable'
  | 'noFinancial'
  | 'stockOut'
  | 'stockIn'
  | 'stockToThirdParty'
  | 'stockFromThirdParty'
  | 'noStock';

export function effectSentences(
  direction: OperationDirection,
  effects: Pick<OperationTypeRule, 'generates_financial' | 'moves_stock' | 'stock_with_third_party'>
): EffectSentence[] {
  const financial: EffectSentence = effects.generates_financial ? (direction === 'saida' ? 'receivable' : 'payable') : 'noFinancial';
  const stock: EffectSentence = !effects.moves_stock
    ? 'noStock'
    : movesStockWithThirdParty(effects)
      ? direction === 'saida'
        ? 'stockToThirdParty'
        : 'stockFromThirdParty'
      : direction === 'saida'
        ? 'stockOut'
        : 'stockIn';
  return [financial, stock];
}

/** Situações do ICMS de substituição tributária: o Cerne não emite (ESP-08, "Não entra"). */
export const UNSUPPORTED_ICMS_CST = ['10', '30', '60', '70'];
export const UNSUPPORTED_CSOSN = ['201', '202', '203', '500'];

/** Por que o cenário não é suportado. */
export type UnsupportedReason = 'substitution' | 'import' | 'difal' | 'suframa';

/** A tributação usa substituição tributária? */
export function unsupportedTaxReason(values: TaxValues | null | undefined): UnsupportedReason | null {
  const cst = values?.icms_cst ? String(values.icms_cst) : null;
  const csosn = values?.icms_csosn ? String(values.icms_csosn) : null;
  if ((cst && UNSUPPORTED_ICMS_CST.includes(cst)) || (csosn && UNSUPPORTED_CSOSN.includes(csosn))) return 'substitution';
  return null;
}

/** O CFOP é de importação (entrada do exterior)? */
export function unsupportedCfopReason(code: string | null | undefined): UnsupportedReason | null {
  const facts = code ? cfopFacts(code) : null;
  return facts && facts.direction === 'entrada' && facts.scope === 'exterior' ? 'import' : null;
}

/** O cenário do modelo ou da Operação: o primeiro motivo que impede emitir (`null` = suportado). */
export function unsupportedScenario(input: {
  cfop: CfopScenario;
  regime_defaults?: Partial<Record<TaxRegime, TaxValues | null>>;
  declared?: UnsupportedReason | null;
}): UnsupportedReason | null {
  if (input.declared) return input.declared;
  const byCfop = unsupportedCfopReason(input.cfop.inside) ?? unsupportedCfopReason(input.cfop.outside);
  if (byCfop) return byCfop;
  for (const values of Object.values(input.regime_defaults ?? {})) {
    const reason = unsupportedTaxReason(values);
    if (reason) return reason;
  }
  return null;
}

/** Prontidão de um modelo para o regime do emissor (ESP-13, regra 4). */
export type TemplateReadiness = 'ready' | 'incomplete' | 'unavailable';

export function templateReadiness(
  template: {
    cfop: CfopScenario;
    regime_defaults: Partial<Record<TaxRegime, TaxValues | null>>;
    validated_by: { name: string; at: string } | null;
    unsupported?: UnsupportedReason | null;
  },
  regime: TaxRegime
): TemplateReadiness {
  if (unsupportedScenario({ cfop: template.cfop, regime_defaults: template.regime_defaults, declared: template.unsupported })) {
    return 'unavailable';
  }
  return template.validated_by && isTaxationComplete(regime, template.regime_defaults[regime]) ? 'ready' : 'incomplete';
}
