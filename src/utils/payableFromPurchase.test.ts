import { describe, expect, it } from 'vitest';

import { languageFiscalKit } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languagePayables } from '@/constants/languages/languagePtBr/languagePayables';

import {
  orderFinancialAction,
  orderPayableBase,
  type PayableDraft,
  payableFromPurchase,
  type PayableKey,
  type PayableProblemTexts,
  payableProblemText,
} from './payableFromPurchase';

const TEXTS: PayableProblemTexts = { ...languagePayables.problems, apportionment: languageFiscalKit.apportionment.errors };

const MAO = { uuid: 'cat-mao', name: 'Mão de obra', classification: 'custeio' as const };
const CAFE = { uuid: 'cc-cafe', name: 'Café — Boa Vista' };
const GERAL = { uuid: 'cc-geral', name: 'Geral — Boa Vista' };

const orderDraft = (patch: Partial<PayableDraft> = {}): PayableDraft => ({
  origin: 'order',
  order: { uuid: 'ord-20', code: '0020', status: 8, invoices: 0 },
  provider_uuid: 'prov-cerrado',
  value: 9600,
  stock: 0,
  installments: [{ seq: 1, due_date: '2026-12-10', value: 9600 }],
  apportionment: [{ category: MAO, cost_center: CAFE, value: 9600, percent: 100 }],
  ...patch,
});

describe('título a pagar nascido da compra (ESP-19 aceite 6; ESP-25 aceites 3 e 4)', () => {
  it('a ordem recebida, sem nota e sem título, gera o título', () => {
    expect(payableFromPurchase(orderDraft(), [])).toBeNull();
  });

  it('um título só: a nota que já tem título não gera outro, com a mesma frase', () => {
    const existing: PayableKey[] = [{ origin: 'document', document_uuid: 'rd-7', order_uuid: 'ord-12' }];
    const problem = payableFromPurchase(
      {
        origin: 'document',
        document: { uuid: 'rd-7', label: 'NF-e 77310 · Série 1' },
        order: { uuid: 'ord-12', code: '0012' },
        provider_uuid: 'prov-agronutri',
        value: 69600,
        stock: 69600,
        installments: [{ seq: 1, due_date: '2026-12-15', value: 69600 }],
        apportionment: [],
      },
      existing
    );
    expect(problem).toEqual({ kind: 'documentHasPayable', document: 'NF-e 77310 · Série 1' });
    expect(payableProblemText(problem!, TEXTS)).toBe('A nota NF-e 77310 · Série 1 já tem título a pagar.');
  });

  it('um título só: a ordem que já gerou o título não gera outro', () => {
    const problem = payableFromPurchase(orderDraft(), [{ origin: 'order', document_uuid: null, order_uuid: 'ord-20' }]);
    expect(payableProblemText(problem!, TEXTS)).toBe('A ordem 0020 já tem título a pagar.');
  });

  it('com nota vinculada, o financeiro nasce da nota (sem segundo título)', () => {
    expect(payableFromPurchase(orderDraft(), [{ origin: 'document', document_uuid: 'rd-9', order_uuid: 'ord-20' }])).toEqual({
      kind: 'orderHasInvoice',
      code: '0020',
    });
    const problem = payableFromPurchase(orderDraft({ order: { uuid: 'ord-20', code: '0020', status: 8, invoices: 1 } }), []);
    expect(payableProblemText(problem!, TEXTS)).toBe('A ordem 0020 tem nota vinculada: o título nasce da nota.');
  });

  it('a ordem ainda aguardando a entrega não gera título', () => {
    const problem = payableFromPurchase(orderDraft({ order: { uuid: 'ord-16', code: '0016', status: 6, invoices: 0 } }), []);
    expect(payableProblemText(problem!, TEXTS)).toBe('A ordem 0016 ainda não foi recebida.');
  });

  it('fornecedor e valor são obrigatórios', () => {
    expect(payableFromPurchase(orderDraft({ provider_uuid: null }), [])).toEqual({ kind: 'provider' });
    expect(payableFromPurchase(orderDraft({ value: 0, installments: [], apportionment: [] }), [])).toEqual({ kind: 'value' });
  });

  it('as parcelas fecham o valor do título', () => {
    const problem = payableFromPurchase(orderDraft({ installments: [{ seq: 1, due_date: '2026-12-10', value: 9000 }] }), []);
    expect(problem?.kind).toBe('installments');
    // O formato de moeda usa espaço inseparável depois de "R$".
    expect(payableProblemText(problem!, TEXTS).replace(/ /g, ' ')).toBe('As parcelas somam R$ 9.000,00 e o título, R$ 9.600,00.');
  });

  it('o rateio fecha 100% e o valor que entra no custo agora (sem a parte de estoque)', () => {
    const problem = payableFromPurchase(
      orderDraft({
        apportionment: [
          { category: MAO, cost_center: CAFE, value: 4800, percent: 50 },
          { category: MAO, cost_center: GERAL, value: 4000, percent: 41.67 },
        ],
      }),
      []
    );
    expect(problem?.kind).toBe('apportionment');
    expect(payableProblemText(problem!, TEXTS)).toBe('O rateio soma 91,67% (diferença de 8,33%).');
    // Título só de estoque: sem rateio, e passa.
    expect(payableFromPurchase(orderDraft({ stock: 9600, apportionment: [] }), [])).toBeNull();
  });
});

describe('o que a ordem já sabe ("Gerar financeiro", ESP-25 regra 5)', () => {
  it('valor recebido das linhas financeiras, parcelas da ordem e rateio da linha (Do documento)', () => {
    const base = orderPayableBase(
      {
        items: [
          {
            received_quantity: 40,
            unit_price: 240,
            cost_mode: 'service',
            apportionment: [
              { category: MAO, cost_center: CAFE, percent: 70 },
              { category: MAO, cost_center: GERAL, percent: 30 },
            ],
          },
          { received_quantity: 2, unit_price: 89, generates_financial: false, cost_mode: 'bonus' },
        ],
        installments: [
          { seq: 1, due_date: '2026-12-10', value: 4800, status: 'open' },
          { seq: 2, due_date: '2027-01-09', value: 4800, status: 'open' },
        ],
      },
      '2027-01-02'
    );
    expect(base.value).toBe(9600);
    expect(base.stock).toBe(0);
    expect(base.installments).toEqual([
      { seq: 1, due_date: '2026-12-10', value: 4800 },
      { seq: 2, due_date: '2027-01-09', value: 4800 },
    ]);
    expect(base.apportionment.map((line) => [line.cost_center?.uuid, line.value, line.percent, line.origin])).toEqual([
      ['cc-cafe', 6720, 70, 'document'],
      ['cc-geral', 2880, 30, 'document'],
    ]);
  });

  it('item de armazém fica na parte de estoque, fora do rateio; sem parcelas, uma no vencimento padrão', () => {
    const base = orderPayableBase(
      { items: [{ received_quantity: 10, unit_price: 50, cost_mode: 'warehouse' }], installments: [] },
      '2027-01-02'
    );
    expect(base).toEqual({ value: 500, stock: 500, installments: [{ seq: 1, due_date: '2027-01-02', value: 500 }], apportionment: [] });
  });

  it('frete, seguro, outras despesas e IBS/CBS do recebido entram no valor, na parte de estoque e no rateio', () => {
    const base = orderPayableBase(
      {
        items: [
          { received_quantity: 10, unit_price: 50, cost_mode: 'warehouse' },
          { received_quantity: 1, unit_price: 500, cost_mode: 'service', apportionment: [{ category: MAO, cost_center: CAFE, percent: 100 }] },
        ],
        installments: [],
        extras: 100.01,
      },
      '2027-01-02'
    );
    expect(base.value).toBe(1100.01);
    expect(base.installments).toEqual([{ seq: 1, due_date: '2027-01-02', value: 1100.01 }]);
    expect(base.stock + base.apportionment.reduce((sum, line) => sum + line.value, 0)).toBeCloseTo(1100.01, 2);
  });

  it('a ação da ordem: gerar, ver o título ou nada', () => {
    expect(orderFinancialAction({ status: 8, invoices: 0, value: 9600, payable: null })).toBe('generate');
    expect(orderFinancialAction({ status: 9, invoices: 0, value: 9600, payable: null })).toBe('generate');
    expect(orderFinancialAction({ status: 8, invoices: 0, value: 9600, payable: { origin: 'order' } })).toBe('view');
    expect(orderFinancialAction({ status: 8, invoices: 1, value: 1300, payable: { origin: 'document' } })).toBeNull();
    expect(orderFinancialAction({ status: 6, invoices: 0, value: 54600, payable: null })).toBeNull();
    expect(orderFinancialAction({ status: 8, invoices: 0, value: 0, payable: null })).toBeNull();
  });
});
