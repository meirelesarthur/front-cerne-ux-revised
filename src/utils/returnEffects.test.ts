// Estoque e título da devolução (29/12/2026, front oficial): compensação da última parcela para a primeira, crédito
// pelo excedente, abatimento na venda e o que o cancelamento desfaz. Fictício.
import { describe, expect, it } from 'vitest';

import { cancelEffectLines, effectAmount, returnEffects, returnEffectsPreview } from './returnEffects';

const title = {
  number: 'CP-001',
  installments: [
    { label: '1/2', balance: 600 },
    { label: '2/2', balance: 400 },
  ],
};
const lines = [
  { description: 'Herbicida', quantity: 10 },
  { description: 'Adubo', quantity: 0 },
];

describe('devolução de compra', () => {
  it('baixa o estoque e compensa da última parcela para a primeira', () => {
    const effects = returnEffects({ kind: 'entry', total: 500, lines, title });
    expect(effects.map((e) => [e.kind, e.installment_label, e.quantity ?? e.amount])).toEqual([
      ['stock_out', null, 10],
      ['payable_compensation', '2/2', 400],
      ['payable_compensation', '1/2', 100],
    ]);
  });

  it('o que passa do saldo vira crédito por devolução; parcela paga não é compensada', () => {
    const paid = { ...title, installments: [{ label: '1/2', balance: 0 }, { label: '2/2', balance: 400 }] };
    expect(returnEffectsPreview({ kind: 'entry', total: 1000, lines, title: paid })).toEqual({
      stock_items: 1,
      title_amount: 400,
      title_label: 'CP-001',
      compensation_amount: 400,
      credit: { amount: 600 },
    });
  });

  it('nota sem título só mexe no estoque', () => {
    expect(returnEffects({ kind: 'entry', total: 500, lines, title: null }).map((e) => e.kind)).toEqual(['stock_out']);
  });
});

describe('devolução de venda', () => {
  it('volta o estoque, abate o título e deixa o excedente como crédito a tratar', () => {
    const effects = returnEffects({ kind: 'sale', total: 1200, lines, title });
    expect(effects.map((e) => e.kind)).toEqual(['stock_in', 'income_reduction', 'income_reduction', 'credit_pending']);
    expect(effectAmount(effects, 'credit_pending')).toBe(200);
    // A prévia da venda não promete crédito.
    expect(returnEffectsPreview({ kind: 'sale', total: 1200, lines, title })).toMatchObject({
      title_amount: 1000,
      compensation_amount: 0,
      credit: null,
    });
  });
});

describe('cancelamento', () => {
  const texts = {
    summaryStockBack: 'estoque volta',
    summaryStockOut: 'estoque sai',
    summaryIncome: 'abatimento',
    summaryCredit: 'crédito a tratar',
    summaryReturnCredit: 'crédito {amount}',
    summaryCompensation: 'compensação {amount}',
  };
  const money = (value: number) => `R$ ${value}`;

  it('uma frase por efeito vigente; o já desfeito não entra', () => {
    const effects = returnEffects({ kind: 'entry', total: 1100, lines, title });
    expect(cancelEffectLines(effects, texts, money)).toEqual(['estoque volta', 'compensação R$ 1000', 'crédito R$ 100']);
    expect(cancelEffectLines(effects.map((e) => ({ ...e, reversed: true })), texts, money)).toEqual([]);
  });
});
