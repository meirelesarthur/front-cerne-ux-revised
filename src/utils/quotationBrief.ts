// src/utils/quotationBrief.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, front oficial) — o que quem aprova precisa para decidir: cada item da proposta comparado com o
// melhor preço cotado e o total comparado com o fornecedor mais barato que cotou OS MESMOS itens. Regra pura, com teste.
// -----------------------------------------------------------------------------

import { pendingView } from './quotationPending';
import { type Proposal, proposalTotal } from './quotationProposals';

const round2 = (value: number) => Math.round(value * 100) / 100;

export interface ProposalBrief {
  /** Quanto cada item custa acima do melhor preço cotado (0 = é o melhor). */
  overBest: Record<string, number>;
  /** Diferença para o fornecedor mais barato com os mesmos itens (negativo = esta é mais barata). */
  comparison: { supplier: string; difference: number } | null;
}

/** `proposalUuid`: a proposta em decisão; `itemUuids`: os itens que ela leva. */
export function proposalBrief(proposalUuid: string, itemUuids: string[], proposals: Proposal[]): ProposalBrief {
  const own = proposals.find((p) => p.uuid === proposalUuid);
  if (!own) return { overBest: {}, comparison: null };
  const view = pendingView(own, itemUuids);

  const overBest: Record<string, number> = {};
  view.items.forEach((row) => {
    const prices = proposals.flatMap((p) => p.items.filter((i) => i.itemUuid === row.itemUuid).map((i) => i.unitPrice));
    overBest[row.itemUuid] = round2((row.unitPrice - Math.min(...prices)) * row.quantity);
  });

  const rivals = proposals
    .filter((p) => p.uuid !== proposalUuid)
    .map((p) => ({ supplier: p.supplier, view: pendingView(p, itemUuids) }))
    .filter((rival) => view.items.length > 0 && rival.view.items.length === view.items.length)
    .map((rival) => ({ supplier: rival.supplier, total: proposalTotal(rival.view) }))
    .sort((a, b) => a.total - b.total);
  return {
    overBest,
    comparison: rivals[0]
      ? { supplier: rivals[0].supplier, difference: round2(proposalTotal(view) - rivals[0].total) }
      : null,
  };
}
