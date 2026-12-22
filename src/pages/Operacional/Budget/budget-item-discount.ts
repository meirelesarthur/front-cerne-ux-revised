// src/pages/Operacional/Budget/budget-item-discount.ts
// -----------------------------------------------------------------------------
// UT-000942 — cálculo do "Desconto (%)" do item do orçamento (apoio visual
// client-only, nunca no payload). Fora do `BudgetItemsEditor` para o form
// pai usar na hidratação de edição sem depender do editor.
// -----------------------------------------------------------------------------

function roundTo2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * UT-000942 — "Desconto (%)" da linha (`_card-item.blade.php:47`), mesma
 * fórmula de `OrderItemRow`. Sem base (`quantity×amount=0`) é 0, nunca
 * `NaN`/`Infinity`.
 * @param {number} discount - Desconto em valor da linha.
 * @param {number} base - `quantity × amount` da linha.
 * @return {number} Percentual arredondado em 2 casas.
 */
export function computeBudgetItemDiscountPercent(discount: number, base: number): number {
  if (base <= 0) return 0;
  return roundTo2((discount / base) * 100);
}

/**
 * UT-000942 — inverso: Desconto em valor a partir do percentual.
 * @param {number} percent - Percentual (0–100).
 * @param {number} base - `quantity × amount` da linha.
 * @return {number} Desconto arredondado em 2 casas.
 */
export function computeBudgetItemDiscountFromPercent(percent: number, base: number): number {
  if (base <= 0) return 0;
  return roundTo2((percent / 100) * base);
}
