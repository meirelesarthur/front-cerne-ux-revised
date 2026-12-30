// src/pages/Administrativo/OrdensCompra/prototype/orderInstallments.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, novidade do front oficial) — PARCELAS da Ordem: a mesma
// regra no editor (avulsa e "Editar parcelas") e no simulador.
//   - gerar: nº de parcelas, vencimento da 1ª e intervalo; partes iguais em
//     centavos, com o resto na última;
//   - cada parcela tem vencimento, forma de pagamento (nasce com a do topo), % e
//     valor ligados;
//   - a soma tem de fechar com o total a pagar (tolerância de R$ 0,01); a
//     diferença diz qual ajuste fecha sem mexer no que a pessoa digitou;
//   - `scaleInstallments`: o total mudou (saldo cancelado, IBS e CBS) e as
//     parcelas acompanham na mesma proporção, com os mesmos vencimentos.
// -----------------------------------------------------------------------------

/** Limites do gerador. */
export const MAX_INSTALLMENTS = 120;
export const MAX_INTERVAL_DAYS = 365;

/** Partes iguais em centavos; o resto do arredondamento entra na última. */
export function distributeInstallments(total: number, count: number): number[] {
  if (count <= 0) return [];
  const cents = Math.round(total * 100);
  const base = Math.floor(cents / count);
  return Array.from({ length: count }, (_, index) => (index === count - 1 ? cents - base * (count - 1) : base) / 100);
}

export interface InstallmentGeneratorInput {
  count: number | null;
  firstDate: string | null;
  intervalDays: number | null;
  total: number;
}

export type InstallmentGeneratorErrors = Partial<Record<'count' | 'firstDate' | 'intervalDays' | 'total', string>>;

/** Textos do gerador; `{max}` vira o limite. */
export interface InstallmentGeneratorMessages {
  countRequired: string;
  countMax: string;
  firstDateRequired: string;
  intervalRequired: string;
  intervalMax: string;
  totalRequired: string;
  shareTooSmall: string;
}

export function validateInstallmentGenerator(
  input: InstallmentGeneratorInput,
  messages: InstallmentGeneratorMessages
): InstallmentGeneratorErrors {
  const errors: InstallmentGeneratorErrors = {};
  const count = Number(input.count);
  const interval = Number(input.intervalDays);
  if (!input.count || !Number.isInteger(count) || count < 1) errors.count = messages.countRequired;
  else if (count > MAX_INSTALLMENTS) errors.count = messages.countMax.replace('{max}', String(MAX_INSTALLMENTS));
  if (!input.firstDate) errors.firstDate = messages.firstDateRequired;
  if (!input.intervalDays || !Number.isInteger(interval) || interval < 1) errors.intervalDays = messages.intervalRequired;
  else if (interval > MAX_INTERVAL_DAYS) errors.intervalDays = messages.intervalMax.replace('{max}', String(MAX_INTERVAL_DAYS));
  const totalCents = Math.round((Number(input.total) || 0) * 100);
  if (totalCents <= 0) errors.total = messages.totalRequired;
  else if (!errors.count && totalCents < count) errors.total = messages.shareTooSmall;
  return errors;
}

export interface InstallmentRow {
  due_date: string | null;
  value: number | null;
  /**
   * Forma de pagamento da parcela (enum da proposta). Nasce com a forma do topo da Ordem e pode
   * ser trocada só nesta parcela; ausente/null = a API usa a forma da Ordem.
   */
  payment_method?: number | null;
  /**
   * Percentual do total a pagar, ligado ao valor (digitar um calcula o outro). Só ajuda a digitar:
   * nunca vai para a API, que grava o valor.
   */
  percent?: number | null;
}

/** Intervalo padrão entre parcelas, em dias. */
export const DEFAULT_INTERVAL_DAYS = 30;

const toCents = (value: number) => Math.round(value * 100);
const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * Valor da parcela pelo percentual do total a pagar (2 casas).
 */
export function valueFromPercent(total: number, percent: number): number {
  return round2((total * percent) / 100);
}

/**
 * Percentual da parcela pelo valor (2 casas); null sem total a pagar.
 */
export function percentFromValue(total: number | null, value: number | null): number | null {
  if (total === null || total <= 0 || value === null) return null;
  return round2((value / total) * 100);
}

/**
 * Preenche o percentual de cada parcela a partir do valor (ex.: parcelas já gravadas).
 */
export function withPercents(rows: InstallmentRow[], total: number | null): InstallmentRow[] {
  return rows.map((row) => ({ ...row, percent: percentFromValue(total, row.value) }));
}

/**
 * Divide 100% em partes iguais entre as parcelas (resto na última, como os valores).
 */
export function withEqualPercents(rows: InstallmentRow[]): InstallmentRow[] {
  const shares = distributeInstallments(100, rows.length);
  return rows.map((row, index) => ({ ...row, percent: shares[index] }));
}

/**
 * O total a pagar mudou: cada parcela recalcula o valor pelo seu percentual. Quando os percentuais
 * fecham 100%, os centavos do arredondamento vão para a última (a soma bate com o total). Só com
 * todas as parcelas com percentual; senão, nada muda.
 */
export function applyPercents(rows: InstallmentRow[], total: number): InstallmentRow[] {
  if (rows.length === 0 || rows.some((row) => row.percent == null)) return rows;
  const values = rows.map((row) => valueFromPercent(total, row.percent as number));
  const percentCents = rows.reduce((sum, row) => sum + toCents(row.percent as number), 0);
  if (percentCents === 10000) {
    const others = values.slice(0, -1).reduce((sum, value) => sum + toCents(value), 0);
    values[values.length - 1] = (toCents(total) - others) / 100;
  }
  return rows.map((row, index) => ({ ...row, value: values[index] }));
}

/**
 * Soma dos percentuais das parcelas (2 casas).
 */
export function sumPercents(rows: InstallmentRow[]): number {
  return rows.reduce((sum, row) => sum + toCents(row.percent ?? 0), 0) / 100;
}

// A forma só entra na parcela quando há uma (telas sem a coluna "Forma" ficam como antes).
const withMethod = (paymentMethod: number | null) =>
  paymentMethod === null ? {} : { payment_method: paymentMethod };

export function emptyInstallment(paymentMethod: number | null = null): InstallmentRow {
  return { due_date: null, value: null, ...withMethod(paymentMethod) };
}

/**
 * A forma do topo da Ordem mudou: as parcelas que seguiam a forma anterior (ou estavam sem forma)
 * passam para a nova; as que a pessoa trocou à mão ficam como estão.
 */
export function followTopPaymentMethod(
  rows: InstallmentRow[],
  previous: number | null,
  next: number | null
): InstallmentRow[] {
  return rows.map((row) =>
    (row.payment_method ?? null) === previous || row.payment_method == null
      ? { ...row, payment_method: next }
      : row
  );
}

/**
 * Parcela obrigatória: lista vazia vira uma parcela em branco exibida por padrão.
 */
export function withDefaultInstallment(rows: InstallmentRow[]): InstallmentRow[] {
  return rows.length > 0 ? rows : [emptyInstallment()];
}

function isBlankInstallment(row: InstallmentRow): boolean {
  return !row.due_date && (row.value === null || row.value === 0);
}

/**
 * Parcelas que vão para a API. Ordem sem valor a pagar (ex.: só bonificação) não tem parcelas:
 * todas são ignoradas (antes a pessoa tinha de apagar uma a uma as que digitou antes
 * de o total zerar; a Nova ordem avulsa as descarta e, se o valor voltar, a pessoa gera de novo).
 */
export function payableInstallments(
  rows: InstallmentRow[],
  expectedTotal: number | null
): InstallmentRow[] {
  return expectedTotal === 0 ? [] : rows;
}

// Soma `days` a uma data ISO (AAAA-MM-DD) sem efeito de fuso.
export function addDaysIso(dateIso: string, days: number): string {
  const [year, month, day] = dateIso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

/**
 * Gera `count` parcelas a partir do 1º vencimento, a cada `intervalDays` dias, dividindo `total`
 * com o resto do arredondamento na última (soma exatamente `total`).
 */
export function generateInstallments(
  total: number,
  count: number,
  firstDate: string,
  intervalDays: number,
  paymentMethod: number | null = null
): InstallmentRow[] {
  return distributeInstallments(total, count).map((value, index) => ({
    due_date: addDaysIso(firstDate, index * intervalDays),
    value,
    ...withMethod(paymentMethod),
  }));
}

/**
 * ajusta as parcelas atuais ao total a pagar — mantém os vencimentos e a quantidade
 * e divide `total` entre elas (resto na última), como o gerador.
 */
export function redistributeInstallments(rows: InstallmentRow[], total: number): InstallmentRow[] {
  const shares = distributeInstallments(total, rows.length);
  return rows.map((row, index) => ({ ...row, value: shares[index] }));
}

/** Como completar a diferença para o total: o botão diz qual, antes de a pessoa clicar. */
export type CompleteMode = 'blank' | 'last' | 'all';

/**
 * Qual ajuste fecha a soma com o total sem mexer no que a pessoa digitou: faltando, divide nas
 * parcelas em branco (sem valor); sem parcela em branco, soma na última; passando, tira da
 * última quando ela comporta. Só quando nenhum desses serve, divide o total entre todas.
 */
export function completeMode(rows: InstallmentRow[], total: number): CompleteMode | null {
  const diff = installmentsDiff(rows, total);
  if (diff === 0 || rows.length === 0) return null;
  if (diff > 0 && rows.some((row) => !((row.value ?? 0) > 0))) return 'blank';
  const last = rows[rows.length - 1].value ?? 0;
  if (toCents(last) + toCents(diff) > 0) return 'last';
  return 'all';
}

/**
 * Aplica o ajuste de `completeMode` (resto dos centavos na última parcela, como o gerador).
 */
export function completeInstallments(rows: InstallmentRow[], total: number): InstallmentRow[] {
  const mode = completeMode(rows, total);
  if (mode === null) return rows;
  if (mode === 'all') return redistributeInstallments(rows, total);
  const diff = installmentsDiff(rows, total);
  if (mode === 'last') {
    const index = rows.length - 1;
    const value = (toCents(rows[index].value ?? 0) + toCents(diff)) / 100;
    return rows.map((row, current) => (current === index ? { ...row, value } : row));
  }
  const blanks = rows.flatMap((row, index) => ((row.value ?? 0) > 0 ? [] : [index]));
  const shares = distributeInstallments(diff, blanks.length);
  return rows.map((row, index) => {
    const position = blanks.indexOf(index);
    return position === -1 ? row : { ...row, value: shares[position] };
  });
}

/**
 * há alguma parcela começada (vencimento ou valor)? A parcela em branco exibida por
 * padrão não conta.
 */
export function hasFilledInstallments(rows: InstallmentRow[]): boolean {
  return rows.some((row) => !isBlankInstallment(row));
}

export function sumInstallments(rows: InstallmentRow[]): number {
  return rows.reduce((sum, row) => sum + toCents(row.value ?? 0), 0) / 100;
}

// Erros por campo das parcelas incompletas (sem vencimento ou sem valor), no formato
// `installments.N.campo` usado pelo 422 da API. Vazio quando todas estão completas.
export function incompleteInstallmentErrors(
  rows: InstallmentRow[],
  messages: { dueDateRequired: string; valueRequired: string }
): Record<string, string> {
  return rows.reduce<Record<string, string>>((errors, row, index) => {
    if (!row.due_date) errors[`installments.${index}.due_date`] = messages.dueDateRequired;
    if (row.value === null || row.value <= 0) {
      errors[`installments.${index}.value`] = messages.valueRequired;
    }
    return errors;
  }, {});
}

/**
 * Erros a exibir enquanto se digita: só das parcelas começadas (a parcela em branco exibida por
 * padrão não abre a tela em vermelho). O bloqueio do salvar continua com
 * `incompleteInstallmentErrors`, que conta também as parcelas em branco.
 */
export function visibleInstallmentErrors(
  rows: InstallmentRow[],
  messages: { dueDateRequired: string; valueRequired: string }
): Record<string, string> {
  const errors = incompleteInstallmentErrors(rows, messages);
  rows.forEach((row, index) => {
    if (!isBlankInstallment(row)) return;
    delete errors[`installments.${index}.due_date`];
    delete errors[`installments.${index}.value`];
  });
  return errors;
}

// Diferença (em reais) entre o total a pagar e a soma; 0 quando dentro de ± R$ 0,01.
export function installmentsDiff(rows: InstallmentRow[], total: number): number {
  const diffCents = toCents(total) - toCents(sumInstallments(rows));
  return Math.abs(diffCents) <= 1 ? 0 : diffCents / 100;
}

/** O que impede gravar as parcelas (a mesma conferência na tela e no servidor). */
export type InstallmentsProblem =
  | { kind: 'noPayable' }
  | { kind: 'required' }
  | { kind: 'incomplete' }
  | { kind: 'beforeOrder'; n: number }
  | { kind: 'sum'; sum: number; total: number };

/**
 * Sem valor a pagar não há parcelas; com valor, precisa de ao menos uma, todas com vencimento (a partir da data da
 * Ordem) e valor, e a soma fecha com o total a pagar.
 */
export function installmentsProblem(rows: InstallmentRow[], total: number, orderDate: string): InstallmentsProblem | null {
  if (toCents(total) <= 0) return rows.some((row) => !isBlankInstallment(row)) ? { kind: 'noPayable' } : null;
  if (rows.length === 0) return { kind: 'required' };
  if (rows.some((row) => !row.due_date || !((row.value ?? 0) > 0))) return { kind: 'incomplete' };
  const early = rows.findIndex((row) => (row.due_date as string).slice(0, 10) < orderDate.slice(0, 10));
  if (early >= 0) return { kind: 'beforeOrder', n: early + 1 };
  return installmentsDiff(rows, total) === 0 ? null : { kind: 'sum', sum: sumInstallments(rows), total };
}

export function installmentsProblemText(
  problem: InstallmentsProblem,
  texts: { installmentsNoPayable: string; installmentsRequired: string; installmentsBeforeOrder: string; installmentsSum: string },
  money: (value: number) => string
): string {
  switch (problem.kind) {
    case 'noPayable':
      return texts.installmentsNoPayable;
    case 'beforeOrder':
      return texts.installmentsBeforeOrder.replace('{n}', String(problem.n));
    case 'sum':
      return texts.installmentsSum.replace('{sum}', money(problem.sum)).replace('{total}', money(problem.total));
    default:
      return texts.installmentsRequired;
  }
}

/**
 * O total a pagar mudou (saldo cancelado, IBS e CBS recalculados): cada parcela muda na mesma proporção, com o
 * mesmo vencimento; os centavos do arredondamento entram na última. Total zero = sem parcelas.
 */
export function scaleInstallments<T extends { value: number }>(rows: T[], total: number): T[] {
  if (toCents(total) <= 0) return [];
  const before = rows.reduce((sum, row) => sum + toCents(row.value), 0);
  if (rows.length === 0 || before <= 0 || before === toCents(total)) return rows;
  let used = 0;
  return rows.map((row, index) => {
    const cents = index === rows.length - 1 ? toCents(total) - used : Math.floor((toCents(row.value) * toCents(total)) / before);
    used += cents;
    return { ...row, value: cents / 100 };
  });
}

/** Situação de uma parcela do título a pagar. */
export type InstallmentPaymentStatus = 'paid' | 'partial' | 'overdue' | 'open';

/** Paga (saldo zero), paga em parte, vencida (nada pago e vencimento antes de hoje) ou em aberto. */
export function installmentPaymentStatus(
  installment: { value: number; balance: number; due_date: string },
  today: string
): InstallmentPaymentStatus {
  const balance = toCents(installment.balance);
  if (balance <= 0) return 'paid';
  if (balance < toCents(installment.value)) return 'partial';
  return installment.due_date.slice(0, 10) < today ? 'overdue' : 'open';
}
