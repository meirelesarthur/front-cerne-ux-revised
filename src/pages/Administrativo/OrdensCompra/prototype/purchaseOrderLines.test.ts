import { describe, expect, it } from 'vitest';

import {
  financialTotal,
  lineBalance,
  lineIsFinancial,
  nonFinancialTotal,
  orderReceivedExtras,
  orderTotals,
  pendingLines,
  receiptState,
} from './purchaseOrderLines';

// Exemplo da reunião de 01/12/2026: 10 em compra e 2 em bonificação do mesmo produto.
const purchase = { quantity: 10, unit_price: 89, received_quantity: 0, cancelled: false, generates_financial: true };
const bonus = { quantity: 2, unit_price: 89, received_quantity: 0, cancelled: false, generates_financial: false };

describe('purchaseOrderLines (Onda 5)', () => {
  it('saldo por linha: quantidade menos recebido; cancelada não tem saldo', () => {
    expect(lineBalance({ ...purchase, received_quantity: 8 })).toBe(2);
    expect(lineBalance({ ...bonus, received_quantity: 1 })).toBe(1);
    expect(lineBalance({ ...purchase, received_quantity: 12 })).toBe(0);
    expect(lineBalance({ ...purchase, cancelled: true })).toBe(0);
  });

  it('linha sem a informação de financeiro conta como financeira', () => {
    expect(lineIsFinancial({})).toBe(true);
    expect(lineIsFinancial({ generates_financial: false })).toBe(false);
  });

  it('total financeiro só com as linhas que geram financeiro; bonificação fica informativa', () => {
    expect(financialTotal([purchase, bonus])).toBe(890);
    expect(nonFinancialTotal([purchase, bonus])).toBe(178);
    expect(financialTotal([{ quantity: 3, unit_price: 0.1 }])).toBe(0.3);
  });

  it('recebendo 8 e 1, saldos 2 e 1: continua parcialmente recebida', () => {
    const lines = [
      { ...purchase, received_quantity: 8 },
      { ...bonus, received_quantity: 1 },
    ];
    expect(pendingLines(lines)).toBe(2);
    expect(receiptState(lines)).toBe('partial');
  });

  it('só fecha quando todos os saldos chegam a zero', () => {
    expect(receiptState([purchase, bonus])).toBe('none');
    expect(receiptState([{ ...purchase, received_quantity: 10 }, bonus])).toBe('partial');
    expect(receiptState([{ ...purchase, received_quantity: 10 }, { ...bonus, received_quantity: 2 }])).toBe('full');
    expect(receiptState([{ ...purchase, received_quantity: 10 }, { ...bonus, cancelled: true }])).toBe('full');
  });
});

describe('orderReceivedExtras: o que o título soma além do recebido (29/12/2026, como a API)', () => {
  const taxed = { ...purchase, unit_price: 100, received_quantity: 10, tax_value: 90 };

  it('tudo recebido: igual às despesas e ao imposto do total a pagar', () => {
    const expenses = { freight: 50, insurance: 0, other: -20 };
    expect(orderReceivedExtras([taxed], expenses)).toBe(120);
    expect(orderTotals([taxed], expenses).payable).toBe(1120);
  });

  it('metade recebida cobra metade; o saldo cancelado não volta', () => {
    const expenses = { freight: 50, insurance: 0, other: 0 };
    expect(orderReceivedExtras([{ ...taxed, received_quantity: 5 }], expenses)).toBe(70);
    expect(orderReceivedExtras([{ ...taxed, received_quantity: 5, cancelled_quantity: 5 }], expenses)).toBe(95);
  });
});
