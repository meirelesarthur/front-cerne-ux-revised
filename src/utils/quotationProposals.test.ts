import { describe, expect, it } from 'vitest';

import {
  blockingProposal,
  buildProposalPlan,
  nextRoundSeq,
  numberProposalOrders,
  type Proposal,
  proposalConflicts,
  proposalItemsTotal,
  proposalTotal,
  suggestLowestCost,
  validateProposalOrders,
  validateProposalPlan,
} from './quotationProposals';

// Mesmo desenho da 0025 de demonstração, menor: 8 itens, 3 propostas.
//   A cota i1–i4 (não aceita parcial); B cota i5–i7 (aceita); C cota i6–i7 (não aceita); i8 sem cobertura.
const ITEMS = ['i1', 'i2', 'i3', 'i4', 'i5', 'i6', 'i7', 'i8'];
const row = (itemUuid: string, unitPrice: number, quantity = 10) => ({ itemUuid, quantity, unitPrice });

const A: Proposal = {
  uuid: 'A', supplier: 'AgroNutri', acceptsPartial: false, freight: 100, discount: 0,
  items: [row('i1', 10), row('i2', 20), row('i3', 30), row('i4', 40)],
};
const B: Proposal = {
  uuid: 'B', supplier: 'Campo Forte', acceptsPartial: true, freight: 50, discount: 20,
  items: [row('i5', 5), row('i6', 8), row('i7', 9)],
};
const C: Proposal = {
  uuid: 'C', supplier: 'Cerrado Agro', acceptsPartial: false, freight: 0, discount: 0,
  items: [row('i6', 7), row('i7', 12)],
};
const ALL = [A, B, C];

describe('proposta: totais', () => {
  it('itens e total com frete e desconto', () => {
    expect(proposalItemsTotal(B)).toBe(220);
    expect(proposalTotal(B)).toBe(250);
    expect(proposalTotal(A)).toBe(1100);
  });
});

describe('cobertura por proposta aprovada', () => {
  it('aprovar leva todos os itens da proposta para a mesma ordem', () => {
    const plan = buildProposalPlan(ITEMS, ALL, ['A']);
    expect(plan.orders).toHaveLength(1);
    expect(plan.orders[0].items.map((item) => item.item_uuid)).toEqual(['i1', 'i2', 'i3', 'i4']);
    expect(plan.orders[0].total).toBe(1100);
    expect(plan.coveredItemUuids).toHaveLength(4);
    expect(plan.pendingItemUuids).toEqual(['i5', 'i6', 'i7', 'i8']);
    expect(validateProposalPlan(plan)).toBeNull();
  });

  it('nada aprovado: tudo pendente e não finaliza', () => {
    const plan = buildProposalPlan(ITEMS, ALL, []);
    expect(plan.pendingItemUuids).toEqual(ITEMS);
    expect(validateProposalPlan(plan)).toBe('empty');
  });

  it('item que nenhuma proposta aprovada cobre fica pendente (nova rodada)', () => {
    const plan = buildProposalPlan(ITEMS, ALL, ['A', 'B', 'C']);
    expect(plan.coveredItemUuids).toHaveLength(7);
    expect(plan.pendingItemUuids).toEqual(['i8']);
  });
});

describe('conflito e fornecimento parcial', () => {
  it('item em duas propostas aprovadas: só sai da que aceita parcial', () => {
    const conflicts = proposalConflicts(ITEMS, ALL, ['B', 'C']);
    expect(conflicts.map((c) => c.itemUuid)).toEqual(['i6', 'i7']);
    // C não aceita parcial: o item só pode ficar com C (sai de B). Uma opção só: já resolvido.
    expect(conflicts[0]).toEqual({ itemUuid: 'i6', proposalUuids: ['B', 'C'], keepOptions: ['C'], kept: 'C' });
    const plan = buildProposalPlan(ITEMS, ALL, ['B', 'C']);
    expect(plan.orders.find((o) => o.proposalUuid === 'B')?.items.map((i) => i.item_uuid)).toEqual(['i5']);
    expect(plan.orders.find((o) => o.proposalUuid === 'C')?.items.map((i) => i.item_uuid)).toEqual(['i6', 'i7']);
    expect(plan.unresolved).toBe(0);
    // B: 5×10 + frete 50 − desconto 20 = 80; C: 70 + 120 = 190.
    expect(plan.total).toBe(270);
  });

  it('as duas aceitam parcial: a pessoa escolhe; sem escolha, não finaliza', () => {
    const cPartial = { ...C, acceptsPartial: true };
    const proposals = [A, B, cPartial];
    const open = buildProposalPlan(ITEMS, proposals, ['B', 'C']);
    expect(open.conflicts[0].keepOptions).toEqual(['B', 'C']);
    expect(open.unresolved).toBe(2);
    expect(validateProposalPlan(open)).toBe('unresolved');
    // Item em conflito sem escolha não entra em Ordem nenhuma, mas conta como coberto.
    expect(open.orders.flatMap((o) => o.items.map((i) => i.item_uuid))).toEqual(['i5']);
    expect(open.coveredItemUuids).toEqual(['i5', 'i6', 'i7']);
    const done = buildProposalPlan(ITEMS, proposals, ['B', 'C'], { i6: 'B', i7: 'C' });
    expect(done.unresolved).toBe(0);
    expect(done.orders.find((o) => o.proposalUuid === 'B')?.items.map((i) => i.item_uuid)).toEqual(['i5', 'i6']);
    expect(done.orders.find((o) => o.proposalUuid === 'C')?.items.map((i) => i.item_uuid)).toEqual(['i7']);
    expect(validateProposalPlan(done)).toBeNull();
  });

  it('escolha inválida (proposta que não pode ficar com o item) é ignorada', () => {
    const conflicts = proposalConflicts(ITEMS, ALL, ['B', 'C'], { i6: 'B' });
    expect(conflicts[0].kept).toBe('C');
  });

  it('nenhuma das duas aceita parcial: não dá para aprovar as duas juntas', () => {
    const bStrict = { ...B, acceptsPartial: false };
    const proposals = [A, bStrict, C];
    expect(blockingProposal(proposals, ['B'], 'C')).toEqual({ proposalUuid: 'B', itemUuids: ['i6', 'i7'] });
    expect(blockingProposal(proposals, ['A'], 'C')).toBeNull();
    const plan = buildProposalPlan(ITEMS, proposals, ['B', 'C']);
    expect(plan.impossible).toBe(2);
    expect(validateProposalPlan(plan)).toBe('impossible');
  });

  it('uma das duas aceita parcial: pode aprovar junto', () => {
    expect(blockingProposal(ALL, ['B'], 'C')).toBeNull();
    expect(blockingProposal(ALL, ['C'], 'B')).toBeNull();
  });

  it('proposta que perde todos os itens não gera ordem', () => {
    const onlyShared: Proposal = { ...B, items: [row('i6', 8), row('i7', 9)] };
    const plan = buildProposalPlan(ITEMS, [A, onlyShared, C], ['B', 'C']);
    expect(plan.orders.map((o) => o.proposalUuid)).toEqual(['C']);
  });
});

describe('sugestão de menor custo', () => {
  it('cobre o máximo de itens com o menor custo total (itens + frete − desconto)', () => {
    const suggestion = suggestLowestCost(ITEMS, ALL);
    // A + B cobre 7 por 1.100 + 250 = 1.350; A + B + C cobre 7 por 1.100 + 80 + 190 = 1.370.
    expect(suggestion).toEqual({ approved: ['A', 'B'], keep: {}, covered: 7, total: 1350 });
  });

  it('com a terceira proposta mais barata, entra e fica com os itens em conflito', () => {
    const cheap = { ...C, items: [row('i6', 1), row('i7', 1)] };
    const suggestion = suggestLowestCost(ITEMS, [A, B, cheap]);
    expect(suggestion?.approved).toEqual(['A', 'B', 'C']);
    expect(suggestion?.keep).toEqual({ i6: 'C', i7: 'C' });
    expect(suggestion?.total).toBe(1100 + 80 + 20);
  });

  it('não sugere duas propostas que não podem ser aprovadas juntas', () => {
    const bStrict = { ...B, acceptsPartial: false };
    const suggestion = suggestLowestCost(ITEMS, [A, bStrict, C]);
    expect(suggestion?.approved).toEqual(['A', 'B']);
  });

  it('nas duas que aceitam parcial, o item fica com quem cobra menos', () => {
    const cPartial = { ...C, acceptsPartial: true, items: [row('i6', 7), row('i7', 12), row('i8', 3)] };
    const suggestion = suggestLowestCost(ITEMS, [A, B, cPartial]);
    expect(suggestion?.covered).toBe(8);
    expect(suggestion?.keep).toEqual({ i6: 'C', i7: 'B' });
  });

  it('sem proposta, sem sugestão', () => {
    expect(suggestLowestCost(ITEMS, [])).toBeNull();
  });
});

describe('divisão em ordens', () => {
  it('a de maior valor mantém o código; as outras viram filhas -2, -3', () => {
    const plan = buildProposalPlan(ITEMS, ALL, ['A', 'B', 'C']);
    const numbered = numberProposalOrders('0025', plan.orders);
    expect(numbered.map((n) => [n.code, n.order.supplier])).toEqual([
      ['0025', 'AgroNutri'],
      ['0025-2', 'Cerrado Agro'],
      ['0025-3', 'Campo Forte'],
    ]);
    expect(numberProposalOrders('0025', [])).toEqual([]);
  });

  it('a nova rodada de cotação recebe o número seguinte ao das ordens', () => {
    expect(nextRoundSeq(3)).toBe(4);
    expect(nextRoundSeq(1)).toBe(2);
  });

  it('conferência do servidor: item repetido, parcial não aceito e item não cotado', () => {
    expect(
      validateProposalOrders(ALL, [
        { proposalUuid: 'B', itemUuids: ['i5'] },
        { proposalUuid: 'C', itemUuids: ['i6', 'i7'] },
      ])
    ).toBeNull();
    expect(
      validateProposalOrders(ALL, [
        { proposalUuid: 'B', itemUuids: ['i5', 'i6'] },
        { proposalUuid: 'C', itemUuids: ['i6', 'i7'] },
      ])
    ).toBe('duplicateItem');
    expect(validateProposalOrders(ALL, [{ proposalUuid: 'C', itemUuids: ['i6'] }])).toBe('partialNotAccepted');
    expect(validateProposalOrders(ALL, [{ proposalUuid: 'A', itemUuids: ['i8'] }])).toBe('notQuoted');
    expect(validateProposalOrders(ALL, [{ proposalUuid: 'X', itemUuids: [] }])).toBe('notQuoted');
  });
});
