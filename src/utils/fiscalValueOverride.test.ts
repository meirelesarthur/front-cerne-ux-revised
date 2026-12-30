// Alteração de valor fiscal no item da NF-e (ESP-15, regras 4 e 6 e aceite 9; onda F6 da fila fiscal, 03/12/2026).
import { describe, expect, it } from 'vitest';

import {
  applyOperationChange,
  effectiveFiscalValue,
  fiscalOverrideProblem,
  icmsAdjustApplies,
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

  it('o motivo tem de 15 a 255 caracteres (29/12/2026, front oficial)', () => {
    expect(fiscalOverrideProblem({ ...base, reason: 'curto' })).toBe('reasonMin');
    expect(fiscalOverrideProblem({ ...base, reason: 'x'.repeat(256) })).toBe('reasonMax');
    expect(fiscalOverrideProblem({ ...base, reason: 'x'.repeat(15) })).toBeNull();
  });

  it('percentual com mais de 4 casas é recusado; motivo de desoneração fora da lista do CST também', () => {
    expect(fiscalOverrideProblem({ ...base, field: 'icms_reduction', value: '33.33333' })).toBe(
      'format'
    );
    expect(fiscalOverrideProblem({ ...base, field: 'fcp_rate', value: 101 })).toBe('rate');
    const exemption = { ...base, field: 'icms_exemption_reason' as const, resolved: null };
    expect(fiscalOverrideProblem({ ...exemption, value: '7', allowedValues: ['3', '9'] })).toBe(
      'exemptionReason'
    );
    expect(fiscalOverrideProblem({ ...exemption, value: '3', allowedValues: ['3', '9'] })).toBeNull();
  });
});

describe('icmsAdjustApplies', () => {
  it('cada ajuste só nos CST que o aceitam; no CSOSN, só a redução', () => {
    expect(icmsAdjustApplies('icms_deferral', '51')).toBe(true);
    expect(icmsAdjustApplies('icms_deferral', '00')).toBe(false);
    expect(icmsAdjustApplies('icms_exemption_reason', '20')).toBe(true);
    expect(icmsAdjustApplies('fcp_rate', '00')).toBe(true);
    expect(icmsAdjustApplies('fcp_rate', '41')).toBe(false);
    expect(icmsAdjustApplies('icms_reduction', '41')).toBe(true);
    expect(icmsAdjustApplies('icms_reduction', null, '102')).toBe(true);
    expect(icmsAdjustApplies('fcp_rate', null, '102')).toBe(false);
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
