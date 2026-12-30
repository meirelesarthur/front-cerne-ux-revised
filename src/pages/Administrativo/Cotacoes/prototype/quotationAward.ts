// src/pages/Administrativo/Cotacoes/prototype/quotationAward.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO — "Finalizar e gerar ordens" da Cotação.
// ~~Onda 4 (01/12/2026): o comprador escolhia o fornecedor de CADA ITEM (sugestão:
// o menor preço do item) e nascia uma Ordem por fornecedor escolhido
// (`awardOptions`, `suggestAward`, `buildAwardOrders`, `validateAward`).~~
// Substituída em 08/12/2026 (decisão do dono): a unidade de aprovação é a
// PROPOSTA do fornecedor. As regras (cobertura, conflito e fornecimento parcial,
// sugestão de menor custo e divisão em Ordens) moram em
// `@/utils/quotationProposals.ts` (com teste); aqui fica só a ponte entre o mapa
// de cotações (`buildQuotationMap`) e as propostas que as regras leem.
// -----------------------------------------------------------------------------

import type { Proposal, ProposalOrder } from '@/utils/quotationProposals';

import type { QuotationMap } from '../../Solicitacao/prototype/quotationMap';

/** Uma Ordem a gerar: a proposta aprovada (pela resposta do fornecedor) e os itens com o preço cotado. */
export type AwardOrder = ProposalOrder;

/**
 * As propostas do mapa: só quem RESPONDEU, com os itens que cotou (preço por item). Quem respondeu só com o
 * total (sem preço por item) entra sem itens e não pode ser aprovado por aqui.
 */
export function proposalsFromMap(map: QuotationMap): Proposal[] {
  return map.suppliers
    .filter((supplier) => supplier.received)
    .map((supplier) => ({
      uuid: supplier.uuid,
      supplier: supplier.name,
      acceptsPartial: supplier.accepts_partial ?? false,
      freight: supplier.freight,
      discount: supplier.discount,
      items: map.items.flatMap((item, index) => {
        const price = supplier.prices[index];
        return price === null || price === undefined || item.quantity <= 0
          ? []
          : [{ itemUuid: item.uuid, quantity: item.quantity, unitPrice: price }];
      }),
    }));
}

/**
 * 29/12/2026 (front oficial): as condições de pagamento a escolher, por proposta marcada — só quem ofereceu MAIS DE
 * UMA (com uma só, vale ela, sem pergunta).
 */
export function paymentChoices(map: QuotationMap, proposalUuids: string[]): Record<string, string[]> {
  return Object.fromEntries(
    map.suppliers
      .filter((supplier) => proposalUuids.includes(supplier.uuid) && (supplier.payment_conditions ?? []).length > 1)
      .map((supplier) => [supplier.uuid, supplier.payment_conditions ?? []])
  );
}

/** As propostas marcadas que ainda esperam a escolha da condição (ou têm uma que o fornecedor não ofereceu). */
export function paymentsMissing(choices: Record<string, string[]>, chosen: Record<string, string>): string[] {
  return Object.keys(choices).filter((uuid) => !choices[uuid].includes(chosen[uuid] ?? ''));
}

/** Os itens do mapa, na ordem do pedido (o que as regras de cobertura percorrem). */
export function mapItemUuids(map: QuotationMap): string[] {
  return map.items.map((item) => item.uuid);
}
