// src/pages/Onboarding/useCompleteSignup.ts
// -----------------------------------------------------------------------------
// Conclusão do cadastro pago (ARQUITETURA-stripe-fase-a §3.2 e §13):
// `POST /public/signup/{uuid}/complete {claimToken}` a cada 2 s enquanto vier 202 (`processing`),
// por até 60 s. O pagamento já foi feito: falhas transitórias (429, 5xx, rede) repetem a chamada.
//  - 200 `provisioned` → `{kind:'provisioned', data}` (o chamador grava a sessão no AuthContext);
//  - 410 (claim usado/vencido), 404, 422 → `invalid`; 409 → `refunded`; tempo esgotado → `timeout`.
// O `claimToken` nunca é logado. Desmontar a tela cancela o polling (`cancelled`).
// No modo COOKIE obtém o cookie CSRF antes da 1ª chamada, como o login.
// -----------------------------------------------------------------------------

import { useCallback, useEffect, useRef } from 'react';

import { useMutation } from '@tanstack/react-query';

import { ensureCsrfCookie } from '@/services/v2/Auth/auth-service';
import { completeSignup } from '@/services/v2/Signup/signup-public-service';

import type { SignupCompleted } from '@/@types/v2/Signup';

import { classifyCompleteError } from './signup-errors';

export const COMPLETE_POLL_INTERVAL_MS = 2000;
export const COMPLETE_POLL_MAX_WAIT_MS = 60_000;

export type CompleteSignupResult =
  | { kind: 'provisioned'; data: SignupCompleted }
  | { kind: 'timeout' }
  | { kind: 'invalid' }
  | { kind: 'refunded' }
  | { kind: 'cancelled' };

interface Options {
  intervalMs?: number;
  maxWaitMs?: number;
}

export function useCompleteSignup({
  intervalMs = COMPLETE_POLL_INTERVAL_MS,
  maxWaitMs = COMPLETE_POLL_MAX_WAIT_MS,
}: Options = {}) {
  const controller = useRef<AbortController | null>(null);

  // Cancela o polling ao desmontar a tela.
  useEffect(() => () => controller.current?.abort(), []);

  const mutation = useMutation({
    mutationFn: async (input: {
      signupUuid: string;
      claimToken: string;
    }): Promise<CompleteSignupResult> => {
      controller.current?.abort();
      const abort = new AbortController();
      controller.current = abort;
      const { signal } = abort;

      const wait = () =>
        new Promise<void>((resolve) => {
          const id = setTimeout(resolve, intervalMs);
          signal.addEventListener(
            'abort',
            () => {
              clearTimeout(id);
              resolve();
            },
            { once: true }
          );
        });

      try {
        await ensureCsrfCookie();
      } catch {
        /* sem CSRF a chamada abaixo responde; o polling segue tentando */
      }

      let waited = 0;
      for (;;) {
        if (signal.aborted) return { kind: 'cancelled' };
        try {
          const response = await completeSignup(input.signupUuid, input.claimToken);
          if (signal.aborted) return { kind: 'cancelled' };
          const body = response.data;
          if (body?.status === 'provisioned') return { kind: 'provisioned', data: body };
          // 'processing' (202): tenta de novo.
        } catch (error) {
          if (signal.aborted) return { kind: 'cancelled' };
          const kind = classifyCompleteError(error);
          if (kind === 'invalid') return { kind: 'invalid' };
          if (kind === 'refunded') return { kind: 'refunded' };
          // 'retry': 429/5xx/rede — o pagamento já foi feito, continua até esgotar o tempo.
        }
        if (waited >= maxWaitMs) return { kind: 'timeout' };
        await wait();
        waited += intervalMs;
      }
    },
  });

  const { mutateAsync } = mutation;
  const complete = useCallback(
    (signupUuid: string, claimToken: string) => mutateAsync({ signupUuid, claimToken }),
    [mutateAsync]
  );
  const cancel = useCallback(() => controller.current?.abort(), []);

  return { complete, cancel, isPending: mutation.isPending };
}
