// @vitest-environment jsdom
// M1 / 111-FE-10 — "Continuar de onde parou?" ao abrir `/criar-conta` numa aba sem rascunho, com um
// pedido abandonado em `localStorage` (<= 24 h): Continuar aplica plano + nome/e-mail (vai à Conta);
// Começar de novo limpa; aba com rascunho próprio, link de retomada e oferta vencida não mostram a
// oferta; o rascunho da aba é copiado (só plano/nome/e-mail) e é limpo ao concluir.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { getLanguageRouter } from '@/utils/get-language-route';

import { languageContextTypes } from '@/constants/languages';

import { ABANDONED_DRAFT_KEY, ABANDONED_DRAFT_TTL_MS, saveAbandonedDraft } from './abandoned-draft';
import { DRAFT_KEY } from './types';

import type { OnboardingOrder } from '@/pages/Planos/Contratacao/order';

const lang = getLanguageRouter(languageContextTypes.BR)!;
const t = lang.subscription.signup;

const ORDER = {
  plan: 'Deluxe',
  unit: 'cab',
  size: 1200,
  users: 8,
  base: 1000,
  seatsIncluded: 5,
  extraSeats: 3,
  extraSeatsTotal: 150,
  modules: [{ key: 'fiscal', name: 'Fiscal', price: 99 }],
  consult: null,
  billing: 'monthly',
  softwareMonth: 1898,
  totalMonth: 1898,
  chargeNow: 1898,
} as OnboardingOrder;

const planInitialOrders: (OnboardingOrder | undefined)[] = [];

vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ languageGB: lang }) }));
vi.mock('@/services/v2/Signup/signup-public-service', () => ({
  startSignupCheckout: vi.fn(),
  resendSignupConfirmation: vi.fn(),
  getSignupCheckoutStatus: vi.fn(),
  resumeSignupOrder: vi.fn(),
}));
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ isAuthenticated: false, completeExternalLogin: vi.fn() }),
}));
vi.mock('@/lib/stripe', () => ({ getStripePromise: () => Promise.resolve({}) }));
vi.mock('./useBillingConfig', () => ({
  useBillingConfig: () => ({
    isLoading: false,
    isError: false,
    data: { publishableKey: 'pk_test_1', currency: 'brl' },
    refetch: vi.fn(),
  }),
}));
vi.mock('./useSignupLegal', () => ({
  useSignupLegal: () => ({
    data: {
      terms: { version: '1', url: 'https://x/t' },
      privacy: { version: '1', url: 'https://x/p' },
      supportUrl: null,
      captcha: { enabled: false, siteKey: null },
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));
vi.mock('@/pages/Planos/Contratacao/useSubscriptionCatalog', () => ({
  useSubscriptionCatalog: () => ({ data: { version: 'v1' }, isSuccess: true, isError: false }),
}));
vi.mock('@/pages/Planos/Contratacao', () => ({
  default: ({
    onboarding,
  }: {
    onboarding: { initialOrder?: OnboardingOrder; onContinue: (o: OnboardingOrder) => void };
  }) => {
    planInitialOrders.push(onboarding.initialOrder);
    return (
      <button data-testid="plan-stub" onClick={() => onboarding.onContinue(ORDER)}>
        {onboarding.initialOrder?.plan ?? 'default'}
      </button>
    );
  },
}));
vi.mock('./steps/StepAccount', () => ({
  StepAccount: () => <div data-testid="account-stub" />,
}));

import Onboarding from './index';

function Probe() {
  const location = useLocation();
  return <div data-testid="loc">{location.pathname + location.search}</div>;
}

const tree = (entry = '/criar-conta') => (
  <MemoryRouter initialEntries={[entry]}>
    <QueryClientProvider client={new QueryClient()}>
      <ChakraProvider value={system}>
        <Probe />
        <Onboarding />
      </ChakraProvider>
    </QueryClientProvider>
  </MemoryRouter>
);

const offer = () => screen.queryByTestId('signup-abandoned');

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  planInitialOrders.length = 0;
});
afterEach(cleanup);

describe('Onboarding — M1 retomar pedido abandonado em outra aba', () => {
  it('sem rascunho na aba e com cópia vigente: oferece e "Continuar" aplica plano + conta', () => {
    saveAbandonedDraft({ order: ORDER, account: { name: 'Maria', email: 'maria@exemplo.com' } });
    render(tree());

    expect(offer()).toBeTruthy();
    expect(offer()?.textContent).toContain(t.resume.abandonedTitle);
    fireEvent.click(screen.getByTestId('signup-abandoned-continue'));

    expect(offer()).toBeNull();
    // vai à Conta (a senha é digitada de novo) com nome/e-mail restaurados
    expect(screen.getByTestId('loc').textContent).toContain('etapa=conta');
    expect(screen.getByTestId('account-stub')).toBeTruthy();
    const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? '{}');
    expect(draft.order.plan).toBe('Deluxe');
    expect(draft.account).toEqual({ name: 'Maria', email: 'maria@exemplo.com' });
  });

  it('cópia só com plano (sem conta): "Continuar" fica no Plano e remonta o configurador com o pedido', () => {
    saveAbandonedDraft({ order: ORDER, account: null });
    render(tree());
    fireEvent.click(screen.getByTestId('signup-abandoned-continue'));
    expect(screen.getByTestId('loc').textContent).toContain('etapa=plano');
    expect(planInitialOrders[planInitialOrders.length - 1]?.plan).toBe('Deluxe');
  });

  it('"Começar de novo" limpa a cópia, esconde a oferta e mantém o configurador vazio', () => {
    saveAbandonedDraft({ order: ORDER, account: { name: 'Maria', email: 'maria@exemplo.com' } });
    render(tree());
    fireEvent.click(screen.getByTestId('signup-abandoned-restart'));

    expect(offer()).toBeNull();
    expect(localStorage.getItem(ABANDONED_DRAFT_KEY)).toBeNull();
    expect(screen.getByTestId('plan-stub').textContent).toBe('default');
  });

  it('não oferece quando a aba já tem rascunho próprio com plano', () => {
    saveAbandonedDraft({ order: ORDER, account: null });
    sessionStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ step: 'plan', order: { ...ORDER, plan: 'Pro' }, account: null })
    );
    render(tree());
    expect(offer()).toBeNull();
  });

  it('não oferece com link de retomada (?retomar=) nem com a cópia vencida (24 h)', () => {
    saveAbandonedDraft({ order: ORDER, account: null });
    render(tree('/criar-conta?retomar=tok'));
    expect(offer()).toBeNull();
    cleanup();

    localStorage.clear();
    saveAbandonedDraft({ order: ORDER, account: null }, Date.now() - ABANDONED_DRAFT_TTL_MS - 1000);
    render(tree());
    expect(offer()).toBeNull();
    expect(localStorage.getItem(ABANDONED_DRAFT_KEY)).toBeNull();
  });

  it('escolher o plano na aba nova dispensa a oferta e passa a ser a cópia vigente', () => {
    saveAbandonedDraft({ order: { ...ORDER, plan: 'Pro' } as OnboardingOrder, account: null });
    render(tree());
    expect(offer()).toBeTruthy();
    fireEvent.click(screen.getByTestId('plan-stub')); // onContinue(ORDER Deluxe)
    expect(offer()).toBeNull();
    expect(JSON.parse(localStorage.getItem(ABANDONED_DRAFT_KEY) ?? '{}').order.plan).toBe('Deluxe');
  });

  it('o rascunho da aba é copiado só com plano/nome/e-mail e a cópia some ao sair para o login', () => {
    render(tree());
    fireEvent.click(screen.getByTestId('plan-stub'));
    const raw = localStorage.getItem(ABANDONED_DRAFT_KEY) ?? '';
    expect(JSON.parse(raw).order.plan).toBe('Deluxe');
    expect(raw).not.toMatch(/password|document|cellphone|street/i);
    fireEvent.click(screen.getByText(t.enter)); // "Entrar": sai do cadastro
    expect(localStorage.getItem(ABANDONED_DRAFT_KEY)).toBeNull();
  });
});
