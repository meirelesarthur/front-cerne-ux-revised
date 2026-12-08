// src/pages/Onboarding/useCheckoutLiveness.ts
// -----------------------------------------------------------------------------
// K-12 / D-111-03: detecta que a sessão do Embedded Checkout DESTA janela foi substituída por outra
// (mesmo e-mail em outra aba ou aparelho) ou expirou. O servidor é a única fonte da verdade:
// `POST /public/signup/{uuid}/status {claimToken}` → `awaiting_payment | superseded | expired | paid`.
//  - Quando consulta: ao voltar o foco (`visibilitychange`/`focus`), a cada 30 s com a janela
//    visível, quando outra aba do mesmo navegador avisa que criou uma sessão (`BroadcastChannel`) e
//    quando o relógio chega ao `expiresAt` da sessão. Consultas têm intervalo mínimo, nunca rodam
//    em paralelo e param durante a espera de um 429 (limitador de 40/min por IP).
//  - `superseded`/`expired` e 410 → `onLost`. `paid` e falhas transitórias (rede, 5xx) não mudam
//    nada: o pagamento desta janela segue pelo `onComplete` do checkout.
//  - O canal leva só `{type, signupUuid, from}`: `claimToken` e `clientSecret` nunca saem da memória
//    desta janela. Sem `BroadcastChannel` no navegador, degrada em silêncio (foco e 30 s cobrem).
// -----------------------------------------------------------------------------

import { useCallback, useEffect, useRef } from 'react';

import { isAxiosError } from 'axios';

import { getSignupCheckoutStatus } from '@/services/v2/Signup/signup-public-service';

export type SessionLoss = 'superseded' | 'expired';

export const LIVENESS_CHANNEL = 'gb-signup-checkout';
export const LIVENESS_POLL_MS = 30_000;
export const LIVENESS_MIN_GAP_MS = 5_000;
/** Espera padrão depois de um 429 sem `retryAfterSeconds`. */
const BACKOFF_DEFAULT_MS = 60_000;

/** Identificador desta janela, só para ignorar o próprio aviso (nunca um segredo). */
const WINDOW_ID = Math.random().toString(36).slice(2);

interface LivenessMessage {
  type: 'session-created';
  signupUuid: string;
  from: string;
}

function openChannel(): BroadcastChannel | null {
  try {
    return typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(LIVENESS_CHANNEL);
  } catch {
    return null;
  }
}

// Avisa as outras abas do mesmo navegador que esta janela criou uma sessão nova.
export function announceCheckoutSession(signupUuid: string): void {
  const channel = openChannel();
  if (!channel) return;
  try {
    const message: LivenessMessage = { type: 'session-created', signupUuid, from: WINDOW_ID };
    channel.postMessage(message);
  } catch {
    /* melhor esforço */
  } finally {
    channel.close();
  }
}

interface LivenessSession {
  signupUuid: string;
  claimToken: string;
  expiresAt: string;
}

interface Options {
  session: LivenessSession | null;
  /** Passo de pagamento aberto, sem conclusão em andamento. */
  enabled: boolean;
  onLost: (kind: SessionLoss) => void;
  pollMs?: number;
  minGapMs?: number;
}

function retryAfterMs(error: unknown): number {
  if (!isAxiosError(error)) return BACKOFF_DEFAULT_MS;
  const body = error.response?.data as
    { errors?: { retryAfterSeconds?: unknown } | null } | undefined;
  const seconds = Number(body?.errors?.retryAfterSeconds);
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) * 1000 : BACKOFF_DEFAULT_MS;
}

export function useCheckoutLiveness({
  session,
  enabled,
  onLost,
  pollMs = LIVENESS_POLL_MS,
  minGapMs = LIVENESS_MIN_GAP_MS,
}: Options) {
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const onLostRef = useRef(onLost);
  onLostRef.current = onLost;

  const inflight = useRef(false);
  const lastAt = useRef(0);
  const blockedUntil = useRef(0);

  /** Consulta o `/status` da sessão atual. `force` ignora só o intervalo mínimo. */
  const check = useCallback(
    async (force = false): Promise<void> => {
      const current = sessionRef.current;
      if (!current || inflight.current) return;
      const now = Date.now();
      if (now < blockedUntil.current) return;
      if (!force && now - lastAt.current < minGapMs) return;

      inflight.current = true;
      lastAt.current = now;
      try {
        const { data } = await getSignupCheckoutStatus(current.signupUuid, current.claimToken);
        // Resposta atrasada de uma sessão que já foi trocada: descarta.
        if (sessionRef.current?.signupUuid !== current.signupUuid) return;
        if (data?.status === 'superseded' || data?.status === 'expired') {
          onLostRef.current(data.status);
        }
      } catch (error) {
        if (sessionRef.current?.signupUuid !== current.signupUuid) return;
        if (isAxiosError(error) && error.response?.status === 410) {
          onLostRef.current('expired'); // `SIGNUP_CLAIM_INVALID`: esta sessão não vale mais
        } else if (isAxiosError(error) && error.response?.status === 429) {
          blockedUntil.current = Date.now() + retryAfterMs(error);
        }
        // rede/5xx: silêncio; a próxima oportunidade tenta de novo
      } finally {
        inflight.current = false;
      }
    },
    [minGapMs]
  );

  const signupUuid = session?.signupUuid ?? null;
  const expiresAt = session?.expiresAt ?? null;
  const active = enabled && !!signupUuid;

  useEffect(() => {
    if (!active) return;

    const onVisible = () => {
      if (document.visibilityState === 'visible') void check();
    };
    const onFocus = () => void check();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void check();
    }, pollMs);

    // Outra aba criou uma sessão: o servidor decide se é o mesmo pedido (não presume nada).
    const channel = openChannel();
    if (channel) {
      channel.onmessage = (event: MessageEvent<LivenessMessage>) => {
        const message = event.data;
        if (message?.type !== 'session-created' || message.from === WINDOW_ID) return;
        if (message.signupUuid === sessionRef.current?.signupUuid) return;
        void check(true);
      };
    }

    // Validade da sessão: no vencimento, confirma com o servidor.
    let expiry: number | undefined;
    const expiresMs = expiresAt ? Date.parse(expiresAt) : Number.NaN;
    if (Number.isFinite(expiresMs)) {
      const delay = Math.min(Math.max(expiresMs - Date.now(), 0) + 1000, 2_147_000_000);
      expiry = window.setTimeout(() => void check(true), delay);
    }

    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
      window.clearInterval(interval);
      if (expiry !== undefined) window.clearTimeout(expiry);
      if (channel) {
        channel.onmessage = null;
        channel.close();
      }
    };
  }, [active, signupUuid, expiresAt, pollMs, check]);

  return { check };
}
