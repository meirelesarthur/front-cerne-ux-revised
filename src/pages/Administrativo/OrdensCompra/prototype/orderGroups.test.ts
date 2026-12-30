// Tipo da linha, CT-e, divisão da avulsa, total a pagar, cancelamento por linha, safra e "Mais ações"
// (29/12/2026, novidades do front oficial).
import { describe, expect, it } from 'vitest';

import {
  allocateCte,
  cteAboveBalance,
  freightBalanceOf,
  lineGroupOf,
  orderGroupSummaries,
  showGroupBalance,
  splitInstallments,
  splitStandaloneLines,
} from './orderGroups';
import { orderMoreActionItems } from './orderMoreActionItems';
import { harvestsForDate } from './purchaseHarvest';
import { cancelBalanceProblem, lineBalance, orderTotals, payableLineTax } from './purchaseOrderLines';

const line = (patch: object = {}) => ({
  uuid: 'l1',
  quantity: 10,
  unit_price: 100,
  received_quantity: 0,
  cancelled: false,
  generates_financial: true,
  ...patch,
});
const freight = (uuid: string, quantity: number) => ({ ...line({ uuid, quantity }), group: 'freight' as const });

describe('saldo por tipo de documento', () => {
  it('o tipo vem do Tipo da operação; frete vence serviço', () => {
    expect(lineGroupOf({ is_service: true })).toBe('service');
    expect(lineGroupOf({ is_service: true, is_freight: true })).toBe('freight');
    expect(lineGroupOf(null)).toBe('product');
  });

  it('soma pedido, recebido, cancelado e saldo; só aparece com serviço ou frete', () => {
    const rows = orderGroupSummaries([line({ received_quantity: 4, cancelled_quantity: 1 }), freight('f', 2)]);
    expect(rows).toEqual([
      { group: 'product', ordered: 1000, received: 400, canceled: 100, balance: 500 },
      { group: 'freight', ordered: 200, received: 0, canceled: 0, balance: 200 },
    ]);
    expect(showGroupBalance(rows)).toBe(true);
    expect(showGroupBalance([rows[0]])).toBe(false);
  });
});

describe('Vincular CT-e', () => {
  const lines = [freight('a', 2), freight('b', 6), line()];

  it('reparte na proporção do saldo de cada linha de frete', () => {
    expect(freightBalanceOf(lines)).toBe(800);
    expect(allocateCte(400, lines)).toEqual({ a: 1, b: 3 });
  });

  it('igual ou acima do saldo fecha o frete; acima exige aceite', () => {
    expect(allocateCte(1000, lines)).toEqual({ a: 2, b: 6 });
    expect(cteAboveBalance(800.01, 800)).toBe(false);
    expect(cteAboveBalance(1000, 800)).toBe(true);
  });
});

describe('avulsa com produto e serviço vira duas ordens', () => {
  it('o frete fica na ordem de produto; sem mistura, uma só', () => {
    expect(splitStandaloneLines(['product', 'service', 'freight'])).toEqual([
      { group: 'product', indexes: [0, 2] },
      { group: 'service', indexes: [1] },
    ]);
    expect(splitStandaloneLines(['service'])).toEqual([{ group: 'service', indexes: [0] }]);
    expect(splitStandaloneLines(['product', 'freight'])).toHaveLength(1);
  });

  it('cada parcela é repartida na proporção; juntas continuam somando o mesmo', () => {
    const [goods, service] = splitInstallments(
      [
        { seq: 1, value: 100 },
        { seq: 2, value: 200 },
      ],
      100
    );
    expect(goods.reduce((sum, row) => sum + row.value, 0)).toBeCloseTo(100);
    expect(service.reduce((sum, row) => sum + row.value, 0)).toBeCloseTo(200);
    expect(goods[0].value + service[0].value).toBeCloseTo(100);
  });
});

describe('total a pagar e saldo cancelado', () => {
  it('itens − cancelado + despesas (desconto negativo) + IBS e CBS; a bonificação fica fora', () => {
    const totals = orderTotals(
      [line({ tax_value: 10, cancelled_quantity: 5 }), line({ uuid: 'b', generates_financial: false, quantity: 2, tax_value: 3 })],
      { freight: 80, insurance: 20, other: -50 }
    );
    expect(totals).toEqual({ items: 1000, bonus: 200, canceled: 500, expenses: 50, taxes: 5, payable: 555 });
    expect(payableLineTax(line())).toBe(0);
  });

  it('cancelar por linha: alguma quantidade, até o saldo, com justificativa', () => {
    const items = [line({ received_quantity: 4 })];
    const input = (quantity: number, justification = 'Não vem mais') => ({ lines: [{ item_uuid: 'l1', quantity }], justification });
    expect(cancelBalanceProblem(items, input(0))).toBe('nothing');
    expect(cancelBalanceProblem(items, input(7))).toBe('above');
    expect(cancelBalanceProblem(items, input(2, ' '))).toBe('justification');
    expect(cancelBalanceProblem(items, { lines: [{ item_uuid: 'x', quantity: 1 }], justification: 'a' })).toBe('line');
    expect(cancelBalanceProblem(items, input(6))).toBeNull();
    expect(lineBalance(line({ received_quantity: 4, cancelled_quantity: 2 }))).toBe(4);
  });
});

describe('safra da compra', () => {
  it('só as ativas com a data dentro do período', () => {
    const harvests = [
      { uuid: 'a', description: 'A', start_date: '2026-07-01', end_date: '2027-06-30' },
      { uuid: 'b', description: 'B', start_date: '2025-07-01', end_date: '2026-06-30' },
      { uuid: 'c', description: 'C', start_date: '2026-07-01', end_date: '2027-06-30', is_enabled: false },
    ];
    expect(harvestsForDate(harvests, '2026-12-29').map((harvest) => harvest.uuid)).toEqual(['a']);
    expect(harvestsForDate(harvests, '2027-06-30T10:00:00').map((harvest) => harvest.uuid)).toEqual(['a']);
    expect(harvestsForDate(harvests, null)).toEqual([]);
  });
});

describe('Mais ações', () => {
  const keys = (status: number, responsible: { uuid: string } | null = null, canEdit = true) =>
    orderMoreActionItems({ status, responsible }, canEdit).map((item) => item.key);

  it('em aprovação: Transferir aparece desabilitado e nada mais', () => {
    expect(orderMoreActionItems({ status: 3 }, true)).toEqual([{ key: 'transfer', disabled: true }]);
  });

  it('aguardando a compra: todas; Assumir some quando já há responsável', () => {
    expect(keys(6)).toEqual(['transfer', 'receive', 'inform_status', 'order_pdf', 'send_order']);
    expect(keys(7, { uuid: 'u' })).toEqual(['transfer', 'inform_status', 'order_pdf', 'send_order']);
  });

  it('recebida: PDF e envio; quem só consulta fica com o PDF; recusada, nada', () => {
    expect(keys(8)).toEqual(['order_pdf', 'send_order']);
    expect(keys(6, null, false)).toEqual(['order_pdf']);
    expect(keys(5)).toEqual([]);
  });
});
