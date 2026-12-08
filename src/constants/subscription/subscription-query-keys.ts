// src/constants/subscription/subscription-query-keys.ts
// Query keys do catálogo comercial e da assinatura (F3 de 109/CONTRATOS/FRONT-precificacao.md
// §4.1). Arquivo próprio (não o `query-key.ts` compartilhado) para não colidir com outras
// frentes que editam a mesma árvore. Estáveis e sem idioma: o conteúdo do catálogo é só PT.
// A cotação NÃO é query (o simulador calcula localmente; o servidor só confere no envio).

export const subscriptionQueryKeys = {
  catalog: 'subscription-catalog',
  mine: 'subscription-mine',
  requests: 'subscription-requests',
  adminList: 'subscription-admin-list',
  adminDetail: 'subscription-admin-detail',
  /** Tela de catálogo comercial da plataforma (B6): lista e detalhe por `uuid`. */
  catalogAdminList: 'subscription-catalog-admin-list',
  catalogAdminDetail: 'subscription-catalog-admin-detail',
  /** Fase B: troca de plano (`GET /subscription/changes/{uuid}`). */
  change: 'subscription-change',
  /** Painel de plataforma (AT-1): assinaturas dos contratantes e trocas de plano, lista e detalhe. */
  platformSubscriptions: 'subscription-platform-subscriptions',
  platformSubscriptionDetail: 'subscription-platform-subscription-detail',
  platformChanges: 'subscription-platform-changes',
  platformChangeDetail: 'subscription-platform-change-detail',
} as const;
