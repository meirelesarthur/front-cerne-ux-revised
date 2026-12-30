// Efeito financeiro da NF-e (ESP-15, regra 8 e aceite 4; onda F6 da fila fiscal, 03/12/2026).
import { describe, expect, it } from 'vitest';

import {
  defaultInstallments,
  financialEffect,
  financialOverrideProblem,
  receivableOnAuthorization,
  rescaleInstallments,
} from './nfeFinancialEffect';

describe('financialEffect', () => {
  it('segue a Operação quando ninguém mudou', () => {
    expect(financialEffect(true, null)).toEqual({
      generates: true,
      origin: 'operation',
      override: null,
    });
    expect(financialEffect(false, undefined)).toEqual({
      generates: false,
      origin: 'operation',
      override: null,
    });
  });

  it('com alteração diferente da Operação, vale a alteração com a etiqueta "Alterado"', () => {
    const override = {
      value: false,
      reason: 'Venda já recebida por adiantamento.',
      by: { name: 'Helena Prado', at: '2026-12-03T10:00:00Z' },
    };
    expect(financialEffect(true, override)).toEqual({
      generates: false,
      origin: 'changed',
      override,
    });
  });

  it('alteração igual à Operação não conta como alterada', () => {
    expect(financialEffect(true, { value: true, reason: 'x', by: null }).origin).toBe('operation');
  });

  it('origem que já gerou financeiro trava em "não", mesmo com alteração (29/12/2026, front oficial)', () => {
    expect(
      financialEffect(true, { value: true, reason: 'Pedido do contador.', by: null }, true)
    ).toEqual({ generates: false, origin: 'source', override: null });
  });
});

describe('financialOverrideProblem', () => {
  const base = {
    canChange: true,
    operationGenerates: true,
    current: true,
    value: false,
    reason: 'Venda já recebida.',
  };

  it('sem permissão é impedido', () => {
    expect(financialOverrideProblem({ ...base, canChange: false })).toBe('permission');
  });

  it('mudar para o contrário da Operação pede motivo', () => {
    expect(financialOverrideProblem({ ...base, reason: '  ' })).toBe('reason');
    expect(financialOverrideProblem({ ...base, reason: 'recebida' })).toBe('reasonMin');
    expect(financialOverrideProblem(base)).toBeNull();
  });

  it('voltar ao que a Operação diz não pede motivo; sem mudança, nada a gravar', () => {
    expect(
      financialOverrideProblem({ ...base, current: false, value: true, reason: '' })
    ).toBeNull();
    expect(financialOverrideProblem({ ...base, value: true })).toBe('unchanged');
  });
});

describe('parcelas e título', () => {
  it('parcelas iniciais a cada 30 dias fecham o total (a última leva a sobra)', () => {
    const list = defaultInstallments(100, '2027-01-02', 3);
    expect(list.map((i) => i.due_date)).toEqual(['2027-01-02', '2027-02-01', '2027-03-03']);
    expect(list.map((i) => i.value)).toEqual([33.33, 33.33, 33.34]);
  });

  it('o total mudou: as parcelas acompanham na mesma proporção', () => {
    const next = rescaleInstallments(
      [
        { due_date: '2027-01-02', value: 50 },
        { due_date: '2027-02-01', value: 50 },
      ],
      300
    );
    expect(next.map((i) => i.value)).toEqual([150, 150]);
  });

  it('aceite 4: Operação que não gera financeiro emite sem título; a que gera, cria', () => {
    const installments = [{ due_date: '2027-01-02', value: 63000 }];
    expect(receivableOnAuthorization({ generates: false }, 63000, installments)).toBeNull();
    expect(receivableOnAuthorization({ generates: true }, 63000, installments)).toEqual({
      total: 63000,
      installments,
    });
  });
});
