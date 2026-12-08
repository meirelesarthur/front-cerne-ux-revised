// src/services/v2/Subscription/subscription-service.ts
// -----------------------------------------------------------------------------
// Service AUTENTICADO da assinatura do contratante (UT-000896,
// 109/CONTRATOS/ARQUITETURA-catalogo-assinatura.md §4.4/§4.5/§10.7, F3/F4 de
// FRONT-precificacao.md §4.1). Client padrão `api.V2` (Sanctum por cookie +
// `X-Farm-Id` pelo interceptor; o contratante é resolvido no servidor —
// NUNCA vai no payload).
//
// ÚNICO ponto do front que chama `GET /subscription` (a contratação, a Minha
// assinatura e o card de consumo do Meu perfil — `plan-usage-service.ts` —
// passam por aqui).
//
// Acesso vencido (`accessState = expired` no login, UT-000899): o titular entra sem
// fazendas e só alcança estas rotas; o header `X-Farm-Id` é OMITIDO
// (`skipFarmHeader`) para o servidor resolver o contratante pelo vínculo do titular.
//
//   GET  /subscription           → TenantSubscription (`subscription_view`)
//   GET  /subscription/requests  → SubscriptionRequest[] (`subscription_view`)
//   POST /subscription/requests  → 201 SubscriptionRequestCreated
//                                  (`subscription_manage`); erros de domínio:
//                                  409 `QUOTE_CHANGED` (cotação nova em `data.quote`),
//                                  422 `MODULE_NOT_AVAILABLE_IN_TIER` (`errors.modules`),
//                                  409 `SUBSCRIPTION_CONFLICT`, 404 `CATALOG_NOT_PUBLISHED`.
// -----------------------------------------------------------------------------

import { isAccessExpired } from '@/utils/access-state';

import api, { type RequestConfig } from '@/services/api';

import type {
  ApiEnvelope,
  SubscriptionRequest,
  SubscriptionRequestBody,
  SubscriptionRequestCreated,
  TenantSubscription,
} from '@/@types/v2/Subscription';

/** Config das rotas de assinatura: sem `X-Farm-Id` quando o acesso está vencido. */
export function subscriptionRequestConfig(): RequestConfig {
  return isAccessExpired() ? { skipFarmHeader: true } : {};
}

async function getMySubscription(): Promise<ApiEnvelope<TenantSubscription>> {
  const { data } = await api.V2.get<ApiEnvelope<TenantSubscription>>(
    '/subscription',
    undefined,
    subscriptionRequestConfig()
  );
  return data;
}

async function listMySubscriptionRequests(): Promise<ApiEnvelope<SubscriptionRequest[]>> {
  const { data } = await api.V2.get<ApiEnvelope<SubscriptionRequest[]>>(
    '/subscription/requests',
    undefined,
    subscriptionRequestConfig()
  );
  return data;
}

async function createSubscriptionRequest(
  body: SubscriptionRequestBody
): Promise<ApiEnvelope<SubscriptionRequestCreated>> {
  const { data } = await api.V2.post<ApiEnvelope<SubscriptionRequestCreated>>(
    '/subscription/requests',
    body,
    subscriptionRequestConfig()
  );
  return data;
}

export { createSubscriptionRequest, getMySubscription, listMySubscriptionRequests };
