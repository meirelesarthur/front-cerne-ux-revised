// src/utils/issuerIbsCbsCondition.ts
// -----------------------------------------------------------------------------
// Regras PURAS da condição IBS/CBS do emissor (29/12/2026, iguais às do sistema oficial): contribuinte do regime
// regular, produtor rural não contribuinte ou optante do Simples Nacional. A tela e o simulador
// (`mocks/dev-api/handlers/issuersDemo.ts`) recusam o mesmo, com a mesma frase.
//   - cada base legal serve a uma condição só (`IBS_CBS_BASES`);
//   - opção, renúncia e excesso de receita pedem a data do fato e calculam o início (`effectiveFromBasis`); as outras
//     pedem a data em que passa a valer;
//   - vale desde 1º de janeiro do ano corrente ou depois; duas mudanças não começam no mesmo dia; a condição nova é
//     diferente da que já valeria; a opção por ser contribuinte não se desfaz no mesmo ano (sai pela renúncia);
//   - sem registro, vale "contribuinte do regime regular"; falta registrar enquanto nada cobre 1º/01/2027.
// -----------------------------------------------------------------------------

export type IssuerIbsCbsCondition = 'regular' | 'rural_non_taxpayer' | 'simples';

export type IssuerIbsCbsBasis =
  | 'below_limit'
  | 'integrated'
  | 'renunciation'
  | 'option'
  | 'exceeded_over_20'
  | 'exceeded_up_to_20'
  | 'regular_taxpayer'
  | 'simples_national';

export const IBS_CBS_CONDITIONS: readonly IssuerIbsCbsCondition[] = ['regular', 'rural_non_taxpayer', 'simples'];

/** O primeiro dia em que a condição pesa na nota (a CBS entra no lugar do PIS e da COFINS). */
export const IBS_CBS_START = '2027-01-01';

export interface IbsCbsBasisRule {
  basis: IssuerIbsCbsBasis;
  condition: IssuerIbsCbsCondition;
  /** O artigo da lei; `null` quando a base não vem de um artigo só. */
  article: string | null;
  /** Pede a data do fato e calcula o início; senão, a pessoa informa a data em que passa a valer. */
  event: boolean;
}

export const IBS_CBS_BASES: readonly IbsCbsBasisRule[] = [
  { basis: 'below_limit', condition: 'rural_non_taxpayer', article: 'LC 214/2025, art. 164', event: false },
  { basis: 'integrated', condition: 'rural_non_taxpayer', article: 'LC 214/2025, art. 164', event: false },
  { basis: 'renunciation', condition: 'rural_non_taxpayer', article: 'LC 214/2025, art. 166', event: true },
  { basis: 'option', condition: 'regular', article: 'LC 214/2025, art. 165, §§ 1º e 2º', event: true },
  { basis: 'exceeded_over_20', condition: 'regular', article: 'LC 214/2025, art. 164, § 2º', event: true },
  { basis: 'exceeded_up_to_20', condition: 'regular', article: 'LC 214/2025, art. 164, § 3º', event: true },
  { basis: 'regular_taxpayer', condition: 'regular', article: null, event: false },
  { basis: 'simples_national', condition: 'simples', article: null, event: false },
];

export const ibsCbsBasisRule = (basis: unknown): IbsCbsBasisRule | null =>
  IBS_CBS_BASES.find((rule) => rule.basis === basis) ?? null;

export const isIbsCbsCondition = (value: unknown): value is IssuerIbsCbsCondition =>
  (IBS_CBS_CONDITIONS as readonly unknown[]).includes(value);

const isYmd = (value: string | null | undefined): value is string => /^\d{4}-\d{2}-\d{2}$/.test(value ?? '');

/** O 1º dia do mês, `months` meses depois do mês da data. */
function firstOfMonthAfter(ymd: string, months: number): string {
  const [year, month] = ymd.split('-').map(Number);
  const total = year * 12 + (month - 1) + months;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}-01`;
}

const firstOfNextYear = (ymd: string) => `${Number(ymd.slice(0, 4)) + 1}-01-01`;

export const firstOfYear = (ymd: string) => `${ymd.slice(0, 4)}-01-01`;

/** O início da vigência das bases que dependem da data do fato; `null` para as outras ou sem data. */
export function effectiveFromBasis(basis: IssuerIbsCbsBasis, eventDate: string | null | undefined): string | null {
  if (!isYmd(eventDate)) return null;
  if (basis === 'option') return firstOfMonthAfter(eventDate, 1);
  if (basis === 'exceeded_over_20') return firstOfMonthAfter(eventDate, 2);
  if (basis === 'renunciation' || basis === 'exceeded_up_to_20') return firstOfNextYear(eventDate);
  return null;
}

/** A data que já vem no campo: sem registro, 1º/01/2027 (nenhum dia descoberto); com registro, o mês seguinte. */
export function suggestedValidFrom(undeclared: boolean, today: string): string {
  if (!undeclared) return firstOfMonthAfter(today, 1);
  const year = firstOfYear(today);
  return year > IBS_CBS_START ? year : IBS_CBS_START;
}

export interface IbsCbsConditionRow {
  condition: IssuerIbsCbsCondition;
  basis: IssuerIbsCbsBasis | null;
  /** AAAA-MM-DD */
  valid_from: string;
  event_date: string | null;
  reason: string | null;
}

/** A condição que vale numa data (a última que começou até ela); `null` = nenhuma registrada. */
export function conditionOn<T extends { valid_from: string }>(rows: readonly T[], date: string): T | null {
  return rows.filter((row) => row.valid_from <= date).sort((a, b) => b.valid_from.localeCompare(a.valid_from))[0] ?? null;
}

/** A próxima mudança agendada depois da data. */
export function nextConditionAfter<T extends { valid_from: string }>(rows: readonly T[], date: string): T | null {
  return rows.filter((row) => row.valid_from > date).sort((a, b) => a.valid_from.localeCompare(b.valid_from))[0] ?? null;
}

/** Falta registrar a condição para emitir em 2027. */
export function requiresDeclaration(rows: readonly { valid_from: string }[], today: string): boolean {
  return !conditionOn(rows, today > IBS_CBS_START ? today : IBS_CBS_START);
}

export interface IbsCbsConditionInput {
  condition: IssuerIbsCbsCondition | null;
  basis: IssuerIbsCbsBasis | null;
  event_date: string | null;
  valid_from: string | null;
  reason: string;
}

export type IbsCbsConditionProblem =
  | 'conditionRequired'
  | 'basisRequired'
  | 'dateRequired'
  | 'reasonRequired'
  | 'pastStart'
  | 'dateTaken'
  | 'sameAsCurrent'
  | 'basisMismatch'
  | 'futureEvent'
  | 'irrevocableInYear';

export type IbsCbsConditionField = 'condition' | 'basis' | 'date' | 'reason';

/** A data em que a mudança passa a valer (calculada ou informada). */
export function inputEffectiveFrom(input: Pick<IbsCbsConditionInput, 'basis' | 'event_date' | 'valid_from'>): string | null {
  const rule = ibsCbsBasisRule(input.basis);
  if (!rule) return null;
  return rule.event ? effectiveFromBasis(rule.basis, input.event_date) : isYmd(input.valid_from) ? input.valid_from : null;
}

/** O que impede registrar, por campo (na ordem da tela). */
export function ibsCbsConditionProblems(
  input: IbsCbsConditionInput,
  rows: readonly IbsCbsConditionRow[],
  today: string
): Partial<Record<IbsCbsConditionField, IbsCbsConditionProblem>> {
  const problems: Partial<Record<IbsCbsConditionField, IbsCbsConditionProblem>> = {};
  const rule = ibsCbsBasisRule(input.basis);
  if (!input.condition) problems.condition = 'conditionRequired';
  else if (!rule) problems.basis = 'basisRequired';
  else if (rule.condition !== input.condition) problems.basis = 'basisMismatch';
  else {
    const from = inputEffectiveFrom(input);
    const inForce = from ? conditionOn(rows, from) : null;
    if (!from) problems.date = 'dateRequired';
    else if (rule.event && (input.event_date as string) > today) problems.date = 'futureEvent';
    else if (from < firstOfYear(today)) problems.date = 'pastStart';
    else if (rows.some((row) => row.valid_from === from)) problems.date = 'dateTaken';
    else if (inForce?.basis === 'option' && input.condition === 'rural_non_taxpayer' && !from.endsWith('-01-01'))
      problems.condition = 'irrevocableInYear';
    else if (inForce?.condition === input.condition) problems.condition = 'sameAsCurrent';
  }
  if (!input.reason.trim()) problems.reason = 'reasonRequired';
  return problems;
}
