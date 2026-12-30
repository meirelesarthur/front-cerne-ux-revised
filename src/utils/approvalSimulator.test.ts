import { describe, expect, it } from 'vitest';

import type { Approver } from '@/pages/Administrativo/OrdensCompra/parametrizacoes/approvers';
import {
  type ApprovalRule,
  finishDecision,
  type QuoteBand,
} from '@/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParameters';
import type { AutoApprovalRule } from '@/pages/Administrativo/Solicitacao/prototype/autoApprovalWindow';

import { approvedInWindowOn, simulateApproval } from './approvalSimulator';

const FARM = 'farm-santa-rita';
const OTHER_FARM = 'farm-boa-vista';
const TYPE = 'type-insumos';

const approver = (user_uuid: string, over: Partial<Approver> = {}): Approver => ({
  user_uuid,
  name: user_uuid,
  active: true,
  farm_uuids: [FARM],
  expense_organizer: false,
  supervises: [],
  ...over,
});

const approvers: Approver[] = [
  approver('joao', { supervises: [] }),
  approver('marina', { supervises: ['joao'] }),
  approver('beatriz', { farm_uuids: [OTHER_FARM] }),
];

const auto: AutoApprovalRule = { value: 15000, period: 'mensal', counting: 'fechado' };

const rulesA: ApprovalRule[] = [
  {
    operation_type_uuid: TYPE,
    tiers: [
      { up_to: 50000, approver_uuids: ['joao'], required: 1 },
      { up_to: null, approver_uuids: ['joao', 'beatriz'], required: 2 },
    ],
  },
];
const rulesB: ApprovalRule[] = [
  { operation_type_uuid: TYPE, tiers: [{ up_to: null, approver_uuids: ['marina'], required: 1 }] },
];
const bands: QuoteBand[] = [
  { up_to: 10000, min_quotes: 1 },
  { up_to: null, min_quotes: 3 },
];

const base = {
  operationTypeUuid: TYPE,
  farmUuid: FARM,
  profile: 'padrao' as const,
  auto,
  approvers,
  ruleVersions: [
    { effective_from: '2026-01-01', at: '2026-01-01T00:00:00.000Z', value: rulesA },
    { effective_from: '2026-12-15', at: '2026-12-03T10:00:00.000Z', value: rulesB },
  ],
  quoteBandVersions: [
    { effective_from: '2026-01-01', at: '2026-01-01T00:00:00.000Z', value: bands },
  ],
  approvedRows: [
    { at: '2026-12-01T09:00:00.000Z', value: 9000 },
    { at: '2026-11-28T09:00:00.000Z', value: 4000 },
  ],
};

describe('approvedInWindowOn (aprovação automática: valor + prazo + contagem)', () => {
  it('soma só o que cai no prazo que termina na data', () => {
    expect(approvedInWindowOn(base.approvedRows, '2026-12-03', auto)).toEqual({
      start: '2026-12-01',
      used: 9000,
    });
    expect(approvedInWindowOn(base.approvedRows, '2026-11-30', auto)).toEqual({
      start: '2026-11-01',
      used: 4000,
    });
  });
});

describe('simulateApproval (ESP-24, regra 6)', () => {
  it('dentro do limite e do prazo, aprova sozinha', () => {
    const result = simulateApproval({ ...base, value: 5000, on: '2026-12-03' });
    expect(result.decision.route).toBe('auto');
    expect(result.window).toEqual({ start: '2026-12-01', used: 9000, limit: 15000 });
    expect(result.quotesRequired).toBe(1);
  });

  it('estourando o prazo, vai para a alçada da faixa, só com quem controla a fazenda', () => {
    const result = simulateApproval({ ...base, value: 7000, on: '2026-12-03' });
    expect(result.decision.route).toBe('approval');
    expect(result.decision.approver_uuids).toEqual(['joao']);
    expect(result.band).toEqual({ from: null, to: 50000 });
    expect(result.rulesFrom).toBe('2026-01-01');
  });

  it('a data escolhe as alçadas em vigor (vigência sem efeito retroativo)', () => {
    const result = simulateApproval({ ...base, value: 70000, on: '2026-12-15' });
    expect(result.rulesFrom).toBe('2026-12-15');
    expect(result.decision.approver_uuids).toEqual(['marina']);
  });

  it('a ciência do encarregado é etapa do Completo e não conta como aprovação', () => {
    const result = simulateApproval({
      ...base,
      profile: 'completo',
      value: 70000,
      on: '2026-12-15',
      // 29/12/2026: a ciência depende de quem pede (o João tem a Marina como encarregada).
      requesterUuid: 'joao',
    });
    expect(result.science).toBe(true);
    expect(result.scienceBy).toEqual(['marina']);
    expect(result.scienceCountsAsApproval).toBe(false);
    expect(result.decision.required).toBe(1);
  });

  it('no Completo, quem pede sem encarregado aprovador não passa por ciência', () => {
    const result = simulateApproval({
      ...base,
      profile: 'completo',
      value: 70000,
      on: '2026-12-15',
      requesterUuid: 'ana',
    });
    expect(result.decision.route).toBe('approval');
    expect(result.science).toBe(false);
    expect(result.scienceBy).toEqual([]);
  });

  it('Ordem avulsa: sem mínimo de cotações e sem ciência, com a mesma decisão', () => {
    const input = { ...base, profile: 'completo' as const, value: 70000, on: '2026-12-15', requesterUuid: 'joao' };
    const result = simulateApproval({ ...input, kind: 'standalone' });
    expect(result.quotesRequired).toBeNull();
    expect(result.science).toBe(false);
    expect(result.decision).toEqual(simulateApproval(input).decision);
  });

  it('acima do limite do último nível da alçada, bloqueia sem faixa', () => {
    const ruleVersions = [
      {
        effective_from: '2026-01-01',
        at: '2026-01-01T00:00:00.000Z',
        value: [{ ...rulesA[0], tiers: rulesA[0].tiers.slice(0, 1) }],
      },
    ];
    const result = simulateApproval({ ...base, ruleVersions, value: 70000, on: '2026-12-03' });
    expect(result.decision.route).toBe('aboveLimit');
    expect(result.band).toBeNull();
  });

  it('aprovação automática desligada: sem limite e tudo vai para a alçada', () => {
    const result = simulateApproval({ ...base, auto: { ...auto, enabled: false }, value: 100, on: '2026-12-03' });
    expect(result.window.limit).toBeNull();
    expect(result.decision.route).toBe('approval');
  });

  it('responde igual à decisão do envio (aceite 2)', () => {
    for (const value of [1000, 7000, 60000, 120000]) {
      const result = simulateApproval({ ...base, value, on: '2026-12-03' });
      const sent = finishDecision({
        profile: 'padrao',
        value,
        approvedInWindow: 9000,
        auto,
        rules: rulesA,
        operationTypeUuid: TYPE,
        farmUuid: FARM,
        approvers,
      });
      expect(result.decision).toEqual(sent);
    }
  });

  it('tipo sem alçada não finaliza', () => {
    expect(
      simulateApproval({ ...base, operationTypeUuid: 'outro', value: 70000, on: '2026-12-03' })
        .decision.route
    ).toBe('noRule');
  });
});
