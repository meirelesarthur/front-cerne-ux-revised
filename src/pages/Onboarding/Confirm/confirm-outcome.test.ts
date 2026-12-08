// @vitest-environment jsdom
// F5 §8 — token lido uma vez e removido da URL; 201 trial/pending; 410 mensagem única.
import { AxiosError } from 'axios';
import { describe, expect, it } from 'vitest';

import {
  readTokenFromSearch,
  stripTokenFromUrl,
  viewFromError,
  viewFromSuccess,
} from './confirm-outcome';

describe('confirm-outcome', () => {
  it('lê o token do ?token= e ignora ausente/vazio', () => {
    expect(readTokenFromSearch('?token=abc123')).toBe('abc123');
    expect(readTokenFromSearch('')).toBeNull();
    expect(readTokenFromSearch('?token=')).toBeNull();
  });

  it('stripTokenFromUrl remove a query (token) da barra de endereço, sem recarregar', () => {
    window.history.pushState({}, '', '/criar-conta/confirmar?token=segredo');
    stripTokenFromUrl();
    expect(window.location.search).toBe('');
    expect(window.location.pathname).toBe('/criar-conta/confirmar');
    expect(window.location.href).not.toContain('segredo');
  });

  it('201: trial_started e pending_review viram sucesso com o e-mail', () => {
    expect(viewFromSuccess({ outcome: 'trial_started', email: 'a@b.co' })).toEqual({
      status: 'success',
      outcome: 'trial_started',
      email: 'a@b.co',
    });
    expect(viewFromSuccess({ outcome: 'pending_review', email: 'a@b.co' })).toMatchObject({
      outcome: 'pending_review',
    });
  });

  it('410 → inválido (mensagem única); 409 → conflito', () => {
    const e = (status: number) =>
      new AxiosError('x', 'ERR', undefined, undefined, {
        status,
        data: {},
        statusText: '',
        headers: {},
        config: {} as never,
      });
    expect(viewFromError(e(410))).toEqual({ status: 'error', reason: 'invalid' });
    expect(viewFromError(e(409))).toEqual({ status: 'error', reason: 'conflict' });
  });
});
