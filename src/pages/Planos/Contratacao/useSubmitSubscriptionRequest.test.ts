// src/pages/Planos/Contratacao/useSubmitSubscriptionRequest.test.ts
// F3 de 109/CONTRATOS/FRONT-precificacao.md §5 — desfechos do envio da solicitação.
// Só a FRONTEIRA HTTP é simulada (`subscription-service`); o mapeamento de erros e o
// adaptador são os reais.

import {
  AxiosError,
  AxiosHeaders,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { SubscriptionRequestBody, SubscriptionRequestCreated } from '@/@types/v2/Subscription';

const createMock = vi.hoisted(() => vi.fn());

vi.mock('@/services/v2/Subscription/subscription-service', () => ({
  createSubscriptionRequest: (...args: unknown[]) => createMock(...args),
  getMySubscription: vi.fn(),
  listMySubscriptionRequests: vi.fn(),
}));

import { simulateQuantityQuote, toQuoteBody } from './catalog-adapter';
import { submitSubscriptionRequest } from './useSubmitSubscriptionRequest';

function apiError(status: number, data: unknown) {
  // Mesmo formato dos helpers que já passam no repo (`useRequest.businessError.test.tsx`):
  // config com `headers`, resposta completa e o config repassado ao AxiosError.
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
  const response: AxiosResponse = { status, statusText: '', headers: {}, config, data };
  return new AxiosError('erro', 'ERR_BAD_REQUEST', config, undefined, response);
}

const body: SubscriptionRequestBody = {
  ...toQuoteBody(
    { plan: 'Pro', users: 5, modules: new Set(), unit: 'cab', size: 1200, consult: 'none' },
    'monthly',
    '2026-10-28-ref'
  ),
  expectedTotalMonth: 349,
};

function created(patch: Partial<SubscriptionRequestCreated>): SubscriptionRequestCreated {
  return {
    uuid: 'req-uuid',
    kind: 'new',
    status: 'approved',
    autoApproved: true,
    catalogVersion: '2026-10-28-ref',
    selection: {},
    quote: simulateQuantityQuote(body),
    totalMonth: 349,
    chargePerCycle: 349,
    contactName: null,
    contactPhone: null,
    message: null,
    createdAt: null,
    outcome: 'trial_started',
    reason: null,
    trialSubscription: null,
    ...patch,
  };
}

beforeEach(() => createMock.mockReset());

describe('submitSubscriptionRequest — desfechos', () => {
  it('201 trial_started: teste de 14 dias ativado', async () => {
    createMock.mockResolvedValue({ success: true, data: created({}) });
    const outcome = await submitSubscriptionRequest(body);
    expect(createMock).toHaveBeenCalledWith(body);
    expect(outcome.kind).toBe('created');
    if (outcome.kind === 'created') expect(outcome.request.outcome).toBe('trial_started');
  });

  it('201 pending_review com TRIAL_ALREADY_USED: enviado ao comercial', async () => {
    createMock.mockResolvedValue({
      success: true,
      data: created({
        status: 'pending',
        autoApproved: false,
        outcome: 'pending_review',
        reason: 'TRIAL_ALREADY_USED',
      }),
    });
    const outcome = await submitSubscriptionRequest(body);
    expect(outcome.kind).toBe('created');
    if (outcome.kind === 'created') {
      expect(outcome.request.outcome).toBe('pending_review');
      expect(outcome.request.reason).toBe('TRIAL_ALREADY_USED');
    }
  });

  it('409 SUBSCRIPTION_MANAGED_BY_STRIPE: desfecho próprio (assinatura paga pelo cartão)', async () => {
    createMock.mockRejectedValueOnce(
      apiError(409, {
        success: false,
        data: null,
        message: 'Sua assinatura é cobrada pelo cartão. Para mudar o plano, fale com o suporte.',
        errors: { code: ['SUBSCRIPTION_MANAGED_BY_STRIPE'] },
      })
    );
    const outcome = await submitSubscriptionRequest(body);
    expect(outcome).toEqual({ kind: 'managed_by_stripe' });
  });

  it('409 QUOTE_CHANGED: devolve a cotação nova do servidor e o total enviado', async () => {
    const serverQuote = { ...simulateQuantityQuote(body), totalMonth: 399, softwareMonth: 399 };
    createMock.mockRejectedValueOnce(
      apiError(409, {
        success: false,
        data: { quote: serverQuote },
        errors: { code: ['QUOTE_CHANGED'] },
      })
    );
    const outcome = await submitSubscriptionRequest(body);
    expect(outcome).toEqual({ kind: 'quote_changed', quote: serverQuote, previousTotal: 349 });
  });

  it('422 MODULE_NOT_AVAILABLE_IN_TIER: devolve as chaves recusadas', async () => {
    createMock.mockRejectedValueOnce(
      apiError(422, {
        success: false,
        data: null,
        errors: { code: ['MODULE_NOT_AVAILABLE_IN_TIER'], modules: ['dre'] },
      })
    );
    expect(await submitSubscriptionRequest(body)).toEqual({
      kind: 'modules_unavailable',
      modules: ['dre'],
    });
  });

  it('409 SUBSCRIPTION_CONFLICT: conflito para recarregar e tentar de novo', async () => {
    createMock.mockRejectedValueOnce(
      apiError(409, { success: false, data: null, errors: { code: ['SUBSCRIPTION_CONFLICT'] } })
    );
    expect(await submitSubscriptionRequest(body)).toEqual({ kind: 'conflict' });
  });

  it('422 errors.catalogVersion: catálogo desatualizado (F3-01)', async () => {
    createMock.mockRejectedValueOnce(
      apiError(422, {
        success: false,
        errors: { catalogVersion: ['A versão do catálogo informada não é a publicada.'] },
      })
    );
    expect(await submitSubscriptionRequest(body)).toEqual({ kind: 'catalog_outdated' });
  });

  it('erros não mapeados seguem para o useRequest (403, 422 de formato, 409 sem cotação)', async () => {
    const forbidden = apiError(403, { success: false, message: 'Sem permissão.' });
    createMock.mockRejectedValueOnce(forbidden);
    await expect(submitSubscriptionRequest(body)).rejects.toBe(forbidden);

    const fieldError = apiError(422, { success: false, errors: { users: ['inválido'] } });
    createMock.mockRejectedValueOnce(fieldError);
    await expect(submitSubscriptionRequest(body)).rejects.toBe(fieldError);

    const noQuote = apiError(409, {
      success: false,
      data: null,
      errors: { code: ['QUOTE_CHANGED'] },
    });
    createMock.mockRejectedValueOnce(noQuote);
    await expect(submitSubscriptionRequest(body)).rejects.toBe(noQuote);
  });
});
