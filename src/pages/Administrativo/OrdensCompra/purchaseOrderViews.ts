// src/pages/Administrativo/OrdensCompra/purchaseOrderViews.ts
// Visões da tela única "Ordens de compra" (decisão do dono, 24/11/2026: todas as
// telas de solicitação convergem numa só). Cada visão é uma das listas atuais,
// com o mesmo endpoint, a mesma permissão e as mesmas ações ("Para eu aprovar" tem
// lista própria desde 29/12/2026: `ParaAprovar/PendingMyApprovalList.tsx`).
// Mapa de impacto: docs/ux/funcionalidades/ordem-de-compra-unica-e-tipos-de-servico.md §3.

import { requestPurchaseStatus } from '@/constants/RequestPurchases/request-purchase-status';

export type PurchaseOrderViewKey =
  | 'todas'
  | 'minhas'
  | 'responsabilidade'
  | 'aprovar'
  | 'cotacao'
  | 'rejeitadas'
  | 'canceladas';

export interface PurchaseOrderView {
  key: PurchaseOrderViewKey;
  /**
   * Permissão de leitura da lista de origem (a mesma da rota antiga). Sem permissão = aparece para todos:
   * 29/12/2026 (front oficial), "Para eu aprovar" é função, não perfil — só lista o que está na vez da pessoa.
   */
  permission?: string;
  /** Rota antiga da mesma lista, mantida para links do sino e do app. */
  legacyPath: string;
  /** Filtro que a visão impõe à lista de origem (ex.: situação, escopo). */
  fixedFilter?: { status?: number; scope?: 'tenant' | 'mine' };
}

/**
 * Ordem das visões: "Todas" (padrão, decisão do dono 25/11) e depois o caminho
 * do pedido (pedir → aprovar → cotar → encerrar). ~~"Em compra" e "Recebimento"~~:
 * 29/12/2026 (front oficial), são da Ordem de compra; as rotas antigas levam para lá.
 */
export const PURCHASE_ORDER_VIEWS: readonly PurchaseOrderView[] = [
  // Todos os pedidos do contratante, em qualquer etapa.
  {
    key: 'todas',
    permission: 'request-purchases_view',
    legacyPath: '/administrativo/solicitacao',
    fixedFilter: { scope: 'tenant' },
  },
  {
    key: 'minhas',
    permission: 'request-purchases_view',
    legacyPath: '/administrativo/solicitacao',
    fixedFilter: { scope: 'mine' },
  },
  { key: 'responsabilidade', permission: 'request-purchases_view', legacyPath: '/administrativo/meus-processos' },
  { key: 'aprovar', legacyPath: '/administrativo/autorizacao' },
  { key: 'cotacao', permission: 'request-quotation_view', legacyPath: '/administrativo/cotacoes' },
  // A lista de rejeitados traz as duas situações; a visão fixa uma (25/11).
  {
    key: 'rejeitadas',
    permission: 'rejected-requests_view',
    legacyPath: '/administrativo/rejeitados',
    fixedFilter: { status: requestPurchaseStatus.pedidoNaoAprovado },
  },
  {
    key: 'canceladas',
    permission: 'rejected-requests_view',
    legacyPath: '/administrativo/rejeitados',
    fixedFilter: { status: requestPurchaseStatus.pedidoCancelado },
  },
];

/** Visões antigas que ainda podem chegar pela URL (favoritos, sino). */
const VIEW_ALIASES: Record<string, PurchaseOrderViewKey> = { encerradas: 'rejeitadas' };

/**
 * Permissões das visões com perfil (basta uma): decidem o item de menu. A tela em si abre para qualquer pessoa
 * logada, porque "Para eu aprovar" não exige perfil.
 */
export const PURCHASE_ORDER_PERMISSIONS: string[] = Array.from(
  new Set(PURCHASE_ORDER_VIEWS.flatMap((view) => (view.permission ? [view.permission] : [])))
);

/**
 * Tela própria das Cotações (protótipo, Onda 4, 01/12/2026): abre com as permissões de cotação ou de
 * compra que já existem (sem permissão nova).
 */
export const QUOTATION_ENTITY_PERMISSIONS: string[] = ['request-quotation_view', 'request-buy_view'];

export const PURCHASE_ORDERS_PATH = '/administrativo/ordens-de-compra';

/** Parâmetro da URL que guarda a visão aberta (`?visao=aprovar`). */
export const VIEW_PARAM = 'visao';

export function visiblePurchaseOrderViews(can: (permission: string) => boolean): PurchaseOrderView[] {
  return PURCHASE_ORDER_VIEWS.filter((view) => !view.permission || can(view.permission));
}

/**
 * Visão a abrir: a da URL, se a pessoa pode vê-la; senão a primeira permitida.
 * `undefined` só quando nenhuma é permitida (a rota já barra esse caso).
 */
export function resolvePurchaseOrderView(
  requested: string | null | undefined,
  visible: PurchaseOrderView[]
): PurchaseOrderViewKey | undefined {
  const key = (requested && VIEW_ALIASES[requested]) || requested;
  const match = visible.find((view) => view.key === key);
  return (match ?? visible[0])?.key;
}

export function purchaseOrderViewPath(key: PurchaseOrderViewKey): string {
  return `${PURCHASE_ORDERS_PATH}?${VIEW_PARAM}=${key}`;
}
