// Dados de demonstração do orçamento de venda (não portar): lookup de Operações, IBS/CBS, pagamentos, foto fiscal,
// conversão em pedidos e rotas.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MockResult } from '../index';

import { budgetsDemoRoutes, demoBudgetItemTaxes, filterOperationOptions, resetBudgetsDemo } from './budgetsDemo';
import { ordersDemoRoutes, resetOrdersDemo } from './ordersDemo';
import { demoProductUuid } from './productCatalogDemoData';
import { taxReformDemoRoutes } from './taxReformDemo';
import { resetTenantParametersDemo, tenantParametersDemoRoutes } from './tenantParametersDemo';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

const routes = [...budgetsDemoRoutes, ...ordersDemoRoutes, ...tenantParametersDemoRoutes, ...taxReformDemoRoutes];

function call(method: string, path: string, params: Record<string, unknown> = {}, body?: unknown): MockResult {
  for (const route of routes) {
    const match = path.match(route.pattern);
    if (route.method === method && match) {
      return route.handler({ method, path, params, body, match, header: () => undefined });
    }
  }
  throw new Error(`sem rota: ${method} ${path}`);
}

const budgetPath = (n: number) => `/budgets/0b6d0000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const detail = (n: number) => call('get', budgetPath(n)).body as any;

/** Corpo do PUT a partir do detalhe, como a tela manda. */
function payloadOf(budget: any, over: Record<string, unknown> = {}) {
  return {
    date: budget.date,
    client_uuid: budget.client.uuid,
    operation_uuid: budget.operation?.uuid ?? null,
    freight: budget.freight,
    note: budget.note,
    items: budget.items.map((i: any) => ({
      uuid: i.uuid,
      product_uuid: i.product.uuid,
      quantity: i.quantity,
      amount: i.amount,
      discount: i.discount,
      operation_uuid: i.operation?.uuid ?? null,
    })),
    payments: budget.payments,
    ...over,
  };
}

/** Troca a chave "Soma no total da NF?" do ano na tela Tabelas da reforma. */
function setYearKey(year: number, sums: boolean) {
  const rows = call('get', '/tax-reform/rates', { per_page: 200 }).body as any[];
  const row = rows.find((r) => Number(r.year) === year);
  const out = call('put', `/tax-reform/rates/${row.uuid}`, {}, { ...row, sums_into_invoice_total: sums, reason: 'Teste' });
  expect(out.status ?? 200).toBe(200);
}

describe('budgetsDemo', () => {
  beforeEach(() => {
    resetBudgetsDemo();
    resetOrdersDemo();
    resetTenantParametersDemo();
  });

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

  // Regra trocada em 29/12/2026 (front oficial): a Operação padrão da empresa deixou de estar adiada (21/12/2026). O
  // orçamento novo abre com a de Parâmetros comerciais; a lista ganhou um orçamento de 2027 (nove no total).
  it('defaults devolve a Operação padrão da empresa e acompanha Parâmetros comerciais; 9 orçamentos na lista', () => {
    expect((call('get', '/budgets/defaults').body as any).operation.uuid).toBe('demo-op-901');
    call('put', '/tenant-parameters', {}, { budget_default_operation_uuid: 'demo-op-017' });
    expect((call('get', '/budgets/defaults').body as any).operation.uuid).toBe('demo-op-017');
    call('put', '/tenant-parameters', {}, { budget_default_operation_uuid: null });
    expect(call('get', '/budgets/defaults').body).toEqual({ operation: null });
    const list = call('get', '/budgets', { per_page: 50 });
    expect((list.body as unknown[]).length).toBe(9);
  });

  it('detalhe: Operação efetiva do item, tributos e o total que não inclui os tributos', () => {
    const data = detail(2);
    expect(data.operation.uuid).toBe('demo-op-017');
    expect(data.items[1].operation.uuid).toBe('demo-op-015');
    expect(data.items[0].taxes.pendencies.length).toBeGreaterThan(0);
    expect(data.total_with_taxes).toBeCloseTo(data.total + data.taxes_total, 2);
    expect(data.taxes_in_total).toBe(false);
    expect(data.total_payable).toBe(data.total);
  });

  it('gravação recusa item de serviço com Operação que não é de serviço (422 no item)', () => {
    const out = call('put', budgetPath(7), {}, {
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

  it('link público: só o total de tributos por item, sem Operação, foto fiscal nem conversão', () => {
    const data = call('get', '/public/budgets/demo-orcamento-001').body as any;
    expect(data.operation).toBeNull();
    expect(typeof data.items[0].taxes_total).toBe('number');
    expect(data.items[0].taxes).toBeUndefined();
    expect(data.items[0].tax_sheet).toBeUndefined();
    expect(data.conversion).toBeUndefined();
    expect(data.payments[1].schedule.rows).toHaveLength(3);
    expect(data.payments[1].schedule.total).toBeCloseTo(data.total_payable, 2);
  });

  describe('formas de pagamento', () => {
    afterEach(() => setYearKey(2027, false));

    it('cada forma é uma alternativa e fecha com o total: diferente = 422 com o valor esperado', () => {
      const budget = detail(4);
      const payments = budget.payments.map((p: any, i: number) => (i === 1 ? { ...p, total: p.total - 10 } : p));
      const out = call('put', budgetPath(4), {}, payloadOf(budget, { payments }));
      expect(out.status).toBe(422);
      expect(out.code).toBe('budget.payments_total');
      expect(out.errors).toEqual({
        'payments.1.total': ['O total da forma de pagamento deve ser igual ao total do orçamento.'],
      });
      expect((out.errorData as any).expected_total).toBe(budget.total);
    });

    it('com a chave do ano em Sim, o total a pagar soma os tributos e as formas fecham com ele', () => {
      setYearKey(2027, true);
      const budget = detail(9);
      expect(budget.taxes_in_total).toBe(true);
      expect(budget.taxes_total).toBeGreaterThan(0);
      expect(budget.total_payable).toBeCloseTo(budget.total + budget.taxes_total, 2);

      const withTotal = (value: number) => budget.payments.map((p: any) => ({ ...p, total: value }));
      const refused = call('put', budgetPath(9), {}, payloadOf(budget, { payments: withTotal(budget.total) }));
      expect(refused.errors?.['payments.0.total']).toEqual([
        'O total da forma de pagamento deve ser igual ao total do orçamento com IBS/CBS.',
      ]);
      const saved = call('put', budgetPath(9), {}, payloadOf(budget, { payments: withTotal(budget.total_payable) }));
      expect(saved.status).toBe(200);
    });
  });

  describe('foto fiscal', () => {
    it('antes do envio fica na versão 0; o WhatsApp passa a Enviado com a versão 1', () => {
      expect(detail(3).items[0].tax_sheet.version).toBe(0);
      expect((call('get', `${budgetPath(3)}/whatsapp`).body as any).url).toContain('demo-orcamento-003');
      const sent = detail(3);
      expect(sent.status).toBe(2);
      expect(sent.items[0].tax_sheet.version).toBe(1);
    });

    it('depois do envio, mudança fiscal sobe a versão com o motivo; sem mudança, fica igual', () => {
      const budget = detail(6);
      const same = call('put', budgetPath(6), {}, payloadOf(budget, { note: 'Só a observação mudou.' })).body as any;
      expect(same.items[0].tax_sheet.version).toBe(1);

      const freight = budget.freight + 100;
      const payments = budget.payments.map((p: any) => ({ ...p, total: budget.total + 100 }));
      const changed = call(
        'put',
        budgetPath(6),
        {},
        payloadOf(budget, { freight, payments, tax_reason: 'Frete renegociado' })
      ).body as any;
      expect(changed.items[0].tax_sheet).toMatchObject({ version: 2, reason: 'Frete renegociado' });
    });

    it('confirmado ou negado não edita nem exclui', () => {
      expect(call('put', budgetPath(1), {}, payloadOf(detail(1))).message).toBe(
        'Orçamento confirmado ou negado não pode ser editado.'
      );
      expect(call('delete', budgetPath(5)).message).toBe('Orçamento confirmado ou negado não pode ser excluído.');
    });
  });

  describe('conversão em pedidos', () => {
    it('produto e serviço viram pedidos separados; o parcelamento é dividido e a soma fecha', () => {
      const budget = detail(4);
      const chosen = budget.payments[1];
      const out = call('post', `${budgetPath(4)}/convert`, {}, { payment_uuid: chosen.uuid }).body as any;
      expect(out.status).toBe(3);
      expect(out.conversion).toMatchObject({ source: 'internal', by: { name: 'Helena Prado' } });
      expect(out.payments.map((p: any) => p.is_selected)).toEqual([false, true]);
      expect(out.orders.map((o: any) => o.items_group)).toEqual(['produto', 'servico']);

      const [goods, services] = out.orders.map((o: any) => call('get', `/orders/${o.uuid}`).body as any);
      expect(goods.freight).toBe(budget.freight);
      expect(services.freight).toBe(0);
      expect(goods.total + services.total).toBeCloseTo(budget.total, 2);
      expect(services.operation.uuid).toBe('demo-op-902');
      expect(goods.items[0].tax_sheet).toMatchObject({
        version: 1,
        reason: null,
        origin: { type: 'budget', item_uuid: budget.items[0].uuid },
      });
      chosen.installment_details.installments.forEach((row: any, index: number) => {
        const sum =
          goods.installment_details.installments[index].value_installment +
          services.installment_details.installments[index].value_installment;
        expect(sum).toBeCloseTo(row.value, 2);
      });
    });

    it('um grupo só vira um pedido com o total do orçamento; converter de novo é recusado', () => {
      const budget = detail(6);
      const payment_uuid = budget.payments[0].uuid;
      const out = call('post', `${budgetPath(6)}/convert`, {}, { payment_uuid }).body as any;
      expect(out.orders).toHaveLength(1);
      expect((call('get', `/orders/${out.orders[0].uuid}`).body as any).total).toBe(budget.total);
      const again = call('post', `${budgetPath(6)}/convert`, {}, { payment_uuid });
      expect([again.status, again.message]).toEqual([422, 'Orçamento já finalizado.']);
    });

    it('o "sim" do cliente no link converte do mesmo jeito, com a origem do link', () => {
      const payment_uuid = detail(2).payments[0].uuid;
      call('put', '/public/budgets/demo-orcamento-002', {}, { answer: true, payment_uuid });
      const budget = detail(2);
      expect(budget.conversion).toMatchObject({ source: 'link', by: null });
      expect(budget.orders).toHaveLength(1);
      expect(call('put', '/public/budgets/demo-orcamento-002', {}, { answer: false }).message).toBe(
        'Orçamento já finalizado.'
      );
    });
  });
});
