// src/utils/cfopScenario.ts
// -----------------------------------------------------------------------------
// Regras PURAS do CFOP do cenário da Operação (ESP-08, regra 2 e aceites 1 e 2; T-06, seção 2; Q-03). Onda F5 da
// fila fiscal (03/12/2026). Portável.
//   - a Operação guarda dois campos de CFOP (dentro do estado e para outro estado) e, só na saída e quando
//     habilitada, a exportação (Q-03: dois campos + exportação; os quatro com contribuinte ficam de fora);
//   - a tela mostra e exige só os campos do cenário, na direção da Operação (nenhum campo oculto é exigido);
//   - o sistema escolhe o CFOP pelo destino da nota (mesma UF do emissor = dentro; outra UF = fora; exterior);
//   - o preenchimento automático (5101 → 6101 → 7101) só acontece quando a direção do código bate com a da
//     Operação: nunca grava código de entrada em campo de saída (aceite 2), nem o contrário.
// -----------------------------------------------------------------------------

import { cfopFacts, type FiscalDirection, type FiscalScope } from './fiscalCodeRules';

/** Os campos de CFOP da Operação. */
export type CfopScenarioField = 'inside' | 'outside' | 'export';

export interface CfopScenario {
  inside: string | null;
  outside: string | null;
  export: string | null;
  /** Só na saída: a Operação também é usada para o exterior. */
  export_enabled: boolean;
}

export const EMPTY_CFOP_SCENARIO: CfopScenario = { inside: null, outside: null, export: null, export_enabled: false };

/** Destino que cada campo atende. */
export const CFOP_FIELD_SCOPE: Record<CfopScenarioField, FiscalScope> = {
  inside: 'dentro',
  outside: 'fora',
  export: 'exterior',
};

/** Primeiro dígito do CFOP por direção e destino (tabela oficial). */
const FIRST_DIGIT: Record<FiscalDirection, Record<FiscalScope, string>> = {
  entrada: { dentro: '1', fora: '2', exterior: '3' },
  saida: { dentro: '5', fora: '6', exterior: '7' },
};

/**
 * Os campos que a tela mostra e exige, na ordem: dentro e fora sempre; exportação só na saída e quando
 * habilitada. A entrada do exterior (importação) é cenário que o Cerne não emite (ESP-08, "Não entra").
 */
export function cfopScenarioFields(direction: FiscalDirection, exportEnabled: boolean): CfopScenarioField[] {
  return direction === 'saida' && exportEnabled ? ['inside', 'outside', 'export'] : ['inside', 'outside'];
}

/** Destino da nota pela UF do emissor e pela do destinatário (`EX` = exterior). */
export function destinationScope(issuerUf: string | null | undefined, destinationUf: string | null | undefined): FiscalScope {
  const destination = (destinationUf ?? '').trim().toUpperCase();
  if (destination === 'EX') return 'exterior';
  if (!destination || !issuerUf) return 'dentro';
  return destination === issuerUf.trim().toUpperCase() ? 'dentro' : 'fora';
}

/** O campo que atende o destino. */
export function fieldForScope(scope: FiscalScope): CfopScenarioField {
  return scope === 'dentro' ? 'inside' : scope === 'fora' ? 'outside' : 'export';
}

/**
 * O CFOP que a nota usa para o destino (o sistema escolhe; ESP-08, regra 2). `null` quando o campo do destino
 * não faz parte do cenário (ex.: exportação não habilitada) ou está vazio.
 */
export function cfopForDestination(scenario: CfopScenario, direction: FiscalDirection, scope: FiscalScope): string | null {
  const field = fieldForScope(scope);
  if (!cfopScenarioFields(direction, scenario.export_enabled).includes(field)) return null;
  return scenario[field] ?? null;
}

/** Por que o código não serve no campo; `null` = serve (só confere direção e destino pelo próprio código). */
export type CfopFieldProblem = 'required' | 'direction' | 'scope';

export function cfopFieldProblem(
  code: string | null | undefined,
  field: CfopScenarioField,
  direction: FiscalDirection
): CfopFieldProblem | null {
  if (!code || !code.trim()) return 'required';
  const facts = cfopFacts(code);
  if (!facts) return 'scope';
  if (facts.direction !== direction) return 'direction';
  if (facts.scope !== CFOP_FIELD_SCOPE[field]) return 'scope';
  return null;
}

/** Problemas dos campos do cenário (só dos campos que a tela mostra). Vazio = pode gravar. */
export function cfopScenarioProblems(
  scenario: CfopScenario,
  direction: FiscalDirection
): Partial<Record<CfopScenarioField, CfopFieldProblem>> {
  const problems: Partial<Record<CfopScenarioField, CfopFieldProblem>> = {};
  for (const field of cfopScenarioFields(direction, scenario.export_enabled)) {
    const problem = cfopFieldProblem(scenario[field], field, direction);
    if (problem) problems[field] = problem;
  }
  return problems;
}

/**
 * O par do código para outro destino (5101 → 6101 → 7101), só quando a direção do código é a da Operação.
 * `null` quando o código não tem o formato, é de outra direção ou o par não existe na lista (`known`).
 */
export function pairedCfop(
  code: string | null | undefined,
  target: CfopScenarioField,
  direction: FiscalDirection,
  known?: (code: string) => boolean
): string | null {
  if (!code) return null;
  const facts = cfopFacts(code);
  if (!facts || facts.direction !== direction) return null;
  const digits = code.replace(/\D/g, '');
  const candidate = `${FIRST_DIGIT[direction][CFOP_FIELD_SCOPE[target]]}${digits.slice(1)}`;
  if (candidate === digits) return null;
  return !known || known(candidate) ? candidate : null;
}

/**
 * Preenchimento automático ao escolher um código num campo: os outros campos do cenário que estão VAZIOS
 * recebem o par, se existir e se a direção bater. Nunca sobrescreve um campo já preenchido nem grava código
 * de outra direção (aceite 2).
 */
export function autofillCfopScenario(
  scenario: CfopScenario,
  changed: CfopScenarioField,
  direction: FiscalDirection,
  known?: (code: string) => boolean
): CfopScenario {
  const next = { ...scenario };
  const source = scenario[changed];
  for (const field of cfopScenarioFields(direction, scenario.export_enabled)) {
    if (field === changed || next[field]) continue;
    const pair = pairedCfop(source, field, direction, known);
    if (pair) next[field] = pair;
  }
  return next;
}

/**
 * O que vai para a gravação: só os campos do cenário, e nenhum código de outra direção (a API recusa; a tela
 * nunca manda). A exportação desligada (ou na entrada) grava vazia.
 */
export function sanitizeCfopScenario(scenario: CfopScenario, direction: FiscalDirection): CfopScenario {
  const fields = cfopScenarioFields(direction, scenario.export_enabled);
  const keep = (field: CfopScenarioField) => {
    const code = scenario[field];
    if (!code || !fields.includes(field)) return null;
    return cfopFacts(code)?.direction === direction ? code : null;
  };
  return {
    inside: keep('inside'),
    outside: keep('outside'),
    export: keep('export'),
    export_enabled: direction === 'saida' && scenario.export_enabled,
  };
}

/** O CFOP do cenário principal (dentro do estado; na falta, para outro estado), para a lista. */
export function mainCfop(scenario: CfopScenario): string | null {
  return scenario.inside ?? scenario.outside ?? null;
}
