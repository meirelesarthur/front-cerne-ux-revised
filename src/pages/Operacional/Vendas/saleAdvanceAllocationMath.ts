// Aritmética do rateio do Adiantamento da Venda (front oficial UT-000835; 29/12/2026), pura para ser testável:
// arredonda a 2 casas e, quando os percentuais fecham 100%, põe a diferença de centavos nas linhas de maior resto,
// para a soma bater exatamente com o valor do título.

export const CENT_TOLERANCE = 0.005;

export function round2(value: number): number {
  return Number((Number.isFinite(value) ? value : 0).toFixed(2));
}

/** Percentual (2 casas) que `value` representa de `amount`; 0 quando não há título. */
export function percentOf(value: number, amount: number): number {
  if (!(amount > 0)) return 0;
  return round2((value / amount) * 100);
}

/** Valor (2 casas) correspondente a `percent` de `amount`. */
export function valueFromPercent(percent: number, amount: number): number {
  if (!(amount > 0)) return 0;
  return round2((percent / 100) * amount);
}

export function distributeValues(total: number, percents: number[]): number[] {
  const raw = percents.map((p) => (p / 100) * total);
  const rounded = raw.map((v) => round2(v));
  let diff = round2(total - round2(rounded.reduce((a, b) => a + b, 0)));

  if (diff !== 0) {
    const rests = raw.map((v, index) => ({ index, decimal: v - rounded[index] }));
    if (diff > 0) rests.sort((a, b) => b.decimal - a.decimal);
    else rests.sort((a, b) => a.decimal - b.decimal);

    let i = 0;
    while (Math.abs(diff) >= 0.01 && i < rests.length) {
      const step = diff > 0 ? 0.01 : -0.01;
      rounded[rests[i].index] = round2(rounded[rests[i].index] + step);
      diff = round2(diff - step);
      i += 1;
    }
  }

  return rounded;
}

/**
 * Valores depois de digitar `percent` na linha `index`. Se os percentuais fecham 100%, todas as linhas recebem a
 * distribuição (com o ajuste de centavos); senão só a linha digitada muda.
 */
export function applyPercentChange(
  values: Array<number | null | undefined>,
  index: number,
  percent: number,
  amount: number
): { values: number[]; distributed: boolean } {
  const current = values.map((v) => round2(Number(v) || 0));
  const percents = current.map((v, i) => (i === index ? percent : percentOf(v, amount)));
  const totalPercent = percents.reduce((a, b) => a + b, 0);

  if (amount > 0 && Math.abs(totalPercent - 100) < CENT_TOLERANCE) {
    return { values: distributeValues(amount, percents), distributed: true };
  }

  const next = [...current];
  next[index] = valueFromPercent(percent, amount);
  return { values: next, distributed: false };
}
