// src/hooks/useMySubscription.ts
// -----------------------------------------------------------------------------
// Query ÚNICA de `GET /api/v1/subscription` (F4 de 109/CONTRATOS/FRONT-precificacao.md):
// mesma chave (`subscriptionQueryKeys.mine`) e mesma função para a Minha assinatura,
// a contratação e o card de consumo do Meu perfil (UT-000889). O TanStack Query
// compartilha o cache: uma tela aberta não dispara um segundo GET para o mesmo dado.
// Quem só precisa de uma parte usa `select` (ex.: `usage`), nunca outra chamada.
//
// Só consulta com `subscription_view` (`enabled`); sem ela a API devolveria 403.
// -----------------------------------------------------------------------------

import { useQuery } from '@tanstack/react-query';

import { subscriptionQueryKeys } from '@/constants/subscription/subscription-query-keys';

import {
  getMySubscription,
  listMySubscriptionRequests,
} from '@/services/v2/Subscription/subscription-service';

import type { SubscriptionRequest, TenantSubscription } from '@/@types/v2/Subscription';

export const MY_SUBSCRIPTION_STALE_TIME = 30_000;

/** Busca a assinatura atual (desempacota o envelope `ApiResponse`). */
export async function fetchMySubscription(): Promise<TenantSubscription> {
  return (await getMySubscription()).data;
}

/** Busca as solicitações do contratante. */
export async function fetchMySubscriptionRequests(): Promise<SubscriptionRequest[]> {
  return (await listMySubscriptionRequests()).data ?? [];
}

/**
 * Assinatura atual. `select` deriva uma parte sem nova chamada (mesma chave e
 * mesma função de busca em todo o app).
 */
export function useMySubscription<TSelected = TenantSubscription>(
  enabled: boolean,
  select?: (subscription: TenantSubscription) => TSelected
) {
  return useQuery<TenantSubscription, Error, TSelected>({
    queryKey: [subscriptionQueryKeys.mine],
    queryFn: fetchMySubscription,
    select,
    enabled,
    staleTime: MY_SUBSCRIPTION_STALE_TIME,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** Solicitações do contratante (`GET /subscription/requests`). */
export function useMySubscriptionRequests(enabled: boolean) {
  return useQuery<SubscriptionRequest[]>({
    queryKey: [subscriptionQueryKeys.requests],
    queryFn: fetchMySubscriptionRequests,
    enabled,
    staleTime: MY_SUBSCRIPTION_STALE_TIME,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
