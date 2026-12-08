// src/pages/Planos/Contratacao/useSubscriptionCatalog.ts
// -----------------------------------------------------------------------------
// Leituras da contratação (F3 de 109/CONTRATOS/FRONT-precificacao.md §4.1/§4.2):
//
// - `useSubscriptionCatalog()`: catálogo PÚBLICO publicado. 404
//   `CATALOG_NOT_PUBLISHED` → seed local de referência com `source: 'fallback'`
//   (D-FE-03: aviso "valores de referência" e envio desligado). Qualquer outro
//   erro (rede, 5xx, catálogo incompatível) é ERRO na tela — sem seed silencioso.
//   `staleTime` longo; o idioma não entra na key (conteúdo só em PT).
// - `useCurrentSubscription(enabled)`: `GET /subscription` (só com
//   `subscription_view`) pela query única `useMySubscription` — alimenta
//   "Plano atual" e a diferença.
// -----------------------------------------------------------------------------

import { useQuery } from '@tanstack/react-query';

import { useMySubscription } from '@/hooks/useMySubscription';

import { subscriptionQueryKeys } from '@/constants/subscription/subscription-query-keys';

import { getPublicCatalog } from '@/services/v2/Subscription/subscription-public-service';

import {
  seedQuantityCatalogState,
  toAnyCatalogState,
  type AnyCatalogState,
} from './catalog-adapter';
import { isCatalogNotPublished } from './subscription-errors';

const CATALOG_STALE_TIME = 30 * 60 * 1000;

/**
 * Busca o catálogo publicado (modelo por quantidade, `pricingModel: "quantity"`); 404
 * `CATALOG_NOT_PUBLISHED` cai no seed local por quantidade (D-FE-03; contrato §6: o seed é a v2).
 */
export async function fetchCatalogState(): Promise<AnyCatalogState> {
  try {
    const envelope = await getPublicCatalog();
    return toAnyCatalogState(envelope.data);
  } catch (error) {
    if (isCatalogNotPublished(error)) return seedQuantityCatalogState();
    throw error;
  }
}

export function useSubscriptionCatalog() {
  return useQuery({
    queryKey: [subscriptionQueryKeys.catalog],
    queryFn: fetchCatalogState,
    staleTime: CATALOG_STALE_TIME,
    refetchOnWindowFocus: false,
    // Sem retry automático: o erro mostra "Tentar de novo" (estado honesto e imediato).
    retry: false,
  });
}

/** Assinatura atual — a query ÚNICA de `GET /subscription` (`@/hooks/useMySubscription`). */
export function useCurrentSubscription(enabled: boolean) {
  return useMySubscription(enabled);
}
