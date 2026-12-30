// Simulador da Ordem de compra (29/12/2026, novidades do front oficial): mesmas recusas e mesmas frases da tela.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { languagePurchaseOrderFlow } from '@/constants/languages/languagePtBr/languagePurchaseOrderFlow';
import type { PurchaseOrderEntity } from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderEntity';

import type { MockResult } from '../index';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

const REFUSALS = languagePurchaseOrderFlow.refusals;
const PATH = '/prototype/purchase-orders';
const ORDER_28 = '0000d3e0-0000-4000-8000-000000000028';

type OrdersModule = typeof import('./purchaseOrdersDemo');
type OperationsModule = typeof import('./fiscalOperationsDemo');
let orders: OrdersModule;
let operation: OperationsModule['DEMO_OPERATION'];

beforeEach(async () => {
  vi.resetModules();
  orders = await import('./purchaseOrdersDemo');
  operation = (await import('./fiscalOperationsDemo')).DEMO_OPERATION;
});

const call = (method: 'get' | 'post', path: string, body: unknown = null, params: Record<string, string> = {}): MockResult => {
  const route = orders.purchaseOrderDemoRoutes.find((candidate) => candidate.method === method && candidate.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  return route.handler({ method, path, params, body, match: path.match(route.pattern) as RegExpMatchArray, header: () => undefined });
};
const detail = (uuid: string) => call('get', `${PATH}/${uuid}`).body as PurchaseOrderEntity;
const act = (action: string, body: unknown = {}, uuid = ORDER_28) => call('post', `${PATH}/${uuid}/${action}`, body);
const cents = (value: number) => Math.round(value * 100) / 100;
const sum = (rows: { value: number }[]) => cents(rows.reduce((total, row) => total + row.value, 0));
const itemOf = (order: PurchaseOrderEntity, text: string) => order.items.find((item) => item.description.includes(text))!;

describe('Ordem 0028: total a pagar, parcelas e impostos', () => {
  it('total a pagar = itens + despesas + IBS e CBS, e as parcelas fecham com ele', () => {
    const order = detail(ORDER_28);
    expect(order.total).toBe(35100);
    expect(order.payable_taxes!).toBeGreaterThan(0);
    expect(order.order_total).toBe(cents(35100 + order.payable_taxes!));
    expect(sum(order.payment!.installments)).toBe(order.order_total);
  });

  it('editar parcelas: a soma tem de fechar; cada parcela guarda a sua forma', () => {
    const total = detail(ORDER_28).order_total!;
    expect(act('installments', { installments: [] }).message).toBe(REFUSALS.installmentsRequired);
    expect(act('installments', { installments: [{ due_date: '2027-02-01', value: 10, payment_method: 1 }] }).message).toContain(
      'A soma das parcelas'
    );
    expect(act('installments', { installments: [{ due_date: '2026-11-01', value: total, payment_method: 1 }] }).message).toBe(
      REFUSALS.installmentsBeforeOrder.replace('{n}', '1')
    );
    const done = act('installments', {
      installments: [
        { due_date: '2027-02-01', value: 100, payment_method: 3 },
        { due_date: '2027-03-01', value: cents(total - 100), payment_method: 1 },
      ],
    });
    expect(done.status ?? 200).toBe(200);
    expect((done.body as PurchaseOrderEntity).payment!.installments.map((row) => row.payment_method)).toEqual([3, 1]);
  });
});

describe('Ordem 0028: entrega, saldo e CT-e', () => {
  it('editar entrega guarda a previsão original', () => {
    const before = detail(ORDER_28).delivery_forecast;
    const done = act('delivery', { delivery_forecast: '2027-01-20', place: 'Galpão 2', carrier: '', needs_unloading: false, note: '' });
    const order = done.body as PurchaseOrderEntity;
    expect(order.delivery_forecast).toBe('2027-01-20');
    expect(order.original_forecast).toBe(before);
    expect(order.delivery?.place).toBe('Galpão 2');
  });

  it('cancelar saldo por linha: recusas com a frase da tela; o total e as parcelas acompanham', () => {
    const before = detail(ORDER_28);
    const line = itemOf(before, 'NPK');
    const cancel = (quantity: number, justification = 'Fornecedor sem estoque') =>
      act('cancel-balance', { lines: [{ item_uuid: line.uuid, quantity }], justification });
    expect(cancel(13).message).toBe(REFUSALS.cancelAboveBalance);
    expect(cancel(2, ' ').message).toBe(REFUSALS.cancelJustification);
    const order = cancel(2).body as PurchaseOrderEntity;
    expect(itemOf(order, 'NPK').cancelled_quantity).toBe(2);
    expect(order.status).toBe(6);
    expect(order.order_total!).toBeLessThan(before.order_total!);
    expect(sum(order.payment!.installments)).toBe(order.order_total);
  });

  it('CT-e: dentro do saldo baixa o frete e não volta à busca; acima, pede o aceite', () => {
    const search = () => (call('get', `${PATH}/${ORDER_28}/ctes`).body as { uuid: string; value: number }[]).map((cte) => cte.uuid);
    expect(search()).toContain('demo-cte-002');
    expect(act('link-cte', { cte_uuid: 'demo-cte-003' }).message).toBe(REFUSALS.cteAccept);
    const order = act('link-cte', { cte_uuid: 'demo-cte-002' }).body as PurchaseOrderEntity;
    expect(itemOf(order, 'Frete').received_quantity).toBeCloseTo(7.2);
    expect(itemOf(order, 'NPK').received_quantity).toBe(0);
    expect(order.status).toBe(7);
    expect(search()).not.toContain('demo-cte-002');
    expect(act('link-cte', { cte_uuid: 'demo-cte-002' }).message).toBe(REFUSALS.cteUsed);
    const closed = act('link-cte', { cte_uuid: 'demo-cte-003', accept: true }).body as PurchaseOrderEntity;
    expect(itemOf(closed, 'Frete').received_quantity).toBe(12);
    expect(act('link-cte', { cte_uuid: 'demo-cte-001' }).message).toBe(REFUSALS.cteNoBalance);
  });

  it('conferência: quem conferiu e a hora são do sistema, sem mexer no saldo', () => {
    const line = itemOf(detail(ORDER_28), 'NPK');
    expect(act('conference', { items: [] }).status).toBe(422);
    const order = act('conference', { items: [{ item_uuid: line.uuid, quantity: 5 }], note: '' }).body as PurchaseOrderEntity;
    expect(order.conferences).toHaveLength(1);
    expect(order.conferences![0].checked_by.name).toBeTruthy();
    expect(Date.now() - Date.parse(order.conferences![0].checked_at)).toBeLessThan(60_000);
    expect(itemOf(order, 'NPK').received_quantity).toBe(0);
  });
});

describe('nova ordem avulsa', () => {
  const options = () => call('get', `${PATH}/options`).body as { providers: { uuid: string }[]; farms: { uuid: string }[] };
  const input = (items: object[], patch: object = {}) => ({
    provider_uuid: options().providers[0].uuid,
    farm_uuid: options().farms[0].uuid,
    operation_uuid: operation.fertilizantes,
    delivery_forecast: null,
    harvest_uuid: null,
    items,
    delivery: null,
    payment: { payment_method: 1, installments: [] as object[], expenses: { freight: 0, insurance: 0, other: 0 } },
    ...patch,
  });
  const previewOf = (body: object) =>
    call('post', `${PATH}/standalone-preview`, body).body as { order_total: number; orders: { group: string; payable: number }[] };
  /** O mesmo envio com uma parcela que fecha com o total da prévia. */
  const paid = (body: ReturnType<typeof input>) => ({
    ...body,
    payment: { ...body.payment, installments: [{ seq: 1, due_date: '2030-01-10', value: previewOf(body).order_total, payment_method: 1 }] },
  });
  const goods = { description: 'Adubo de teste', quantity: 1, unit_price: 100 };
  const service = () => ({ description: 'Mão de obra de teste', quantity: 1, unit_price: 50, operation_uuid: operation.maoDeObraTerceiros });

  it('recusa parcelas que não fecham, produto repetido e safra fora da data', () => {
    expect(call('post', PATH, input([goods])).message).toBe(REFUSALS.installmentsRequired);
    expect(call('post', PATH, paid(input([goods, { ...goods }]))).message).toBe(REFUSALS.duplicateItem.replace('{n}', '2'));
    expect(call('post', PATH, paid(input([goods], { harvest_uuid: 'demo-harvest-inverno-26' }))).message).toBe(
      REFUSALS.harvestOutOfPeriod
    );
  });

  it('só um tipo: uma ordem, com impostos estimados', () => {
    const created = call('post', PATH, paid(input([goods])));
    expect(created.status).toBe(201);
    const order = created.body as PurchaseOrderEntity;
    expect(order.items).toHaveLength(1);
    expect(sum(order.payment!.installments)).toBe(order.order_total);
  });

  it('produto e serviço: duas ordens, a de serviço com "-2", e as parcelas somam o mesmo', () => {
    const body = input([goods, service()]);
    const preview = previewOf(body);
    expect(preview.orders.map((row) => row.group)).toEqual(['product', 'service']);
    expect(cents(preview.orders[0].payable + preview.orders[1].payable)).toBe(preview.order_total);
    const created = call('post', PATH, paid(body));
    expect(created.status).toBe(201);
    const first = created.body as PurchaseOrderEntity;
    const list = call('get', PATH).body as { uuid: string; code: string }[];
    const second = detail(list.find((row) => row.code === `${first.code}-2`)!.uuid);
    expect(first.items.map((item) => item.description)).toEqual(['Adubo de teste']);
    expect(second.items.map((item) => item.description)).toEqual(['Mão de obra de teste']);
    expect(sum(first.payment!.installments)).toBe(first.order_total);
    expect(sum(second.payment!.installments)).toBe(second.order_total);
  });
});
