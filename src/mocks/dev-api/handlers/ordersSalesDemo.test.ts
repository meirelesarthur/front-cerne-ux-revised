// Dados de demonstração de Pedidos, Vendas e Parâmetros comerciais (não portar): as mesmas recusas das telas.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MockResult } from '../index';

import { ordersDemoRoutes, resetOrdersDemo } from './ordersDemo';
import { demoProductUuid } from './productCatalogDemoData';
import { resetSalesDemo, salesDemoRoutes } from './salesDemo';
import { taxReformDemoRoutes } from './taxReformDemo';
import { resetTenantParametersDemo, tenantParametersDemoRoutes } from './tenantParametersDemo';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

const routes = [...ordersDemoRoutes, ...salesDemoRoutes, ...tenantParametersDemoRoutes, ...taxReformDemoRoutes];

function call(method: string, path: string, body?: unknown, params: Record<string, unknown> = {}): MockResult {
  for (const route of routes) {
    const match = path.match(route.pattern);
    if (route.method === method && match) {
      return route.handler({ method, path, params, body, match, header: () => undefined });
    }
  }
  throw new Error(`sem rota: ${method} ${path}`);
}

const orderPath = (n: number) => `/orders/0b700000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const salePath = (n: number) => `/sales/0b720000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const UREIA = demoProductUuid(7);
const PULVERIZACAO = demoProductUuid(6);

const orderBody = (over: Record<string, unknown> = {}) => ({
  date: '2026-12-20',
  client_uuid: 'demo-cli-001',
  freight: 50,
  discount: 10,
  payment_method: '15',
  installments: 2,
  interval: 30,
  due_date: '2027-01-10',
  items: [{ product_uuid: UREIA, quantity: 100, price: 3, discount: 20 }],
  ...over,
});

beforeEach(() => {
  resetOrdersDemo();
  resetSalesDemo();
  resetTenantParametersDemo();
});

describe('Pedidos', () => {
  it('não mistura produtos e serviços (422 no campo items)', () => {
    const out = call(
      'post',
      '/orders',
      orderBody({
        operation_uuid: null,
        items: [
          { product_uuid: UREIA, quantity: 1, price: 1 },
          { product_uuid: PULVERIZACAO, quantity: 1, price: 1 },
        ],
      })
    );
    expect(out.errors?.items).toEqual([
      'O pedido não pode misturar produtos e serviços: faça um pedido para cada grupo.',
    ]);
  });

  it('novo: Operação padrão da empresa, tributos fora do total e foto na versão 1', () => {
    const order = call('post', '/orders', orderBody()).body as any;
    expect(order.operation.uuid).toBe('demo-op-901');
    expect(order.total).toBe(320);
    expect(order.taxes_total).toBeGreaterThan(0);
    expect(order.items[0].tax_sheet.version).toBe(1);
    expect(order.items_group).toEqual({ value: 'produto', label: 'Produtos' });
    expect(order.installment_details.installments).toHaveLength(2);
  });

  it('novo de serviço sem Operação: a padrão de mercadoria não serve e fica sem Operação', () => {
    const order = call(
      'post',
      '/orders',
      orderBody({ items: [{ product_uuid: PULVERIZACAO, quantity: 10, price: 70 }] })
    ).body as any;
    expect(order.operation).toBeNull();
    expect(order.items[0].taxes.status).toBe('no_operation');
  });

  it('entrada: a primeira parcela é a entrada e a soma fecha com o total', () => {
    const order = call(
      'post',
      '/orders',
      orderBody({ has_input: true, input_date: '2026-12-22', input_value: 100 })
    ).body as any;
    const rows = order.installment_details.installments;
    expect(rows.map((r: any) => r.value_installment)).toEqual([100, 110, 110]);
    const refused = call('post', '/orders', orderBody({ has_input: true, input_date: '2026-12-22', input_value: 320 }));
    expect(refused.message).toBe('O valor da entrada deve ser menor que o total do pedido.');
  });

  it('mudança fiscal sobe a versão com o motivo; sem mudança, fica igual', () => {
    const order = call('post', '/orders', orderBody()).body as any;
    const items = [{ uuid: order.items[0].uuid, product_uuid: UREIA, quantity: 100, price: 3, discount: 20 }];
    const same = call('put', `/orders/${order.uuid}`, orderBody({ items, note: 'Observação' })).body as any;
    expect(same.items[0].tax_sheet.version).toBe(1);
    const changed = call(
      'put',
      `/orders/${order.uuid}`,
      orderBody({ items: [{ ...items[0], price: 4 }], tax_reason: 'Preço renegociado' })
    ).body as any;
    expect(changed.items[0].tax_sheet).toMatchObject({ version: 2, reason: 'Preço renegociado' });
  });

  it('edita e exclui só em aberto', () => {
    expect(call('put', orderPath(1), orderBody()).message).toBe('Só é possível editar pedidos em aberto.');
    expect(call('delete', orderPath(1)).message).toBe('Só é possível excluir pedidos em aberto.');
    expect(call('delete', orderPath(2)).status).toBe(204);
  });
});

describe('Vendas', () => {
  const saleBody = (items: unknown[]) => ({
    dt_sale: '2026-12-22',
    dt_shipping: '2026-12-22',
    payment_method: '15',
    items,
  });

  it('a partir do pedido: saldo por produto, Operação herdada e pedido em processamento', () => {
    const draft = call('get', `${orderPath(2)}/sale-draft`).body as any;
    expect(draft.items[0].remaining_quantity).toBe(6000);
    const over = call('post', `${orderPath(2)}/sales`, saleBody([{ product_uuid: UREIA, quantity: 6001, price: 3 }]));
    expect(over.message).toBe('A quantidade informada excede o saldo restante do Pedido para este produto.');
    const other = call('post', `${orderPath(2)}/sales`, saleBody([{ product_uuid: PULVERIZACAO, quantity: 1, price: 3 }]));
    expect(other.message).toBe('O produto informado não pertence a este Pedido.');

    const sale = call('post', `${orderPath(2)}/sales`, saleBody([{ product_uuid: UREIA, quantity: 1000, price: 3 }]))
      .body as any;
    expect(sale.operation.uuid).toBe('demo-op-901');
    expect(sale.order.code).toBe('000002');
    expect((call('get', orderPath(2)).body as any).status.value).toBe(2);
    expect((call('get', `${orderPath(2)}/sale-draft`).body as any).items[0].remaining_quantity).toBe(5000);
    expect(call('get', `${orderPath(4)}/sale-draft`).message).toBe('Pedido não está mais elegível para gerar venda.');
  });

  it('com NF-e não muda nem é excluída; com adiantamento não é excluída', () => {
    expect(call('put', salePath(2), saleBody([])).message).toContain('não pode ser alterada');
    expect(call('delete', salePath(2)).message).toContain('não pode ser excluída');
    expect(call('delete', salePath(3)).message).toBe('Exclua o adiantamento vinculado antes de excluir a venda.');
  });

  it('adiantamento: um por venda; cancelada não recebe; rateio fecha com o título e "Dedutível" é obrigatório', () => {
    const title = { number: 'ADT-9', amount: 100, fiscal_document: true, categories: [{ value: 100 }] };
    const post = (over: object) => call('post', `${salePath(1)}/advance-income`, { ...title, ...over });
    expect(post({ fiscal_document: null }).errors?.fiscal_document).toEqual(['Informe se o título é dedutível.']);
    expect(post({ categories: [{ value: 90 }] }).errors?.categories).toEqual([
      'A soma do rateio deve ser igual ao valor do título.',
    ]);
    expect(post({ categories: [{ value: 110 }] }).errors?.categories).toEqual([
      'A soma do rateio ultrapassa o valor do título.',
    ]);
    const out = post({}).body as any;
    expect(out.income.number).toBe('ADT-9');
    expect(call('post', `${salePath(1)}/advance-income`, {}).message).toBe(
      'Esta Venda já possui um adiantamento vinculado.'
    );
    expect(call('post', `${salePath(4)}/advance-income`, {}).message).toBe(
      'Venda cancelada não pode receber adiantamento.'
    );
  });

  describe('total a receber', () => {
    const setKey = (sums: boolean) => {
      const rows = call('get', '/tax-reform/rates', undefined, { per_page: 200 }).body as any[];
      const row = rows.find((r) => Number(r.year) === 2027);
      call('put', `/tax-reform/rates/${row.uuid}`, { ...row, sums_into_invoice_total: sums, reason: 'Teste' });
    };
    // 29/12/2026: a tabela de 2027 segue o padrão oficial (chave "Sim", a partir de 01/03/2027).
    afterEach(() => setKey(true));

    it('soma os tributos só quando a chave do ano da venda é Sim, e o adiantamento usa esse total', () => {
      setKey(false);
      const body = { ...saleBody([{ product_uuid: UREIA, quantity: 1000, price: 3 }]), dt_sale: '2027-03-15' };
      const sale = call('post', `${orderPath(2)}/sales`, body).body as any;
      expect(sale.total_payable).toBe(sale.total);
      setKey(true);
      const again = call('get', `/sales/${sale.uuid}`).body as any;
      expect(again.taxes_in_total).toBe(true);
      expect(again.total_payable).toBeCloseTo(again.total + again.taxes_total, 2);
      const draft = call('get', `/sales/${sale.uuid}/advance-income`).body as any;
      expect(draft.sale.total_payable).toBe(again.total_payable);
    });
  });
});

describe('Parâmetros comerciais', () => {
  it('só muda o que vem; a Operação padrão precisa ser de saída e ativa', () => {
    call('put', '/tenant-parameters', { calc_icms_desonerado: true });
    const data = call('get', '/tenant-parameters').body as any;
    expect(data.calc_icms_desonerado).toBe(true);
    expect(data.budget_default_operation.uuid).toBe('demo-op-901');

    const unknown = call('put', '/tenant-parameters', { budget_default_operation_uuid: 'demo-op-999' });
    expect(unknown.errors?.budget_default_operation_uuid).toEqual(['Operação não encontrada nesta empresa.']);
    const inbound = call('put', '/tenant-parameters', { budget_default_operation_uuid: 'demo-op-008' });
    expect(inbound.errors?.budget_default_operation_uuid).toEqual([
      'A Operação padrão do orçamento deve ser uma Operação de saída ativa.',
    ]);
  });
});
