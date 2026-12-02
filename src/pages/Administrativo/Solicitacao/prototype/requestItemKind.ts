// src/pages/Administrativo/Solicitacao/prototype/requestItemKind.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 2) — a Solicitação só
// diz se é PRODUTO ou SERVIÇO; a Operação entra na Cotação e na Ordem. Substitui
// as 4 categorias de 25/11 (`purchaseOrderCategories.ts`, removido).
//
// A API ainda pede um dos 11 tipos antigos. Por baixo, a escolha vira um tipo
// legado (Produto → P, Serviço → S), para não quebrar a API nem o fluxo; o
// atalho `?tipo=` continua aceitando qualquer tipo legado (ver
// `initialRequestType.ts`). Na leitura, cada tipo legado cai em produto ou
// serviço; Reembolso, Adiantamento e Despesa fixa não são nenhum dos dois.
// Regra pura, testada.
// -----------------------------------------------------------------------------

import {
  requestPurchaseType,
  type RequestPurchaseType,
} from '@/constants/RequestPurchases/request-purchase-type';

export type RequestItemKind = 'produto' | 'servico';

export const REQUEST_ITEM_KINDS: RequestItemKind[] = ['produto', 'servico'];

/** Tipo legado gravado quando a pessoa escolhe produto ou serviço. */
export const LEGACY_TYPE_OF_KIND: Record<RequestItemKind, RequestPurchaseType> = {
  produto: requestPurchaseType.produto,
  servico: requestPurchaseType.servico,
};

const PRODUCT_TYPES: string[] = [
  requestPurchaseType.produto,
  requestPurchaseType.emergencial,
  requestPurchaseType.compraEfetuada,
];

const SERVICE_TYPES: string[] = [
  requestPurchaseType.servico,
  requestPurchaseType.diaria,
  requestPurchaseType.empreitada,
  requestPurchaseType.frete,
  requestPurchaseType.manutencao,
];

/** Produto ou serviço de um tipo legado; `null` para vazio, desconhecido ou R, A e B. */
export function itemKindOfType(type: string | null | undefined): RequestItemKind | null {
  if (!type) return null;
  if (PRODUCT_TYPES.includes(type)) return 'produto';
  if (SERVICE_TYPES.includes(type)) return 'servico';
  return null;
}
