// src/pages/Administrativo/Solicitacao/prototype/requestItemKind.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 2) — a Solicitação só
// diz se é PRODUTO ou SERVIÇO; a Operação entra na Cotação e na Ordem. Substitui
// as 4 categorias de 25/11 (`purchaseOrderCategories.ts`, removido).
//
// A API ainda pede um dos 11 tipos antigos. Por baixo, a escolha vira um tipo
// legado (Produto → P, Serviço → S), para não quebrar a API nem o fluxo; o
// atalho `?tipo=` aceita os tipos legados de produto ou serviço (ver
// `initialRequestType.ts` e `prototypeInitialRequestType`). Na leitura, cada
// tipo legado cai em produto ou serviço.
// Decisão do dono (02/12/2026): Reembolso (R), Adiantamento (A) e Despesa fixa (B)
// saem DE VEZ da Solicitação — não só da criação: `?tipo=R|A|B` é ignorado, não há
// leitura própria (a coluna Tipo fica vazia) e nenhuma Solicitação de demonstração
// usa esses tipos. ~~R, A e B aparecem com o próprio nome, só leitura~~.
// Decisão do dono (02/12/2026, objeto único): ~~o campo "Produto ou serviço"~~ — o "tipo" da
// Solicitação e da Cotação passa a ser a OPERAÇÃO; o tipo legado sai do Tipo de operação dela
// (`legacyTypeOfOperationKind`). A leitura de produto/serviço dos tipos legados continua (dados antigos).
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

// ~~`itemKindTypeOptions` (filtro de Tipo com só Produto/Serviço, Onda 4)~~ — decisão do dono de
// 02/12/2026: listas e filtros mostram e filtram pela OPERAÇÃO (`usePrototypeOperationFilter`).

/**
 * Decisão do dono (02/12/2026): o "tipo" da Solicitação e da Cotação é a OPERAÇÃO. Por baixo, para a API
 * atual, grava o tipo legado derivado do "Produto ou serviço" do Tipo de operação: produto → P,
 * serviço → S e "ambos" → P (premissa). Sem Tipo de operação, `null`.
 */
export function legacyTypeOfOperationKind(
  kind: 'produto' | 'servico' | 'ambos' | null | undefined
): RequestPurchaseType | null {
  if (kind === 'servico') return LEGACY_TYPE_OF_KIND.servico;
  if (kind === 'produto' || kind === 'ambos') return LEGACY_TYPE_OF_KIND.produto;
  return null;
}

/**
 * Atalho legado `?tipo=` com a Operação (02/12/2026): o tipo do atalho restringe as Operações do seletor
 * às de mesmo "produto ou serviço" (`ambos` entra nas de produto, como grava P). Sem atalho, todas.
 */
export function operationMatchesType(
  kind: 'produto' | 'servico' | 'ambos' | null | undefined,
  type: string | null | undefined
): boolean {
  const wanted = itemKindOfType(type);
  if (!wanted) return true;
  return legacyTypeOfOperationKind(kind) === LEGACY_TYPE_OF_KIND[wanted];
}

/** Produto ou serviço de um tipo legado; `null` para vazio, desconhecido ou R, A e B. */
export function itemKindOfType(type: string | null | undefined): RequestItemKind | null {
  if (!type) return null;
  if (PRODUCT_TYPES.includes(type)) return 'produto';
  if (SERVICE_TYPES.includes(type)) return 'servico';
  return null;
}

/**
 * Tipo pré-escolhido pelo atalho `?tipo=` com o protótipo ligado (decisão do dono de 02/12/2026): só os
 * tipos legados de produto ou serviço; Reembolso, Adiantamento e Despesa fixa são ignorados (o
 * formulário nasce vazio, como com um valor fora do enum).
 */
export function prototypeInitialRequestType<T extends string>(type: T | null): T | null {
  return itemKindOfType(type) ? type : null;
}

/**
 * Texto da coluna/campo Tipo (fonte única, Onda 5 — sobra da Onda 4): com o protótipo ligado, "Produto"
 * ou "Serviço" — desde 02/12/2026 (Reembolso, Adiantamento e Despesa fixa fora de vez), o tipo que não é
 * nenhum dos dois fica vazio (~~mostrava o rótulo da API~~); sem o protótipo, o rótulo da API.
 */
export function requestTypeLabel(
  type: string | null | undefined,
  apiLabel: string | null | undefined,
  names: Record<RequestItemKind, string>,
  prototype: boolean
): string {
  if (!prototype) return apiLabel ?? '';
  const kind = itemKindOfType(type);
  return kind ? names[kind] : '';
}
