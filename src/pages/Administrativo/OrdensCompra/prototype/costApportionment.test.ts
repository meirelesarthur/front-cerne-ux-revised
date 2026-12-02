import { describe, expect, it } from 'vitest';

import {
  apportionmentValues,
  canAdjustApportionment,
  checkApportionment,
  costInPurchase,
  defaultApportionment,
  defaultCategory,
  lineCostMode,
  sameApportionment,
} from './costApportionment';

const insumos = { uuid: 'c1', name: 'Insumos agrícolas', classification: 'custeio' as const };
const combustiveis = { uuid: 'c2', name: 'Combustíveis e lubrificantes', classification: 'custeio' as const };
const maquinas = { uuid: 'c8', name: 'Máquinas e implementos', classification: 'investimento' as const };
const fazenda = { uuid: 'c9', name: 'Rateio da fazenda', classification: 'custeio' as const };
const geral = { uuid: 'cc1', name: 'Geral — Santa Rita' };
const soja = { uuid: 'cc2', name: 'Soja — Santa Rita' };

const facts = {
  generates_financial: true,
  item_kind: 'produto' as const,
  product_warehouse: null,
  operation_moves_stock: false,
};

describe('lineCostMode — onde nasce o custo da linha (Q-22 / ESP-34)', () => {
  it('produto de armazém: custo na saída do estoque', () => {
    expect(lineCostMode({ ...facts, product_warehouse: true })).toBe('warehouse');
  });

  it('produto sem armazém: custo na compra', () => {
    expect(lineCostMode({ ...facts, product_warehouse: false, operation_moves_stock: true })).toBe('purchase');
  });

  it('serviço: custo na compra, mesmo que o tipo movimente estoque', () => {
    expect(lineCostMode({ ...facts, item_kind: 'servico', operation_moves_stock: true })).toBe('service');
  });

  it('bonificação (não gera financeiro): sem custo, antes de tudo', () => {
    expect(lineCostMode({ ...facts, generates_financial: false, item_kind: 'servico' })).toBe('bonus');
  });

  it('sem produto cadastrado: vale o "movimenta estoque" do Tipo da operação (premissa)', () => {
    expect(lineCostMode({ ...facts, operation_moves_stock: true })).toBe('warehouse');
    expect(lineCostMode({ ...facts, operation_moves_stock: false })).toBe('purchase');
  });

  it('só item sem armazém e serviço têm rateio na Ordem', () => {
    expect(costInPurchase('purchase')).toBe(true);
    expect(costInPurchase('service')).toBe(true);
    expect(costInPurchase('warehouse')).toBe(false);
    expect(costInPurchase('bonus')).toBe(false);
  });
});

describe('defaultCategory — ordem das origens (ESP-30, regra 5)', () => {
  it('a Operação vem primeiro', () => {
    expect(defaultCategory({ operation: combustiveis, item: { kind: 'product', category: insumos } })).toEqual({
      category: combustiveis,
      origin: 'operation',
    });
  });

  it('sem categoria na Operação, a do produto', () => {
    expect(defaultCategory({ operation: null, item: { kind: 'product', category: insumos } })?.origin).toBe('product');
  });

  it('na linha de serviço, a do Serviço', () => {
    expect(defaultCategory({ item: { kind: 'service', category: maquinas } })).toEqual({ category: maquinas, origin: 'service' });
  });

  it('depois o fornecedor e, por último, a categoria na fazenda', () => {
    expect(defaultCategory({ item: { kind: 'product', category: null }, provider: insumos, farm: fazenda })?.origin).toBe('provider');
    expect(defaultCategory({ farm: fazenda })).toEqual({ category: fazenda, origin: 'farm' });
  });

  it('sem nenhum padrão: null', () => {
    expect(defaultCategory({})).toBeNull();
  });
});

describe('defaultApportionment — o rateio nasce dos padrões', () => {
  it('item sem armazém: 100% na categoria padrão e no centro da FAZENDA', () => {
    expect(defaultApportionment('purchase', { operation: combustiveis }, geral)).toEqual([
      { category: combustiveis, cost_center: geral, percent: 100, origin: 'operation' },
    ]);
  });

  it('item de armazém e bonificação: sem rateio', () => {
    expect(defaultApportionment('warehouse', { operation: insumos }, geral)).toEqual([]);
    expect(defaultApportionment('bonus', { operation: insumos }, geral)).toEqual([]);
  });

  it('sem categoria padrão: a divisão nasce sem categoria e sem origem', () => {
    expect(defaultApportionment('service', {}, geral)).toEqual([
      { category: null, cost_center: geral, percent: 100, origin: null },
    ]);
  });
});

describe('checkApportionment — fecha 100% por linha e aponta a divisão', () => {
  it('60 + 40 fecha', () => {
    const check = checkApportionment([
      { category: combustiveis, cost_center: geral, percent: 60 },
      { category: combustiveis, cost_center: soja, percent: 40 },
    ]);
    expect(check).toEqual({ total: 100, diff: 0, error: null, rowIndex: null });
  });

  it('soma diferente de 100%: erro de soma com a diferença', () => {
    const check = checkApportionment([
      { category: combustiveis, cost_center: geral, percent: 60 },
      { category: combustiveis, cost_center: soja, percent: 30 },
    ]);
    expect(check.error).toBe('sum');
    expect(check.diff).toBe(10);
  });

  it('sem divisão, sem categoria, sem centro ou sem percentual', () => {
    expect(checkApportionment([]).error).toBe('empty');
    expect(checkApportionment([{ category: null, cost_center: geral, percent: 100 }])).toMatchObject({ error: 'category', rowIndex: 0 });
    expect(
      checkApportionment([
        { category: insumos, cost_center: geral, percent: 50 },
        { category: insumos, cost_center: null, percent: 50 },
      ])
    ).toMatchObject({ error: 'costCenter', rowIndex: 1 });
    expect(
      checkApportionment([
        { category: insumos, cost_center: geral, percent: 100 },
        { category: insumos, cost_center: soja, percent: 0 },
      ])
    ).toMatchObject({ error: 'percent', rowIndex: 1 });
  });

  it('decimais: 33,33 + 33,33 + 33,34 fecha', () => {
    expect(
      checkApportionment([
        { category: insumos, cost_center: geral, percent: 33.33 },
        { category: insumos, cost_center: soja, percent: 33.33 },
        { category: insumos, cost_center: geral, percent: 33.34 },
      ]).error
    ).toBeNull();
  });
});

describe('apportionmentValues — valor de cada divisão', () => {
  it('a última divisão leva a sobra e os valores fecham o total da linha', () => {
    expect(apportionmentValues(100, [{ percent: 33.33 }, { percent: 33.33 }, { percent: 33.34 }])).toEqual([33.33, 33.33, 33.34]);
    expect(apportionmentValues(10, [{ percent: 33.33 }, { percent: 66.67 }])).toEqual([3.33, 6.67]);
  });

  it('soma fora de 100%: só o valor de cada percentual', () => {
    expect(apportionmentValues(200, [{ percent: 50 }, { percent: 20 }])).toEqual([100, 40]);
  });
});

describe('sameApportionment', () => {
  it('compara categoria, centro e percentual na ordem', () => {
    const a = [{ category: insumos, cost_center: geral, percent: 100 }];
    expect(sameApportionment(a, [{ category: insumos, cost_center: geral, percent: 100 }])).toBe(true);
    expect(sameApportionment(a, [{ category: insumos, cost_center: soja, percent: 100 }])).toBe(false);
    expect(sameApportionment(a, [...a, { category: insumos, cost_center: soja, percent: 0 }])).toBe(false);
  });
});

describe('canAdjustApportionment — só o ordenador de despesas na vez (ESP-30, regra 7)', () => {
  it('ordenador ativo na vez ajusta', () => {
    expect(canAdjustApportionment({ active: true, expense_organizer: true }, true)).toBe(true);
  });

  it('fora da vez, não ordenador, inativo ou fora do cadastro: só leitura', () => {
    expect(canAdjustApportionment({ active: true, expense_organizer: true }, false)).toBe(false);
    expect(canAdjustApportionment({ active: true, expense_organizer: false }, true)).toBe(false);
    expect(canAdjustApportionment({ active: false, expense_organizer: true }, true)).toBe(false);
    expect(canAdjustApportionment(undefined, true)).toBe(false);
  });
});
