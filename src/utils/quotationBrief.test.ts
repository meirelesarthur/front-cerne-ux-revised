import { describe, expect, it } from 'vitest';

import { proposalBrief } from './quotationBrief';
import type { Proposal } from './quotationProposals';

const proposal = (uuid: string, prices: Record<string, number>, freight = 0): Proposal => ({
  uuid,
  supplier: uuid.toUpperCase(),
  acceptsPartial: true,
  freight,
  discount: 0,
  items: Object.entries(prices).map(([itemUuid, unitPrice]) => ({ itemUuid, quantity: 2, unitPrice })),
});

describe('proposalBrief', () => {
  it('mostra quanto cada item passa do melhor preço', () => {
    const brief = proposalBrief('a', ['i1', 'i2'], [proposal('a', { i1: 10, i2: 5 }), proposal('b', { i1: 8, i2: 6 })]);
    expect(brief.overBest).toEqual({ i1: 4, i2: 0 });
  });

  it('compara o total com o mais barato que cotou os mesmos itens', () => {
    const own = proposal('a', { i1: 10, i2: 5 });
    const partial = proposal('b', { i1: 1 });
    const dear = proposal('c', { i1: 20, i2: 20 });
    const close = proposal('d', { i1: 10, i2: 5 }, 7);
    expect(proposalBrief('a', ['i1', 'i2'], [own, partial, dear, close]).comparison).toEqual({ supplier: 'D', difference: -7 });
  });

  it('sem outro fornecedor com os mesmos itens, não compara', () => {
    const own = proposal('a', { i1: 10, i2: 5 });
    expect(proposalBrief('a', ['i1', 'i2'], [own, proposal('b', { i1: 1 })]).comparison).toBeNull();
    expect(proposalBrief('x', ['i1'], [own])).toEqual({ overBest: {}, comparison: null });
  });
});
