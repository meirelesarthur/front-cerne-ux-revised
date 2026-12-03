// Regras das categorias financeiras (ESP-31, T-28). Onda F2 da fila fiscal (02/12/2026).

import { describe, expect, it } from 'vitest';

import {
  canEditDefinition,
  canReceiveLinks,
  type CategoryFacts,
  categoryProblemMessage,
  categoryProblems,
  checkDefaultShares,
  costLineOf,
  defaultSharesMessage,
  dreOf,
  inheritFromParent,
  needsDreAttention,
  percentsFromHectares,
  removalMode,
} from './financialCategoryRules';

const node = (over: Partial<CategoryFacts> & { uuid: string }): CategoryFacts => ({
  name: over.uuid,
  parent_uuid: null,
  analytic: false,
  catalog: true,
  active: true,
  kind: 'expense',
  classification: 'custeio',
  dre_line: null,
  out_of_result: false,
  cost_line: null,
  cost_center_uuids: [],
  ...over,
});

const custos = node({ uuid: 'g4', name: 'Custos e despesas' });
const agricultura = node({
  uuid: 'g41',
  name: 'Custos da agricultura',
  parent_uuid: 'g4',
  dre_line: { uuid: 'dre-cp', name: 'Custos de produção' },
  cost_line: { uuid: 'cp-ins', name: 'Insumos' },
  cost_center_uuids: ['cc2'],
});
const insumos = node({ uuid: 'c1', name: 'Insumos agrícolas', parent_uuid: 'g41', analytic: true });
const juros = node({ uuid: 'c20', name: 'Juros pagos', parent_uuid: 'g4', analytic: true, out_of_result: true });
const semLinha = node({ uuid: 'c13', name: 'Diversos', parent_uuid: 'g4', analytic: true });
const ALL = [custos, agricultura, insumos, juros, semLinha];

describe('linha da DRE e do Custo de Produção (ESP-31, regras 3 e 4; Q-20)', () => {
  it('a filha herda a linha do pai e diz de quem herdou', () => {
    expect(dreOf(insumos, ALL)).toEqual({
      status: 'line',
      line: { uuid: 'dre-cp', name: 'Custos de produção' },
      inheritedFrom: { uuid: 'g41', name: 'Custos da agricultura' },
    });
    expect(costLineOf(insumos, ALL).line?.name).toBe('Insumos');
  });

  it('"Fora do resultado" própria vale; sem linha e sem a marca, a categoria de lançamento é destacada', () => {
    expect(dreOf(juros, ALL)).toMatchObject({ status: 'out_of_result', inheritedFrom: null });
    expect(dreOf(semLinha, ALL).status).toBe('missing');
    expect(needsDreAttention(semLinha, ALL)).toBe(true);
    expect(needsDreAttention(insumos, ALL)).toBe(false);
    expect(needsDreAttention(custos, ALL)).toBe(false);
  });
});

describe('catálogo, vínculo e exclusão (ESP-31, regras 5, 6 e 10)', () => {
  it('Padrão Cerne sem "Editar"; só analítica recebe vínculo; em uso só desativa', () => {
    expect(canEditDefinition(insumos)).toBe(false);
    expect(canEditDefinition({ catalog: false })).toBe(true);
    expect(canReceiveLinks(insumos)).toBe(true);
    expect(canReceiveLinks(agricultura)).toBe(false);
    expect(removalMode(3)).toBe('deactivate');
    expect(removalMode(0)).toBe('delete');
  });

  it('a filha nasce com o tipo, a classificação e os centros do pai', () => {
    expect(inheritFromParent(agricultura)).toEqual({ kind: 'expense', classification: 'custeio', cost_center_uuids: ['cc2'] });
    expect(inheritFromParent(null).classification).toBeNull();
  });
});

describe('rateio padrão por fazenda (ESP-31, regra 7; aceite 5)', () => {
  it('percentuais pelos hectares fecham 100%', () => {
    const shares = percentsFromHectares([
      { cost_center_uuid: 'cc2', hectares: 600, percent: 0 },
      { cost_center_uuid: 'cc3', hectares: 300, percent: 0 },
      { cost_center_uuid: 'cc4', hectares: 100, percent: 0 },
    ]);
    expect(shares.map((s) => s.percent)).toEqual([60, 30, 10]);
    const third = percentsFromHectares([
      { cost_center_uuid: 'a', hectares: 1, percent: 0 },
      { cost_center_uuid: 'b', hectares: 1, percent: 0 },
      { cost_center_uuid: 'c', hectares: 1, percent: 0 },
    ]);
    expect(third.reduce((s, x) => s + x.percent, 0)).toBeCloseTo(100, 2);
  });

  it('rateio padrão que não soma 100% é recusado, com a diferença', () => {
    const check = checkDefaultShares(
      [
        { cost_center_uuid: 'cc2', hectares: null, percent: 60 },
        { cost_center_uuid: 'cc3', hectares: null, percent: 30 },
      ],
      ['cc2', 'cc3']
    );
    expect(check).toMatchObject({ error: 'sum', total: 90, diff: 10 });
    expect(defaultSharesMessage(check, 'Fazenda Santa Rita', { cost_center: '', center_not_allowed: '', percent: '', duplicate: '', sum: '{farm}: soma {total}% (faltam {diff}%).' })).toBe(
      'Fazenda Santa Rita: soma 90% (faltam 10%).'
    );
  });

  it('vazio vale; centro fora da fazenda, repetido ou sem percentual é recusado', () => {
    expect(checkDefaultShares([], ['cc2']).error).toBeNull();
    expect(checkDefaultShares([{ cost_center_uuid: 'cc9', hectares: null, percent: 100 }], ['cc2'])).toMatchObject({ error: 'center_not_allowed', rowIndex: 0 });
    expect(
      checkDefaultShares(
        [
          { cost_center_uuid: 'cc2', hectares: null, percent: 50 },
          { cost_center_uuid: 'cc2', hectares: null, percent: 50 },
        ],
        ['cc2']
      )
    ).toMatchObject({ error: 'duplicate', rowIndex: 1 });
    expect(checkDefaultShares([{ cost_center_uuid: 'cc2', hectares: null, percent: 0 }], ['cc2']).error).toBe('percent');
  });
});

describe('conferência antes de gravar', () => {
  const texts = {
    nameRequired: 'Informe a descrição.',
    nameDuplicate: 'Já existe uma categoria com esta descrição.',
    classificationRequired: 'Escolha Custeio ou Investimento.',
    dreRequired: 'Escolha a linha da DRE ou marque "Fora do resultado".',
    parentNotSynthetic: 'Escolha uma categoria-mãe sintética.',
  };
  const base = {
    name: 'Arrendamento',
    parent_uuid: 'g41',
    analytic: true,
    kind: 'expense' as const,
    classification: 'custeio' as const,
    dre_line: null,
    out_of_result: false,
    cost_line: null,
  };

  it('aceita a filha que herda a linha da DRE', () => {
    expect(categoryProblems(base, ALL)).toEqual({});
  });

  it('descrição repetida (sem acento e sem caixa) e vazia', () => {
    expect(categoryProblemMessage(categoryProblems({ ...base, name: ' insumos AGRÍCOLAS ' }, ALL), texts)).toBe(texts.nameDuplicate);
    expect(categoryProblemMessage(categoryProblems({ ...base, name: '' }, ALL), texts)).toBe(texts.nameRequired);
    expect(categoryProblems({ ...base, uuid: 'c1', name: 'Insumos agrícolas' }, ALL).name).toBeUndefined();
  });

  it('despesa sem classificação, lançamento sem DRE e mãe analítica', () => {
    expect(categoryProblems({ ...base, classification: null }, ALL).classification).toBe('required');
    expect(categoryProblems({ ...base, kind: 'income', classification: null }, ALL).classification).toBeUndefined();
    expect(categoryProblemMessage(categoryProblems({ ...base, parent_uuid: 'g4' }, ALL), texts)).toBe(texts.dreRequired);
    expect(categoryProblems({ ...base, parent_uuid: 'g4', out_of_result: true }, ALL)).toEqual({});
    expect(categoryProblems({ ...base, parent_uuid: 'c1' }, ALL).parent).toBe('not_synthetic');
  });
});
