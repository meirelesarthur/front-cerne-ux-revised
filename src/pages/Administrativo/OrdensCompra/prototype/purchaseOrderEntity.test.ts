import { describe, expect, it, vi } from 'vitest';

vi.mock('@/services/api', () => ({ default: { V2: { get: vi.fn(), post: vi.fn() } } }));

import {
  countPurchaseOrderFilters,
  countPurchaseOrderViews,
  filterPurchaseOrders,
  paginateOrders,
  purchaseOrderEntityPath,
  purchaseOrderHasBalance,
  purchaseOrderItemBalance,
  purchaseOrderOriginOf,
  type PurchaseOrderSummary,
  purchaseOrderStatusColor,
} from './purchaseOrderEntity';

// Decisão do dono (02/12/2026, objeto único): a Ordem tem o código do objeto (o mesmo da Solicitação e da
// Cotação); o filho por fornecedor é "0022-2". ~~OC-0013-1, OC-0031, COT-0002~~.
const base: PurchaseOrderSummary = {
  uuid: 'oc1',
  code: '0022',
  provider: { uuid: 'p1', name: 'Sementes Brasil Central' },
  status: 6,
  status_label: 'Aguardando a Compra',
  date: '2026-11-26',
  farm: { uuid: 'f1', description: 'Fazenda Santa Rita' },
  delivery_forecast: null,
  quotation: { uuid: 'oc1', code: '0022' },
  parent: null,
  operation: { uuid: 'op1', name: 'Compra de sementes' },
  items_count: 1,
  total: 1000,
};

const orders: PurchaseOrderSummary[] = [
  base,
  {
    ...base,
    uuid: 'oc2',
    code: '0031',
    provider: { uuid: 'p2', name: 'Posto Estrada Real' },
    quotation: null,
    operation: { uuid: 'op2', name: 'Compra de combustíveis e lubrificantes' },
  },
  { ...base, uuid: 'oc3', code: '0029', status: 8, quotation: null, farm: { uuid: 'f2', description: 'Fazenda Boa Vista' } },
  // Filho por fornecedor da 0022 (nasceu na etapa Ordem; mostra o pai).
  {
    ...base,
    uuid: 'oc4',
    code: '0022-2',
    provider: { uuid: 'p3', name: 'Campo Forte Fertilizantes' },
    quotation: null,
    parent: { uuid: 'oc1', code: '0022' },
  },
];

describe('ordem de compra (etapa Ordem do objeto único)', () => {
  it('filtra por visão', () => {
    expect(filterPurchaseOrders(orders, { view: 'abertas', origin: 'todas', search: '' }).map((o) => o.uuid)).toEqual(['oc1', 'oc2', 'oc4']);
    expect(filterPurchaseOrders(orders, { view: 'recebidas', origin: 'todas', search: '' }).map((o) => o.uuid)).toEqual(['oc3']);
  });

  it('origem: da Cotação, da divisão por fornecedor ou avulsa (02/12/2026)', () => {
    expect(orders.map(purchaseOrderOriginOf)).toEqual(['cotacao', 'avulsa', 'avulsa', 'divisao']);
  });

  it('filtra pela origem: "Da cotação" inclui os filhos por fornecedor', () => {
    expect(filterPurchaseOrders(orders, { view: 'todas', origin: 'cotacao', search: '' }).map((o) => o.uuid)).toEqual(['oc1', 'oc4']);
    expect(filterPurchaseOrders(orders, { view: 'todas', origin: 'avulsa', search: '' }).map((o) => o.uuid)).toEqual(['oc2', 'oc3']);
  });

  it('busca por código, fornecedor, pai, fazenda ou operação', () => {
    const find = (search: string) => filterPurchaseOrders(orders, { view: 'todas', origin: 'todas', search }).map((o) => o.uuid);
    expect(find('posto')).toEqual(['oc2']);
    // O código do pai acha o pai e os filhos.
    expect(find('0022')).toEqual(['oc1', 'oc4']);
    expect(find('0022-2')).toEqual(['oc4']);
    expect(find('boa vista')).toEqual(['oc3']);
    expect(find('combustíveis')).toEqual(['oc2']);
  });

  it('conta as visões', () => {
    expect(countPurchaseOrderViews(orders)).toEqual({ abertas: 3, aprovacao: 0, recebidas: 1, todas: 4 });
  });

  it('avulsa em aprovação (02/12/2026): visão própria; a recusada só em "Todas"', () => {
    const withApproval: PurchaseOrderSummary[] = [
      ...orders,
      { ...base, uuid: 'oc5', code: '0032', status: 3, quotation: null },
      { ...base, uuid: 'oc6', code: '0033', status: 5, quotation: null },
    ];
    const ids = (view: 'abertas' | 'aprovacao' | 'recebidas' | 'todas') =>
      filterPurchaseOrders(withApproval, { view, origin: 'todas', search: '' }).map((o) => o.uuid);
    expect(ids('aprovacao')).toEqual(['oc5']);
    expect(ids('abertas')).toEqual(['oc1', 'oc2', 'oc4']);
    expect(ids('todas')).toContain('oc6');
    expect(countPurchaseOrderViews(withApproval)).toEqual({ abertas: 3, aprovacao: 1, recebidas: 1, todas: 6 });
    // Sem "Registrar recebimento" enquanto aguarda aprovação ou depois de recusada.
    const item = { uuid: 'i', description: 'x', product: null, quantity: 10, unit_price: 1, total: 10, received_quantity: 0, cancelled: false, request_item_uuid: null };
    expect(purchaseOrderHasBalance({ status: 3, items: [item] })).toBe(false);
    expect(purchaseOrderHasBalance({ status: 5, items: [item] })).toBe(false);
  });

  it('saldo do item e se a ordem ainda tem o que receber', () => {
    const item = { uuid: 'i', description: 'x', product: null, quantity: 10, unit_price: 1, total: 10, received_quantity: 4, cancelled: false, request_item_uuid: null };
    expect(purchaseOrderItemBalance(item)).toBe(6);
    expect(purchaseOrderItemBalance({ ...item, cancelled: true })).toBe(0);
    expect(purchaseOrderHasBalance({ status: 7, items: [item] })).toBe(true);
    expect(purchaseOrderHasBalance({ status: 8, items: [item] })).toBe(false);
    expect(purchaseOrderHasBalance({ status: 7, items: [{ ...item, received_quantity: 10 }] })).toBe(false);
  });

  // 29/12/2026 (front oficial): filtro lateral e dez ordens por página.
  it('filtro lateral: fornecedor, situação, fazenda, operação e período; o período conta como um', () => {
    const ids = (filter: Parameters<typeof countPurchaseOrderFilters>[0]) =>
      filterPurchaseOrders(orders, { view: 'todas', origin: 'todas', search: '', filter }).map((o) => o.uuid);
    expect(ids({ provider_uuid: 'p2' })).toEqual(['oc2']);
    expect(ids({ farm_uuid: 'f2' })).toEqual(['oc3']);
    expect(ids({ operation_uuid: 'op2' })).toEqual(['oc2']);
    expect(ids({ status_label: 'Recebida' })).toEqual([]);
    expect(ids({ date_from: '2026-11-26', date_to: '2026-11-26' })).toHaveLength(4);
    expect(ids({ date_from: '2026-11-27' })).toEqual([]);
    expect(countPurchaseOrderFilters({})).toBe(0);
    expect(countPurchaseOrderFilters({ farm_uuid: 'f1', date_from: '2026-11-01', date_to: '2026-11-30' })).toBe(2);
  });

  it('página: dez por vez, presa ao que existe', () => {
    const rows = Array.from({ length: 23 }, (_, index) => index);
    expect(paginateOrders(rows, 1)).toEqual({ rows: rows.slice(0, 10), page: 1, pages: 3 });
    expect(paginateOrders(rows, 9)).toEqual({ rows: [20, 21, 22], page: 3, pages: 3 });
    expect(paginateOrders([], 1)).toEqual({ rows: [], page: 1, pages: 1 });
  });

  it('caminho e cor da situação', () => {
    expect(purchaseOrderEntityPath('oc1')).toBe('/administrativo/ordens-de-compra/ordens/oc1');
    expect(purchaseOrderStatusColor(8)).toBe('green.700');
    expect(purchaseOrderStatusColor(6)).toBe('orange.600');
    expect(purchaseOrderStatusColor(3)).toBe('purple.600');
    expect(purchaseOrderStatusColor(5)).toBe('red.600');
  });
});
