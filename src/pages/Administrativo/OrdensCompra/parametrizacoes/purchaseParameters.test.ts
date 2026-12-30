import { describe, expect, it } from 'vitest';

import type { Approver } from './approvers';
import {
  acknowledgeRound,
  addBand,
  arrangeBands,
  type ApprovalDecision,
  approvalProgress,
  type ApprovalRule,
  approvalStages,
  approvalTierFor,
  approvalTurn,
  approvalWaitingFor,
  approverPlaces,
  approverRuleTypes,
  bandIndexFor,
  bandRange,
  bandsRearranged,
  bandStart,
  canAcknowledge,
  canDecideApproval,
  canDecideApprovalNow,
  finishDecision,
  finishPlan,
  type FinishRoute,
  isBlockedRoute,
  needsScience,
  nextApprovalStatus,
  normalizeBands,
  type QuoteBand,
  quoteRequirement,
  removeBand,
  requiredApprovers,
  SCIENCE_COUNTS_AS_APPROVAL,
  scienceCountsAsApproval,
  setBandLimit,
  tiersMissingSupervisor,
  typesWithoutRule,
  validateApprovalRules,
  validateBands,
  validateQuoteBands,
} from './purchaseParameters';
import { bandLabel } from './purchaseParametersService';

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

describe('faixas contíguas e reorganizadas pelo valor (decisão do dono, 07/12/2026)', () => {
  it('cada faixa começa um centavo acima do fim da anterior; a primeira começa em zero', () => {
    expect(bandStart(bandRange(quoteBands, 0).from)).toBe(0);
    expect(bandStart(bandRange(quoteBands, 1).from)).toBe(10000.01);
    expect(bandStart(bandRange(quoteBands, 2).from)).toBe(50000.01);
    expect(bandStart(999.99)).toBe(1000);
    expect(bandStart(0.1)).toBe(0.11);
  });

  it('o rótulo "De … a …" mostra o centavo seguinte; "Até" e "Acima de" seguem iguais', () => {
    const templates = { upTo: 'Até {value}', between: 'De {from} a {to}', above: 'Acima de {value}', any: 'Qualquer' };
    const money = (value: number) => value.toFixed(2);
    expect(bandLabel(bandRange(quoteBands, 0), templates, money)).toBe('Até 10000.00');
    expect(bandLabel(bandRange(quoteBands, 1), templates, money)).toBe('De 10000.01 a 50000.00');
    expect(bandLabel(bandRange(quoteBands, 2), templates, money)).toBe('Acima de 50000.00');
  });

  it('limite abaixo da primeira faixa: a faixa vai para o começo e as outras se redistribuem', () => {
    const typed = setBandLimit(quoteBands, 1, 5000); // a 2ª faixa passou a ir até 5.000, abaixo da 1ª
    const arranged = arrangeBands(typed, 1);
    expect(arranged.map((b) => [b.up_to, b.min_quotes])).toEqual([
      [5000, 2],
      [10000, 1],
      [null, 3],
    ]);
    expect(bandStart(bandRange(arranged, 1).from)).toBe(5000.01);
    expect(bandsRearranged(typed, arranged)).toBe(true);
  });

  it('limite no meio de outras faixas: muda de lugar pelo valor', () => {
    const bands: QuoteBand[] = [
      { up_to: 10000, min_quotes: 1 },
      { up_to: 80000, min_quotes: 2 },
      { up_to: 50000, min_quotes: 3 },
      { up_to: null, min_quotes: 4 },
    ];
    expect(arrangeBands(bands).map((b) => b.up_to)).toEqual([10000, 50000, 80000, null]);
  });

  it('limite repetido vira uma faixa só, com os campos da faixa que a pessoa acabou de mudar', () => {
    const typed = setBandLimit(quoteBands, 1, 10000);
    expect(arrangeBands(typed, 1)).toEqual([
      { up_to: 10000, min_quotes: 2 },
      { up_to: null, min_quotes: 3 },
    ]);
    expect(arrangeBands(typed).map((b) => b.min_quotes)).toEqual([1, 3]);
  });

  it('em ordem, com limite vazio ou com poucas faixas, não mexe', () => {
    expect(arrangeBands(quoteBands)).toEqual(quoteBands);
    expect(bandsRearranged(quoteBands, arrangeBands(quoteBands))).toBe(false);
    const empty = setBandLimit(quoteBands, 1, null);
    expect(arrangeBands(empty)).toBe(empty);
    const two: QuoteBand[] = [{ up_to: 10000, min_quotes: 1 }, { up_to: null, min_quotes: 2 }];
    expect(arrangeBands(two)).toBe(two);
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
      validateApprovalRules([{ operation_type_uuid: 'x', tiers: [{ up_to: null, approver_uuids: ['a'], required: 0 }] }])
    ).toEqual({ rule: 0, tier: 0, code: 'required' });
    // 29/12/2026 (front oficial): no máximo 10 aprovações.
    expect(
      validateApprovalRules([{ operation_type_uuid: 'x', tiers: [{ up_to: null, approver_uuids: ['a'], required: 11 }] }])
    ).toEqual({ rule: 0, tier: 0, code: 'required' });
    // 02/12: 1 aprovador na faixa pode exigir 2 (a 2ª é do encarregado dele) — quem confere é a cadeia.
    expect(
      validateApprovalRules([{ operation_type_uuid: 'x', tiers: [{ up_to: null, approver_uuids: ['a'], required: 2 }] }])
    ).toBeNull();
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

  it('quantos aprovam é o número da faixa, em qualquer perfil (sem o mínimo de 2 do Completo)', () => {
    expect(requiredApprovers(rules[0].tiers[1])).toBe(1);
    expect(requiredApprovers(rules[0].tiers[2])).toBe(2);
    expect(requiredApprovers({ up_to: null, approver_uuids: ['a'], required: null })).toBe(1);
  });

  it('"Onde aprova": as faixas em que a pessoa aparece, com a quantidade', () => {
    expect(approverPlaces(rules, 'marina')).toEqual([
      { operation_type_uuid: 'insumos', tierIndex: 1, band: { from: 10000, to: 50000 }, required: 1, approvers: 2 },
      { operation_type_uuid: 'insumos', tierIndex: 2, band: { from: 50000, to: null }, required: 2, approvers: 2 },
    ]);
    expect(approverPlaces(rules, 'ana')).toEqual([]);
    expect(approverRuleTypes(rules, 'joao')).toEqual(['insumos']);
  });
});

const approver = (user_uuid: string, farm_uuids: string[], active = true, supervises: string[] = []): Approver => ({
  user_uuid,
  name: user_uuid,
  active,
  farm_uuids,
  expense_organizer: false,
  supervises,
});
// Marina é encarregada do João; ninguém é encarregado da Marina.
const registry: Approver[] = [
  approver('joao', ['santa-rita', 'boa-vista']),
  approver('marina', ['santa-rita'], true, ['joao']),
];

describe('ao finalizar a cotação', () => {
  const base = {
    approvedInWindow: 0,
    auto,
    rules,
    operationTypeUuid: 'insumos',
    farmUuid: 'santa-rita',
    approvers: registry,
  };

  it('Simples gera direto', () => {
    expect(finishDecision({ ...base, profile: 'simples', value: 999999 }).route).toBe('direct');
  });

  it('dentro da aprovação automática gera direto', () => {
    expect(finishDecision({ ...base, profile: 'padrao', value: 9000 }).route).toBe('auto');
  });

  it('a soma no prazo conta para a aprovação automática', () => {
    expect(finishDecision({ ...base, profile: 'padrao', value: 9000, approvedInWindow: 2000 }).route).toBe('approval');
  });

  it('acima dela vai para a alçada do tipo e da faixa, com os aprovadores da fazenda', () => {
    expect(finishDecision({ ...base, profile: 'padrao', value: 60000 })).toEqual({
      route: 'approval',
      tierIndex: 2,
      required: 2,
      approver_uuids: ['marina', 'joao'],
      excluded_uuids: [],
      // 29/12/2026: a decisão passou a dizer o motivo de cada aprovador de fora.
      excluded_reasons: {},
    });
    // Completo: a mesma quantidade da faixa (a ciência é etapa à parte).
    expect(finishDecision({ ...base, profile: 'completo', value: 30000 }).required).toBe(1);
  });

  it('aprovador de outra fazenda ou inativo fica de fora; sem aprovador que comece, não finaliza', () => {
    const atBoaVista = finishDecision({ ...base, profile: 'padrao', value: 30000, farmUuid: 'boa-vista' });
    expect(atBoaVista).toMatchObject({ route: 'approval', approver_uuids: ['joao'], excluded_uuids: ['marina'] });
    // Dupla aprovação na Boa Vista: o João começa e a 2ª é da Marina, encarregada dele (mesmo sem
    // controlar a Boa Vista: a tela só avisa).
    expect(finishDecision({ ...base, profile: 'padrao', value: 60000, farmUuid: 'boa-vista' })).toMatchObject({
      route: 'approval',
      required: 2,
      approver_uuids: ['joao'],
      excluded_uuids: ['marina'],
    });
    // Sem encarregado vinculado, ninguém da faixa de dupla aprovação pode começar.
    const noLinks = [approver('joao', ['santa-rita']), approver('marina', ['santa-rita'])];
    expect(finishDecision({ ...base, profile: 'padrao', value: 60000, approvers: noLinks }).route).toBe('noApprover');
    const nobody = finishDecision({ ...base, profile: 'padrao', value: 60000, farmUuid: 'outra' });
    expect(nobody).toMatchObject({ route: 'noApprover', approver_uuids: [] });
    const inactive = finishDecision({
      ...base,
      profile: 'padrao',
      value: 30000,
      approvers: [approver('joao', ['santa-rita'], false), approver('marina', ['santa-rita'])],
    });
    expect(inactive).toMatchObject({ route: 'approval', approver_uuids: ['marina'], excluded_uuids: ['joao'] });
  });

  it('sem alçada para o tipo não finaliza', () => {
    expect(finishDecision({ ...base, profile: 'padrao', value: 60000, operationTypeUuid: 'frete' }).route).toBe('noRule');
  });

  it('acima do limite do último nível, a compra é bloqueada (29/12/2026, front oficial)', () => {
    const closed: ApprovalRule[] = [{ ...rules[0], tiers: rules[0].tiers.slice(0, 2) }];
    expect(validateApprovalRules(closed)).toBeNull();
    const at = (value: number) => finishDecision({ ...base, rules: closed, profile: 'padrao', value }).route;
    expect(at(50000)).toBe('approval');
    expect(at(50000.01)).toBe('aboveLimit');
    expect(['noRule', 'noApprover', 'aboveLimit'].every((route) => isBlockedRoute(route as FinishRoute))).toBe(true);
    expect(['direct', 'auto', 'approval'].some((route) => isBlockedRoute(route as FinishRoute))).toBe(false);
  });

  it('diz por que cada aprovador ficou de fora', () => {
    const decision = finishDecision({
      ...base,
      profile: 'padrao',
      value: 30000,
      farmUuid: 'boa-vista',
      approvers: [approver('joao', ['boa-vista'], false), approver('marina', ['santa-rita'])],
    });
    expect(decision.excluded_reasons).toEqual({ joao: 'inactive', marina: 'other_farm' });
  });

  it('quem pede não dá a 1ª aprovação da própria compra se outro pode começar (29/12/2026, front oficial)', () => {
    const own = finishDecision({ ...base, profile: 'padrao', value: 30000, requesterUuid: 'joao' });
    expect(own).toMatchObject({
      route: 'approval',
      approver_uuids: ['marina'],
      excluded_uuids: ['joao'],
      excluded_reasons: { joao: 'requester' },
    });
    // Dupla aprovação: só o João consegue começar (a Marina não tem encarregado), então ele continua.
    expect(finishDecision({ ...base, profile: 'padrao', value: 60000, requesterUuid: 'joao' })).toMatchObject({
      route: 'approval',
      approver_uuids: ['marina', 'joao'],
      excluded_uuids: [],
    });
  });

  it('chave da aprovação automática desligada: o valor fica guardado e tudo vai para a alçada', () => {
    const off = finishDecision({ ...base, auto: { ...auto, enabled: false }, profile: 'padrao', value: 100 });
    expect(off.route).toBe('approval');
  });

  it('tipos de compra sem alçada', () => {
    const types = [{ uuid: 'insumos' }, { uuid: 'frete' }];
    expect(typesWithoutRule(types, rules)).toEqual([{ uuid: 'frete' }]);
    expect(typesWithoutRule(types, [{ operation_type_uuid: 'frete', tiers: [] }])).toEqual(types);
  });
});

describe('ciência do encarregado (perfil Completo)', () => {
  it('só no Completo e só quando o solicitante tem encarregado', () => {
    expect(needsScience('completo', ['joao'])).toBe(true);
    expect(needsScience('completo', [])).toBe(false);
    expect(needsScience('padrao', ['joao'])).toBe(false);
    expect(needsScience('simples', ['joao'])).toBe(false);
  });

  it('só um dos encarregados do solicitante dá ciência', () => {
    expect(canAcknowledge(['joao', 'marina'], 'joao')).toBe(true);
    expect(canAcknowledge(['joao'], 'ana')).toBe(false);
  });

  it('decisão do dono (02/12): a ciência NÃO conta como aprovação, nem do encarregado que é aprovador da faixa', () => {
    expect(SCIENCE_COUNTS_AS_APPROVAL).toBe(false);
    expect(scienceCountsAsApproval('joao', ['marina', 'joao'])).toBe(false);
    expect(scienceCountsAsApproval('ana', ['marina', 'joao'])).toBe(false);
  });

  it('ao dar ciência, a rodada fica sem aprovações: o encarregado aprova depois, clicando Aprovar', () => {
    const round = { approver_uuids: ['marina', 'joao'], required: 1, decisions: [] };
    expect(acknowledgeRound(round, 'joao', '2026-12-02T10:00:00')).toEqual({ decisions: [], counted: false, complete: false });
    // Só se a chave for religada (não é a regra vigente) a ciência viraria aprovação.
    const relit = acknowledgeRound(round, 'joao', '2026-12-02T10:00:00', true);
    expect(relit.decisions).toEqual([{ user_uuid: 'joao', decision: 'approved', at: '2026-12-02T10:00:00', via_science: true }]);
    expect(relit.complete).toBe(true);
  });
});

describe('ordem de aprovação pela hierarquia e dupla aprovação (regra vigente de 02/12)', () => {
  // Marina é encarregada do João; Ana é encarregada do Carlos; Diretor é encarregado da Marina e da Ana.
  const links = [
    { user_uuid: 'marina', supervises: ['joao'] },
    { user_uuid: 'ana', supervises: ['carlos'] },
    { user_uuid: 'joao', supervises: ['ux'] },
  ];
  const at = '2026-12-02T10:00:00';
  const approved = (user_uuid: string) => ({ user_uuid, decision: 'approved' as const, at });
  const people: Approver[] = [
    approver('joao', ['santa-rita'], true, ['ux']),
    approver('carlos', ['santa-rita']),
    approver('marina', ['santa-rita'], true, ['joao']),
    approver('ana', ['boa-vista'], true, ['carlos']),
    approver('diretor', ['santa-rita'], true, ['marina', 'ana']),
  ];
  const round = (approver_uuids: string[], required: number, decisions: ApprovalDecision[] = []) => ({
    approver_uuids,
    required,
    decisions,
  });

  it('degraus: primeiro quem não é encarregado de ninguém na faixa; sem vínculo, mesmo degrau', () => {
    expect(approvalStages(['marina', 'joao'], links)).toEqual([['joao'], ['marina']]);
    expect(approvalStages(['marina', 'joao', 'ana'], links)).toEqual([['joao', 'ana'], ['marina']]);
    // O encarregado de alguém fora da faixa não espera ninguém (Ana é encarregada do Carlos, que não está).
    expect(approvalStages(['ana', 'marina'], links)).toEqual([['ana', 'marina']]);
    expect(approvalStages(['solo'], [])).toEqual([['solo']]);
  });

  it('cadeia de três: sobe um degrau de cada vez', () => {
    const chain = [
      { user_uuid: 'a', supervises: ['b'] },
      { user_uuid: 'b', supervises: ['c'] },
    ];
    expect(approvalStages(['a', 'b', 'c'], chain)).toEqual([['c'], ['b'], ['a']]);
  });

  it('vínculo em ciclo não trava: os do ciclo ficam juntos no último degrau', () => {
    const cycle = [
      { user_uuid: 'a', supervises: ['b'] },
      { user_uuid: 'b', supervises: ['a'] },
    ];
    expect(approvalStages(['a', 'b', 'c'], cycle)).toEqual([['c'], ['a', 'b']]);
    const cyclePeople = [approver('a', [], true, ['b']), approver('b', [], true, ['a'])];
    expect(canDecideApprovalNow(round(['a', 'b'], 1), cyclePeople, 'a')).toBe(true);
  });

  it('1ª aprovação: só os liberados da faixa (o encarregado de outro aprovador da faixa espera)', () => {
    expect(approvalWaitingFor(['marina', 'joao'], links, [], 'marina')).toEqual(['joao']);
    expect(approvalTurn(round(['marina', 'joao'], 1), people)).toEqual({ kind: 'tier', approvers: ['joao'] });
    // Sem vínculo entre si, qualquer um começa.
    expect(approvalTurn(round(['joao', 'carlos'], 1), people)).toEqual({ kind: 'tier', approvers: ['joao', 'carlos'] });
  });

  it('faixa de 1 necessário: termina na 1ª aprovação (não sobe)', () => {
    expect(approvalTurn(round(['joao', 'carlos'], 1, [approved('joao')]), people)).toEqual({ kind: 'done' });
  });

  it('dupla aprovação: a 2ª é do encarregado de quem aprovou primeiro, mesmo fora da faixa', () => {
    const tier = ['joao', 'carlos'];
    expect(approvalTurn(round(tier, 2, [approved('joao')]), people)).toEqual({
      kind: 'supervisor',
      of: 'joao',
      approvers: ['marina'],
    });
    expect(approvalTurn(round(tier, 2, [approved('carlos')]), people)).toEqual({
      kind: 'supervisor',
      of: 'carlos',
      approvers: ['ana'],
    });
    expect(canDecideApprovalNow(round(tier, 2, [approved('joao')]), people, 'carlos')).toBe(false);
    expect(canDecideApprovalNow(round(tier, 2, [approved('joao')]), people, 'marina')).toBe(true);
    expect(approvalTurn(round(tier, 2, [approved('joao'), approved('marina')]), people)).toEqual({ kind: 'done' });
  });

  it('com 3 aprovações, sobe a cadeia: aprovador → encarregado → encarregado do encarregado', () => {
    const tier = ['joao'];
    expect(approvalTurn(round(tier, 3), people)).toEqual({ kind: 'tier', approvers: ['joao'] });
    expect(approvalTurn(round(tier, 3, [approved('joao'), approved('marina')]), people)).toEqual({
      kind: 'supervisor',
      of: 'marina',
      approvers: ['diretor'],
    });
    // Com 4 aprovações, o Carlos precisaria de 3 níveis acima (só tem Ana → Diretor): não começa.
    expect(approvalTurn(round(['carlos'], 4), people)).toEqual({ kind: 'tier', approvers: [] });
  });

  it('na dupla aprovação, quem não tem encarregado não começa', () => {
    expect(approvalTurn(round(['diretor', 'joao'], 2), people)).toEqual({ kind: 'tier', approvers: ['joao'] });
  });

  it('recusa encerra; fora da vez não decide', () => {
    const refused = [{ user_uuid: 'joao', decision: 'rejected' as const, at }];
    expect(approvalTurn(round(['joao'], 2, refused), people)).toEqual({ kind: 'done' });
    expect(canDecideApprovalNow(round(['marina', 'joao'], 1), people, 'ana')).toBe(false);
  });

  it('faixas inválidas: na dupla aprovação, todo aprovador ativo da faixa precisa de encarregado', () => {
    const tierRules: ApprovalRule[] = [
      {
        operation_type_uuid: 'insumos',
        tiers: [
          { up_to: 50000, approver_uuids: ['diretor'], required: 1 },
          { up_to: null, approver_uuids: ['joao', 'diretor', 'carlos'], required: 2 },
        ],
      },
    ];
    expect(tiersMissingSupervisor(tierRules, people)).toEqual([{ rule: 0, tier: 1, user_uuid: 'diretor', required: 2 }]);
    // Com 3 necessárias, precisa de 2 níveis acima: o João tem (Marina → Diretor); a Marina não (só Diretor).
    const three: ApprovalRule[] = [{ operation_type_uuid: 'x', tiers: [{ up_to: null, approver_uuids: ['joao', 'marina'], required: 3 }] }];
    expect(tiersMissingSupervisor(three, people)).toEqual([{ rule: 0, tier: 0, user_uuid: 'marina', required: 3 }]);
    // Inativo não conta (nem como aprovador, nem como encarregado).
    const inactiveBoss = people.map((p) => (p.user_uuid === 'marina' ? { ...p, active: false } : p));
    expect(tiersMissingSupervisor([{ operation_type_uuid: 'x', tiers: [{ up_to: null, approver_uuids: ['joao'], required: 2 }] }], inactiveBoss)).toEqual([
      { rule: 0, tier: 0, user_uuid: 'joao', required: 2 },
    ]);
  });
});

describe('o valor que vale é o total escolhido ao finalizar (regra vigente de 02/12)', () => {
  const planBase = {
    profile: 'padrao' as const,
    approvedInWindow: 0,
    auto,
    rules,
    operationTypeUuid: 'insumos',
    farmUuid: 'santa-rita',
    approvers: registry,
    quoteBands,
    answered: 2,
    supervisorUuids: [] as string[],
  };

  it('menor preço R$ 48 mil, mas o escolhido R$ 55 mil: vale R$ 55 mil (faixa de cima, 2 aprovações)', () => {
    const cheapest = finishPlan({ ...planBase, value: 48000 });
    expect(cheapest).toMatchObject({ path: 'approval', quote: { required: 2, missing: 0 }, decision: { tierIndex: 1, required: 1 } });
    const chosen = finishPlan({ ...planBase, value: 55000, answered: 3 });
    expect(chosen).toMatchObject({ value: 55000, path: 'approval', decision: { tierIndex: 2, required: 2 } });
  });

  it('a faixa de cotação também é a do total escolhido: sem o mínimo dela, não finaliza', () => {
    expect(finishPlan({ ...planBase, value: 55000, answered: 2 })).toMatchObject({ path: 'quotes', quote: { required: 3, missing: 1 } });
  });

  it('a aprovação automática é decidida pelo total escolhido', () => {
    expect(finishPlan({ ...planBase, value: 9000, answered: 1 }).path).toBe('auto');
    expect(finishPlan({ ...planBase, value: 9000, answered: 1, approvedInWindow: 2000 }).path).toBe('approval');
  });

  it('no Completo, com encarregado do solicitante, vai antes para a ciência', () => {
    const plan = finishPlan({ ...planBase, profile: 'completo', value: 55000, answered: 3, supervisorUuids: ['joao'] });
    expect(plan).toMatchObject({ path: 'science', science: true });
    expect(finishPlan({ ...planBase, profile: 'completo', value: 55000, answered: 3 }).path).toBe('approval');
  });

  it('bloqueios: sem alçada para o tipo ou sem aprovador que comece', () => {
    expect(finishPlan({ ...planBase, value: 55000, answered: 3, operationTypeUuid: 'frete' }).path).toBe('noRule');
    expect(finishPlan({ ...planBase, value: 55000, answered: 3, farmUuid: 'outra' }).path).toBe('noApprover');
  });
});

describe('situação da cotação na aprovação', () => {
  it('finalizar: direto, ciência, aprovação ou não finaliza', () => {
    expect(nextApprovalStatus('aberta', { type: 'finish', route: 'auto', science: true })).toBe('finalizada');
    expect(nextApprovalStatus('aberta', { type: 'finish', route: 'direct', science: false })).toBe('finalizada');
    expect(nextApprovalStatus('aberta', { type: 'finish', route: 'approval', science: true })).toBe('aguardando_ciencia');
    expect(nextApprovalStatus('aberta', { type: 'finish', route: 'approval', science: false })).toBe('aguardando_aprovacao');
    expect(nextApprovalStatus('aberta', { type: 'finish', route: 'noRule', science: false })).toBeNull();
    expect(nextApprovalStatus('aberta', { type: 'finish', route: 'noApprover', science: true })).toBeNull();
    expect(nextApprovalStatus('aguardando_aprovacao', { type: 'finish', route: 'auto', science: false })).toBeNull();
  });

  it('ciência leva à aprovação (ou finaliza); devolver volta para Em análise', () => {
    expect(nextApprovalStatus('aguardando_ciencia', { type: 'acknowledge', complete: false })).toBe('aguardando_aprovacao');
    expect(nextApprovalStatus('aguardando_ciencia', { type: 'acknowledge', complete: true })).toBe('finalizada');
    expect(nextApprovalStatus('aguardando_ciencia', { type: 'return' })).toBe('aberta');
    expect(nextApprovalStatus('aguardando_aprovacao', { type: 'acknowledge', complete: false })).toBeNull();
    expect(nextApprovalStatus('aguardando_aprovacao', { type: 'return' })).toBeNull();
  });

  it('aprovar até o número necessário; recusar volta para Em análise; na ciência não se aprova', () => {
    expect(nextApprovalStatus('aguardando_aprovacao', { type: 'approve', complete: false })).toBe('aguardando_aprovacao');
    expect(nextApprovalStatus('aguardando_aprovacao', { type: 'approve', complete: true })).toBe('finalizada');
    expect(nextApprovalStatus('aguardando_aprovacao', { type: 'reject' })).toBe('aberta');
    expect(nextApprovalStatus('aguardando_ciencia', { type: 'approve', complete: true })).toBeNull();
    expect(nextApprovalStatus('aguardando_ciencia', { type: 'reject' })).toBeNull();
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
