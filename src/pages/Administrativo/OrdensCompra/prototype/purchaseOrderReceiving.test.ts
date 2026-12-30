import { describe, expect, it } from 'vitest';

import { receiptState } from './purchaseOrderLines';
import {
  applyReceipt,
  canConcludeLine,
  conferenceDifference,
  conferenceLines,
  conferEntryInvoice,
  conferenceReceipt,
  type EntryConferenceInput,
  type EntryOrderInput,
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

  // 29/12/2026 (front oficial): quem conferiu e a hora são do sistema; os casos "person" e "date" saíram com os campos.
  it('validação: alguma quantidade, e a baixa sem nota com quantidade até o saldo', () => {
    expect(validateConference({ items: [{ item_uuid: 'p', quantity: 10 }] }, orderLines)).toBeNull();
    expect(validateConference({ items: [{ item_uuid: 'p', quantity: 0 }] }, orderLines)).toBe('items');
    expect(validateConference({ items: [{ item_uuid: 's', quantity: 500, concludes: true }] }, orderLines)).toBe('overBalance');
    expect(
      validateConference(
        {
          items: [
            { item_uuid: 'p', quantity: 10 },
            { item_uuid: 's', quantity: null, concludes: true },
          ],
        },
        orderLines
      )
    ).toBe('concludeEmpty');
    // Produto acima do pedido na conferência não bloqueia (é só o registro da chegada).
    expect(validateConference({ items: [{ item_uuid: 'p', quantity: 6000, concludes: true }] }, orderLines)).toBeNull();
  });

  it('linhas da conferência: sai só a cancelada por inteiro; a concluída ainda aceita registro', () => {
    const partial = { ...orderLines[0], cancelled_quantity: 1000 };
    const canceled = { ...orderLines[1], cancelled: true };
    const received = { ...orderLines[1], uuid: 'r', received_quantity: 420 };
    expect(conferenceLines([partial, canceled, received]).map((row) => row.uuid)).toEqual(['p', 'r']);
    expect(canConcludeLine(orderLines[1])).toBe(true);
    expect(canConcludeLine(orderLines[0])).toBe(false);
    expect(canConcludeLine(received)).toBe(false);
  });

  it('diferença do conferido para o saldo: só avisa; sem quantidade ou sem saldo não há', () => {
    expect(conferenceDifference(4, 6)).toBe(-2);
    expect(conferenceDifference(7, 6)).toBe(1);
    expect(conferenceDifference(null, 6)).toBeNull();
    expect(conferenceDifference(3, 0)).toBeNull();
  });
});

describe('conferEntryInvoice — nota de entrada por conferência (C-12; onda F7a)', () => {
  const DIESEL = 'op-combustiveis';
  // A 0031 de demonstração: 5.000 L de diesel a 6,27 e 4 baldes de óleo a 489.
  const order = (over: Partial<EntryOrderInput> = {}): EntryOrderInput => ({
    provider_uuid: 'posto',
    cancelled: false,
    existing: [],
    lines: [
      { uuid: 'd', product: 'Diesel S10', operation_uuid: DIESEL, quantity: 5000, received_quantity: 0, cancelled: false, unit_price: 6.27 },
      { uuid: 'o', product: 'Óleo 15W-40', operation_uuid: DIESEL, quantity: 4, received_quantity: 0, cancelled: false, unit_price: 489 },
    ],
    ...over,
  });
  const input = (over: Partial<EntryConferenceInput> = {}): EntryConferenceInput => ({
    invoice: { provider_uuid: 'posto', number: '5612', series: '1' },
    launched: false,
    order: order(),
    items: [
      { key: '1', product: 'Diesel S10', operation_uuid: DIESEL, quantity: 3000, unit_price: 6.27 },
      { key: '2', product: 'oleo 15w-40', operation_uuid: DIESEL, quantity: 4, unit_price: 489 },
    ],
    ...over,
  });

  it('nota que casa com a ordem: nada a decidir, baixa o saldo e soma o valor', () => {
    const result = conferEntryInvoice(input());
    expect(result.rows.map((row) => [row.line?.uuid, row.status, row.receive])).toEqual([
      ['d', 'ok', 3000],
      ['o', 'ok', 4],
    ]);
    expect(result).toMatchObject({ blocked: false, divergent: 0, undecided: 0, value: 20766 });
    expect(result.receive).toEqual({ d: 3000, o: 4 });
  });

  it('preço acima da ordem (sem tolerância fixa) pede decisão; aceitar lança e baixa o saldo, sem alçada (presunção 9)', () => {
    const items = [{ key: '1', product: 'Diesel S10', operation_uuid: DIESEL, quantity: 2000, unit_price: 6.49 }];
    const pending = conferEntryInvoice(input({ items }));
    expect(pending.rows[0]).toMatchObject({ status: 'divergent', divergences: ['price'], options: ['accept', 'adjust'] });
    expect(pending).toMatchObject({ blocked: true, block_reason: 'undecided', undecided: 1 });
    const accepted = conferEntryInvoice(input({ items: [{ ...items[0], decision: 'accept' }] }));
    expect(accepted).toMatchObject({ blocked: false, undecided: 0, value: 12980 });
    expect(accepted).not.toHaveProperty('needs_approval');
    expect(accepted.receive).toEqual({ d: 2000 });
    // Sem os 2% de antes: 1% acima já é divergência.
    const onePercent = conferEntryInvoice(input({ items: [{ ...items[0], unit_price: 6.33 }] }));
    expect(onePercent.rows[0].divergences).toEqual(['price']);
  });

  it('quantidade acima do saldo é destacada (não bloqueio duro): aceitar fecha a linha e o excedente entra', () => {
    const items = [{ key: '1', product: 'Diesel S10', operation_uuid: DIESEL, quantity: 5200, unit_price: 6.27 }];
    expect(conferEntryInvoice(input({ items })).rows[0]).toMatchObject({ divergences: ['quantity'], decision: null });
    const accepted = conferEntryInvoice(input({ items: [{ ...items[0], decision: 'accept' }] }));
    expect(accepted).toMatchObject({ blocked: false, receive: { d: 5000 }, value: 32604 });
  });

  it('sem "Recusar o item" (presunção 10): todo item entra; pedir ajuste impede confirmar', () => {
    const accepted = conferEntryInvoice(
      input({
        items: [
          { key: '1', product: 'Diesel S10', operation_uuid: DIESEL, quantity: 2000, unit_price: 6.49, decision: 'accept' },
          { key: '2', product: 'Óleo 15W-40', operation_uuid: DIESEL, quantity: 4, unit_price: 489 },
        ],
      })
    );
    expect(accepted.rows.map((row) => [row.enters, row.options])).toEqual([
      [true, ['accept', 'adjust']],
      [true, []],
    ]);
    expect(accepted).toMatchObject({ blocked: false, value: 14936, receive: { d: 2000, o: 4 } });
    const adjust = conferEntryInvoice(
      input({ items: [{ key: '1', product: 'Diesel S10', operation_uuid: DIESEL, quantity: 2000, unit_price: 6.49, decision: 'adjust' }] })
    );
    expect(adjust.block_reason).toBe('adjust');
  });

  it('linha sem saldo (C-17) e item sem linha: só pedir ajuste', () => {
    const closed = order({ lines: [{ ...order().lines[0], received_quantity: 5000 }] });
    const noBalance = conferEntryInvoice(
      input({ order: closed, items: [{ key: '1', product: 'Diesel S10', operation_uuid: DIESEL, quantity: 10, unit_price: 6.27, decision: 'accept' }] })
    );
    expect(noBalance.rows[0]).toMatchObject({ divergences: ['noBalance'], options: ['adjust'], decision: null });
    expect(noBalance.block_reason).toBe('undecided');
    const unmatched = conferEntryInvoice(
      input({ items: [{ key: '1', product: 'Graxa de lítio', operation_uuid: DIESEL, quantity: 2, unit_price: 50 }] })
    );
    expect(unmatched.rows[0]).toMatchObject({ divergences: ['unmatched'], line: null, options: ['adjust'] });
  });

  it('bonificação casa por produto + Operação, sem conferir preço, e fica fora do valor (Q-27, PR-8)', () => {
    const result = conferEntryInvoice({
      invoice: { provider_uuid: 'agronutri', number: '77501', series: '1' },
      launched: false,
      order: { provider_uuid: 'agronutri', cancelled: false, existing: [], lines },
      items: [
        { key: '1', product: 'Adjuvante Fixa+ 5 L', operation_uuid: COMPRA, quantity: 10, unit_price: 89 },
        { key: '2', product: 'Adjuvante Fixa+ 5 L', operation_uuid: BONUS, quantity: 2, unit_price: 89 },
      ],
    });
    expect(result.rows.map((row) => [row.line?.uuid, row.status])).toEqual([
      ['l1', 'ok'],
      ['l2', 'ok'],
    ]);
    expect(result.value).toBe(890);
  });

  it('sem ordem: a Operação que exige ordem bloqueia; a que não exige segue como despesa direta', () => {
    const items = [{ key: '1', product: 'Inseticida lagarta', operation_uuid: COMPRA, quantity: 20, unit_price: 210, requires_order: true }];
    const blocked = conferEntryInvoice(input({ order: null, items }));
    expect(blocked).toMatchObject({ block_reason: 'orderRequired', blocked: true });
    expect(blocked.rows[0].status).toBe('noOrder');
    const direct = conferEntryInvoice(input({ order: null, items: [{ ...items[0], requires_order: false }] }));
    expect(direct).toMatchObject({ blocked: false, value: 4200, receive: {} });
  });

  it('bloqueios na ordem certa: lançado, fornecedor, ordem cancelada, nota repetida, sem produto', () => {
    expect(conferEntryInvoice(input({ launched: true })).block_reason).toBe('launched');
    expect(conferEntryInvoice(input({ invoice: { provider_uuid: 'outro', number: '5612', series: '1' } })).block_reason).toBe('supplier');
    expect(conferEntryInvoice(input({ order: order({ cancelled: true }) })).block_reason).toBe('orderCancelled');
    expect(conferEntryInvoice(input({ order: order({ existing: [{ number: '5612', series: '1' }] }) })).block_reason).toBe('duplicate');
    const noProduct = conferEntryInvoice(
      input({ items: [{ key: '1', product: null, operation_uuid: DIESEL, quantity: 1, unit_price: 6.27 }] })
    );
    expect(noProduct).toMatchObject({ block_reason: 'noProduct' });
    expect(noProduct.rows[0].status).toBe('noProduct');
  });
});
