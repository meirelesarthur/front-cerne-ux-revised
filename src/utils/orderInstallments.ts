// src/utils/orderInstallments.ts
// -----------------------------------------------------------------------------
// Cálculo PURO do cronograma de parcelas do Pedido (front oficial, UT-000833; 29/12/2026): quando há entrada
// (`has_input` com `input_value` E `input_date`), a parcela 1 é a ENTRADA (data e valor dela) e as demais dividem
// `total − entrada` em `qtdInstallments` linhas a partir do 1º vencimento + intervalo; a diferença de centavos fica na
// ÚLTIMA parcela. Soma (entrada incluída) = total. Reutiliza `budgetInstallments.ts` (do orçamento) sem alterá-lo.
// -----------------------------------------------------------------------------

import { calcInstallments } from '@/utils/budgetInstallments';
import type { BudgetInstallmentRow } from '@/utils/budgetInstallments';

export interface CalcOrderInstallmentsInput {
  total: number;
  hasInput: boolean;
  inputDate: string | null;
  inputValue: number | null;
  qtdInstallments: number;
  firstInstallment: string | null;
  intervalDays: number;
}

function round2(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

/** A primeira linha do cronograma é a entrada? (exige data e valor maior que zero) */
export function hasEntryRow(
  input: Pick<CalcOrderInstallmentsInput, 'hasInput' | 'inputDate' | 'inputValue'>
): boolean {
  return !!input.hasInput && !!input.inputDate && (Number(input.inputValue) || 0) > 0;
}

export function calcOrderInstallments(input: CalcOrderInstallmentsInput): BudgetInstallmentRow[] {
  const entry = hasEntryRow(input);
  const entryValue = entry ? round2(Number(input.inputValue)) : 0;

  const financed = calcInstallments({
    total: input.total,
    inputValue: entry ? entryValue : null,
    qtdInstallments: input.qtdInstallments,
    firstInstallment: input.firstInstallment,
    intervalDays: input.intervalDays,
  });

  if (!entry) return financed;

  return [{ date: input.inputDate as string, value: entryValue }, ...financed];
}
