import { describe, expect, it } from 'vitest';

import { receiptState } from './purchaseOrderLines';
import {
  applyReceipt,
  conferenceReceipt,
  invoiceMatchKey,
  matchInvoice,
  type MatchInvoiceInput,
  PRICE_TOLERANCE_PERCENT,
  priceDiffPercent,
  validateConference,
} from './purchaseOrderReceiving';

const COMPRA = 'op-defensivos';
const BONUS = 'op-bonificacao';

// A 0030 de demonstração: 10 galões em compra e 2 do mesmo produto em bonificação.
const lines = [
  { uuid: 'l1', product: 'Adjuvante Fixa+ 5 L', operation_uuid: COMPRA, quantity: 10, received_quantity: 0, cancelled: false, unit_price: 89 },
  {
    uuid: 'l2',
    product: 'Adjuvante Fixa+ 5 L',
    operation_uuid: BONUS,
    quantity: 2,
    received_quantity: 0,
    cancelled: false,
    unit_price: 89,
    generates_financial: false,
  },
];

const base = (over: Partial<MatchInvoiceInput> = {}): MatchInvoiceInput => ({
  order_provider_uuid: 'agronutri',
  invoice_provider_uuid: 'agronutri',
  invoice_number: '1234',
  invoice_series: '1',
  existing: [],
  lines,
  items: [
    { key: 'a', product: 'Adjuvante Fixa+ 5 L', operation_uuid: COMPRA, quantity: 8, unit_price: 89 },
    { key: 'b', product: 'adjuvante fixa+ 5 l', operation_uuid: BONUS, quantity: 1, unit_price: 0 },
  ],
  ...over,
});

describe('invoiceMatchKey e priceDiffPercent', () => {
  it('produto sem acento e sem caixa + operação', () => {
    expect(invoiceMatchKey(' Ureia  45% ', 'x')).toBe(invoiceMatchKey('uréia 45%', 'x'));
    expect(invoiceMatchKey('Ureia', 'x')).not.toBe(invoiceMatchKey('Ureia', 'y'));
  });

  it('diferença em %', () => {
    expect(priceDiffPercent(89, 92)).toBe(3.37);
    expect(priceDiffPercent(89, 89)).toBe(0);
    expect(priceDiffPercent(0, 10)).toBeNull();
  });
});

describe('matchInvoice — casamento nota × ordem (C-12, C-17; ESP-19)', () => {
  it('casa item a item, compra e bonificação separadas, e baixa o saldo de cada linha', () => {
    const match = matchInvoice(base());
    expect(match.rows.map((row) => [row.line?.uuid, row.status])).toEqual([
      ['l1', 'ok'],
      ['l2', 'ok'],
    ]);
    expect(match.blocked).toBe(false);
    expect(match.needs_approval).toBe(false);
    expect(match.receive).toEqual({ l1: 8, l2: 1 });
    // Valor da nota: só o que gera financeiro (a bonificação fica fora).
    expect(match.value).toBe(712);
    const after = applyReceipt(lines, match.receive);
    expect(after.map((line) => line.received_quantity)).toEqual([8, 1]);
    // Saldo em alguma linha: a Ordem segue "Parcialmente recebida".
    expect(receiptState(after)).toBe('partial');
  });

  it('fornecedor diferente do da Ordem bloqueia', () => {
    const match = matchInvoice(base({ invoice_provider_uuid: 'campoforte' }));
    expect(match).toMatchObject({ supplier_mismatch: true, blocked: true, block_reason: 'supplier', needs_approval: false });
  });

  it('a mesma nota (número + série) já vinculada bloqueia', () => {
    expect(matchInvoice(base({ existing: [{ number: '1234', series: '1' }] })).block_reason).toBe('duplicate');
    expect(matchInvoice(base({ existing: [{ number: '1234', series: '2' }] })).blocked).toBe(false);
  });

  it('quantidade acima do saldo bloqueia (somando dois itens na mesma linha)', () => {
    const match = matchInvoice(
      base({
        items: [
          { key: 'a', product: 'Adjuvante Fixa+ 5 L', operation_uuid: COMPRA, quantity: 6, unit_price: 89 },
          { key: 'c', product: 'Adjuvante Fixa+ 5 L', operation_uuid: COMPRA, quantity: 5, unit_price: 89 },
        ],
      })
    );
    expect(match.rows.map((row) => row.status)).toEqual(['ok', 'overBalance']);
    expect(match.block_reason).toBe('overBalance');
  });

  it('item sem linha de mesmo produto e operação bloqueia (bonificação não casa com compra)', () => {
    const match = matchInvoice(
      base({
        lines: [lines[0]],
        items: [{ key: 'b', product: 'Adjuvante Fixa+ 5 L', operation_uuid: BONUS, quantity: 1, unit_price: 0 }],
      })
    );
    expect(match.rows[0]).toMatchObject({ status: 'unmatched', line: null });
    expect(match.block_reason).toBe('unmatched');
  });

  it(`preço acima da tolerância (${PRICE_TOLERANCE_PERCENT}%) marca a linha e manda para a aprovação`, () => {
    const match = matchInvoice(
      base({ items: [{ key: 'a', product: 'Adjuvante Fixa+ 5 L', operation_uuid: COMPRA, quantity: 10, unit_price: 92 }] })
    );
    expect(match.rows[0]).toMatchObject({ status: 'priceAbove', price_diff_percent: 3.37 });
    expect(match.blocked).toBe(false);
    expect(match.needs_approval).toBe(true);
  });

  it('dentro da tolerância confere; abaixo só destaca; bonificação não confere preço', () => {
    const within = matchInvoice(
      base({ items: [{ key: 'a', product: 'Adjuvante Fixa+ 5 L', operation_uuid: COMPRA, quantity: 1, unit_price: 90.5 }] })
    );
    expect(within.rows[0].status).toBe('ok');
    const below = matchInvoice(
      base({ items: [{ key: 'a', product: 'Adjuvante Fixa+ 5 L', operation_uuid: COMPRA, quantity: 1, unit_price: 80 }] })
    );
    expect(below.rows[0].status).toBe('priceBelow');
    expect(below.needs_approval).toBe(false);
    const bonus = matchInvoice(
      base({ items: [{ key: 'b', product: 'Adjuvante Fixa+ 5 L', operation_uuid: BONUS, quantity: 1, unit_price: 500 }] })
    );
    expect(bonus.rows[0]).toMatchObject({ status: 'ok', price_diff_percent: null });
  });

  it('bloqueio vence a aprovação; nota sem quantidade não vincula', () => {
    const both = matchInvoice(
      base({
        invoice_provider_uuid: 'campoforte',
        items: [{ key: 'a', product: 'Adjuvante Fixa+ 5 L', operation_uuid: COMPRA, quantity: 1, unit_price: 120 }],
      })
    );
    expect(both.needs_approval).toBe(false);
    const empty = matchInvoice(
      base({ items: [{ key: 'a', product: 'Adjuvante Fixa+ 5 L', operation_uuid: COMPRA, quantity: 0, unit_price: 89 }] })
    );
    expect(empty.rows[0].status).toBe('empty');
    expect(empty.block_reason).toBe('empty');
  });

  it('linha cancelada não recebe nota', () => {
    const match = matchInvoice(
      base({
        lines: [{ ...lines[0], cancelled: true }],
        items: [{ key: 'a', product: 'Adjuvante Fixa+ 5 L', operation_uuid: COMPRA, quantity: 1, unit_price: 89 }],
      })
    );
    expect(match.block_reason).toBe('unmatched');
  });
});

describe('conferência física — não mexe no saldo, salvo serviço sem nota', () => {
  const orderLines = [
    { uuid: 'p', quantity: 5000, received_quantity: 0, cancelled: false, cost_mode: 'purchase' as const },
    { uuid: 's', quantity: 420, received_quantity: 0, cancelled: false, cost_mode: 'service' as const },
  ];

  it('produto conferido não baixa o saldo, nem marcado "concluir"', () => {
    expect(conferenceReceipt(orderLines, [{ item_uuid: 'p', quantity: 2000, concludes: true }])).toEqual({});
  });

  it('serviço sem nota marcado "concluir" baixa o saldo da linha', () => {
    expect(conferenceReceipt(orderLines, [{ item_uuid: 's', quantity: 420, concludes: true }])).toEqual({ s: 420 });
    expect(conferenceReceipt(orderLines, [{ item_uuid: 's', quantity: 420 }])).toEqual({});
  });

  it('validação: quem conferiu, data, alguma quantidade e o saldo do serviço concluído', () => {
    const ok = { checked_by_uuid: 'u', checked_at: '2026-12-02', items: [{ item_uuid: 'p', quantity: 10 }] };
    expect(validateConference(ok, orderLines)).toBeNull();
    expect(validateConference({ ...ok, checked_by_uuid: null }, orderLines)).toBe('person');
    expect(validateConference({ ...ok, checked_at: '' }, orderLines)).toBe('date');
    expect(validateConference({ ...ok, items: [{ item_uuid: 'p', quantity: 0 }] }, orderLines)).toBe('items');
    expect(
      validateConference({ ...ok, items: [{ item_uuid: 's', quantity: 500, concludes: true }] }, orderLines)
    ).toBe('overBalance');
    // Produto acima do pedido na conferência não bloqueia (é só o registro da chegada).
    expect(validateConference({ ...ok, items: [{ item_uuid: 'p', quantity: 6000, concludes: true }] }, orderLines)).toBeNull();
  });
});
