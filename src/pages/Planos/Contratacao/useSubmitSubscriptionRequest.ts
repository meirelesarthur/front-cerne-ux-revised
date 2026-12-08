// src/pages/Planos/Contratacao/useSubmitSubscriptionRequest.ts
// -----------------------------------------------------------------------------
// Envio da solicitação de contratação (UT-000896, ARQUITETURA-catalogo-assinatura.md
// §4.5/§10.7; F3 de 109/CONTRATOS/FRONT-precificacao.md §5).
//
// `submitSubscriptionRequest` (wrapper da Lei 3) converte as respostas em um
// DESFECHO tipado — o componente nunca lê `error.response`:
//   201 → `created` (`outcome` = `trial_started` | `pending_review`, `reason`)
//   409 `QUOTE_CHANGED` → `quote_changed` com a cotação NOVA do servidor (`data.quote`)
//   422 `MODULE_NOT_AVAILABLE_IN_TIER` → `modules_unavailable` com as chaves
//   409 `SUBSCRIPTION_CONFLICT` → `conflict` (recarrega a assinatura e tenta de novo)
//   409 `SUBSCRIPTION_MANAGED_BY_STRIPE` → `managed_by_stripe` (assinatura paga pelo cartão: fale com o suporte)
//   422 `errors.catalogVersion` → `catalog_outdated` (recarrega o catálogo, F3-01)
// Demais erros (403, 422 de formato, 5xx, 404 de catálogo) seguem para o `onError`
// do `useRequest` (toast com a mensagem da API). Um ÚNICO toast por desfecho
// (`resolveSuccessToast`), sem duplicar com diálogo.
//
// `useQuoteCheck`: `POST /public/subscription/quote` antes de abrir a confirmação —
// confere o total do simulador com o do servidor (micro-efeito, sem toast).
// -----------------------------------------------------------------------------

import { useMutation } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { useRequest } from '@/hooks/useRequest';

import { subscriptionQueryKeys } from '@/constants/subscription/subscription-query-keys';

import { postPublicQuote } from '@/services/v2/Subscription/subscription-public-service';
import { createSubscriptionRequest } from '@/services/v2/Subscription/subscription-service';

import type { Response } from '@/@types/response-api';
import type {
  ApiQuote,
  QuoteRequestBody,
  SubscriptionRequestBody,
  SubscriptionRequestCreated,
} from '@/@types/v2/Subscription';

import {
  apiChangedQuote,
  apiErrorCode,
  apiErrorModules,
  httpStatusOf,
  isCatalogVersionOutdated,
  SUBSCRIPTION_ERROR,
} from './subscription-errors';
import { fill } from './text';

export type SubmitOutcome =
  | { kind: 'created'; request: SubscriptionRequestCreated }
  | { kind: 'quote_changed'; quote: ApiQuote; previousTotal: number }
  | { kind: 'modules_unavailable'; modules: string[] }
  | { kind: 'conflict' }
  | { kind: 'managed_by_stripe' }
  | { kind: 'catalog_outdated' };

/** Wrapper do envio: resposta da API → desfecho tipado (erros não mapeados são relançados). */
export async function submitSubscriptionRequest(
  body: SubscriptionRequestBody
): Promise<SubmitOutcome> {
  try {
    const envelope = await createSubscriptionRequest(body);
    return { kind: 'created', request: envelope.data };
  } catch (error) {
    const status = httpStatusOf(error);
    const code = apiErrorCode(error);
    if (status === 409 && code === SUBSCRIPTION_ERROR.quoteChanged) {
      const quote = apiChangedQuote(error);
      if (quote) return { kind: 'quote_changed', quote, previousTotal: body.expectedTotalMonth };
    }
    if (status === 422 && code === SUBSCRIPTION_ERROR.moduleNotAvailable) {
      return { kind: 'modules_unavailable', modules: apiErrorModules(error) };
    }
    if (status === 409 && code === SUBSCRIPTION_ERROR.subscriptionConflict) {
      return { kind: 'conflict' };
    }
    if (status === 409 && code === SUBSCRIPTION_ERROR.managedByStripe) {
      return { kind: 'managed_by_stripe' };
    }
    // F3-01: versão do catálogo enviada não é mais a publicada → recarregar e revisar.
    if (isCatalogVersionOutdated(error)) {
      return { kind: 'catalog_outdated' };
    }
    throw error;
  }
}

// UT-000954 (FE954-1, D-PP-04): teste ativado (`trial_started`) recalcula o perfil de acesso
// no servidor; recarrega as permissões da sessão (`GET /auth/me`) UMA vez, antes de a tela
// navegar, para o menu já refletir o plano sem novo login. `pending_review` não muda perfil.
export function shouldRefreshProfile(outcome: SubmitOutcome): boolean {
  return outcome.kind === 'created' && outcome.request.outcome === 'trial_started';
}

interface UseSubmitSubscriptionRequestProps {
  /** Nome dos módulos para a mensagem do 422 (chave → nome do catálogo). */
  moduleName: (key: string) => string;
  onOutcome: (outcome: SubmitOutcome) => void;
}

export function useSubmitSubscriptionRequest({
  moduleName,
  onOutcome,
}: UseSubmitSubscriptionRequestProps) {
  const { languageGB } = useLanguage();
  const { refreshProfile } = useAuth();
  const text = languageGB.subscription;

  async function trySubmitSubscriptionRequest(
    body: SubscriptionRequestBody
  ): Promise<Response<SubmitOutcome>> {
    const outcome = await submitSubscriptionRequest(body);
    if (shouldRefreshProfile(outcome)) await refreshProfile();
    return { data: outcome, notifications: [], success: true, statusCode: 201 };
  }

  return useRequest<SubmitOutcome>({
    asyncFunction: trySubmitSubscriptionRequest,
    typesRequest: 'create',
    entityName: text.api.requestEntity,
    // Desfechos podem mudar a assinatura (teste ativado) e a lista de solicitações.
    queryKey: subscriptionQueryKeys.mine,
    queryKey2: subscriptionQueryKeys.requests,
    resolveSuccessToast: (outcome) => {
      if (!outcome) return undefined;
      switch (outcome.kind) {
        case 'created':
          return outcome.request.outcome === 'trial_started'
            ? { type: 'success', description: text.result.trialStartedTitle }
            : { type: 'info', description: text.result.pendingTitle };
        case 'quote_changed':
          return { type: 'warning', description: text.api.quoteChangedTitle };
        case 'modules_unavailable':
          return {
            type: 'warning',
            description: fill(text.api.moduleNotAvailable, {
              modules: outcome.modules.map(moduleName).join(', '),
            }),
          };
        case 'conflict':
          return { type: 'warning', description: text.api.subscriptionConflict };
        case 'managed_by_stripe':
          return { type: 'warning', description: text.api.managedByStripe };
        case 'catalog_outdated':
          return { type: 'warning', description: text.api.catalogUpdated };
        default:
          return undefined;
      }
    },
    actionSuccess: onOutcome,
  });
}

/** Confere a cotação no servidor (sem toast; a tela decide o que mostrar). */
export function useQuoteCheck() {
  return useMutation({
    mutationFn: async (body: QuoteRequestBody) => (await postPublicQuote(body)).data,
  });
}
