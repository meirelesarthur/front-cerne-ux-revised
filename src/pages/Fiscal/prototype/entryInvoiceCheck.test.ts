// src/pages/Fiscal/prototype/entryInvoiceCheck.test.ts
// Onda F7a (03/12/2026; protótipo fiscal) — a conferência da nota de entrada (T-13, ESP-19), a mesma da tela e do
// simulador. Dados fictícios.

import { describe, expect, it } from 'vitest';

import {
  entryCheck,
  entryProblemText,
  type EntryProblemTexts,
  initialEntryDraft,
  isBonusCfop,
  productSuggestion,
  suggestItemOperation,
  suggestOrder,
  withOrder,
  withProduct,
} from './entryInvoiceCheck';
import type {
  EntryDocItem,
  EntryDocumentDetail,
  EntryFutureDelivery,
  EntryOptions,
  EntryOrderLine,
  EntryOrderView,
} from './receivedDocumentsService';

import { languageFiscalKit } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageFiscalOperations } from '@/constants/languages/languagePtBr/languageFiscalOperations';
import { languageFutureDelivery } from '@/constants/languages/languagePtBr/languageFutureDelivery';
import { languageReceivedDocuments } from '@/constants/languages/languagePtBr/languageReceivedDocuments';

const TEXTS: EntryProblemTexts = {
  blocks: languageReceivedDocuments.entry.blocks,
  fiscalOperations: languageFiscalOperations,
  apportionment: languageFiscalKit.apportionment.errors,
  money: (value) => `R$ ${value.toFixed(2)}`,
  futureDelivery: { ...languageFutureDelivery.blocks, close: languageFutureDelivery.close.errors },
  quantity: (value) => String(value),
};

const FARM = { uuid: 'farm-1', name: 'Fazenda Teste' };
const SUPPLIER = { uuid: 'sup-1', name: 'Fornecedor Teste Ltda', document: '11222333000181' };

const OPTIONS: EntryOptions = {
  operations: [
    {
      uuid: 'op-compra',
      name: 'Compra de insumos',
      type_name: 'Compra',
      requires_order: false,
      generates_financial: true,
      moves_stock: true,
      item_kind: 'produto',
      accepted_product_types: ['insumo', 'uso_consumo'],
    },
    {
      uuid: 'op-bonus',
      name: 'Bonificação',
      type_name: 'Bonificação',
      requires_order: false,
      generates_financial: false,
      moves_stock: true,
      item_kind: 'produto',
      accepted_product_types: ['insumo', 'uso_consumo'],
    },
    {
      uuid: 'op-exige',
      name: 'Compra com ordem',
      type_name: 'Compra',
      requires_order: true,
      generates_financial: true,
      moves_stock: true,
      item_kind: 'produto',
      accepted_product_types: ['insumo'],
    },
  ],
  products: [
    { uuid: 'p-adj', name: 'Adjuvante Fixa+ 5 L', product_type: 'insumo', warehouse: true, warehouse_kind: 'insumos' },
    { uuid: 'p-ureia', name: 'Ureia 46%', product_type: 'insumo', warehouse: true, warehouse_kind: 'insumos' },
  ],
  warehouses: [{ uuid: 'wh-1', name: 'Depósito de insumos', farm_uuid: FARM.uuid, kind: 'insumos' }],
};

const line = (overrides: Partial<EntryOrderLine>): EntryOrderLine => ({
  uuid: 'l-1',
  index: 0,
  product: 'Adjuvante Fixa+ 5 L',
  description: 'Adjuvante',
  operation_uuid: 'op-compra',
  operation: { uuid: 'op-compra', name: 'Compra de insumos' },
  quantity: 10,
  received_quantity: 0,
  cancelled: false,
  unit_price: 80,
  generates_financial: true,
  registered: true,
  apportionment: [],
  ...overrides,
});

const ORDER: EntryOrderView = {
  uuid: 'o-1',
  code: '0030',
  status: 6,
  provider_uuid: SUPPLIER.uuid,
  provider_name: SUPPLIER.name,
  farm: { uuid: FARM.uuid, description: FARM.name },
  operation: { uuid: 'op-compra', name: 'Compra de insumos' },
  cancelled: false,
  open: true,
  lines: [
    line({}),
    line({
      uuid: 'l-2',
      index: 1,
      operation_uuid: 'op-bonus',
      operation: { uuid: 'op-bonus', name: 'Bonificação' },
      quantity: 2,
      generates_financial: false,
    }),
  ],
  installments: [
    { seq: 1, due_date: '2026-12-30', value: 400, status: 'open' },
    { seq: 2, due_date: '2027-01-29', value: 400, status: 'open' },
  ],
  existing: [],
  total: 800,
};

const item = (overrides: Partial<EntryDocItem>): EntryDocItem => ({
  key: 'i1',
  supplier_code: 'ADJ-5',
  description: 'ADJUVANTE FIXA MAIS 5 L',
  ncm: '38089329',
  cfop: '5102',
  unit: 'UN',
  quantity: 10,
  unit_price: 80,
  total: 800,
  taxes: { icms: 0, ipi: 0, pis: 0, cofins: 0 },
  ...overrides,
});

const detailOf = (items: EntryDocItem[], overrides: Partial<EntryDocumentDetail> = {}): EntryDocumentDetail => ({
  document: {
    uuid: 'd-1',
    kind: 'nfe',
    number: '501',
    series: '1',
    access_key: null,
    supplier: SUPPLIER,
    farm: FARM,
    issued_at: '2026-12-01',
    value: items.reduce((sum, row) => sum + row.quantity * row.unit_price, 0),
    manifest: 'awareness',
    items,
    duplicates: [],
  },
  launch: 'toLaunch',
  launch_record: null,
  ignored: null,
  band_rejected_at: null,
  memory: [
    { supplier_code: 'ADJ-5', product: { uuid: 'p-adj', name: 'Adjuvante Fixa+ 5 L' }, operation_uuid: 'op-compra' },
  ],
  orders: [ORDER],
  suggested_order_uuid: 'o-1',
  draft: null,
  history: [],
  ...overrides,
});

const check = (detail: EntryDocumentDetail, draft = initialEntryDraft(detail, OPTIONS)) =>
  entryCheck({ document: detail.document, launched: false, draft, orders: detail.orders, options: OPTIONS, shares: {} });

describe('entryInvoiceCheck — sugestões', () => {
  it('CFOP x910 é bonificação', () => {
    expect(isBonusCfop('5910')).toBe(true);
    expect(isBonusCfop('6.910')).toBe(true);
    expect(isBonusCfop('5102')).toBe(false);
    expect(isBonusCfop(null)).toBe(false);
  });

  it('a Operação vem da linha da ordem; com compra e bonificação do mesmo produto, o CFOP escolhe (Q-06)', () => {
    const product = { uuid: 'p-adj', name: 'Adjuvante Fixa+ 5 L' };
    expect(suggestItemOperation({ cfop: '5102' }, product, ORDER, null)).toEqual({ operation_uuid: 'op-compra', origin: 'order' });
    expect(suggestItemOperation({ cfop: '5910' }, product, ORDER, null)).toEqual({ operation_uuid: 'op-bonus', origin: 'order' });
    expect(suggestItemOperation({ cfop: '5102' }, product, null, 'op-compra')).toEqual({ operation_uuid: 'op-compra', origin: 'memory' });
    expect(suggestItemOperation({ cfop: '5102' }, null, ORDER, null)).toEqual({ operation_uuid: null, origin: null });
  });

  it('ordem sugerida: a em aberto do fornecedor que casa com os itens; cancelada ou fechada não', () => {
    const detail = detailOf([item({})]);
    expect(suggestOrder([ORDER], detail.document.items, detail.memory)).toBe('o-1');
    expect(suggestOrder([{ ...ORDER, open: false }], detail.document.items, detail.memory)).toBeNull();
    expect(suggestOrder([{ ...ORDER, cancelled: true }], detail.document.items, detail.memory)).toBeNull();
  });

  it('sem memória, a descrição só sugere o produto', () => {
    const suggestion = productSuggestion({ description: 'UREIA 46% GRANULADA' }, [{ uuid: 'p-ureia', name: 'Ureia 46%' }]);
    expect(suggestion?.uuid).toBe('p-ureia');
  });
});

describe('entryInvoiceCheck — rascunho', () => {
  it('nasce com o produto da memória, a Operação da linha e o armazém padrão', () => {
    const draft = initialEntryDraft(detailOf([item({})]), OPTIONS);
    expect(draft.order_uuid).toBe('o-1');
    expect(draft.order_origin).toBe('suggested');
    expect(draft.items[0]).toMatchObject({
      product: { uuid: 'p-adj' },
      product_origin: 'memory',
      operation_uuid: 'op-compra',
      operation_origin: 'order',
      warehouse_uuid: 'wh-1',
      warehouse_origin: 'product',
      decision: null,
    });
  });

  it('trocar o produto marca a troca (correção da memória); trocar a ordem refaz as Operações sugeridas', () => {
    const detail = detailOf([item({})]);
    const draft = initialEntryDraft(detail, OPTIONS);
    const changed = withProduct(draft, detail, OPTIONS, 'i1', { uuid: 'p-ureia', name: 'Ureia 46%' });
    expect(changed.items[0].product_origin).toBe('changed');
    const back = withProduct(changed, detail, OPTIONS, 'i1', { uuid: 'p-adj', name: 'Adjuvante Fixa+ 5 L' });
    expect(back.items[0].product_origin).toBe('memory');
    const noOrder = withOrder(draft, detail, OPTIONS, null);
    expect(noOrder.order_uuid).toBeNull();
    expect(noOrder.items[0]).toMatchObject({ operation_uuid: 'op-compra', operation_origin: 'memory' });
  });
});

describe('entryInvoiceCheck — conferência', () => {
  it('casa com a ordem, baixa o saldo e herda as parcelas da ordem', () => {
    const result = check(detailOf([item({})]));
    expect(result.blocked).toBe(false);
    expect(result.receive).toEqual([{ line_uuid: 'l-1', quantity: 10, unit_price: 80 }]);
    expect(result.value).toBe(800);
    expect(result.installments.map((row) => row.value)).toEqual([400, 400]);
    expect(result.items[0].destination).toBe('stock');
    expect(result.totals.stock).toBe(800);
  });

  it('bonificação casa com a linha de bonificação e fica fora do valor (Q-27, PR-8)', () => {
    const detail = detailOf([item({}), item({ key: 'i2', cfop: '5910', quantity: 2, total: 160 })]);
    const result = check(detail);
    expect(result.items[1].line?.uuid).toBe('l-2');
    expect(result.items[1].financial).toBe(false);
    expect(result.value).toBe(800);
    expect(result.receive).toHaveLength(2);
  });

  it('preço acima da tolerância pede decisão; aceito, vai à alçada', () => {
    const detail = detailOf([item({ unit_price: 84, total: 840 })]);
    const draft = initialEntryDraft(detail, OPTIONS);
    const undecided = check(detail, draft);
    expect(undecided.problems[0]).toEqual({ code: 'undecided', count: 1 });
    expect(entryProblemText(undecided.problems[0], TEXTS).reason).toBe('Falta decidir a divergência de 1 item.');
    const accepted = check(detail, { ...draft, items: draft.items.map((row) => ({ ...row, decision: 'accept' })) });
    expect(accepted.blocked).toBe(false);
    expect(accepted.needs_approval).toBe(true);
    expect(accepted.price_divergences[0]).toMatchObject({ line_uuid: 'l-1', invoice_price: 84 });
  });

  it('Operação que exige ordem, sem ordem: bloqueia com a frase da Operação (C-16)', () => {
    const detail = detailOf([item({})], { orders: [], suggested_order_uuid: null, memory: [] });
    const draft = initialEntryDraft(detail, OPTIONS);
    const result = check(detail, {
      ...draft,
      items: draft.items.map((row) => ({
        ...row,
        product: { uuid: 'p-adj', name: 'Adjuvante Fixa+ 5 L' },
        operation_uuid: 'op-exige',
        operation_origin: 'changed',
        warehouse_uuid: 'wh-1',
      })),
    });
    expect(result.problems[0]).toEqual({ code: 'orderRequired', operation: { uuid: 'op-exige', name: 'Compra com ordem' } });
    expect(entryProblemText(result.problems[0], TEXTS).reason).toBe('A Operação Compra com ordem exige ordem de compra na entrada.');
  });

  it('item recusado não entra no destino nem no valor; nada entra bloqueia', () => {
    const detail = detailOf([item({ quantity: 12, total: 960 })]);
    const draft = initialEntryDraft(detail, OPTIONS);
    const rejected = check(detail, { ...draft, items: draft.items.map((row) => ({ ...row, decision: 'reject' })) });
    expect(rejected.value).toBe(0);
    expect(rejected.problems.map((problem) => problem.code)).toContain('empty');
  });

  it('falta produto e Operação: os impedimentos aparecem na ordem da regra (despesa sem rateio por último)', () => {
    const detail = detailOf([item({ supplier_code: 'SEM-MEMORIA', description: 'PRODUTO DESCONHECIDO' })], { orders: [], memory: [] });
    const result = check(detail);
    expect(result.problems.map((problem) => problem.code)).toEqual(['noProduct', 'noOperation', 'apportionment']);
  });

  it('armazém faltando no item de estoque bloqueia', () => {
    const detail = detailOf([item({})]);
    const draft = initialEntryDraft(detail, OPTIONS);
    const result = check(detail, { ...draft, items: draft.items.map((row) => ({ ...row, warehouse_uuid: null })) });
    expect(result.problems).toEqual([{ code: 'warehouse', count: 1, keys: ['i1'] }]);
  });
});

// ---- onda F8 (03/12/2026): entrega futura e simples remessa (ESP-20) --------------------------------------------

const F8_OPTIONS: EntryOptions = {
  ...OPTIONS,
  operations: [
    ...OPTIONS.operations,
    {
      uuid: 'op-futura',
      name: 'Compra para entrega futura',
      type_name: 'Compra para entrega futura',
      requires_order: false,
      generates_financial: true,
      moves_stock: false,
      item_kind: 'produto',
      accepted_product_types: ['insumo'],
      delivery: 'future',
    },
    {
      uuid: 'op-remessa',
      name: 'Simples remessa recebida',
      type_name: 'Simples remessa recebida',
      requires_order: false,
      generates_financial: false,
      moves_stock: true,
      item_kind: 'produto',
      accepted_product_types: ['insumo'],
      delivery: 'shipment',
    },
  ],
};

const SOY = { uuid: 'p-ureia', name: 'Ureia 46%' };
const FUTURE: EntryFutureDelivery = {
  uuid: 'fd-1',
  label: 'NF-e 900 · Série 1',
  document_uuid: 'd-900',
  supplier_uuid: SUPPLIER.uuid,
  issued_at: '2026-10-05',
  status: 'open',
  items: [{ key: 'i1', product: SOY.name, unit: 'SC', purchased: 100, received: 40 }],
};

const f8Detail = (cfop: string, quantity: number) =>
  detailOf(
    [item({ supplier_code: 'UR-46', description: 'UREIA 46% GRANULADA', cfop, unit: 'SC', quantity, unit_price: 0, total: 0 })],
    { orders: [], suggested_order_uuid: null, memory: [{ supplier_code: 'UR-46', product: SOY, operation_uuid: null }] }
  );

const f8Check = (detail: EntryDocumentDetail, deliveries: EntryFutureDelivery[] = [FUTURE]) => {
  const draft = initialEntryDraft(detail, F8_OPTIONS);
  return entryCheck({
    document: detail.document,
    launched: false,
    draft,
    orders: detail.orders,
    options: F8_OPTIONS,
    shares: {},
    deliveries,
  });
};

describe('entryInvoiceCheck — entrega futura e simples remessa (F8)', () => {
  it('sem linha de ordem, o CFOP sugere a Operação (x922 entrega futura; x116/x117 remessa; PF8-5)', () => {
    const delivery = { future: 'op-futura', shipment: 'op-remessa' };
    expect(suggestItemOperation({ cfop: '6922' }, SOY, null, null, delivery)).toEqual({ operation_uuid: 'op-futura', origin: 'cfop' });
    expect(suggestItemOperation({ cfop: '5.117' }, SOY, null, null, delivery)).toEqual({ operation_uuid: 'op-remessa', origin: 'cfop' });
    expect(suggestItemOperation({ cfop: '6116' }, SOY, null, 'op-compra', delivery)).toEqual({ operation_uuid: 'op-remessa', origin: 'cfop' });
    expect(suggestItemOperation({ cfop: '5102' }, SOY, null, 'op-compra', delivery)).toEqual({ operation_uuid: 'op-compra', origin: 'memory' });
  });

  it('entrega futura não pede armazém, não entra no estoque agora e fica a receber', () => {
    const detail = detailOf(
      [item({ supplier_code: 'UR-46', description: 'UREIA 46% GRANULADA', cfop: '6922', unit: 'SC', quantity: 100, unit_price: 315, total: 31500 })],
      { orders: [], suggested_order_uuid: null, memory: [{ supplier_code: 'UR-46', product: SOY, operation_uuid: null }] }
    );
    const result = f8Check(detail, []);
    expect(result.items[0]).toMatchObject({ delivery: 'future', needs_warehouse: false });
    expect(result.future_items.map((row) => row.key)).toEqual(['i1']);
    expect(result.problems.map((problem) => problem.code)).not.toContain('warehouse');
    expect(result.value).toBe(31500);
  });

  it('a remessa propõe a entrega futura mais antiga com saldo e baixa dela', () => {
    const result = f8Check(f8Detail('6117', 40));
    expect(result.items[0]).toMatchObject({ delivery: 'shipment', future_delivery_uuid: 'fd-1', future_delivery_proposed: true });
    expect(result.shipments).toEqual([{ key: 'i1', delivery_uuid: 'fd-1', item_key: 'i1', quantity: 40 }]);
    expect(result.problems.map((problem) => problem.code)).not.toContain('shipment');
  });

  it('remessa acima do saldo é bloqueada com a frase do saldo; o saldo nunca fica negativo', () => {
    const result = f8Check(f8Detail('6117', 70));
    const problem = result.problems.find((candidate) => candidate.code === 'shipment');
    expect(problem).toBeDefined();
    expect(result.shipments).toEqual([]);
    expect(entryProblemText(problem as NonNullable<typeof problem>, TEXTS).reason).toBe(
      'A remessa de 70 SC de Ureia 46% passa do saldo de 60 SC da NF-e 900 · Série 1.'
    );
  });

  it('remessa sem entrega futura com saldo é bloqueada', () => {
    const result = f8Check(f8Detail('6117', 10), [{ ...FUTURE, status: 'closed' }]);
    const problem = result.problems.find((candidate) => candidate.code === 'shipment');
    expect(entryProblemText(problem as NonNullable<typeof problem>, TEXTS).reason).toBe(
      'Não há entrega futura com saldo de Ureia 46% deste fornecedor.'
    );
    expect(result.items[0].future_delivery_uuid).toBeNull();
  });
});
