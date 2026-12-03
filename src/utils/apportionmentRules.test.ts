// Regras da peça única de rateio (C-18; ESP-30). Onda F2 da fila fiscal (02/12/2026).

import { describe, expect, it } from 'vitest';

import {
  apportionmentProblem,
  type ApportionmentCategory,
  type ApportionmentLine,
  bornApportionment,
  centersForCategory,
  checkApportionment,
  nextLine,
  percentFromValue,
  sameLines,
  spreadByPercent,
  valueFromPercent,
  withPercent,
  withValue,
} from './apportionmentRules';

const insumos: ApportionmentCategory = {
  uuid: 'c1',
  name: 'Insumos agrícolas',
  classification: 'custeio',
  account: { code: '4.1.1.01.004', name: 'Outros insumos agrícolas' },
  cost_center_uuids: ['cc2', 'cc3'],
};
const fretes: ApportionmentCategory = { uuid: 'c6', name: 'Fretes', classification: 'custeio', account: null };
const soja = { uuid: 'cc2', name: 'Soja — Santa Rita' };
const milho = { uuid: 'cc3', name: 'Milho — Santa Rita' };
const geral = { uuid: 'cc1', name: 'Geral — Santa Rita' };

const TEXTS = {
  empty: 'Inclua ao menos uma linha.',
  category: 'Linha {row}: escolha a categoria financeira.',
  cost_center: 'Linha {row}: escolha o centro de custo.',
  amount: 'Linha {row}: informe o valor ou o percentual.',
  duplicate: 'Linha {row}: categoria e centro repetidos.',
  percent_sum: 'O rateio soma {percent}% (diferença de {diff}%).',
  value_sum: 'O rateio soma {value} (diferença de {diff}).',
};

const line = (over: Partial<ApportionmentLine>): ApportionmentLine => ({
  category: insumos,
  cost_center: soja,
  value: 0,
  percent: 0,
  origin: null,
  ...over,
});

describe('valor e percentual (ESP-30, regra 1)', () => {
  it('um calcula o outro, com 2 casas', () => {
    expect(valueFromPercent(1000, 60)).toBe(600);
    expect(percentFromValue(1000, 400)).toBe(40);
    expect(percentFromValue(3, 1)).toBe(33.33);
    expect(percentFromValue(0, 10)).toBe(0);
    expect(withPercent(line({}), 2500, 60)).toMatchObject({ percent: 60, value: 1500 });
    expect(withValue(line({}), 2500, 1000)).toMatchObject({ percent: 40, value: 1000 });
  });

  it('distribui o total pelos percentuais e a última linha leva a sobra do arredondamento', () => {
    const lines = spreadByPercent([line({ percent: 33.33 }), line({ percent: 33.33, cost_center: milho }), line({ percent: 33.34, cost_center: geral })], 100);
    expect(lines.map((l) => l.value)).toEqual([33.33, 33.33, 33.34]);
    expect(lines.reduce((s, l) => s + l.value, 0)).toBeCloseTo(100, 2);
  });
});

describe('regra única de fechamento (ESP-30, regras 2 e 10)', () => {
  it('60 e 40 fecha 100% e o total', () => {
    const check = checkApportionment([line({ percent: 60, value: 600 }), line({ percent: 40, value: 400, cost_center: milho })], 1000);
    expect(check.error).toBeNull();
  });

  it('aponta a linha sem categoria, sem centro ou sem parte', () => {
    expect(checkApportionment([line({ percent: 100, value: 10, category: null })], 10)).toMatchObject({ error: 'category', rowIndex: 0 });
    expect(checkApportionment([line({ percent: 50, value: 5 }), line({ percent: 50, value: 5, cost_center: null })], 10)).toMatchObject({
      error: 'cost_center',
      rowIndex: 1,
    });
    expect(checkApportionment([line({ percent: 0, value: 0 })], 10)).toMatchObject({ error: 'amount', rowIndex: 0 });
    expect(checkApportionment([], 10)).toMatchObject({ error: 'empty', rowIndex: null });
  });

  it('recusa categoria e centro repetidos', () => {
    expect(checkApportionment([line({ percent: 50, value: 5 }), line({ percent: 50, value: 5 })], 10)).toMatchObject({
      error: 'duplicate',
      rowIndex: 1,
    });
  });

  it('soma que não fecha dá a diferença, em percentual e em valor, sem ajustar nada', () => {
    const check = checkApportionment([line({ percent: 60, value: 600 }), line({ percent: 30, value: 300, cost_center: milho })], 1000);
    expect(check).toMatchObject({ error: 'percent_sum', percent: 90, percentDiff: 10, value: 900, valueDiff: 100 });
    expect(apportionmentProblem(check, TEXTS)).toBe('O rateio soma 90% (diferença de 10%).');
    const byValue = checkApportionment([line({ percent: 100, value: 990 })], 1000);
    expect(byValue.error).toBe('value_sum');
    expect(apportionmentProblem(byValue, TEXTS)).toContain('diferença de R$');
    expect(apportionmentProblem(checkApportionment([line({ percent: 100, value: 10, category: null })], 10), TEXTS)).toBe(
      'Linha 1: escolha a categoria financeira.'
    );
  });

  it('sem total, confere só os percentuais', () => {
    expect(checkApportionment([line({ percent: 100, value: 0 })]).error).toBeNull();
  });
});

describe('centros ligados primeiro (ESP-30, regra 4)', () => {
  it('separa os ligados à categoria, mantendo a ordem', () => {
    const { linked, others } = centersForCategory([geral, milho, soja], insumos);
    expect(linked.map((c) => c.uuid)).toEqual(['cc3', 'cc2']);
    expect(others.map((c) => c.uuid)).toEqual(['cc1']);
    expect(centersForCategory([geral], null).others).toHaveLength(1);
  });
});

describe('rateio que nasce dos padrões (ESP-30, regra 5; ESP-33, aceite 5)', () => {
  it('produto com categoria e centro padrão: nasce com os dois e a origem "Do produto"', () => {
    const lines = bornApportionment({ item: { kind: 'product', category: fretes, cost_center: geral }, farmCenter: soja }, 500);
    expect(lines).toEqual([{ category: fretes, cost_center: geral, value: 500, percent: 100, origin: 'product' }]);
  });

  it('a categoria da Operação vem antes da do produto; o centro continua do produto', () => {
    const lines = bornApportionment(
      { operation: insumos, item: { kind: 'product', category: fretes, cost_center: geral }, farmCenter: soja },
      100
    );
    expect(lines[0]).toMatchObject({ category: insumos, cost_center: geral, origin: 'operation' });
  });

  it('sem centro do produto: usa o rateio padrão da categoria na fazenda', () => {
    const lines = bornApportionment(
      {
        operation: insumos,
        categoryDefault: () => [
          { cost_center: soja, percent: 60 },
          { cost_center: milho, percent: 40 },
        ],
        farmCenter: geral,
      },
      1000
    );
    expect(lines.map((l) => [l.cost_center?.uuid, l.percent, l.value, l.origin])).toEqual([
      ['cc2', 60, 600, 'category'],
      ['cc3', 40, 400, 'category'],
    ]);
  });

  it('sem rateio padrão: o centro padrão da fazenda; sem nenhum padrão, a linha nasce sem categoria', () => {
    expect(bornApportionment({ provider: { category: fretes }, categoryDefault: () => [], farmCenter: geral }, 50)[0]).toMatchObject({
      category: fretes,
      cost_center: geral,
      origin: 'provider',
      percent: 100,
    });
    expect(bornApportionment({ farmCenter: geral }, 50)[0]).toMatchObject({ category: null, cost_center: geral, origin: null });
  });
});

describe('ajuste e linha nova', () => {
  it('compara categoria, centro e percentual', () => {
    expect(sameLines([line({ percent: 100 })], [line({ percent: 100 })])).toBe(true);
    expect(sameLines([line({ percent: 100 })], [line({ percent: 100, cost_center: milho })])).toBe(false);
  });

  it('a linha nova leva o que falta para fechar', () => {
    expect(nextLine([line({ percent: 70, value: 70 })], 100)).toMatchObject({ category: insumos, cost_center: null, percent: 30, value: 30 });
  });
});
