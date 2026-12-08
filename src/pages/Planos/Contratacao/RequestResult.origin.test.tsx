// @vitest-environment jsdom
// src/pages/Planos/Contratacao/RequestResult.origin.test.tsx
// FE954-1 (UT-000954) — texto do teste no resultado da contratação, por origem.

import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import type { SubscriptionRequestCreated } from '@/@types/v2/Subscription';

import RequestResult from './RequestResult';

function trial(origin: string | null): SubscriptionRequestCreated {
  return {
    uuid: 'r',
    outcome: 'trial_started',
    reason: null,
    quote: { tier: 'Pro' },
    trialSubscription: origin
      ? {
          uuid: 's',
          status: 'trialing',
          origin,
          tier: 'Pro',
          trialEndsAt: null,
          limits: {},
        }
      : null,
  } as unknown as SubscriptionRequestCreated;
}

function renderResult(request: SubscriptionRequestCreated) {
  return render(
    <ChakraProvider value={system}>
      <RequestResult request={request} onNewSimulation={vi.fn()} />
    </ChakraProvider>
  );
}

afterEach(() => cleanup());

describe('RequestResult — texto do teste por origem (UT-000954)', () => {
  it.each(['self_service', null])('origem %s: telas e limites do plano já valem', (origin) => {
    renderResult(trial(origin));
    const box = screen.getByTestId('request-result-trial_started');
    expect(box.textContent).toContain(
      'Durante o teste você já usa as telas e os limites do plano escolhido.'
    );
    expect(box.textContent).not.toContain('liberados na confirmação');
  });

  it('demais origens: mantém o texto atual', () => {
    renderResult(trial('commercial'));
    expect(screen.getByTestId('request-result-trial_started').textContent).toContain(
      'liberados na confirmação da contratação'
    );
  });
});

describe('RequestResult — pedido enviado ao comercial (A2-06)', () => {
  it.each([null, 'TRIAL_DISABLED', 'TRIAL_ALREADY_USED'])(
    'reason %s: só promete a ativação pelo comercial (sem teste, faixa ou proposta)',
    (reason) => {
      renderResult({
        uuid: 'r',
        outcome: 'pending_review',
        reason,
        quote: { tier: 'Pro' },
        trialSubscription: null,
      } as unknown as SubscriptionRequestCreated);
      const box = screen.getByTestId('request-result-pending_review');
      expect(box.textContent).toContain('Sua solicitação vai ao time comercial para ativação.');
      expect(box.textContent).not.toMatch(/teste|faixa|proposta/i);
    }
  );
});
