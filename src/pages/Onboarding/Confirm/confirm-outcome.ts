// src/pages/Onboarding/Confirm/confirm-outcome.ts
// Lógica pura da tela `/criar-conta/confirmar?token=`: lê o token UMA vez (e o remove da URL) e
// converte a resposta/erro de `POST /public/signup/confirm` no estado da tela. O token nunca vai
// para log, toast ou storage.

import type { SignupConfirmed } from '@/@types/v2/Signup';

import { classifyConfirmError, type ConfirmErrorKind } from '../signup-errors';

export type ConfirmView =
  | { status: 'loading' }
  | { status: 'success'; outcome: SignupConfirmed['outcome']; email: string }
  | { status: 'error'; reason: ConfirmErrorKind | 'no_token' };

/** Token do `?token=`; `null` se ausente. */
export function readTokenFromSearch(search: string): string | null {
  const token = new URLSearchParams(search).get('token');
  return token && token.trim() !== '' ? token : null;
}

/** Remove o token da barra de endereço (sem recarregar nem criar entrada de histórico). */
export function stripTokenFromUrl(): void {
  try {
    window.history.replaceState(window.history.state, '', window.location.pathname);
  } catch {
    /* ignore */
  }
}

export function viewFromSuccess(data: SignupConfirmed): ConfirmView {
  return { status: 'success', outcome: data.outcome, email: data.email };
}

export function viewFromError(error: unknown): ConfirmView {
  return { status: 'error', reason: classifyConfirmError(error) };
}
