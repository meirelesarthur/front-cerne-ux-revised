// Dados de demonstração do orçamento de venda (não portar): lookup de Operações, IBS/CBS e rotas.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { budgetsDemoRoutes, demoBudgetItemTaxes, filterOperationOptions, resetBudgetsDemo } from './budgetsDemo';
import { demoProductUuid } from './productCatalogDemoData';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

function call(method: string, path: string, params: Record<string, unknown> = {}, body?: unknown) {
  for (const route of budgetsDemoRoutes) {
    const match = path.match(route.pattern);
    if (route.method === method && match) {
      return route.handler({ method, path, params, body, match, header: () => undefined });
    }
  }
  throw new Error(`sem rota: ${method} ${path}`);
}

describe('budgetsDemo', () => {
  beforeEach(() => resetBudgetsDemo());

  it('lookup do orçamento: só saída e ativas, com a de serviço marcada', () => {
    const rows = filterOperationOptions({ direction: 'saida', is_active: 'true' });
    expect(rows.length).toBeGreaterThan(2);
    expect(rows.every((o) => o.direction === 'saida' && o.is_active)).toBe(true);
    expect(rows.some((o) => o.operation_type?.is_service)).toBe(true);
    expect(rows.find((o) => o.uuid === 'demo-op-017')?.code).toBe(17);
  });

  it('lookup do CT-e: só Operações de frete', () => {
    const rows = filterOperationOptions({ document: 'cte', is_active: 'true' });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((o) => o.operation_type?.is_freight)).toBe(true);
    // 22/12/2026 (R3): o frete de entrada (8) e o de saída do CT-e emitido pela fazenda (903).
    expect(rows.map((o) => o.code)).toEqual(expect.arrayContaining([8, 903]));
    expect(rows.find((o) => o.code === 903)?.direction).toBe('saida');
  });

  it('IBS/CBS de demonstração: sem Operação não calcula; insumo com redução', () => {
    expect(
      demoBudgetItemTaxes({ productUuid: demoProductUuid(1), total: 1000, operationUuid: null, clientUuid: null }).status
    ).toBe('no_operation');
    const grain = demoBudgetItemTaxes({ productUuid: demoProductUuid(1), total: 1000, operationUuid: 'demo-op-017', clientUuid: null });
    expect(grain.cst).toBe('000');
    expect(grain.total).toBe(10);
  });

  it('defaults sem Operação (decisão de 21/12/2026) e 8 orçamentos na lista', () => {
    expect(call('get', '/budgets/defaults').body).toEqual({ operation: null });
    const list = call('get', '/budgets', { per_page: 50 });
    expect((list.body as unknown[]).length).toBe(8);
  });

  it('detalhe: Operação efetiva do item, tributos e o total que não inclui os tributos', () => {
    const detail = call('get', '/budgets/0b6d0000-0000-4000-8000-000000000002').body as any;
    expect(detail.operation.uuid).toBe('demo-op-017');
    expect(detail.items[1].operation.uuid).toBe('demo-op-015');
    expect(detail.items[0].taxes.pendencies.length).toBeGreaterThan(0);
    expect(detail.total_with_taxes).toBeCloseTo(detail.total + detail.taxes_total, 2);
  });

  it('gravação recusa item de serviço com Operação que não é de serviço (422 no item)', () => {
    const out = call('put', '/budgets/0b6d0000-0000-4000-8000-000000000007', {}, {
      date: '2026-12-18',
      client_uuid: 'demo-cli-001',
      operation_uuid: 'demo-op-017',
      freight: 0,
      items: [{ product_uuid: demoProductUuid(6), quantity: 10, amount: 70, discount: 0, operation_uuid: null }],
      payments: [],
    });
    expect(out.status).toBe(422);
    expect(Object.keys(out.errors ?? {})).toEqual(['items.0.operation_uuid']);
  });

  it('link público: só o total de tributos por item, sem Operação', () => {
    const data = call('get', '/public/budgets/demo-orcamento-001').body as any;
    expect(data.operation).toBeNull();
    expect(typeof data.items[0].taxes_total).toBe('number');
    expect(data.items[0].taxes).toBeUndefined();
  });
});
