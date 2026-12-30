// src/utils/quotationPending.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, front oficial) — ITENS PENDENTES da Cotação que já virou Ordem: os que nenhuma ordem
// levou. ~~A nova rodada nascia sozinha ao finalizar (08/12/2026)~~: agora o comprador escolhe a saída —
//   - "Seguir com fornecedor": aproveita uma proposta que já cotou os pendentes (passa pela alçada e vira outra Ordem);
//   - "Nova rodada de cotação": outra Cotação, ligada a esta, só com os itens marcados, prazo e fornecedores;
//   - "Encerrar pendentes": sem compra, com justificativa.
// Regras puras, com teste; a tela e os dados de demonstração usam as mesmas.
// -----------------------------------------------------------------------------

import { type Proposal, proposalItemsTotal, proposalTotal } from './quotationProposals';

/** Por que o item ficou sem fornecedor. */
export type PendingReason = 'refused' | 'not_submitted' | 'no_quote';

/** Tamanho da justificativa do "Encerrar pendentes". */
export const CLOSE_JUSTIFICATION_MAX = 600;

const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * Motivo do item pendente: nenhuma proposta com preço = ninguém cotou; alguma que o cotou foi recusada na alçada =
 * proposta recusada; senão, foi cotado e a proposta não foi enviada.
 */
export function pendingReason(
  itemUuid: string,
  proposals: Proposal[],
  refusedProposalUuids: string[]
): { reason: PendingReason; proposalUuid: string | null } {
  const quoting = proposals.filter((p) => p.items.some((row) => row.itemUuid === itemUuid));
  if (quoting.length === 0) return { reason: 'no_quote', proposalUuid: null };
  const refused = quoting.find((p) => refusedProposalUuids.includes(p.uuid));
  if (refused) return { reason: 'refused', proposalUuid: refused.uuid };
  const priceOf = (p: Proposal) => p.items.find((row) => row.itemUuid === itemUuid)?.unitPrice ?? Infinity;
  const cheapest = [...quoting].sort((a, b) => priceOf(a) - priceOf(b))[0];
  return { reason: 'not_submitted', proposalUuid: cheapest.uuid };
}

/** A proposta vista só pelos itens pendentes, com o frete e o desconto na proporção do que ela leva agora. */
export function pendingView(proposal: Proposal, pendingUuids: string[]): Proposal {
  const items = proposal.items.filter((row) => pendingUuids.includes(row.itemUuid));
  const full = proposalItemsTotal(proposal);
  const share = full > 0 && items.length < proposal.items.length ? proposalItemsTotal({ ...proposal, items }) / full : 1;
  return {
    ...proposal,
    items,
    freight: round2(proposal.freight * share),
    discount: round2(proposal.discount * share),
  };
}

export interface PendingProposal extends Proposal {
  /** Itens que ela cotou e que já estão em ordem (ou em outra rodada). */
  heldCount: number;
  /** Não aceita fornecimento parcial e parte do que cotou já saiu: não pode seguir. */
  blocked: boolean;
}

/** Quem pode seguir com os pendentes: cotou ao menos um deles; da menor para a maior. */
export function pendingProposals(proposals: Proposal[], pendingUuids: string[]): PendingProposal[] {
  return proposals
    .map((proposal) => {
      const view = pendingView(proposal, pendingUuids);
      const heldCount = proposal.items.length - view.items.length;
      return { ...view, heldCount, blocked: heldCount > 0 && !proposal.acceptsPartial };
    })
    .filter((proposal) => proposal.items.length > 0)
    .sort((a, b) => proposalTotal(a) - proposalTotal(b));
}

export type RequoteError = 'items' | 'deadline' | 'deadlinePast' | 'providers';

/** "Nova rodada de cotação": ao menos um item pendente, prazo a partir de hoje e ao menos um fornecedor. */
export function validateRequote(input: {
  itemUuids: string[];
  pendingUuids: string[];
  deadline: string | null | undefined;
  providerUuids: string[];
  /** Hoje (yyyy-MM-dd). */
  today: string;
}): RequoteError | null {
  if (input.itemUuids.length === 0 || input.itemUuids.some((uuid) => !input.pendingUuids.includes(uuid))) return 'items';
  if (!input.deadline) return 'deadline';
  if (input.deadline < input.today) return 'deadlinePast';
  if (input.providerUuids.length === 0) return 'providers';
  return null;
}

export type ClosePendingError = 'items' | 'justification' | 'justificationMax';

/** "Encerrar pendentes": ao menos um item pendente e a justificativa (até 600 caracteres). */
export function validateClosePending(input: {
  itemUuids: string[];
  pendingUuids: string[];
  justification: string;
}): ClosePendingError | null {
  if (input.itemUuids.length === 0 || input.itemUuids.some((uuid) => !input.pendingUuids.includes(uuid))) return 'items';
  const text = input.justification.trim();
  if (!text) return 'justification';
  if (text.length > CLOSE_JUSTIFICATION_MAX) return 'justificationMax';
  return null;
}
