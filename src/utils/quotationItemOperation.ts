// src/utils/quotationItemOperation.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, front oficial) — "Corrigir operação do item" da Cotação aberta. Regras puras, com teste; a
// tela e os dados de demonstração usam as mesmas.
//   - Depois que um fornecedor informou o preço do item, a operação não troca de produto para serviço (nem o
//     contrário), nem entre uma que gera financeiro e uma que não gera (bonificação).
//   - Quando a troca deixa TODOS os itens com a mesma operação, a operação da cotação passa a ser ela (e a alçada
//     pode mudar).
// -----------------------------------------------------------------------------

export interface ItemOperationTraits {
  item_kind?: 'produto' | 'servico' | 'ambos' | null;
  /** Ausente = gera financeiro. */
  generates_financial?: boolean;
}

export type ItemOperationLock = 'priced' | 'bonus';

/** O que impede a troca da operação do item já cotado; `null` = pode trocar. */
export function itemOperationLock(
  priced: boolean,
  current: ItemOperationTraits,
  next: ItemOperationTraits
): ItemOperationLock | null {
  if (!priced) return null;
  const from = current.item_kind ?? null;
  const to = next.item_kind ?? null;
  // "Ambos" serve aos dois lados: só trava a troca direta entre produto e serviço.
  if (from && to && from !== to && from !== 'ambos' && to !== 'ambos') return 'priced';
  if ((current.generates_financial ?? true) !== (next.generates_financial ?? true)) return 'bonus';
  return null;
}

/**
 * A operação que passa a valer no topo depois da troca, quando todos os itens ficam com a mesma e ela é diferente
 * da atual; `null` = o topo não muda. `null` no item = a mesma do topo.
 */
export function topOperationAfter(
  topUuid: string | null,
  itemOperationUuids: (string | null | undefined)[]
): string | null {
  const effective = new Set(itemOperationUuids.map((uuid) => uuid ?? topUuid));
  if (effective.size !== 1) return null;
  const [only] = [...effective];
  return only && only !== topUuid ? only : null;
}
