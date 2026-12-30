// src/pages/Operacional/Budget/budget-payable.ts
// -----------------------------------------------------------------------------
// UT-001215 (VI-5, parte orçamento) — total a PAGAR do orçamento. Regras PURAS (sem React):
//   - cada forma de pagamento cobre o total a pagar (`total_payable`), não o total sem tributos. Com a chave do ano
//     "Soma no total" = Não, `total_payable = total` e nada muda (2026);
//   - sem mudança fiscal desde a gravação, a base é o `total_payable` salvo; com mudança e a chave Sim, é a estimativa
//     "total local + tributos da última gravação" (a API recalcula ao salvar e confere); sem chave, o total local (P5);
//   - a recusa 422 `budget.payments_total` traz `expected_total`: o botão "Usar R$ X" põe esse valor nas formas (P4:
//     só pelo botão, nunca sozinho). A sobreposição vale enquanto o total local for o mesmo da recusa.
// -----------------------------------------------------------------------------

import { isAxiosError } from 'axios';

import type { BudgetData } from '@/@types/v2/Budgets';

/** Código da recusa das formas de pagamento (`BudgetPaymentsTotalException::CODE`). */
export const BUDGET_PAYMENTS_TOTAL_CODE = 'budget.payments_total';

function roundTo2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** O que a tela sabe da última gravação. */
export type BudgetPayableSaved = Pick<
  BudgetData,
  'total_payable' | 'taxes_total' | 'taxes_in_total'
>;

/** Valor posto pelo botão "Usar R$ X" depois da recusa 422 (vale enquanto o total local não mudar). */
export interface BudgetPayableOverride {
  value: number;
  localTotal: number;
}

export interface BudgetPayableInput {
  /** Total sem tributos calculado no formulário (itens + frete). */
  localTotal: number;
  /** Orçamento gravado (ausente no novo). */
  saved?: BudgetPayableSaved | null;
  /** Houve mudança fiscal desde a gravação. */
  fiscalDirty: boolean;
  /** Valor do botão "Usar R$ X". */
  override?: BudgetPayableOverride | null;
}

/**
 * Base de cada forma de pagamento: o total a pagar.
 * @param {BudgetPayableInput} input - total local, gravação, mudança fiscal e sobreposição do botão.
 * @return {number} valor que cada forma de pagamento cobre.
 */
export function budgetPayableBase({
  localTotal,
  saved,
  fiscalDirty,
  override,
}: BudgetPayableInput): number {
  const local = roundTo2(localTotal);
  if (override && Math.abs(override.localTotal - local) < 0.005) return roundTo2(override.value);
  if (!saved) return local;
  if (!fiscalDirty) {
    return typeof saved.total_payable === 'number' ? roundTo2(saved.total_payable) : local;
  }
  if (saved.taxes_in_total) return roundTo2(local + (Number(saved.taxes_total) || 0));
  return local;
}

/**
 * A base é uma estimativa (tributos da última gravação somados a um total que mudou)?
 * @param {BudgetPayableInput} input - mesmos dados de `budgetPayableBase`.
 * @return {boolean} `true` quando a tela deve avisar que o valor será recalculado ao salvar.
 */
export function budgetPayableIsEstimate({
  localTotal,
  saved,
  fiscalDirty,
  override,
}: BudgetPayableInput): boolean {
  if (override && Math.abs(override.localTotal - roundTo2(localTotal)) < 0.005) return false;
  return !!saved?.taxes_in_total && fiscalDirty;
}

/** Leitura da recusa 422 `budget.payments_total`. */
export interface BudgetPaymentsTotalError {
  expectedTotal: number;
  taxesInTotal: boolean;
  /** `payments.N.total` → frase da API. */
  fieldErrors: Record<string, string>;
}

/**
 * Lê a recusa das formas de pagamento (422 com `code = budget.payments_total`).
 * @param {unknown} error - erro do axios.
 * @return {BudgetPaymentsTotalError|null} total esperado e erros por campo, ou `null` se for outro erro.
 */
export function readBudgetPaymentsTotalError(error: unknown): BudgetPaymentsTotalError | null {
  if (!isAxiosError(error) || error.response?.status !== 422) return null;
  const body = (error.response.data ?? {}) as {
    code?: string;
    data?: { expected_total?: number; taxes_in_total?: boolean } | null;
    errors?: Record<string, unknown> | null;
  };
  if (body.code !== BUDGET_PAYMENTS_TOTAL_CODE) return null;
  const expectedTotal = Number(body.data?.expected_total);
  if (!Number.isFinite(expectedTotal)) return null;
  const fieldErrors: Record<string, string> = {};
  Object.entries(body.errors ?? {}).forEach(([field, messages]) => {
    const message = Array.isArray(messages)
      ? messages.find((m) => typeof m === 'string')
      : messages;
    if (/^payments\.\d+\.total$/.test(field) && typeof message === 'string') {
      fieldErrors[field] = message;
    }
  });
  return {
    expectedTotal: roundTo2(expectedTotal),
    taxesInTotal: !!body.data?.taxes_in_total,
    fieldErrors,
  };
}

/**
 * Ano da data do orçamento (`YYYY-MM-DD`), para o texto "não compõe o total em {ano}".
 * @param {string|null|undefined} date - data do orçamento.
 * @return {string} ano, ou vazio sem data.
 */
export function budgetYear(date: string | null | undefined): string {
  return date ? date.slice(0, 4) : '';
}
