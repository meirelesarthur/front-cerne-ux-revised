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

/**
 * Opções do filtro de Tipo das listas com o protótipo ligado (Onda 4, sobra da Onda 2): só Produto e
 * Serviço, com o tipo legado por baixo (P e S); a demonstração acha também os tipos antigos de cada grupo.
 */
export function itemKindTypeOptions(names: Record<RequestItemKind, string>): { label: string; value: RequestPurchaseType }[] {
  return REQUEST_ITEM_KINDS.map((kind) => ({ label: names[kind], value: LEGACY_TYPE_OF_KIND[kind] }));
}

/** Produto ou serviço de um tipo legado; `null` para vazio, desconhecido ou R, A e B. */
export function itemKindOfType(type: string | null | undefined): RequestItemKind | null {
  if (!type) return null;
  if (PRODUCT_TYPES.includes(type)) return 'produto';
  if (SERVICE_TYPES.includes(type)) return 'servico';
  return null;
}

/**
 * Texto da coluna/campo Tipo (fonte única, Onda 5 — sobra da Onda 4): com o protótipo ligado, "Produto"
 * ou "Serviço"; o tipo que não é nenhum dos dois (R, A, B) e o protótipo desligado mostram o rótulo da API.
 */
export function requestTypeLabel(
  type: string | null | undefined,
  apiLabel: string | null | undefined,
  names: Record<RequestItemKind, string>,
  prototype: boolean
): string {
  const kind = prototype ? itemKindOfType(type) : null;
  return kind ? names[kind] : apiLabel ?? '';
}
