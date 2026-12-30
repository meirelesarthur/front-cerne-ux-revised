// Cotação no simulador (29/12/2026, novidades do front oficial; não portar): condição de pagamento ao finalizar, itens
// pendentes (nova rodada, seguir com fornecedor, encerrar), operação por item, resposta manual, cotação direta e
// "Aceitar e gerar ordens" do perfil Simples. A recusa do simulador é a mesma frase da tela. Dados fictícios.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { QuotationEntity } from '@/pages/Administrativo/Cotacoes/prototype/quotationEntity';
import { languagePtBr } from '@/constants/languages/languagePtBr';
import { todayYmd } from '@/utils/fiscalCodeRules';

import type { MockRequest, MockResult } from '../index';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

const PROTOTYPE = languagePtBr.BR.requestPurchases.requestPurchase.form.prototype;
const FLOW = PROTOTYPE.quotationFlow;
const RESPONSE = languagePtBr.BR.requestQuotations.requestQuotation;

const AGRONUTRI = 'demo-prov-agronutri';
const CAMPO = 'demo-prov-campoforte';
const CERRADO = 'demo-prov-cerrado';

type OrdersModule = typeof import('./purchaseOrdersDemo');
type OperationsModule = typeof import('./fiscalOperationsDemo');
type SuppliersModule = typeof import('./suppliersDemoStore');
let orders: OrdersModule;
let operations: OperationsModule;
let suppliers: SuppliersModule;

beforeEach(async () => {
  vi.resetModules();
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => undefined,
    removeItem: () => undefined,
  });
  orders = await import('./purchaseOrdersDemo');
  operations = await import('./fiscalOperationsDemo');
  suppliers = await import('./suppliersDemoStore');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function call(
  method: MockRequest['method'],
  path: string,
  body: unknown = null,
  headers: Record<string, string> = {}
): MockResult {
  const route = orders.purchaseOrderDemoRoutes.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  return route.handler({
    method,
    path,
    params: {},
    body,
    match: path.match(route.pattern) as RegExpMatchArray,
    header: (name: string) => headers[name],
  });
}

const quotation = (result: MockResult) => result.body as QuotationEntity;
const detail = (uuid: string) => quotation(call('get', `/prototype/quotations/${uuid}`));

/** Cotação direta com dois itens e dois fornecedores. */
const directBody = (patch: Record<string, unknown> = {}) => ({
  description: 'Peças da oficina',
  operation_uuid: operations.DEMO_OPERATION.pecas,
  deadline: todayYmd(),
  provider_uuids: [AGRONUTRI, CAMPO],
  items: [
    { description: 'Item de teste A', quantity: 2 },
    { description: 'Item de teste B', quantity: 3 },
  ],
  ...patch,
});
const createDirect = (patch: Record<string, unknown> = {}) => {
  const result = call('post', '/prototype/quotations', directBody(patch));
  expect(result.message).toBeUndefined();
  return quotation(result);
};

/** O fornecedor responde pelo link público: preço por item (0 = não cotou) e as condições de pagamento. */
function answer(
  created: QuotationEntity,
  index: number,
  provider: string,
  prices: number[],
  conditions = [[2, 1, 30]],
  partial = false
) {
  const hash = `demo-${Number(created.code)}-${index}`;
  const document = suppliers.demoSupplier(provider)!.data.document!;
  const unlocked = call('post', `/public/request-quotations/${hash}/unlock`, { password: document.replace(/\D/g, '').slice(0, 4) });
  const { access_token } = unlocked.body as { access_token: string };
  const form = new FormData();
  form.append('accepts_partial', partial ? '1' : '0');
  prices.forEach((price, i) => form.append(`items[${i}][unitary_value]`, String(price)));
  conditions.forEach(([method, installments, interval], i) => {
    form.append(`payments[${i}][payment_method]`, String(method));
    form.append(`payments[${i}][installments]`, String(installments));
    form.append(`payments[${i}][interval]`, String(interval));
  });
  const sent = call('post', `/public/request-quotations/${hash}`, form, { 'X-Quotation-Access': access_token });
  expect(sent.message).toBeUndefined();
}

const orderOf = (created: QuotationEntity, index: number, rows: [item: number, price: number][], condition?: string) => ({
  quotation_uuid: `${created.uuid}-q${index}`,
  ...(condition ? { payment_condition: condition } : {}),
  items: rows.map(([item, price]) => ({
    item_uuid: created.items[item].uuid,
    quantity: created.items[item].quantity,
    unit_price: price,
  })),
});

/** Direta já finalizada com o item A em ordem e o item B sem fornecedor (mas cotado pelo Campo Forte). */
function finishedWithPending(partial = true) {
  const created = createDirect();
  answer(created, 0, AGRONUTRI, [100, 0]);
  answer(created, 1, CAMPO, [120, 50], undefined, partial);
  const done = call('post', `/prototype/quotations/${created.uuid}/finish`, { orders: [orderOf(created, 0, [[0, 100]])] });
  expect(done.message).toBeUndefined();
  return { created, done: quotation(done) };
}

describe('cotação direta (sem solicitação)', () => {
  it('pede descrição e prazo; vale a fazenda ativa', () => {
    expect(call('post', '/prototype/quotations', directBody({ description: ' ' }))).toMatchObject({
      status: 422,
      message: FLOW.common.requiredField,
    });
    expect(call('post', '/prototype/quotations', directBody({ deadline: null }))).toMatchObject({
      status: 422,
      message: FLOW.common.requiredField,
    });
    expect(createDirect().stage).toBe('cotacao');
  });

  it('perfil Simples: item com fornecedor pede preço e a Ordem nasce na hora', () => {
    call('put', '/prototype/purchase-parameters/flow', { profile: 'simples' });
    const item = { description: 'Item de teste A', quantity: 2, provider_uuid: AGRONUTRI };
    const simple = { deadline: null, provider_uuids: [], payment_method: 1 };
    expect(
      call('post', '/prototype/quotations', directBody({ ...simple, items: [{ ...item, unit_price: 0 }] }))
    ).toMatchObject({ status: 422, message: FLOW.simple.itemsWithoutPrice });
    const created = createDirect({ ...simple, items: [{ ...item, unit_price: 40 }] });
    expect(created.stage).toBe('ordem');
    expect(created.orders).toHaveLength(1);
    expect(created.orders[0].total).toBe(80);
  });
});

describe('finalizar', () => {
  it('com mais de uma condição oferecida, pede a escolha e a Ordem leva a escolhida', () => {
    const created = createDirect();
    answer(created, 0, AGRONUTRI, [100, 50], [[2, 1, 30], [2, 2, 30]]);
    const path = `/prototype/quotations/${created.uuid}/finish`;
    const rows: [number, number][] = [[0, 100], [1, 50]];
    expect(call('post', path, { orders: [orderOf(created, 0, rows)] })).toMatchObject({
      status: 422,
      message: FLOW.finish.paymentRequired.replace('{provider}', suppliers.demoSupplierName(AGRONUTRI) ?? ''),
    });
    const map = call('get', `/request-purchases/${created.uuid}/prototype/quotation-map`).body as {
      suppliers: { payment_conditions?: string[] }[];
    };
    const conditions = map.suppliers[0].payment_conditions ?? [];
    expect(conditions).toHaveLength(2);
    const done = call('post', path, { orders: [orderOf(created, 0, rows, conditions[1])] });
    expect(quotation(done).stage).toBe('ordem');
  });
});

describe('itens pendentes', () => {
  it('o item sem fornecedor fica pendente e a cotação continua na lista', () => {
    const { created, done } = finishedWithPending();
    expect(done.stage).toBe('ordem');
    expect(done.uncovered?.map((row) => row.request_item_uuid)).toEqual([created.items[1].uuid]);
    expect(done.next_rounds).toEqual([]);
    const row = (call('get', '/prototype/quotations').body as QuotationEntity[]).find((q) => q.uuid === created.uuid);
    expect(row).toMatchObject({
      uncovered_items_count: 1,
      can: { requote: true, close_pending_items: true, follow_quoted_supplier: true },
    });
  });

  it('nova rodada: pede item, prazo e fornecedor; nasce a cotação ligada a esta', () => {
    const { created } = finishedWithPending();
    const path = `/prototype/quotations/${created.uuid}/requote`;
    const body = { item_uuids: [created.items[1].uuid], deadline: todayYmd(), provider_uuids: [CERRADO] };
    const errors = FLOW.requote.errors;
    expect(call('post', path, { ...body, item_uuids: [] }).message).toBe(errors.items);
    expect(call('post', path, { ...body, deadline: null }).message).toBe(errors.deadline);
    expect(call('post', path, { ...body, deadline: '2020-01-01' }).message).toBe(errors.deadlinePast);
    expect(call('post', path, { ...body, provider_uuids: [] }).message).toBe(errors.providers);
    const round = quotation(call('post', path, body));
    expect(round).toMatchObject({ stage: 'cotacao', round_of: { uuid: created.uuid } });
    expect(round.items).toHaveLength(1);
    expect(detail(created.uuid).uncovered).toEqual([]);
    expect(call('post', path, body).message).toBe(FLOW.requote.nothing);
  });

  it('seguir com fornecedor já cotado: dentro da aprovação automática, vira outra ordem', () => {
    const { created } = finishedWithPending(true);
    const result = call('post', `/prototype/quotations/${created.uuid}/follow`, {
      orders: [orderOf(created, 1, [[1, 50]])],
    });
    expect(result.message).toBeUndefined();
    expect(quotation(result).orders).toHaveLength(2);
    expect(quotation(result).uncovered).toEqual([]);
  });

  it('seguir: quem cotou item que já está em ordem e não aceita fornecimento parcial fica de fora', () => {
    const { created } = finishedWithPending(false);
    const result = call('post', `/prototype/quotations/${created.uuid}/follow`, {
      orders: [orderOf(created, 1, [[1, 50]])],
    });
    expect(result.status).toBe(422);
    expect(detail(created.uuid).uncovered).toHaveLength(1);
  });

  it('encerrar: exige justificativa; o item sai dos pendentes e a ordem não muda', () => {
    const { created, done } = finishedWithPending();
    const path = `/prototype/quotations/${created.uuid}/close-pending-items`;
    const item_uuids = [created.items[1].uuid];
    expect(call('post', path, { item_uuids, justification: ' ' }).message).toBe(
      FLOW.pendingItems.closeDialog.errors.justification
    );
    const closed = quotation(call('post', path, { item_uuids, justification: 'Sem fornecedor na região.' }));
    expect(closed.uncovered).toEqual([]);
    expect(closed.items[1].closed?.reason).toBe('Sem fornecedor na região.');
    expect(closed.orders.map((order) => order.total)).toEqual(done.orders.map((order) => order.total));
    expect(call('post', path, { item_uuids, justification: 'De novo' }).message).toBe(FLOW.pendingItems.nothing);
  });
});

describe('operação por item', () => {
  it('troca só o item; quando todos ficam iguais, a operação da cotação acompanha', () => {
    const created = createDirect();
    const other = operations.DEMO_OPERATION.escritorio;
    const change = (item: number, operation_uuid: string | null) =>
      call('post', `/prototype/quotations/${created.uuid}/items/${created.items[item].uuid}/operation`, { operation_uuid });
    const first = quotation(change(0, other));
    expect(first.items[0].operation?.uuid).toBe(other);
    expect(first.operation?.uuid).toBe(operations.DEMO_OPERATION.pecas);
    const second = quotation(change(1, other));
    expect(second.operation?.uuid).toBe(other);
    expect(second.items.map((item) => item.operation ?? null)).toEqual([null, null]);
  });

  it('com preço informado, não muda de produto para serviço; finalizada, não muda', () => {
    const { created } = finishedWithPending();
    const texts = FLOW.detail.editItemOperation;
    const body = { operation_uuid: operations.DEMO_OPERATION.manutencaoTerceiros };
    expect(call('post', `/prototype/quotations/${created.uuid}/items/${created.items[0].uuid}/operation`, body).message).toBe(
      texts.closed
    );
    const open = createDirect();
    answer(open, 0, AGRONUTRI, [100, 0]);
    expect(call('post', `/prototype/quotations/${open.uuid}/items/${open.items[0].uuid}/operation`, body).message).toBe(
      texts.pricedLock
    );
  });
});

describe('resposta manual do comprador', () => {
  it('grava frete, prazo e fornecimento parcial, com as recusas da tela', () => {
    const created = createDirect({ provider_uuids: [AGRONUTRI] });
    const body = {
      provider_uuid: CERRADO,
      request_purchase_uuid: created.uuid,
      requires_file: false,
      freight_value: 80,
      delivery_days: 12,
      accepts_partial: true,
    };
    expect(call('post', '/request-quotations', { ...body, delivery_days: 366 })).toMatchObject({
      status: 422,
      errors: { delivery_days: [RESPONSE.form.validation.deliveryDaysMax] },
    });
    expect(call('post', '/request-quotations', { ...body, freight_value: -1 })).toMatchObject({
      status: 422,
      errors: { freight_value: [RESPONSE.publicForm.validation.freightMin] },
    });
    expect(call('post', '/request-quotations', body)).toMatchObject({
      status: 201,
      body: { freight_value: 80, delivery_days: 12, accepts_partial: true },
    });
  });
});

describe('"Aceitar e cotar"', () => {
  type Request = { uuid: string; stage: string; items: { uuid: string; quantity: number | null; default_provider: { uuid: string } | null }[] };
  const REQUEST_0026 = '0000d3e0-0000-4000-8000-000000000026';
  const path = `/request-purchases/${REQUEST_0026}/prototype/accept-and-quote`;
  const request = () => call('get', `/request-purchases/${REQUEST_0026}`).body as Request;

  it('perfil Simples: todo item com fornecedor e preço; cada fornecedor vira uma Ordem', () => {
    const items = request().items;
    const half = Math.ceil(items.length / 2);
    const rows = (list: Request['items'], unit_price: number) => list.map((item) => ({ item_uuid: item.uuid, unit_price }));
    const groups = (price: number) => [
      { provider_uuid: AGRONUTRI, items: rows(items.slice(0, half), 10) },
      { provider_uuid: CAMPO, items: rows(items.slice(half), price) },
    ];
    expect(call('post', path, { groups: groups(0) }).message).toBe(FLOW.simple.itemsWithoutPrice);
    expect(call('post', path, { groups: groups(10).slice(0, 1) }).status).toBe(422);
    expect(request().stage).toBe('solicitacao');
    const accepted = call('post', path, { groups: groups(10), payment_method: 2 });
    expect(accepted.message).toBeUndefined();
    expect((accepted.body as Request).stage).toBe('ordem');
    expect(detail(REQUEST_0026).orders).toHaveLength(2);
  });
});
