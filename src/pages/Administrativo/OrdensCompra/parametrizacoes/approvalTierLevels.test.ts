import { describe, expect, it } from 'vitest';

import {
  closedTopLimit,
  EMPTY_TIER_DRAFT,
  editTier,
  openTopFrom,
  removeTier,
  sortTiers,
  tierIssues,
  tierRanges,
  tierToDraft,
  upsertTier,
  validateTierDraft,
} from './approvalTierLevels';
import type { Approver } from './approvers';
import { type ApprovalTier, approvalTierFor, tiersMissingSupervisor } from './purchaseParameters';

const tiers: ApprovalTier[] = [
  { up_to: 10000, approver_uuids: ['joao'], required: 1 },
  { up_to: 50000, approver_uuids: ['joao', 'marina'], required: 1 },
  { up_to: null, approver_uuids: ['carlos'], required: 2 },
];

const limits = (list: { up_to: number | null }[]) => list.map((tier) => tier.up_to);

describe('linha de cadastro do nível', () => {
  it('nasce sem limite, sem aprovador e com 1 necessário', () => {
    expect(EMPTY_TIER_DRAFT).toEqual({ up_to: null, approver_uuids: [], required: 1 });
  });

  it('exige limite maior que zero (ou vazio), aprovador e necessários de 1 ou mais', () => {
    expect(validateTierDraft({ up_to: null, approver_uuids: ['a'], required: 1 })).toBeNull();
    expect(validateTierDraft({ up_to: 0, approver_uuids: ['a'], required: 1 })).toBe('limit');
    expect(validateTierDraft({ up_to: 100, approver_uuids: [], required: 1 })).toBe('approvers');
    expect(validateTierDraft({ up_to: 100, approver_uuids: ['a'], required: 0 })).toBe('required');
    expect(validateTierDraft({ up_to: 100, approver_uuids: ['a'], required: null })).toBe('required');
    // 29/12/2026 (front oficial): no máximo 10.
    expect(validateTierDraft({ up_to: 100, approver_uuids: ['a'], required: 10 })).toBeNull();
    expect(validateTierDraft({ up_to: 100, approver_uuids: ['a'], required: 11 })).toBe('required');
  });
});

describe('adicionar nível', () => {
  it('ordena por valor (sem limite por último), estável', () => {
    expect(limits(sortTiers([{ up_to: null }, { up_to: 50 }, { up_to: 10 }]))).toEqual([10, 50, null]);
  });

  it('valor no meio entra no lugar certo e as faixas se recalculam', () => {
    const result = upsertTier(tiers, { up_to: 20000, approver_uuids: ['ana', 'beatriz'], required: 1 });
    expect(result.merged).toBe(false);
    expect(result.index).toBe(1);
    expect(limits(result.tiers)).toEqual([10000, 20000, 50000, null]);
    expect(result.tiers[1].approver_uuids).toEqual(['ana', 'beatriz']);
    expect(tierRanges(result.tiers)).toEqual([
      { from: null, to: 10000 },
      { from: 10000, to: 20000 },
      { from: 20000, to: 50000 },
      { from: 50000, to: null },
    ]);
  });

  it('valor repetido junta os aprovadores sem repetir pessoa e fica com o necessários de agora', () => {
    const result = upsertTier(tiers, { up_to: 50000, approver_uuids: ['marina', 'ana'], required: 2 });
    expect(result.merged).toBe(true);
    expect(result.index).toBe(1);
    expect(result.tiers).toHaveLength(3);
    expect(result.tiers[1]).toEqual({ up_to: 50000, approver_uuids: ['joao', 'marina', 'ana'], required: 2 });
  });

  it('sem limite repetido junta no nível sem limite (só existe um)', () => {
    const result = upsertTier(tiers, { up_to: null, approver_uuids: ['ana'], required: 1 });
    expect(result.merged).toBe(true);
    expect(result.index).toBe(2);
    expect(result.tiers.filter((tier) => tier.up_to === null)).toHaveLength(1);
    expect(result.tiers[2].approver_uuids).toEqual(['carlos', 'ana']);
  });

  it('a mesma pessoa duas vezes na linha entra uma vez só; a lista de entrada não muda', () => {
    const result = upsertTier([], { up_to: null, approver_uuids: ['ana', 'ana'], required: 1 });
    expect(result.tiers).toEqual([{ up_to: null, approver_uuids: ['ana'], required: 1 }]);
    expect(limits(tiers)).toEqual([10000, 50000, null]);
  });

  // 29/12/2026: a regra mudou (front oficial). Antes o nível de cima ficava aberto e o "até" dele era ignorado.
  it('sem nível sem limite, o "até" do último é o teto: acima dele não há nível', () => {
    const list = upsertTier(upsertTier([], { up_to: 10000, approver_uuids: ['a'], required: 1 }).tiers, {
      up_to: 50000,
      approver_uuids: ['b'],
      required: 1,
    }).tiers;
    expect(tierRanges(list)).toEqual([
      { from: null, to: 10000 },
      { from: 10000, to: 50000 },
    ]);
    expect(closedTopLimit(list)).toBe(50000);
    expect(openTopFrom(list)).toBeNull();
    const rules = [{ operation_type_uuid: 'x', tiers: list }];
    expect(approvalTierFor(rules, 'x', 50000)?.tierIndex).toBe(1);
    expect(approvalTierFor(rules, 'x', 50000.01)).toBeNull();
    // Com um nível sem limite não há teto: a tela lembra de onde ele começa.
    const open = upsertTier(list, { up_to: null, approver_uuids: ['c'], required: 1 }).tiers;
    expect(tierRanges(open)[2]).toEqual({ from: 50000, to: null });
    expect(closedTopLimit(open)).toBeNull();
    expect(openTopFrom(open)).toBe(50000);
    expect(closedTopLimit([])).toBeNull();
    expect(openTopFrom([{ up_to: null }])).toBeNull();
  });
});

describe('remover e editar nível', () => {
  it('remove e recalcula as faixas; pode ficar sem nenhum', () => {
    const list = removeTier(tiers, 1);
    expect(limits(list)).toEqual([10000, null]);
    expect(tierRanges(list)[1]).toEqual({ from: 10000, to: null });
    expect(removeTier([tiers[0]], 0)).toEqual([]);
    expect(removeTier(tiers, 9)).toBe(tiers);
  });

  it('carrega o nível na linha de cadastro', () => {
    expect(tierToDraft(tiers[1])).toEqual({ up_to: 50000, approver_uuids: ['joao', 'marina'], required: 1 });
    expect(tierToDraft({ up_to: null, approver_uuids: [], required: null }).required).toBe(1);
  });

  it('mesmo valor troca aprovadores e necessários (sem juntar com ele mesmo)', () => {
    const result = editTier(tiers, 1, { up_to: 50000, approver_uuids: ['marina'], required: 1 });
    expect(result.merged).toBe(false);
    expect(result.tiers[1]).toEqual({ up_to: 50000, approver_uuids: ['marina'], required: 1 });
  });

  it('valor novo muda o nível de lugar', () => {
    const result = editTier(tiers, 0, { up_to: 80000, approver_uuids: ['joao'], required: 1 });
    expect(limits(result.tiers)).toEqual([50000, 80000, null]);
    expect(result.index).toBe(1);
  });

  it('valor de outro nível junta com ele', () => {
    const result = editTier(tiers, 1, { up_to: 10000, approver_uuids: ['marina'], required: 1 });
    expect(result.merged).toBe(true);
    expect(result.index).toBe(0);
    expect(result.tiers).toEqual([
      { up_to: 10000, approver_uuids: ['joao', 'marina'], required: 1 },
      { up_to: null, approver_uuids: ['carlos'], required: 2 },
    ]);
  });
});

const approver = (user_uuid: string, overrides: Partial<Approver> = {}): Approver => ({
  user_uuid,
  name: user_uuid,
  active: true,
  farm_uuids: ['santa-rita'],
  expense_organizer: false,
  supervises: [],
  ...overrides,
});

describe('avisos na linha do nível', () => {
  // Marina é encarregada do João; ninguém é encarregado do Carlos nem da Marina.
  const registry: Approver[] = [
    approver('joao'),
    approver('marina', { supervises: ['joao'] }),
    approver('carlos'),
    approver('rafael', { active: false }),
    approver('sem-fazenda', { farm_uuids: [] }),
  ];

  it('dupla aprovação: aprovador sem encarregado bloqueia (a mesma regra do salvar)', () => {
    const tier: ApprovalTier = { up_to: null, approver_uuids: ['joao', 'carlos'], required: 2 };
    expect(tierIssues(tier, registry)).toEqual([{ user_uuid: 'carlos', code: 'supervisor', blocking: true }]);
    expect(tiersMissingSupervisor([{ operation_type_uuid: 'x', tiers: [tier] }], registry).map((m) => m.user_uuid)).toEqual([
      'carlos',
    ]);
  });

  it('com 1 necessário, ninguém precisa de encarregado', () => {
    expect(tierIssues({ up_to: null, approver_uuids: ['carlos'], required: 1 }, registry)).toEqual([]);
  });

  it('inativo e sem fazenda avisam sem bloquear; fora do cadastro não avisa', () => {
    const tier: ApprovalTier = { up_to: null, approver_uuids: ['rafael', 'sem-fazenda', 'fantasma'], required: 1 };
    expect(tierIssues(tier, registry)).toEqual([
      { user_uuid: 'rafael', code: 'inactive', blocking: false },
      { user_uuid: 'sem-fazenda', code: 'noFarm', blocking: false },
    ]);
  });
});
