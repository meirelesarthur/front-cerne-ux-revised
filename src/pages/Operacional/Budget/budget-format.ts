// src/pages/Operacional/Budget/budget-format.ts
// Formatação de leitura do orçamento (visualização e link público): quantidade em pt-BR com separador de milhar e até
// 4 casas, sem zeros à direita (2400 → "2.400"; 12,5 → "12,5"). Refino de 22/12/2026.

/**
 * Quantidade do item para leitura.
 * @param {number|string|null|undefined} value - quantidade gravada.
 * @return {string} quantidade formatada ou "—".
 */
export function formatBudgetQuantity(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);
  return n.toLocaleString('pt-BR', { maximumFractionDigits: 4 });
}
