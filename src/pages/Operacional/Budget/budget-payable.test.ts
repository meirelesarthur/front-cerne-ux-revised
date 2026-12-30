// U5 (UT-001215) — base das formas de pagamento do orçamento e leitura da recusa 422 `budget.payments_total`.
// Base N: 1 item de R$ 1.000,00, tributos 105,00 (CBS 104 + IBS 1). Escrito sem execução (DEC-483).
import { describe, expect, it } from 'vitest';

import {
  budgetPayableBase,
  budgetPayableIsEstimate,
  budgetYear,
  readBudgetPaymentsTotalError,
} from './budget-payable';

const SAVED_YES = { total_payable: 1105, taxes_total: 105, taxes_in_total: true };
const SAVED_NO = { total_payable: 1000, taxes_total: 105, taxes_in_total: false };

describe('budgetPayableBase', () => {
  it('sem mudança fiscal: o total a pagar salvo', () => {
    expect(budgetPayableBase({ localTotal: 1000, saved: SAVED_YES, fiscalDirty: false })).toBe(
      1105
    );
  });

  it('com mudança e chave Sim: total local + tributos salvos (estimativa)', () => {
    const input = { localTotal: 2000, saved: SAVED_YES, fiscalDirty: true };
    expect(budgetPayableBase(input)).toBe(2105);
    expect(budgetPayableIsEstimate(input)).toBe(true);
  });

  it('chave Não: o total local (2026 não muda)', () => {
    expect(budgetPayableBase({ localTotal: 2000, saved: SAVED_NO, fiscalDirty: true })).toBe(2000);
    expect(budgetPayableBase({ localTotal: 1000, saved: SAVED_NO, fiscalDirty: false })).toBe(1000);
    expect(budgetPayableIsEstimate({ localTotal: 2000, saved: SAVED_NO, fiscalDirty: true })).toBe(
      false
    );
  });

  it('orçamento novo: o total local', () => {
    expect(budgetPayableBase({ localTotal: 1000, saved: null, fiscalDirty: false })).toBe(1000);
  });

  it('API anterior sem `total_payable`: o total local', () => {
    expect(
      budgetPayableBase({ localTotal: 1000, saved: { taxes_total: 0 }, fiscalDirty: false })
    ).toBe(1000);
  });

  it('botão "Usar R$ X": vale só enquanto o total local for o da recusa', () => {
    const override = { value: 1105, localTotal: 1000 };
    expect(budgetPayableBase({ localTotal: 1000, saved: null, fiscalDirty: false, override })).toBe(
      1105
    );
    expect(budgetPayableBase({ localTotal: 1500, saved: null, fiscalDirty: false, override })).toBe(
      1500
    );
  });
});

describe('readBudgetPaymentsTotalError', () => {
  const axios422 = (data: unknown) => ({ isAxiosError: true, response: { status: 422, data } });

  it('lê o total esperado e os erros por forma', () => {
    const result = readBudgetPaymentsTotalError(
      axios422({
        code: 'budget.payments_total',
        data: { expected_total: 1105, total: 1000, taxes_total: 105, taxes_in_total: true },
        errors: { 'payments.0.total': ['Valor diferente do total a pagar.'], date: ['x'] },
      })
    );
    expect(result).toEqual({
      expectedTotal: 1105,
      taxesInTotal: true,
      fieldErrors: { 'payments.0.total': 'Valor diferente do total a pagar.' },
    });
  });

  it('outro 422 ou outro erro: null', () => {
    expect(readBudgetPaymentsTotalError(axios422({ errors: { date: ['x'] } }))).toBeNull();
    expect(readBudgetPaymentsTotalError(new Error('x'))).toBeNull();
  });
});

describe('budgetYear', () => {
  it('ano da data', () => {
    expect(budgetYear('2027-03-01')).toBe('2027');
    expect(budgetYear(null)).toBe('');
  });
});
