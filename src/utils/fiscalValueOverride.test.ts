// Alteração de valor fiscal no item da NF-e (ESP-15, regras 4 e 6 e aceite 9; onda F6 da fila fiscal, 03/12/2026).
import { describe, expect, it } from 'vitest';

import {
  applyOperationChange,
  effectiveFiscalValue,
  fiscalOverrideProblem,
  operationChangeImpact,
  restoreFiscalValue,
} from './fiscalValueOverride';

const BY = { name: 'Helena Prado', at: '2026-12-03T10:00:00Z' };

describe('fiscalOverrideProblem', () => {
  const base = {
    canChange: true,
    field: 'icms_rate' as const,
    resolved: 12,
    value: 7,
    reason: 'Alíquota conferida com o contador.',
  };

  it('aceite 9: sem permissão é impedido', () => {
    expect(fiscalOverrideProblem({ ...base, canChange: false })).toBe('permission');
  });

  it('aceite 9: com permissão, pede o motivo', () => {
    expect(fiscalOverrideProblem({ ...base, reason: '' })).toBe('reason');
    expect(fiscalOverrideProblem(base)).toBeNull();
  });

  it('valor vazio, alíquota fora de 0 a 100 e valor igual ao da regra são recusados', () => {
    expect(fiscalOverrideProblem({ ...base, value: null })).toBe('value');
    expect(fiscalOverrideProblem({ ...base, value: 120 })).toBe('rate');
    expect(fiscalOverrideProblem({ ...base, value: '12' })).toBe('unchanged');
    expect(
      fiscalOverrideProblem({ ...base, field: 'cfop', resolved: '6101', value: '6102' })
    ).toBeNull();
  });
});

describe('effectiveFiscalValue', () => {
  it('o valor alterado vale e fica marcado; sem alteração, vale o da regra', () => {
    const overrides = { icms_rate: { value: 7, reason: 'x', by: BY } };
    expect(effectiveFiscalValue('icms_rate', 12, overrides)).toMatchObject({
      value: 7,
      resolved: 12,
      changed: true,
    });
    expect(effectiveFiscalValue('pis_cst', '06', overrides)).toMatchObject({
      value: '06',
      changed: false,
      override: null,
    });
  });

  it('"Restaurar" tira a alteração do campo', () => {
    const overrides = {
      icms_rate: { value: 7, reason: 'x', by: BY },
      cfop: { value: '6102', reason: 'y', by: BY },
    };
    expect(Object.keys(restoreFiscalValue(overrides, 'icms_rate'))).toEqual(['cfop']);
  });
});

describe('operationChangeImpact', () => {
  it('trocar a Operação diz quais itens mudam e separa os valores alterados à mão', () => {
    const impact = operationChangeImpact([
      {
        key: 'a',
        name: 'Soja em grão',
        before: { cfop: '6101', icms_rate: 12 },
        after: { cfop: '6101', icms_rate: 7 },
        overrides: null,
      },
      {
        key: 'b',
        name: 'Milho em grão',
        before: { cfop: '6101', icms_rate: 12 },
        after: { cfop: '6101', icms_rate: 12 },
        overrides: null,
      },
      {
        key: 'c',
        name: 'Soja em grão',
        before: { cfop: '6101', icms_rate: 12 },
        after: { cfop: '6905', icms_rate: 12 },
        overrides: { cfop: { value: '6102', reason: 'x', by: BY } },
      },
    ]);
    expect(impact.changed).toEqual([{ key: 'a', name: 'Soja em grão', fields: ['icms_rate'] }]);
    expect(impact.manual).toEqual([{ key: 'c', name: 'Soja em grão', fields: ['cfop'] }]);
  });

  it('valor alterado à mão só sai com a confirmação', () => {
    const overrides = { cfop: { value: '6102', reason: 'x', by: BY } };
    expect(applyOperationChange(overrides, true)).toEqual(overrides);
    expect(applyOperationChange(overrides, false)).toEqual({});
  });
});
