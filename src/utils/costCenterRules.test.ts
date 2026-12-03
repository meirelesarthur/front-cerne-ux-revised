// Regras dos centros de custo (ESP-33, T-29). Onda F2 da fila fiscal (02/12/2026).

import { describe, expect, it } from 'vitest';

import {
  activityModel,
  canEditCenter,
  type CenterFacts,
  centerProblemMessage,
  centerProblems,
  checkDistribution,
  distributionTargets,
  removalMode,
} from './costCenterRules';

const center = (over: Partial<CenterFacts> & { uuid: string }): CenterFacts => ({
  name: over.uuid,
  parent_uuid: 'agro',
  analytic: true,
  catalog: false,
  active: true,
  kind: 'productive',
  farm_uuids: ['sr'],
  ...over,
});

const agro = center({ uuid: 'agro', parent_uuid: null, analytic: false, catalog: true, farm_uuids: [] });
const geral = center({ uuid: 'geral', kind: 'apportioned' });
const soja = center({ uuid: 'soja' });
const milho = center({ uuid: 'milho' });
const velho = center({ uuid: 'velho', active: false });
const ALL = [agro, geral, soja, milho, velho];

describe('distribuição do rateado (ESP-33, regra 2)', () => {
  it('destinos analíticos, ativos, diferentes da origem, somando 100%', () => {
    expect(checkDistribution('geral', [
      { cost_center_uuid: 'soja', percent: 60 },
      { cost_center_uuid: 'milho', percent: 40 },
    ], ALL).error).toBeNull();
  });

  it('aponta o destino com problema', () => {
    expect(checkDistribution('geral', [], ALL).error).toBe('empty');
    expect(checkDistribution('geral', [{ cost_center_uuid: 'geral', percent: 100 }], ALL)).toMatchObject({ error: 'self', rowIndex: 0 });
    expect(checkDistribution('geral', [{ cost_center_uuid: 'agro', percent: 100 }], ALL).error).toBe('not_analytic');
    expect(checkDistribution('geral', [{ cost_center_uuid: 'velho', percent: 100 }], ALL).error).toBe('inactive');
    expect(checkDistribution('geral', [{ cost_center_uuid: 'x', percent: 100 }], ALL).error).toBe('target');
    expect(
      checkDistribution('geral', [
        { cost_center_uuid: 'soja', percent: 50 },
        { cost_center_uuid: 'soja', percent: 50 },
      ], ALL)
    ).toMatchObject({ error: 'duplicate', rowIndex: 1 });
    expect(checkDistribution('geral', [{ cost_center_uuid: 'soja', percent: 70 }], ALL)).toMatchObject({ error: 'sum', total: 70, diff: 30 });
  });

  it('oferece só os destinos válidos', () => {
    expect(distributionTargets('geral', ALL).map((c) => c.uuid)).toEqual(['soja', 'milho']);
  });
});

describe('catálogo e exclusão (ESP-33, regras 3 e 9)', () => {
  it('nível do catálogo sem "Editar"; em uso só desativa', () => {
    expect(canEditCenter(agro)).toBe(false);
    expect(canEditCenter(soja)).toBe(true);
    expect(removalMode(2)).toBe('deactivate');
    expect(removalMode(0)).toBe('delete');
  });
});

describe('conferência antes de gravar', () => {
  const texts = {
    nameRequired: 'Informe a descrição.',
    parentRequired: 'Escolha o nível.',
    parentNotSynthetic: 'Escolha um nível sintético.',
    farmsRequired: 'Ligue o centro a ao menos uma fazenda.',
    distribution: {
      empty: 'Inclua ao menos um destino.',
      target: 'Destino {row}: escolha o centro.',
      not_analytic: 'Destino {row}: escolha um centro analítico.',
      inactive: 'Destino {row}: o centro está inativo.',
      self: 'Destino {row}: o centro não distribui para ele mesmo.',
      duplicate: 'Destino {row}: centro repetido.',
      percent: 'Destino {row}: informe o percentual.',
      sum: 'A distribuição soma {total}% (faltam {diff}%).',
    },
  };

  it('aceita o centro produtivo ligado à fazenda', () => {
    expect(centerProblems({ name: 'Café', parent_uuid: 'agro', kind: 'productive', farm_uuids: ['sr'], distribution: [] }, ALL)).toEqual({});
  });

  it('recusa sem descrição, sem fazenda, sob nível analítico e rateado que não fecha', () => {
    expect(centerProblemMessage(centerProblems({ name: '', parent_uuid: 'agro', kind: 'productive', farm_uuids: ['sr'], distribution: [] }, ALL), texts)).toBe(
      texts.nameRequired
    );
    expect(centerProblemMessage(centerProblems({ name: 'X', parent_uuid: 'agro', kind: 'productive', farm_uuids: [], distribution: [] }, ALL), texts)).toBe(
      texts.farmsRequired
    );
    expect(centerProblems({ name: 'X', parent_uuid: 'soja', kind: 'productive', farm_uuids: ['sr'], distribution: [] }, ALL).parent).toBe('not_synthetic');
    expect(
      centerProblemMessage(
        centerProblems(
          { uuid: 'geral', name: 'Geral', parent_uuid: 'agro', kind: 'apportioned', farm_uuids: ['sr'], distribution: [{ cost_center_uuid: 'soja', percent: 80 }] },
          ALL
        ),
        texts
      )
    ).toBe('A distribuição soma 80% (faltam 20%).');
  });
});

describe('modelo por atividade (ESP-33, regra 4; aceite 2)', () => {
  const levels = { agriculture: 'agro', livestock: 'pec', administration: 'adm' } as const;
  const label = (a: 'agriculture' | 'livestock' | 'administration') => ({ agriculture: 'Agricultura', livestock: 'Pecuária', administration: 'Administração' })[a];

  it('cria os três centros ligados à fazenda, debaixo do nível da atividade', () => {
    const model = activityModel({ uuid: 'al', name: 'Fazenda Água Limpa' }, ['agriculture', 'livestock', 'administration'], (a) => levels[a], label, []);
    expect(model).toEqual([
      { activity: 'agriculture', parent_uuid: 'agro', name: 'Agricultura — Água Limpa', farm_uuid: 'al', receives_appointment: false },
      { activity: 'livestock', parent_uuid: 'pec', name: 'Pecuária — Água Limpa', farm_uuid: 'al', receives_appointment: true },
      { activity: 'administration', parent_uuid: 'adm', name: 'Administração — Água Limpa', farm_uuid: 'al', receives_appointment: false },
    ]);
  });

  it('deixa de fora a atividade que a fazenda já tem', () => {
    const model = activityModel(
      { uuid: 'al', name: 'Fazenda Água Limpa' },
      ['agriculture', 'livestock'],
      (a) => levels[a],
      label,
      [{ activity: 'agriculture', farm_uuids: ['al'] }]
    );
    expect(model.map((m) => m.activity)).toEqual(['livestock']);
  });
});
