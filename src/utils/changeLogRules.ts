// src/utils/changeLogRules.ts
// -----------------------------------------------------------------------------
// Regras PURAS do registro de alterações (base da ESP-04; onda F1 da fila fiscal, 02/12/2026). Portável: não
// depende de tela nem de mock. Usada pelas peças do kit (C-04 histórico, C-15 vigência), pelas telas que
// gravam configuração e pelo simulador (`mocks/dev-api/handlers/changeLogDemo.ts`), que recusa o mesmo que a
// tela.
//
// ESP-04:
//   - regra 1: toda gravação registra campo, antes, depois, autor, data e hora, vigência e motivo
//     (`ChangeLogEntry`, `diffFields`);
//   - regra 2: motivo obrigatório em parâmetro fiscal (Operação, emissor, mensagem, regra ou exceção,
//     classificação fiscal do produto) e opcional nos demais (`reasonRequired`);
//   - regra 3: vigência padrão "agora"; data passada não é aceita; documento emitido nunca muda
//     (`effectiveFromProblem`);
//   - regra 4: a nota em digitação segue a regra vigente na data em que for emitida (`valueOn`);
//   - regra 6: o histórico nunca é apagado nem editado (só se acrescenta).
// -----------------------------------------------------------------------------

/** Onde a alteração foi feita (área do histórico geral). */
export type ChangeArea =
  | 'operation'
  | 'issuer'
  | 'note_message'
  | 'tax_rule'
  | 'product_fiscal'
  | 'purchase_parameters'
  | 'approval_tier'
  | 'profile'
  | 'financial_category'
  | 'cost_center'
  | 'chart_of_accounts';

/** Parâmetros fiscais: o motivo é obrigatório (ESP-04, regra 2). */
export const FISCAL_PARAMETER_AREAS: readonly ChangeArea[] = [
  'operation',
  'issuer',
  'note_message',
  'tax_rule',
  'product_fiscal',
];

export type ChangeValue = string | number | boolean | null;

export interface FieldChange {
  /** Chave do campo (o rótulo é da tela). */
  field: string;
  before: ChangeValue;
  after: ChangeValue;
}

export interface ChangeAuthor {
  uuid?: string | null;
  name: string;
}

/** Uma gravação: um ou mais campos, com autor, data e hora, vigência e motivo (ESP-04, regra 1). */
export interface ChangeLogEntry {
  uuid: string;
  area: ChangeArea;
  record_uuid: string;
  record_label: string;
  changes: FieldChange[];
  author: ChangeAuthor;
  /** Data e hora da gravação (ISO). */
  at: string;
  /** "Vale a partir de" (AAAA-MM-DD). */
  effective_from: string;
  reason: string | null;
}

/** Vazio, espaço e `undefined` contam como "sem valor"; texto é comparado sem espaços nas pontas. */
export function normalizeChangeValue(value: ChangeValue | undefined): ChangeValue {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
  }
  return value;
}

/**
 * Diferença por campo entre o antes e o depois: só os campos que mudaram, na ordem de `fields` (ou na ordem
 * das chaves do depois, seguidas das que só existem no antes).
 */
export function diffFields(
  before: Record<string, ChangeValue | undefined>,
  after: Record<string, ChangeValue | undefined>,
  fields?: string[]
): FieldChange[] {
  const keys = fields ?? [...new Set([...Object.keys(after), ...Object.keys(before)])];
  return keys.flatMap((field) => {
    const b = normalizeChangeValue(before[field]);
    const a = normalizeChangeValue(after[field]);
    return b === a ? [] : [{ field, before: b, after: a }];
  });
}

/** O motivo é obrigatório nesta área? (ESP-04, regra 2). */
export function reasonRequired(area: ChangeArea): boolean {
  return FISCAL_PARAMETER_AREAS.includes(area);
}

const YMD = /^\d{4}-\d{2}-\d{2}$/;

/** Vigência: `invalid` (fora do formato), `past` (antes de hoje) ou `null` (aceita). ESP-04, regra 3. */
export function effectiveFromProblem(effectiveFrom: string | null | undefined, today: string): 'invalid' | 'past' | null {
  if (!effectiveFrom || !YMD.test(effectiveFrom) || Number.isNaN(Date.parse(effectiveFrom))) return 'invalid';
  return effectiveFrom < today ? 'past' : null;
}

export interface ChangeProblems {
  changes?: 'none';
  reason?: 'required';
  effective_from?: 'invalid' | 'past';
}

/** Conferência antes de gravar (tela e simulador). Objeto vazio = pode gravar. */
export function validateChange(
  input: { area: ChangeArea; changes: FieldChange[]; reason?: string | null; effective_from?: string | null },
  today: string
): ChangeProblems {
  const problems: ChangeProblems = {};
  if (input.changes.length === 0) problems.changes = 'none';
  if (reasonRequired(input.area) && !normalizeChangeValue(input.reason ?? null)) problems.reason = 'required';
  const dateProblem = effectiveFromProblem(input.effective_from, today);
  if (dateProblem) problems.effective_from = dateProblem;
  return problems;
}

export const hasChangeProblems = (problems: ChangeProblems) => Object.keys(problems).length > 0;

/** Textos das recusas (do i18n da tela; o simulador usa os de PT-BR). */
export interface ChangeProblemTexts {
  none: string;
  reason: string;
  past: string;
  invalid: string;
}

/**
 * A primeira recusa, em frase (critério geral 11: a tela e o simulador recusam com a mesma mensagem). Ordem:
 * nada mudou, motivo, vigência. `null` = pode gravar.
 */
export function changeProblemMessage(problems: ChangeProblems, texts: ChangeProblemTexts): string | null {
  if (problems.changes) return texts.none;
  if (problems.reason) return texts.reason;
  if (problems.effective_from) return texts[problems.effective_from];
  return null;
}

/** Ordem do histórico: vigência, depois data e hora da gravação. */
const byEffect = (a: ChangeLogEntry, b: ChangeLogEntry) =>
  a.effective_from === b.effective_from ? a.at.localeCompare(b.at) : a.effective_from.localeCompare(b.effective_from);

/**
 * Valor de um campo numa data: parte do valor anterior a todas as alterações e aplica, em ordem, as que já
 * valem nela (ESP-04, regras 3 e 4: a nota de hoje sai com o texto antigo quando a mudança vale amanhã).
 */
export function valueOn(initial: ChangeValue, entries: ChangeLogEntry[], field: string, on: string): ChangeValue {
  return [...entries]
    .sort(byEffect)
    .filter((e) => e.effective_from <= on)
    .reduce<ChangeValue>((value, entry) => {
      const change = entry.changes.find((c) => c.field === field);
      return change ? change.after : value;
    }, normalizeChangeValue(initial));
}

export interface ChangeLogFilter {
  area?: ChangeArea | null;
  record_uuid?: string | null;
  /** Nome (ou parte) de quem alterou, sem acento e sem caixa. */
  author?: string | null;
  /** Período da gravação (AAAA-MM-DD, inclusive). */
  from?: string | null;
  to?: string | null;
}

const fold = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Filtro do histórico (por registro e, no histórico geral, por área, pessoa e período), mais novo primeiro. */
export function filterChangeLog(entries: ChangeLogEntry[], filter: ChangeLogFilter = {}): ChangeLogEntry[] {
  const author = filter.author ? fold(filter.author.trim()) : '';
  return entries
    .filter((e) => !filter.area || e.area === filter.area)
    .filter((e) => !filter.record_uuid || e.record_uuid === filter.record_uuid)
    .filter((e) => !author || fold(e.author.name).includes(author))
    .filter((e) => !filter.from || e.at.slice(0, 10) >= filter.from)
    .filter((e) => !filter.to || e.at.slice(0, 10) <= filter.to)
    .sort((a, b) => b.at.localeCompare(a.at));
}
