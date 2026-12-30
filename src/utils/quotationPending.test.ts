import { describe, expect, it } from 'vitest';

import {
  CLOSE_JUSTIFICATION_MAX,
  pendingProposals,
  pendingReason,
  pendingView,
  validateClosePending,
  validateRequote,
} from './quotationPending';
import { type Proposal, proposalTotal } from './quotationProposals';

const proposal = (uuid: string, items: [string, number][], extra: Partial<Proposal> = {}): Proposal => ({
  uuid,
  supplier: uuid,
  acceptsPartial: true,
  freight: 0,
  discount: 0,
  items: items.map(([itemUuid, unitPrice]) => ({ itemUuid, quantity: 1, unitPrice })),
  ...extra,
});

const a = proposal('a', [['i1', 100], ['i2', 300]], { freight: 40, discount: 20 });
const b = proposal('b', [['i2', 250], ['i1', 90]], { acceptsPartial: false });
const c = proposal('c', [['i2', 200]]);

describe('motivo do item pendente', () => {
  it('ninguém cotou, proposta recusada ou não enviada (a de menor preço)', () => {
    expect(pendingReason('i3', [a, b, c], [])).toEqual({ reason: 'no_quote', proposalUuid: null });
    expect(pendingReason('i2', [a, b, c], ['a'])).toEqual({ reason: 'refused', proposalUuid: 'a' });
    expect(pendingReason('i2', [a, b, c], [])).toEqual({ reason: 'not_submitted', proposalUuid: 'c' });
  });
});

describe('seguir com fornecedor já cotado', () => {
  it('a proposta leva só os pendentes, com frete e desconto proporcionais', () => {
    const view = pendingView(a, ['i2']);
    expect(view.items.map((row) => row.itemUuid)).toEqual(['i2']);
    expect([view.freight, view.discount]).toEqual([30, 15]);
    expect(proposalTotal(view)).toBe(315);
  });

  it('com todos os itens dela pendentes, frete e desconto ficam inteiros', () => {
    expect(proposalTotal(pendingView(a, ['i1', 'i2']))).toBe(proposalTotal(a));
  });

  it('da menor para a maior; quem não aceita parcial e já perdeu item não pode seguir', () => {
    const list = pendingProposals([a, b, c], ['i2']);
    expect(list.map((p) => p.uuid)).toEqual(['c', 'b', 'a']);
    expect(list.find((p) => p.uuid === 'b')).toMatchObject({ heldCount: 1, blocked: true });
    expect(list.find((p) => p.uuid === 'a')).toMatchObject({ heldCount: 1, blocked: false });
    expect(list.find((p) => p.uuid === 'c')).toMatchObject({ heldCount: 0, blocked: false });
  });

  it('quem não cotou nenhum pendente fica de fora', () => {
    expect(pendingProposals([c], ['i1'])).toEqual([]);
  });
});

describe('nova rodada de cotação', () => {
  const base = { itemUuids: ['i1'], pendingUuids: ['i1', 'i2'], deadline: '2026-12-30', providerUuids: ['p'], today: '2026-12-29' };

  it('itens pendentes, prazo a partir de hoje e fornecedor', () => {
    expect(validateRequote(base)).toBeNull();
    expect(validateRequote({ ...base, deadline: base.today })).toBeNull();
    expect(validateRequote({ ...base, itemUuids: [] })).toBe('items');
    expect(validateRequote({ ...base, itemUuids: ['i9'] })).toBe('items');
    expect(validateRequote({ ...base, deadline: null })).toBe('deadline');
    expect(validateRequote({ ...base, deadline: '2026-12-28' })).toBe('deadlinePast');
    expect(validateRequote({ ...base, providerUuids: [] })).toBe('providers');
  });
});

describe('encerrar pendentes', () => {
  const base = { itemUuids: ['i1'], pendingUuids: ['i1'], justification: 'Sem fornecedor na região.' };

  it('item pendente e justificativa obrigatória, até 600 caracteres', () => {
    expect(validateClosePending(base)).toBeNull();
    expect(validateClosePending({ ...base, itemUuids: [] })).toBe('items');
    expect(validateClosePending({ ...base, justification: '   ' })).toBe('justification');
    expect(validateClosePending({ ...base, justification: 'x'.repeat(CLOSE_JUSTIFICATION_MAX + 1) })).toBe('justificationMax');
  });
});
