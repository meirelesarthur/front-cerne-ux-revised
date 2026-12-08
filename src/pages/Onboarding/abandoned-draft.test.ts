// @vitest-environment jsdom
// M1 / 111-FE-10 — cópia do rascunho em `localStorage`: só plano, nome e e-mail (LGPD), validade de
// 24 h, limpeza na leitura de dado vencido/ilegível e `clearAbandonedDraft`.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  ABANDONED_DRAFT_KEY,
  ABANDONED_DRAFT_TTL_MS,
  clearAbandonedDraft,
  loadAbandonedDraft,
  saveAbandonedDraft,
} from './abandoned-draft';

import type { OnboardingOrder } from '@/pages/Planos/Contratacao/order';

const ORDER = {
  plan: 'Pro',
  unit: 'cab',
  size: 500,
  users: 5,
  modules: [],
  consult: null,
  billing: 'monthly',
  totalMonth: 189,
} as unknown as OnboardingOrder;

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe('abandoned-draft', () => {
  it('guarda e devolve plano + nome/e-mail', () => {
    saveAbandonedDraft({ order: ORDER, account: { name: 'Maria', email: 'maria@exemplo.com' } });
    expect(loadAbandonedDraft()).toEqual({
      order: ORDER,
      account: { name: 'Maria', email: 'maria@exemplo.com' },
    });
  });

  it('LGPD: nunca grava senha, documento, endereço ou telefone, mesmo que venham no objeto', () => {
    const dirty = {
      order: ORDER,
      account: {
        name: 'Maria',
        email: 'maria@exemplo.com',
        password: 'Senha2026x',
        passwordConfirmation: 'Senha2026x',
      },
      contractor: { document: '123.456.789-09', street: 'Rua A', cellphone: '(65) 99999-0000' },
      password: 'Senha2026x',
    } as unknown as Parameters<typeof saveAbandonedDraft>[0];
    saveAbandonedDraft(dirty);

    const raw = localStorage.getItem(ABANDONED_DRAFT_KEY) ?? '';
    for (const forbidden of ['Senha2026x', '123.456.789-09', 'Rua A', '99999-0000', 'password']) {
      expect(raw).not.toContain(forbidden);
    }
    expect(Object.keys(JSON.parse(raw)).sort()).toEqual(['account', 'expiresAt', 'order', 'v']);
    expect(Object.keys(JSON.parse(raw).account).sort()).toEqual(['email', 'name']);
  });

  it('sem plano escolhido não grava nada', () => {
    saveAbandonedDraft({ order: null, account: { name: 'Maria', email: 'm@x.com' } });
    expect(localStorage.getItem(ABANDONED_DRAFT_KEY)).toBeNull();
  });

  it('plano sem conta (ainda no passo Plano) é guardado com account null', () => {
    saveAbandonedDraft({ order: ORDER, account: null });
    expect(loadAbandonedDraft()).toEqual({ order: ORDER, account: null });
  });

  it('expira em 24 h: vigente 1 ms antes, removido no vencimento', () => {
    const t0 = 1_700_000_000_000;
    saveAbandonedDraft({ order: ORDER, account: null }, t0);
    expect(ABANDONED_DRAFT_TTL_MS).toBe(24 * 60 * 60 * 1000);
    expect(loadAbandonedDraft(t0 + ABANDONED_DRAFT_TTL_MS - 1)).not.toBeNull();
    expect(loadAbandonedDraft(t0 + ABANDONED_DRAFT_TTL_MS)).toBeNull();
    expect(localStorage.getItem(ABANDONED_DRAFT_KEY)).toBeNull();
  });

  it('dado ilegível, de outra versão ou de plano descontinuado é descartado e removido', () => {
    localStorage.setItem(ABANDONED_DRAFT_KEY, '{nao e json');
    expect(loadAbandonedDraft()).toBeNull();
    expect(localStorage.getItem(ABANDONED_DRAFT_KEY)).toBeNull();

    localStorage.setItem(
      ABANDONED_DRAFT_KEY,
      JSON.stringify({ v: 99, expiresAt: Date.now() + 1000, order: ORDER, account: null })
    );
    expect(loadAbandonedDraft()).toBeNull();

    saveAbandonedDraft({
      order: { ...ORDER, consult: { key: 'x' } } as unknown as OnboardingOrder,
      account: null,
    });
    expect(loadAbandonedDraft()).toBeNull();
  });

  it('clearAbandonedDraft remove a cópia', () => {
    saveAbandonedDraft({ order: ORDER, account: null });
    clearAbandonedDraft();
    expect(loadAbandonedDraft()).toBeNull();
  });
});
