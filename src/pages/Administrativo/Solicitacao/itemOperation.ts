// src/pages/Administrativo/Solicitacao/itemOperation.ts
// -----------------------------------------------------------------------------
// Operação por item na Solicitação (29/12/2026, front oficial). Regras PURAS:
//   - no formulário, `operation = null` na linha quer dizer "a mesma da solicitação";
//   - o formato da linha (produto ou serviço) segue a Operação EFETIVA: a do item ou, sem ela, a do topo;
//   - a API devolve `items[].operation` nula ou, em pedidos já gravados, igual à do topo: as duas viram `null`;
//   - para cotar, todo item cuja Operação efetiva é de produto (ou "ambos") precisa do produto.
// -----------------------------------------------------------------------------

import { requiresProductToQuote } from '@/constants/RequestPurchases/purchase-operation';

import type {
  RequestItemRow,
  RequestOperationItemKind,
  RequestOperationOption,
  RequestOperationRef,
} from '@/@types/v2/RequestPurchases';

type ItemWithOperation = Pick<RequestItemRow, 'operation'>;
type ItemWithProduct = ItemWithOperation & { product?: { uuid: string } | null };

/** Operação da API → opção do seletor. */
export function operationOption(operation: RequestOperationRef | null | undefined): RequestOperationOption | null {
  if (!operation) return null;
  return { label: operation.name, value: operation.uuid, item_kind: operation.item_kind ?? null };
}

/** Operação própria do item; igual à do topo (ou ausente) devolve `null`. */
export function ownOperation(
  item: ItemWithOperation,
  requestOperationUuid: string | null | undefined
): RequestOperationRef | null {
  if (!item.operation || item.operation.uuid === requestOperationUuid) return null;
  return item.operation;
}

/** Formato efetivo de uma linha do formulário. */
export function rowItemKind(
  requestKind: RequestOperationItemKind | null | undefined,
  row: { operation?: RequestOperationOption | null } | null | undefined
): RequestOperationItemKind | null {
  return row?.operation?.item_kind ?? requestKind ?? null;
}

/** Formato efetivo de um item gravado (resposta da API). */
export function savedItemKind(
  requestKind: RequestOperationItemKind | null | undefined,
  item: ItemWithOperation
): RequestOperationItemKind | null {
  return item.operation?.item_kind ?? requestKind ?? null;
}

/** Algum item gravado que a Cotação recusa por falta de produto ("Aceitar e cotar" fica barrado). */
export function hasItemWithoutProductToQuote(
  requestKind: RequestOperationItemKind | null | undefined,
  items: ReadonlyArray<ItemWithProduct> | null | undefined
): boolean {
  return (items ?? []).some(
    (item) => requiresProductToQuote(savedItemKind(requestKind, item)) && !item.product?.uuid
  );
}
