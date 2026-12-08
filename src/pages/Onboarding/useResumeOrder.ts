// src/pages/Onboarding/useResumeOrder.ts
// -----------------------------------------------------------------------------
// K-27 / D-111-06: retomada do pedido pelo link do lembrete (`/criar-conta?retomar=<token>`).
//  - `POST /public/signup/resume {token}` → `data.selection` (sem preço nem dado pessoal). Cada 200
//    consome um uso do token (máx. 10): a seleção vai ao `sessionStorage` (`RESUME_KEY`, sem o
//    token) até virar pedido no rascunho, então recarregar não chama de novo.
//  - A seleção só vira pedido quando o catálogo atual terminou de carregar (recotação).
//  - Resultados: `applied` (pedido pronto, com `changed` se o catálogo mudou), `invalid` (410 ou
//    seleção inválida: cadastro do zero), `rate_limited` (429: o token continua na URL e a pessoa
//    tenta de novo depois da espera), `failed` (rede/5xx: idem, sem espera).
//  - `consumed`: o token já cumpriu o papel (ou foi recusado) e deve sair da URL (`replace`). Nos
//    estados `rate_limited`/`failed` ele fica, para a nova tentativa.
// -----------------------------------------------------------------------------

import { useCallback, useEffect, useRef, useState } from 'react';

import { isAxiosError } from 'axios';

import {
  resumeOrderFromSelection,
  type OnboardingOrder,
  type ResumeSelection,
} from '@/pages/Planos/Contratacao/order';

import { resumeSignupOrder } from '@/services/v2/Signup/signup-public-service';

import { classifySignupError } from './signup-errors';

import type { QuantityCatalogState } from '@/pages/Planos/Contratacao/catalog-adapter';

/** Parâmetro da URL com o token do lembrete. */
export const RESUME_PARAM = 'retomar';
/** Seleção recebida e ainda não aplicada (nunca guarda o token). */
export const RESUME_KEY = 'cerne-signup-resume-v1';

export type ResumeOutcome = 'idle' | 'loading' | 'applied' | 'invalid' | 'rate_limited' | 'failed';

export interface ResumeApplied {
  order: OnboardingOrder;
  changed: boolean;
}

const loadPending = (): ResumeSelection | null => {
  try {
    const raw = sessionStorage.getItem(RESUME_KEY);
    return raw ? (JSON.parse(raw) as ResumeSelection) : null;
  } catch {
    return null;
  }
};

const savePending = (selection: ResumeSelection | null) => {
  try {
    if (selection) sessionStorage.setItem(RESUME_KEY, JSON.stringify(selection));
    else sessionStorage.removeItem(RESUME_KEY);
  } catch {
    /* conveniência */
  }
};

interface Options {
  /** Token lido da URL na primeira renderização (`null` = sem retomada). */
  token: string | null;
  /** Catálogo atual (`undefined` enquanto carrega ou se falhou). */
  catalog: QuantityCatalogState | undefined;
  /** O catálogo terminou de carregar (com dado ou com erro). */
  catalogSettled: boolean;
}

export function useResumeOrder({ token, catalog, catalogSettled }: Options) {
  const [selection, setSelection] = useState<ResumeSelection | null>(loadPending);
  const [outcome, setOutcome] = useState<ResumeOutcome>(token ? 'loading' : 'idle');
  const [retryAfterSeconds, setRetryAfterSeconds] = useState<number | null>(null);
  /** Muda a cada 429/falha, para reiniciar a contagem do botão. */
  const [failureKey, setFailureKey] = useState(0);
  const [applied, setApplied] = useState<ResumeApplied | null>(null);
  const started = useRef(false);

  const request = useCallback(async (value: string) => {
    setOutcome('loading');
    try {
      const envelope = await resumeSignupOrder(value);
      const received = envelope.data?.selection ?? null;
      if (!received) {
        setOutcome('invalid');
        return;
      }
      savePending(received);
      setSelection(received);
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (status === 410 || status === 422) {
        setOutcome('invalid');
        return;
      }
      const failure = classifySignupError(error);
      setRetryAfterSeconds(failure.kind === 'rate_limited' ? failure.retryAfterSeconds : null);
      setFailureKey((k) => k + 1);
      setOutcome(failure.kind === 'rate_limited' ? 'rate_limited' : 'failed');
    }
  }, []);

  // Uma chamada por abertura do link (o StrictMode monta duas vezes em desenvolvimento).
  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    // Seleção já recebida antes de um recarregamento: não gasta outro uso do token.
    if (loadPending()) return;
    void request(token);
  }, [token, request]);

  // Seleção recebida (ou guardada de antes de um recarregamento) + catálogo atual → pedido.
  useEffect(() => {
    if (!selection || !catalog) return;
    const resumed = resumeOrderFromSelection(selection, catalog);
    savePending(null);
    setSelection(null);
    if (!resumed) {
      setOutcome('invalid');
      return;
    }
    setApplied(resumed);
    setOutcome('applied');
  }, [selection, catalog]);

  const retry = useCallback(() => {
    if (token) void request(token);
  }, [token, request]);

  return {
    outcome,
    applied,
    retryAfterSeconds,
    failureKey,
    retry,
    /** Esperando a resposta ou o catálogo para montar o pedido: o passo Plano ainda não monta. */
    blocking: outcome === 'loading' || (selection !== null && !catalogSettled),
    /** O token já foi usado ou recusado: sai da URL. */
    consumed: outcome === 'applied' || outcome === 'invalid',
  };
}
