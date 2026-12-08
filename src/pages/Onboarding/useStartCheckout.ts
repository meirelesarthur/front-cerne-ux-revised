// src/pages/Onboarding/useStartCheckout.ts
// -----------------------------------------------------------------------------
// Sessão do Embedded Checkout (ARQUITETURA-stripe-fase-a §13, passo 4).
//  - `POST /public/signup` (mutation sem toast: os erros viram a tela, ver `signup-errors.ts`).
//    201 = sessão do checkout; 202 = envio por e-mail (só com `SIGNUP_CHECKOUT_ENABLED=false` no
//    servidor): sem `clientSecret`, o chamador mostra "Confira seu e-mail" (sem sessão em cache).
//  - Guarda `{signupUuid, claimToken, clientSecret, expiresAt}` SÓ em memória (nunca storage, URL,
//    log ou toast).
//  - "Voltar e revisar": a sessão é reaproveitada quando o payload é igual (sem `captchaToken`, que
//    muda a cada resolução) e `expiresAt` está a mais de 5 minutos; senão faz um novo POST (a API
//    expira a sessão anterior no Stripe).
//  - `release()` ao sair do passo (desmonta o checkout, mantém o cache); `discard()` depois do
//    pagamento ou de uma falha definitiva.
// -----------------------------------------------------------------------------

import { useCallback, useRef, useState } from 'react';

import { useMutation } from '@tanstack/react-query';

import { startSignupCheckout } from '@/services/v2/Signup/signup-public-service';

import type { SignupCheckoutSession, SignupPayload, SignupSubmitted } from '@/@types/v2/Signup';

import { announceCheckoutSession } from './useCheckoutLiveness';

/** Margem mínima de validade para reaproveitar uma sessão já criada. */
export const CHECKOUT_REUSE_MIN_MS = 5 * 60 * 1000;

export interface CheckoutSession extends SignupCheckoutSession {
  /** Chave do payload que originou a sessão (só memória; contém a senha, como o estado da tela). */
  key: string;
}

// Chave estável do payload, SEM o `captchaToken` (uso único, muda a cada resolução).
export function checkoutPayloadKey(payload: SignupPayload): string {
  const copy: SignupPayload = { ...payload };
  delete copy.captchaToken;
  return JSON.stringify(copy);
}

/** Resultado de `start`: sessão do checkout (201) ou envio por e-mail (202, sem sessão). */
export type StartCheckoutResult =
  | { kind: 'checkout'; session: CheckoutSession; reused: boolean }
  | { kind: 'email'; submitted: SignupSubmitted };

type StartOutcome =
  { kind: 'checkout'; session: CheckoutSession } | { kind: 'email'; submitted: SignupSubmitted };

const isCheckoutSession = (
  data: SignupCheckoutSession | SignupSubmitted | null | undefined
): data is SignupCheckoutSession => !!data && 'clientSecret' in data;

export function useStartCheckout() {
  const mutation = useMutation({
    mutationFn: async (payload: SignupPayload) => (await startSignupCheckout(payload)).data,
  });
  const { mutateAsync } = mutation;

  const cache = useRef<CheckoutSession | null>(null);
  const inflight = useRef<{ key: string; promise: Promise<StartOutcome> } | null>(null);
  /** Geração do passo: respostas atrasadas de uma entrada anterior não reativam o checkout. */
  const generation = useRef(0);
  const [session, setSession] = useState<CheckoutSession | null>(null);

  const findReusable = useCallback(
    (payload: SignupPayload, now: number = Date.now()): CheckoutSession | null => {
      const cached = cache.current;
      if (!cached || cached.key !== checkoutPayloadKey(payload)) return null;
      return Date.parse(cached.expiresAt) - now > CHECKOUT_REUSE_MIN_MS ? cached : null;
    },
    []
  );

  const start = useCallback(
    async (payload: SignupPayload): Promise<StartCheckoutResult> => {
      const reusable = findReusable(payload);
      if (reusable) {
        setSession(reusable);
        return { kind: 'checkout', session: reusable, reused: true };
      }

      const key = checkoutPayloadKey(payload);
      const generationAtStart = generation.current;
      cache.current = null;
      setSession(null);

      let promise = inflight.current?.key === key ? inflight.current.promise : undefined;
      if (!promise) {
        promise = mutateAsync(payload).then((data): StartOutcome => {
          if (!isCheckoutSession(data)) {
            // 202 neutro: sem sessão; só o aviso de e-mail.
            if (data && typeof data.expiresInHours === 'number') {
              return { kind: 'email', submitted: data };
            }
            throw new Error('SIGNUP_CHECKOUT_INVALID_RESPONSE');
          }
          if (!data.clientSecret || !data.claimToken || !data.signupUuid) {
            throw new Error('SIGNUP_CHECKOUT_INVALID_RESPONSE');
          }
          return { kind: 'checkout', session: { ...data, key } };
        });
        inflight.current = { key, promise };
      }

      try {
        const outcome = await promise;
        if (outcome.kind === 'email') return outcome;
        cache.current = outcome.session;
        // K-12: as outras abas deste navegador confirmam no servidor se o pedido delas foi substituído.
        announceCheckoutSession(outcome.session.signupUuid);
        if (generation.current === generationAtStart) setSession(outcome.session);
        return { kind: 'checkout', session: outcome.session, reused: false };
      } finally {
        if (inflight.current?.promise === promise) inflight.current = null;
      }
    },
    [findReusable, mutateAsync]
  );

  /** Saiu do passo: desmonta o checkout; o cache continua para "voltar e revisar". */
  const release = useCallback(() => {
    generation.current += 1;
    setSession(null);
  }, []);

  /** Pagamento concluído ou falha definitiva: esquece a sessão e o claim token. */
  const discard = useCallback(() => {
    generation.current += 1;
    cache.current = null;
    setSession(null);
  }, []);

  return { session, isStarting: mutation.isPending, start, findReusable, release, discard };
}
