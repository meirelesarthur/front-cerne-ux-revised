import { describe, expect, it } from 'vitest';

import {
  addBand,
  approvalProgress,
  type ApprovalRule,
  approvalTierFor,
  bandIndexFor,
  bandRange,
  canDecideApproval,
  finishDecision,
  normalizeBands,
  type QuoteBand,
  quoteRequirement,
  removeBand,
  requiredApprovers,
  setBandLimit,
  validateApprovalRules,
  validateBands,
  validateQuoteBands,
} from './purchaseParameters';

const quoteBands: QuoteBand[] = [
  { up_to: 10000, min_quotes: 1 },
  { up_to: 50000, min_quotes: 2 },
  { up_to: null, min_quotes: 3 },
];

const rules: ApprovalRule[] = [
  {
    operation_type_uuid: 'insumos',
    tiers: [
      { up_to: 10000, approver_uuids: ['joao'], required: 1 },
      { up_to: 50000, approver_uuids: ['joao', 'marina'], required: 1 },
      { up_to: null, approver_uuids: ['marina', 'joao'], required: 2 },
    ],
  },
];

const auto = { value: 10000, period: 'mensal' as const, counting: 'fechado' as const };

describe('faixas de valor', () => {
  it('acha a faixa pelo limite de cima, inclusive', () => {
    expect(bandIndexFor(quoteBands, 0)).toBe(0);
    expect(bandIndexFor(quoteBands, 10000)).toBe(0);
    expect(bandIndexFor(quoteBands, 10000.01)).toBe(1);
    expect(bandIndexFor(quoteBands, 60000)).toBe(2);
    expect(bandIndexFor([], 100)).toBe(-1);
  });

  it('dá o começo e o fim de cada faixa', () => {
    expect(bandRange(quoteBands, 0)).toEqual({ from: null, to: 10000 });
    expect(bandRange(quoteBands, 1)).toEqual({ from: 10000, to: 50000 });
    expect(bandRange(quoteBands, 2)).toEqual({ from: 50000, to: null });
  });

  it('acusa faixa vazia, limite faltando e limite fora de ordem', () => {
    expect(validateBands([])).toEqual({ index: 0, code: 'empty' });
    expect(validateBands([{ up_to: null }, { up_to: null }])).toEqual({ index: 0, code: 'limit' });
    expect(validateBands([{ up_to: 0 }, { up_to: null }])).toEqual({ index: 0, code: 'limit' });
    expect(validateBands([{ up_to: 5000 }, { up_to: 5000 }, { up_to: null }])).toEqual({ index: 1, code: 'order' });
    expect(validateBands(quoteBands)).toBeNull();
  });

  it('adiciona antes da última, com o dobro do último limite', () => {
    const next = addBand(quoteBands, { up_to: null, min_quotes: 1 });
    expect(next.map((b) => b.up_to)).toEqual([10000, 50000, 100000, null]);
    expect(next[2].min_quotes).toBe(3);
    expect(addBand([{ up_to: null, min_quotes: 1 }], { up_to: null, min_quotes: 1 }).map((b) => b.up_to)).toEqual([1000, null]);
    expect(addBand<QuoteBand>([], { up_to: 5, min_quotes: 1 })).toEqual([{ up_to: null, min_quotes: 1 }]);
  });

  it('remove sem deixar buraco e mantém a última aberta', () => {
    expect(removeBand(quoteBands, 1).map((b) => b.up_to)).toEqual([10000, null]);
    expect(removeBand(quoteBands, 2).map((b) => b.up_to)).toEqual([10000, null]);
    expect(removeBand([{ up_to: null }], 0)).toEqual([{ up_to: null }]);
    expect(normalizeBands([{ up_to: 10 }]).at(-1)?.up_to).toBeNull();
  });

  it('só muda o limite de faixa fechada', () => {
    expect(setBandLimit(quoteBands, 0, 8000)[0].up_to).toBe(8000);
    expect(setBandLimit(quoteBands, 2, 8000)).toBe(quoteBands);
  });
});

describe('faixas de cotação', () => {
  it('exige mínimo inteiro de pelo menos 1', () => {
    expect(validateQuoteBands(quoteBands)).toBeNull();
    expect(validateQuoteBands([{ up_to: 100, min_quotes: 0 }, { up_to: null, min_quotes: 2 }])).toEqual({
      index: 0,
      code: 'minQuotes',
    });
    expect(validateQuoteBands([{ up_to: null, min_quotes: null }])?.code).toBe('minQuotes');
  });

  it('diz quantas cotações faltam pela faixa do valor', () => {
    expect(quoteRequirement(quoteBands, 60000, 2, 'padrao')).toEqual({ required: 3, missing: 1, bandIndex: 2 });
    expect(quoteRequirement(quoteBands, 9000, 2, 'completo')).toEqual({ required: 1, missing: 0, bandIndex: 0 });
  });

  it('perfil Simples não tem mínimo', () => {
    expect(quoteRequirement(quoteBands, 60000, 1, 'simples')).toEqual({ required: 0, missing: 0, bandIndex: -1 });
  });
});

describe('alçadas de aprovação', () => {
  it('valida tipo, repetição, aprovadores e quantidade', () => {
    expect(validateApprovalRules(rules)).toBeNull();
    expect(validateApprovalRules([{ operation_type_uuid: '', tiers: [{ up_to: null, approver_uuids: ['a'], required: 1 }] }])?.code).toBe('type');
    expect(validateApprovalRules([...rules, rules[0]])).toEqual({ rule: 1, tier: 0, code: 'duplicate' });
    expect(
      validateApprovalRules([{ operation_type_uuid: 'x', tiers: [{ up_to: null, approver_uuids: [], required: 1 }] }])
    ).toEqual({ rule: 0, tier: 0, code: 'approvers' });
    expect(
      validateApprovalRules([{ operation_type_uuid: 'x', tiers: [{ up_to: null, approver_uuids: ['a'], required: 2 }] }])
    ).toEqual({ rule: 0, tier: 0, code: 'required' });
    expect(
      validateApprovalRules([
        { operation_type_uuid: 'x', tiers: [{ up_to: null, approver_uuids: ['a'], required: 1 }, { up_to: null, approver_uuids: ['a'], required: 1 }] },
      ])
    ).toEqual({ rule: 0, tier: 0, code: 'limit' });
  });

  it('acha a faixa da alçada pelo tipo e pelo valor', () => {
    expect(approvalTierFor(rules, 'insumos', 60000)?.tierIndex).toBe(2);
    expect(approvalTierFor(rules, 'insumos', 5000)?.tier.approver_uuids).toEqual(['joao']);
    expect(approvalTierFor(rules, 'frete', 5000)).toBeNull();
    expect(approvalTierFor(rules, null, 5000)).toBeNull();
  });

  it('no Completo pede pelo menos 2 (dupla ciência) quando há 2 aprovadores', () => {
    expect(requiredApprovers(rules[0].tiers[1], 'padrao')).toBe(1);
    expect(requiredApprovers(rules[0].tiers[1], 'completo')).toBe(2);
    expect(requiredApprovers(rules[0].tiers[0], 'completo')).toBe(1);
  });
});

describe('ao finalizar a cotação', () => {
  const base = { approvedInWindow: 0, auto, rules, operationTypeUuid: 'insumos' };

  it('Simples gera direto', () => {
    expect(finishDecision({ ...base, profile: 'simples', value: 999999 }).route).toBe('direct');
  });

  it('dentro da aprovação automática gera direto', () => {
    expect(finishDecision({ ...base, profile: 'padrao', value: 9000 }).route).toBe('auto');
  });

  it('a soma no prazo conta para a aprovação automática', () => {
    expect(finishDecision({ ...base, profile: 'padrao', value: 9000, approvedInWindow: 2000 }).route).toBe('approval');
  });

  it('acima dela vai para a alçada do tipo e da faixa', () => {
    expect(finishDecision({ ...base, profile: 'padrao', value: 60000 })).toEqual({
      route: 'approval',
      tierIndex: 2,
      required: 2,
      approver_uuids: ['marina', 'joao'],
    });
  });

  it('sem alçada para o tipo não finaliza', () => {
    expect(finishDecision({ ...base, profile: 'padrao', value: 60000, operationTypeUuid: 'frete' }).route).toBe('noRule');
  });
});

describe('aprovação da cotação', () => {
  it('completa quando atinge o número necessário; recusa interrompe', () => {
    const one = [{ user_uuid: 'marina', decision: 'approved' as const, at: '2026-12-02T10:00:00' }];
    expect(approvalProgress(one, 2)).toEqual({ approved: 1, rejected: false, complete: false });
    const two = [...one, { user_uuid: 'joao', decision: 'approved' as const, at: '2026-12-02T11:00:00' }];
    expect(approvalProgress(two, 2).complete).toBe(true);
    const refused = [...one, { user_uuid: 'joao', decision: 'rejected' as const, at: '2026-12-02T11:00:00' }];
    expect(approvalProgress(refused, 1)).toEqual({ approved: 1, rejected: true, complete: false });
  });

  it('só quem está na faixa e ainda não decidiu', () => {
    const decisions = [{ user_uuid: 'marina', decision: 'approved' as const, at: '2026-12-02T10:00:00' }];
    expect(canDecideApproval(['marina', 'joao'], decisions, 'joao')).toBe(true);
    expect(canDecideApproval(['marina', 'joao'], decisions, 'marina')).toBe(false);
    expect(canDecideApproval(['marina', 'joao'], decisions, 'ana')).toBe(false);
  });
});
