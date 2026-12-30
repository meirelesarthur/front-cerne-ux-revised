// Operação da linha na Ordem. ~~Troca na Ordem gerada pela Cotação (onda F7b da fila fiscal, 03/12/2026; ESP-23,
// regra 2)~~: a regra mudou em 29/12/2026 (front oficial). Na Ordem a linha só MOSTRA a Operação; quem escolhe é a
// Cotação ou a criação da avulsa. Por isso os casos da troca (classe "gera financeiro", linha com recebimento e a
// rota `line-operation`) saíram, e estes garantem que a troca não volta.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { MockResult } from '@/mocks/dev-api/index';

import type { PurchaseOrderEntity } from './purchaseOrderEntity';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

describe('simulador (ordem 0016, gerada pela Cotação): Operação da linha só leitura', () => {
  let orders: typeof import('@/mocks/dev-api/handlers/purchaseOrdersDemo');

  beforeEach(async () => {
    vi.resetModules();
    orders = await import('@/mocks/dev-api/handlers/purchaseOrdersDemo');
  });

  const uuid16 = '0000d3e0-0000-4000-8000-000000000016';
  const routeOf = (method: 'get' | 'post', path: string) =>
    orders.purchaseOrderDemoRoutes.find((candidate) => candidate.method === method && candidate.pattern.test(path));

  it('cada linha traz a sua Operação', () => {
    const path = `/prototype/purchase-orders/${uuid16}`;
    const route = routeOf('get', path)!;
    const result = route.handler({
      method: 'get',
      path,
      params: {},
      body: null,
      match: path.match(route.pattern) as RegExpMatchArray,
      header: () => undefined,
    }) as MockResult;
    const order = result.body as PurchaseOrderEntity;
    expect(order.quotation).not.toBeNull();
    expect(order.items.every((item) => !!item.operation?.name)).toBe(true);
  });

  it('não existe rota para trocar a Operação da linha', () => {
    expect(routeOf('post', `/prototype/purchase-orders/${uuid16}/line-operation`)).toBeUndefined();
  });
});
