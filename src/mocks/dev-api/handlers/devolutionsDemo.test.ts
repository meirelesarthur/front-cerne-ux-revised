// 29/12/2026 (front oficial): devolução interna com requisição de origem — mesmas recusas da API no simulador.
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

import type { DevolutionRequisitionOption } from '@/@types/v2/Devolutions';

import type { MockResult } from '../index';
import { loadSynthetic, syntheticHandle } from '../synthetic';

import { DEVOLUTION_ORIGIN_MESSAGES as MESSAGES, devolutionsDemoRoutes, resetDevolutionsDemo } from './devolutionsDemo';

const call = (
  method: 'get' | 'post' | 'patch',
  path: string,
  body: unknown = null,
  params: Record<string, string> = {}
): MockResult => {
  const route = devolutionsDemoRoutes.find((candidate) => candidate.method === method && candidate.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  return route.handler({
    method,
    path,
    params,
    body,
    match: path.match(route.pattern) as RegExpMatchArray,
    header: () => undefined,
  }) as MockResult;
};

const options = (product: string) =>
  call('get', '/devolutions/requisition-options', null, { product_uuid: product }).body as DevolutionRequisitionOption[];

let stock: { uuid: string; product: { uuid: string } };

beforeAll(async () => {
  await loadSynthetic();
  const list = syntheticHandle({ method: 'get', path: '/stocks', params: { per_page: 100 }, body: undefined });
  stock = (list?.data as { data: (typeof stock)[] }).data[0];
});

beforeEach(resetDevolutionsDemo);

const create = (items: { origin?: string; quantity: number }[]) =>
  call('post', '/devolutions', {
    date: '2026-12-20',
    requester: 'Maria',
    items: items.map(({ origin, quantity }) => ({
      stock_uuid: stock.uuid,
      quantity,
      amount: 1,
      cost_center_uuid: 'cc',
      ...(origin ? { origin_requisition_uuid: origin } : {}),
    })),
  });

describe('opções de requisição de origem', () => {
  it('exige o produto', () => {
    expect(call('get', '/devolutions/requisition-options').status).toBe(422);
  });

  it('traz as do produto, da mais recente para a mais antiga, só com saldo', () => {
    const [first, second] = options('p1');
    expect(first.date! > second.date!).toBe(true);
    expect(first.available).toBe(first.quantity - first.returned);
    create([{ origin: options(stock.product.uuid)[1].uuid, quantity: options(stock.product.uuid)[1].available }]);
    expect(options(stock.product.uuid)).toHaveLength(1);
  });
});

describe('criar devolução', () => {
  it('sem origem, grava como sempre', () => {
    expect(create([{ quantity: 999 }]).status).toBe(201);
  });

  it('com origem, abate o saldo da requisição', () => {
    const [origin] = options(stock.product.uuid);
    expect(create([{ origin: origin.uuid, quantity: 4 }]).status).toBe(201);
    expect(options(stock.product.uuid)[0].available).toBe(origin.available - 4);
  });

  it('recusa origem inexistente, de outro produto e acima do saldo', () => {
    const [origin] = options(stock.product.uuid);
    expect(create([{ origin: 'nada', quantity: 1 }])).toMatchObject({ status: 422, message: MESSAGES.notFound });
    expect(create([{ origin: options('outro-produto')[0].uuid, quantity: 1 }]).message).toBe(MESSAGES.otherProduct);
    expect(create([{ origin: origin.uuid, quantity: origin.available + 1 }]).message).toBe(
      'A quantidade devolvida é maior que o saldo a devolver da requisição de origem (disponível: 15,00).'
    );
  });

  it('duas linhas da mesma requisição somam; recusada, nada é abatido', () => {
    const [origin] = options(stock.product.uuid);
    const refused = create([
      { origin: origin.uuid, quantity: 10 },
      { origin: origin.uuid, quantity: 6 },
    ]);
    expect(refused.message).toBe(MESSAGES.overBalance(5));
    expect(options(stock.product.uuid)[0].available).toBe(origin.available);
  });
});

describe('editar devolução', () => {
  const PATH = '/devolutions/dev-1';
  const detail = () => call('get', PATH).body as { product?: { uuid: string }; origin_requisition: { uuid: string } | null };

  it('vincula, preserva quando o campo não vem e desfaz com null', () => {
    expect(detail().origin_requisition).toBeNull();
    const [origin] = options(stock.product.uuid);
    const base = { stock_uuid: stock.uuid, quantity: 10 };
    expect(call('patch', PATH, { ...base, origin_requisition_uuid: origin.uuid }).status ?? 200).toBe(200);
    expect(detail().origin_requisition?.uuid).toBe(origin.uuid);

    // A própria quantidade não conta contra o saldo ao editar.
    expect(call('patch', PATH, { ...base, quantity: 15 }).asError).toBeFalsy();
    expect(call('patch', PATH, { ...base, quantity: 16 }).message).toBe(MESSAGES.overBalance(15));
    expect(detail().origin_requisition?.uuid).toBe(origin.uuid);

    call('patch', PATH, { ...base, origin_requisition_uuid: null });
    expect(detail().origin_requisition).toBeNull();
    expect(options(stock.product.uuid)[0].available).toBe(origin.available);
  });
});
