// @vitest-environment jsdom
// src/pages/Planos/Contratacao/useSubmitSubscriptionRequest.refreshProfile.test.tsx
// -----------------------------------------------------------------------------
// FE954-1 (UT-000954, D-PP-04) — `trial_started` recarrega as permissões da sessão UMA vez,
// ANTES de `onOutcome` (a tela navega); `pending_review` e erros não recarregam.
// -----------------------------------------------------------------------------

import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SubscriptionRequestBody, SubscriptionRequestCreated } from '@/@types/v2/Subscription';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  refreshProfile: vi.fn(),
  order: [] as string[],
}));

vi.mock('@/services/v2/Subscription/subscription-service', () => ({
  createSubscriptionRequest: (...args: unknown[]) => mocks.create(...args),
  getMySubscription: vi.fn(),
  listMySubscriptionRequests: vi.fn(),
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ refreshProfile: mocks.refreshProfile }),
}));

import { shouldRefreshProfile, useSubmitSubscriptionRequest } from './useSubmitSubscriptionRequest';

function created(patch: Partial<SubscriptionRequestCreated>): SubscriptionRequestCreated {
  return {
    uuid: 'req-uuid',
    kind: 'new',
    status: 'approved',
    autoApproved: true,
    catalogVersion: 'v',
    selection: {},
    quote: {} as SubscriptionRequestCreated['quote'],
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

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

async function submit(request: SubscriptionRequestCreated) {
  mocks.create.mockResolvedValue({ success: true, data: request });
  const onOutcome = vi.fn(() => void mocks.order.push('onOutcome'));
  const { result } = renderHook(
    () => useSubmitSubscriptionRequest({ moduleName: (k) => k, onOutcome }),
    { wrapper }
  );
  await act(async () => {
    await result.current.mutateAsync({} as SubscriptionRequestBody);
  });
  return onOutcome;
}

beforeEach(() => {
  mocks.create.mockReset();
  mocks.refreshProfile.mockReset();
  mocks.order.length = 0;
  mocks.refreshProfile.mockImplementation(async () => void mocks.order.push('refreshProfile'));
});

afterEach(() => cleanup());

describe('useSubmitSubscriptionRequest — recarga das permissões (UT-000954)', () => {
  it('trial_started: refreshProfile uma vez, antes do onOutcome (navegação)', async () => {
    const onOutcome = await submit(created({ outcome: 'trial_started' }));
    expect(mocks.refreshProfile).toHaveBeenCalledTimes(1);
    expect(onOutcome).toHaveBeenCalledTimes(1);
    expect(mocks.order).toEqual(['refreshProfile', 'onOutcome']);
  });

  it('pending_review: não recarrega', async () => {
    const onOutcome = await submit(created({ outcome: 'pending_review', status: 'pending' }));
    expect(mocks.refreshProfile).not.toHaveBeenCalled();
    expect(onOutcome).toHaveBeenCalledTimes(1);
  });

  it('shouldRefreshProfile: só created + trial_started', () => {
    expect(shouldRefreshProfile({ kind: 'created', request: created({}) })).toBe(true);
    expect(
      shouldRefreshProfile({ kind: 'created', request: created({ outcome: 'pending_review' }) })
    ).toBe(false);
    expect(shouldRefreshProfile({ kind: 'conflict' })).toBe(false);
    expect(shouldRefreshProfile({ kind: 'catalog_outdated' })).toBe(false);
  });
});
