// src/constants/RequestPurchases/purchase-operation.ts
// -----------------------------------------------------------------------------
// Regras PURAS da Operação no item da Solicitação (29/12/2026, novidade do front
// oficial). O formato do item vem do "Produto ou serviço" do Tipo da Operação:
//   produto e ambos → layout de produto (descrição curta, máx. 60);
//   servico         → layout de serviço (quantidade nasce 1).
// Produto é obrigatório ao SALVAR só em Operação de produto; para COTAR, também
// em "ambos" (a Cotação exige produto em todos os itens).
// -----------------------------------------------------------------------------

import type { RequestOperationItemKind } from '@/@types/v2/RequestPurchases';

export type PurchaseItemLayout = 'produto' | 'servico';

/** Formato do item; sem Operação escolhida, `null` (ainda não há o que preencher). */
export function resolveItemLayout(
  itemKind: RequestOperationItemKind | null | undefined
): PurchaseItemLayout | null {
  if (!itemKind) return null;
  return itemKind === 'servico' ? 'servico' : 'produto';
}

/** Operações de produto e "ambos": a Cotação exige produto em todos os itens. */
export function requiresProductToQuote(itemKind: RequestOperationItemKind | null | undefined): boolean {
  return itemKind === 'produto' || itemKind === 'ambos';
}
