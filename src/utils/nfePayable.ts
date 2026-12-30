// src/utils/nfePayable.ts
// -----------------------------------------------------------------------------
// Regras PURAS do "total a receber" da NF-e (29/12/2026, front oficial): igual ao total da nota enquanto a regra do
// ano da emissão não soma IBS/CBS/IS, e maior quando soma. As parcelas fecham com ele. A tela e o simulador usam as
// mesmas funções.
// -----------------------------------------------------------------------------

/** Diferença mínima (meio centavo) para considerar dois valores em reais diferentes. */
const MONEY_EPSILON = 0.005;

const roundMoney = (value: number): number => Math.round(value * 100) / 100;

/** `true` quando o total a receber difere do total da nota (a regra do ano soma IBS/CBS/IS). */
export function payableDiffers(
  amount: number | null | undefined,
  payable: number | null | undefined
): boolean {
  if (payable === null || payable === undefined || !Number.isFinite(Number(payable))) return false;
  return Math.abs(Number(payable) - (Number(amount) || 0)) > MONEY_EPSILON;
}

/** Total que as parcelas devem fechar: o total a receber, quando há; senão, o total da nota. */
export function installmentsTarget(
  amount: number | null | undefined,
  payable: number | null | undefined
): number {
  return roundMoney(payableDiffers(amount, payable) ? Number(payable) : Number(amount) || 0);
}

/** `true` quando a soma fecha com o total, na tolerância de 0,01 por parcela. */
export function installmentsSumMatches(sum: number, count: number, total: number): boolean {
  return Math.abs(sum - total) <= Math.max(count, 1) * 0.01 + 1e-9;
}

export interface InstallmentRow {
  due_date: string | null;
  value: number | null;
}

/**
 * Redistribui o total pelas parcelas atuais, mantendo a quantidade e os vencimentos; divide em centavos e a sobra vai
 * na última.
 */
export function redistributeInstallments<T extends InstallmentRow>(rows: T[], total: number): T[] {
  const count = rows.length;
  if (count === 0) return [];
  const cents = Math.round((Number(total) || 0) * 100);
  const share = Math.floor(cents / count);
  const last = cents - share * (count - 1);
  return rows.map((row, index) => ({
    ...row,
    value: (index === count - 1 ? last : share) / 100,
  }));
}
