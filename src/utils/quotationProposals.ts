// src/utils/quotationProposals.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (decisão do dono de 08/12/2026) — a Cotação é aprovada por PROPOSTA
// do fornecedor, não por item (~~vencedor por item~~). Regras puras, testadas;
// usadas pelo "Finalizar e gerar ordens", pelo mapa de cotações e pelos dados de
// demonstração (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`).
//
//   - Aprovar uma proposta leva TODOS os itens dela para a mesma Ordem, com o
//     preço, o frete e o desconto cotados (`buildProposalPlan`).
//   - Cobertura: quantos itens do pedido alguma proposta aprovada cobre, quantas
//     Ordens nascem e o total (itens + frete − desconto).
//   - Conflito: item cotado por mais de uma proposta aprovada. O item só SAI de
//     uma proposta que aceita fornecimento parcial; se duas que cotaram o mesmo
//     item não aceitam, elas não podem ser aprovadas juntas (`blockingProposal`).
//   - Sugestão: a combinação de propostas de menor custo total que cobre o maior
//     número de itens (`suggestLowestCost`; força bruta, poucas propostas).
//   - Item que nenhuma proposta aprovada cobre fica pendente e vai para uma nova
//     rodada de cotação (`pendingItemUuids`).
//   - Numeração (premissa de 02/12/2026): a Ordem de maior valor mantém o código;
//     as outras viram filhas "-2", "-3"… (`numberProposalOrders`).
// -----------------------------------------------------------------------------

import { childCode, splitOrdersBySupplier } from '@/pages/Administrativo/OrdensCompra/prototype/purchaseStage';

export interface ProposalItem {
  itemUuid: string;
  quantity: number;
  unitPrice: number;
}

/** A proposta de um fornecedor (a cotação respondida): a unidade de aprovação. */
export interface Proposal {
  uuid: string;
  supplier: string;
  /** "Aceita fornecimento parcial": o fornecedor entrega só parte do que cotou. Padrão: não. */
  acceptsPartial: boolean;
  freight: number;
  discount: number;
  /** Só os itens que o fornecedor cotou (com preço). */
  items: ProposalItem[];
}

/** Em cada item em conflito, a proposta que FICA com o item (das outras aprovadas, ele sai). */
export type ProposalKeep = Record<string, string>;

const round2 = (value: number) => Math.round(value * 100) / 100;

const quotes = (proposal: Proposal, itemUuid: string) => proposal.items.some((row) => row.itemUuid === itemUuid);

/** Soma dos itens da proposta (quantidade × preço), sem frete nem desconto. */
export function proposalItemsTotal(proposal: Proposal): number {
  return round2(proposal.items.reduce((sum, row) => sum + row.quantity * row.unitPrice, 0));
}

/** Total da proposta: itens + frete − desconto. */
export function proposalTotal(proposal: Proposal): number {
  return round2(proposalItemsTotal(proposal) + proposal.freight - proposal.discount);
}

const approvedOf = (proposals: Proposal[], approved: string[]) => proposals.filter((p) => approved.includes(p.uuid));

export interface ProposalConflict {
  itemUuid: string;
  /** Propostas aprovadas que cotaram o item. */
  proposalUuids: string[];
  /** Com quem o item pode ficar: todas as OUTRAS aceitam fornecimento parcial. Vazio = não dá para aprovar juntas. */
  keepOptions: string[];
  /** Com quem o item fica: a escolha da pessoa ou, com uma opção só, ela. `null` = falta escolher. */
  kept: string | null;
}

/** Itens cotados por mais de uma proposta aprovada, na ordem dos itens do pedido. */
export function proposalConflicts(
  itemUuids: string[],
  proposals: Proposal[],
  approved: string[],
  keep: ProposalKeep = {}
): ProposalConflict[] {
  const chosen = approvedOf(proposals, approved);
  return itemUuids.flatMap((itemUuid) => {
    const quoting = chosen.filter((p) => quotes(p, itemUuid));
    if (quoting.length < 2) return [];
    const keepOptions = quoting
      .filter((candidate) => quoting.every((other) => other.uuid === candidate.uuid || other.acceptsPartial))
      .map((p) => p.uuid);
    const picked = keep[itemUuid];
    const kept = picked && keepOptions.includes(picked) ? picked : keepOptions.length === 1 ? keepOptions[0] : null;
    return [{ itemUuid, proposalUuids: quoting.map((p) => p.uuid), keepOptions, kept }];
  });
}

/**
 * Dá para aprovar a `candidate` junto das já aprovadas? Não, quando ela e outra aprovada cotaram o mesmo item e
 * NENHUMA das duas aceita fornecimento parcial: devolve a outra e os itens em comum (para a mensagem).
 */
export function blockingProposal(
  proposals: Proposal[],
  approved: string[],
  candidateUuid: string
): { proposalUuid: string; itemUuids: string[] } | null {
  const candidate = proposals.find((p) => p.uuid === candidateUuid);
  if (!candidate || candidate.acceptsPartial) return null;
  for (const other of approvedOf(proposals, approved)) {
    if (other.uuid === candidateUuid || other.acceptsPartial) continue;
    const shared = candidate.items.filter((row) => quotes(other, row.itemUuid)).map((row) => row.itemUuid);
    if (shared.length > 0) return { proposalUuid: other.uuid, itemUuids: shared };
  }
  return null;
}

export interface ProposalOrderItem {
  item_uuid: string;
  quantity: number;
  unit_price: number;
}

/** Uma Ordem a gerar: a proposta aprovada com os itens que ficaram nela. */
export interface ProposalOrder {
  proposalUuid: string;
  supplier: string;
  items: ProposalOrderItem[];
  itemsTotal: number;
  freight: number;
  discount: number;
  /** Itens + frete − desconto. */
  total: number;
}

export interface ProposalPlan {
  /** Uma Ordem por proposta aprovada (proposta que ficou sem item nenhum não gera Ordem). */
  orders: ProposalOrder[];
  /** Itens que alguma proposta aprovada cobre. */
  coveredItemUuids: string[];
  /** Itens que nenhuma proposta aprovada cobre: vão para a nova rodada de cotação. */
  pendingItemUuids: string[];
  conflicts: ProposalConflict[];
  /** Conflitos em que a pessoa ainda não escolheu de qual proposta o item sai. */
  unresolved: number;
  /** Conflitos sem saída (duas propostas que não aceitam parcial): a combinação não vale. */
  impossible: number;
  /** Soma das Ordens (itens + frete − desconto). */
  total: number;
}

/** O que acontece ao finalizar com as propostas aprovadas: as Ordens, a cobertura e o que sobra. */
export function buildProposalPlan(
  itemUuids: string[],
  proposals: Proposal[],
  approved: string[],
  keep: ProposalKeep = {}
): ProposalPlan {
  const chosen = approvedOf(proposals, approved);
  const conflicts = proposalConflicts(itemUuids, proposals, approved, keep);
  const conflictOf = new Map(conflicts.map((conflict) => [conflict.itemUuid, conflict]));
  const orders = chosen
    .map((proposal): ProposalOrder => {
      const items = proposal.items
        .filter((row) => {
          if (!itemUuids.includes(row.itemUuid)) return false;
          const conflict = conflictOf.get(row.itemUuid);
          return !conflict || conflict.kept === proposal.uuid;
        })
        .map((row) => ({ item_uuid: row.itemUuid, quantity: row.quantity, unit_price: row.unitPrice }));
      const itemsTotal = round2(items.reduce((sum, row) => sum + row.quantity * row.unit_price, 0));
      return {
        proposalUuid: proposal.uuid,
        supplier: proposal.supplier,
        items,
        itemsTotal,
        freight: proposal.freight,
        discount: proposal.discount,
        total: round2(itemsTotal + proposal.freight - proposal.discount),
      };
    })
    .filter((order) => order.items.length > 0);
  const coveredItemUuids = itemUuids.filter((itemUuid) => chosen.some((p) => quotes(p, itemUuid)));
  return {
    orders,
    coveredItemUuids,
    pendingItemUuids: itemUuids.filter((itemUuid) => !coveredItemUuids.includes(itemUuid)),
    conflicts,
    unresolved: conflicts.filter((conflict) => conflict.keepOptions.length > 0 && !conflict.kept).length,
    impossible: conflicts.filter((conflict) => conflict.keepOptions.length === 0).length,
    total: round2(orders.reduce((sum, order) => sum + order.total, 0)),
  };
}

export type ProposalPlanError = 'empty' | 'impossible' | 'unresolved';

/** Pode finalizar? Ao menos uma proposta com item, nenhum conflito sem saída e nenhum por escolher. */
export function validateProposalPlan(plan: ProposalPlan): ProposalPlanError | null {
  if (plan.impossible > 0) return 'impossible';
  if (plan.orders.length === 0) return 'empty';
  if (plan.unresolved > 0) return 'unresolved';
  return null;
}

/** Propostas demais para a força bruta: só as primeiras entram na sugestão. */
const SUGGESTION_LIMIT = 12;

export interface ProposalSuggestion {
  approved: string[];
  keep: ProposalKeep;
  covered: number;
  total: number;
}

/**
 * Sugestão do sistema: entre as combinações de propostas que podem ser aprovadas juntas, a que cobre MAIS itens
 * e, no empate, a de MENOR custo total (itens + frete − desconto); depois, a de menos Ordens. Em cada conflito o
 * item fica com quem cobra menos (entre quem pode ficar). `null` sem proposta com item.
 */
export function suggestLowestCost(itemUuids: string[], proposals: Proposal[]): ProposalSuggestion | null {
  const pool = proposals.filter((p) => p.items.some((row) => itemUuids.includes(row.itemUuid))).slice(0, SUGGESTION_LIMIT);
  let best: (ProposalSuggestion & { orders: number }) | null = null;
  for (let mask = 1; mask < 1 << pool.length; mask += 1) {
    const subset = pool.filter((_, index) => mask & (1 << index));
    const approved = subset.map((p) => p.uuid);
    const conflicts = proposalConflicts(itemUuids, subset, approved);
    if (conflicts.some((conflict) => conflict.keepOptions.length === 0)) continue;
    const keep: ProposalKeep = {};
    conflicts.forEach((conflict) => {
      const priceOf = (uuid: string) =>
        subset.find((p) => p.uuid === uuid)?.items.find((row) => row.itemUuid === conflict.itemUuid)?.unitPrice ?? Infinity;
      keep[conflict.itemUuid] = [...conflict.keepOptions].sort((a, b) => priceOf(a) - priceOf(b))[0];
    });
    const plan = buildProposalPlan(itemUuids, subset, approved, keep);
    const candidate = { approved, keep, covered: plan.coveredItemUuids.length, total: plan.total, orders: plan.orders.length };
    const better =
      !best ||
      candidate.covered > best.covered ||
      (candidate.covered === best.covered &&
        (candidate.total < best.total || (candidate.total === best.total && candidate.orders < best.orders)));
    if (better) best = candidate;
  }
  if (!best) return null;
  return { approved: best.approved, keep: best.keep, covered: best.covered, total: best.total };
}

export type ProposalOrdersError = 'duplicateItem' | 'partialNotAccepted' | 'notQuoted';

/**
 * Conferência do servidor: nenhum item em duas Ordens, cada item cotado pela proposta da Ordem e proposta que não
 * aceita fornecimento parcial com TODOS os itens que cotou.
 */
export function validateProposalOrders(
  proposals: Proposal[],
  orders: { proposalUuid: string; itemUuids: string[] }[]
): ProposalOrdersError | null {
  const seen = new Set<string>();
  for (const order of orders) {
    const proposal = proposals.find((p) => p.uuid === order.proposalUuid);
    if (!proposal) return 'notQuoted';
    for (const itemUuid of order.itemUuids) {
      if (!quotes(proposal, itemUuid)) return 'notQuoted';
      if (seen.has(itemUuid)) return 'duplicateItem';
      seen.add(itemUuid);
    }
    if (!proposal.acceptsPartial && proposal.items.some((row) => !order.itemUuids.includes(row.itemUuid))) {
      return 'partialNotAccepted';
    }
  }
  return null;
}

/**
 * Códigos das Ordens (premissa de 02/12/2026, `splitOrdersBySupplier`): a de MAIOR valor mantém o código do
 * pedido; as outras viram filhas "-2", "-3"…, do maior para o menor valor.
 */
export function numberProposalOrders<T extends { total: number }>(code: string, orders: T[]): { code: string; order: T }[] {
  const { main, children } = splitOrdersBySupplier(orders);
  if (!main) return [];
  return [{ code, order: main }, ...children.map(({ order, seq }) => ({ code: childCode(code, seq), order }))];
}

/** Número do filho da NOVA RODADA de cotação (premissa de 08/12/2026): o seguinte ao das Ordens filhas. */
export function nextRoundSeq(ordersCount: number): number {
  return Math.max(1, ordersCount) + 1;
}
