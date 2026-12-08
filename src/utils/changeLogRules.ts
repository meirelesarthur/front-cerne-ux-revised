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
//
// Onda F10 (03/12/2026): histórico geral (T-21) — versões de um registro, comparar, restaurar (cria uma versão
// nova com o conteúdo antigo, regra 6 e aceite 5), exportar em CSV, a segunda checagem opcional (regra 7; D-08,
// alternativa a: desligada por padrão, quem alterou não aprova) e a versão em vigor numa data (C-15, usada nas
// faixas de cotação e nas alçadas, ESP-24 regra 8).
// -----------------------------------------------------------------------------

/** Onde a alteração foi feita (área do histórico geral). */
export type ChangeArea =
  | 'operation'
  | 'operation_type'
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
  'operation_type',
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
  /** Segunda checagem (F10): quem aprovou a alteração (só quando a opção estava ligada). */
  approved_by?: ChangeAuthor | null;
  /** Restauração (F10): a versão do registro que esta gravação trouxe de volta. */
  restored_version?: number | null;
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

/**
 * Áreas em que a data futura agenda de verdade (07/12/2026): o texto da mensagem da nota e as faixas e alçadas de
 * compra guardam a versão que passa a valer na data. Nas demais a gravação vale na hora, e o diálogo de gravação
 * não oferece "Vale a partir de" (para a pessoa não achar que agendou).
 */
export const SCHEDULING_AREAS: readonly ChangeArea[] = ['note_message', 'purchase_parameters', 'approval_tier'];

export function schedulesEffectiveDate(area: ChangeArea): boolean {
  return SCHEDULING_AREAS.includes(area);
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

// ---- Onda F10 (03/12/2026): permissões, segunda checagem, versões, restaurar e exportar ------------------------

/**
 * Permissão de editar o registro de cada área. Restaurar uma versão e aprovar a segunda checagem pedem esta
 * (ESP-04, Permissões: "restaurar — quem pode editar aquele registro"; "aprovar — responsável fiscal ou
 * administrador diferente do autor").
 */
export const AREA_EDIT_PERMISSION: Record<ChangeArea, string> = {
  operation: 'natop_edit',
  operation_type: 'natop_edit',
  issuer: 'issue_edit',
  note_message: 'additional-info_edit',
  tax_rule: 'tax-rules_edit',
  product_fiscal: 'products_edit',
  purchase_parameters: 'tenant-parameters_edit',
  approval_tier: 'tenant-parameters_edit',
  profile: 'roles_tenant_edit',
  financial_category: 'financialcategories_edit',
  cost_center: 'costcenters_edit',
  chart_of_accounts: 'plan-accounts_edit',
};

export const canEditArea = (permissions: readonly string[], area: ChangeArea): boolean =>
  permissions.includes(AREA_EDIT_PERMISSION[area]);

/** Opções do histórico por contratante. */
export interface ChangeLogSettings {
  /** "Exigir segunda checagem" (ESP-04, regra 7). D-08, alternativa (a): opcional e desligada por padrão. */
  second_check: boolean;
}

export const DEFAULT_CHANGE_LOG_SETTINGS: ChangeLogSettings = { second_check: false };

/** A alteração espera a segunda checagem? Só parâmetro fiscal, e só com a opção ligada. */
export const secondCheckApplies = (settings: ChangeLogSettings, area: ChangeArea): boolean =>
  settings.second_check && reasonRequired(area);

export type ReviewProblem = 'own' | 'permission';

export interface ChangeReviewer {
  uuid: string | null | undefined;
  permissions: readonly string[];
}

/**
 * Quem pode aprovar (ou recusar) uma alteração que espera a segunda checagem: quem pode editar o registro e não
 * é o autor (ESP-04, regra 7). `null` = pode.
 */
export function reviewProblem(change: Pick<ChangeLogEntry, 'area' | 'author'>, reviewer: ChangeReviewer): ReviewProblem | null {
  if (!canEditArea(reviewer.permissions, change.area)) return 'permission';
  if (change.author.uuid && reviewer.uuid && change.author.uuid === reviewer.uuid) return 'own';
  return null;
}

/** Uma versão do registro: a 0 é como estava antes da primeira alteração registrada. */
export interface RecordVersion {
  number: number;
  /** A gravação que gerou a versão (`null` na versão 0). */
  entry: ChangeLogEntry | null;
  /** Valor de cada campo nesta versão. */
  values: Record<string, ChangeValue>;
}

/** Versões de um registro, na ordem em que foram gravadas (passe as gravações de um registro só). */
export function recordVersions(entries: ChangeLogEntry[]): RecordVersion[] {
  const ordered = [...entries].sort((a, b) => a.at.localeCompare(b.at));
  const initial: Record<string, ChangeValue> = {};
  for (const entry of ordered) {
    for (const change of entry.changes) if (!(change.field in initial)) initial[change.field] = change.before;
  }
  const versions: RecordVersion[] = [{ number: 0, entry: null, values: { ...initial } }];
  let current = { ...initial };
  ordered.forEach((entry, index) => {
    current = { ...current };
    for (const change of entry.changes) current[change.field] = change.after;
    versions.push({ number: index + 1, entry, values: current });
  });
  return versions;
}

/** O que muda de uma versão para outra (de `from` para `to`), campo a campo. */
export function compareVersions(from: RecordVersion, to: RecordVersion): FieldChange[] {
  return diffFields(from.values, to.values);
}

export interface RestorePlan {
  version: number;
  before: Record<string, ChangeValue>;
  after: Record<string, ChangeValue>;
  changes: FieldChange[];
}

/**
 * Restaurar a versão `number`: grava uma versão nova, do conteúdo atual (a última versão) para o daquela versão
 * (ESP-04, regra 6 e aceite 5). Sem diferença, `changes` vem vazio (a gravação é recusada como "nada mudou").
 * `null` = a versão não existe.
 */
export function restorePlan(versions: RecordVersion[], number: number): RestorePlan | null {
  const target = versions.find((v) => v.number === number);
  const current = versions[versions.length - 1];
  if (!target || !current) return null;
  return { version: number, before: current.values, after: target.values, changes: diffFields(current.values, target.values) };
}

/** Linhas em CSV com ";" (como a planilha em português abre), entre aspas quando preciso. */
export function toCsv(rows: (string | number | null | undefined)[][]): string {
  const cell = (value: string | number | null | undefined) => {
    const text = value === null || value === undefined ? '' : String(value);
    return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return rows.map((row) => row.map(cell).join(';')).join('\r\n');
}

/** Uma versão com vigência (C-15) de uma configuração inteira (faixas de cotação, alçadas). */
export interface EffectiveVersion<T> {
  /** "Vale a partir de" (AAAA-MM-DD). */
  effective_from: string;
  /** Data e hora da gravação (ISO). */
  at: string;
  value: T;
}

/** A versão em vigor numa data: a de "vale a partir de" mais recente até a data (empate: a gravada por último). */
export function versionInForce<T>(versions: EffectiveVersion<T>[], on: string): EffectiveVersion<T> | null {
  const valid = versions
    .filter((v) => v.effective_from <= on)
    .sort((a, b) =>
      a.effective_from === b.effective_from ? a.at.localeCompare(b.at) : a.effective_from.localeCompare(b.effective_from)
    );
  return valid.length ? valid[valid.length - 1] : null;
}

/** Versões agendadas (vigência depois da data), a mais próxima primeiro. */
export function scheduledVersions<T>(versions: EffectiveVersion<T>[], on: string): EffectiveVersion<T>[] {
  return versions.filter((v) => v.effective_from > on).sort((a, b) => a.effective_from.localeCompare(b.effective_from));
}

/**
 * Grava uma versão nova sem efeito retroativo (C-15): ela vale a partir da data dela; o que valia antes continua
 * valendo até lá. As versões agendadas para a mesma data ou depois dão lugar à nova (premissa PF10-4).
 */
export function addVersion<T>(versions: EffectiveVersion<T>[], next: EffectiveVersion<T>): EffectiveVersion<T>[] {
  return [...versions.filter((v) => v.effective_from < next.effective_from), next];
}
