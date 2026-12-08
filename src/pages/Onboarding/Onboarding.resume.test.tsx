// @vitest-environment jsdom
// K-27 / D-111-06 — retomada do pedido pelo link do lembrete (`/criar-conta?retomar=<token>`):
// seleção aplicada (recotada pelo catálogo atual) e token removido da URL com `replace`, aviso quando
// a versão do catálogo mudou, 410 (link expirado ou usado), 429 (espera + "Tentar de novo") e
// recarregar sem consumir de novo. O configurador é um STUB que expõe o `initialOrder` recebido.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigationType } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { seedQuantityCatalogState } from '@/pages/Planos/Contratacao/catalog-adapter';
import { system } from '@/theme';

import { getLanguageRouter } from '@/utils/get-language-route';

import { languageContextTypes } from '@/constants/languages';

import { RESUME_KEY } from './useResumeOrder';

import type { OnboardingOrder } from '@/pages/Planos/Contratacao/order';

const lang = getLanguageRouter(languageContextTypes.BR)!;
const t = lang.subscription.signup;

const resumeSignupOrder = vi.fn();
const seed = seedQuantityCatalogState();
const catalogState = { settled: true, version: seed.version };
/** `initialOrder` recebido pelo configurador a cada montagem. */
const planInitialOrders: (OnboardingOrder | undefined)[] = [];

vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ languageGB: lang }) }));
vi.mock('@/services/v2/Signup/signup-public-service', () => ({
  startSignupCheckout: vi.fn(),
  resendSignupConfirmation: vi.fn(),
  getSignupCheckoutStatus: vi.fn(),
  resumeSignupOrder: (...a: unknown[]) => resumeSignupOrder(...a),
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
  useSubscriptionCatalog: () => ({
    data: catalogState.settled ? { ...seed, version: catalogState.version } : undefined,
    isSuccess: catalogState.settled,
    isError: false,
    isLoading: !catalogState.settled,
  }),
}));
vi.mock('@/pages/Planos/Contratacao', () => ({
  default: ({ onboarding }: { onboarding: { initialOrder?: OnboardingOrder } }) => {
    planInitialOrders.push(onboarding.initialOrder);
    return <div data-testid="plan-stub">{onboarding.initialOrder?.plan ?? 'default'}</div>;
  },
}));

import Onboarding from './index';

const http = (status: number, data: unknown = {}) =>
  Object.assign(new Error('x'), { isAxiosError: true, response: { status, data } });

const selection = (over: Record<string, unknown> = {}) => ({
  data: {
    selection: {
      tier: 'Deluxe',
      measure: 'cab',
      heads: 1200,
      hectares: null,
      users: 8,
      modules: [],
      billingCycle: 'annual',
      catalogVersion: seed.version,
      ...over,
    },
  },
});

function Probe() {
  const location = useLocation();
  const type = useNavigationType();
  return (
    <>
      <div data-testid="loc">{location.pathname + location.search}</div>
      <div data-testid="nav-type">{type}</div>
    </>
  );
}

const pageTree = (entry: string) => (
  <MemoryRouter initialEntries={[entry]}>
    <QueryClientProvider client={new QueryClient()}>
      <ChakraProvider value={system}>
        <Probe />
        <Onboarding />
      </ChakraProvider>
    </QueryClientProvider>
  </MemoryRouter>
);

const loc = () => screen.getByTestId('loc').textContent ?? '';
const lastInitial = () => planInitialOrders[planInitialOrders.length - 1];

beforeEach(() => {
  sessionStorage.clear();
  resumeSignupOrder.mockReset();
  planInitialOrders.length = 0;
  catalogState.settled = true;
  catalogState.version = seed.version;
});
afterEach(cleanup);

describe('Onboarding — K-27 retomada pelo link', () => {
  it('aplica a seleção (recotada), tira o token da URL com replace e segue no passo Plano', async () => {
    resumeSignupOrder.mockResolvedValue(selection());
    render(pageTree('/criar-conta?retomar=tok64'));

    expect(await screen.findByTestId('plan-stub')).toBeTruthy();
    expect(resumeSignupOrder).toHaveBeenCalledTimes(1);
    expect(resumeSignupOrder).toHaveBeenCalledWith('tok64');
    const order = lastInitial();
    expect(order?.plan).toBe('Deluxe');
    expect(order?.size).toBe(1200);
    expect(order?.users).toBe(8);
    expect(order?.billing).toBe('annual');
    expect(order?.totalMonth).toBeGreaterThan(0);
    // o configurador só monta com o pedido retomado
    expect(planInitialOrders.every((o) => o?.plan === 'Deluxe')).toBe(true);
    expect(loc()).not.toContain('retomar');
    expect(loc()).toContain('etapa=plano');
    expect(screen.getByTestId('nav-type').textContent).toBe('REPLACE');
    expect(screen.queryByTestId('resume-changed')).toBeNull();
    expect(screen.queryByTestId('resume-invalid')).toBeNull();
    expect(sessionStorage.getItem(RESUME_KEY)).toBeNull();
    expect(JSON.stringify(sessionStorage)).not.toContain('tok64');
  });

  it('mostra "Retomando o seu pedido…" enquanto espera a resposta', async () => {
    resumeSignupOrder.mockReturnValue(new Promise(() => undefined));
    render(pageTree('/criar-conta?retomar=tok64'));
    expect((await screen.findByTestId('resume-loading')).textContent).toBe(t.resume.loading);
    expect(screen.queryByTestId('plan-stub')).toBeNull();
  });

  it('catálogo com outra versão: aplica e avisa que os valores podem ter mudado', async () => {
    resumeSignupOrder.mockResolvedValue(selection({ catalogVersion: 'versao-antiga' }));
    render(pageTree('/criar-conta?retomar=tok64'));

    await screen.findByTestId('plan-stub');
    expect((await screen.findByTestId('resume-changed')).textContent).toContain(
      t.resume.catalogChanged
    );
    expect(lastInitial()?.plan).toBe('Deluxe');
    expect(loc()).not.toContain('retomar');
  });

  it('410: avisa "link expirado ou já usado", abre o configurador do zero e tira o token', async () => {
    resumeSignupOrder.mockRejectedValue(http(410, { code: 'SIGNUP_RESUME_INVALID' }));
    render(pageTree('/criar-conta?retomar=tok64'));

    expect((await screen.findByTestId('resume-invalid')).textContent).toContain(t.resume.invalid);
    expect((await screen.findByTestId('plan-stub')).textContent).toBe('default');
    expect(lastInitial()).toBeUndefined();
    expect(loc()).not.toContain('retomar');
    expect(resumeSignupOrder).toHaveBeenCalledTimes(1);
  });

  it('429: mostra a espera, mantém o token e, passada a espera, "Tentar de novo" retoma', async () => {
    resumeSignupOrder.mockRejectedValueOnce(http(429, { errors: { retryAfterSeconds: 1 } }));
    resumeSignupOrder.mockResolvedValue(selection());
    render(pageTree('/criar-conta?retomar=tok64'));

    const box = await screen.findByTestId('resume-failed');
    expect(box.textContent).toContain(t.errors.rateLimitedWait.replace('{time}', '1 s'));
    expect(loc()).toContain('retomar=tok64');
    expect(screen.queryByTestId('resume-retry')).toBeNull();

    const button = await screen.findByTestId('resume-retry', {}, { timeout: 3000 });
    expect(button.textContent).toContain(t.errors.retry);
    fireEvent.click(button);

    await screen.findByText('Deluxe');
    expect(resumeSignupOrder).toHaveBeenCalledTimes(2);
    expect(lastInitial()?.plan).toBe('Deluxe');
    expect(screen.queryByTestId('resume-failed')).toBeNull();
    expect(loc()).not.toContain('retomar');
  });

  it('falha de rede: mensagem e "Tentar de novo" na hora', async () => {
    resumeSignupOrder.mockRejectedValue(new Error('network'));
    render(pageTree('/criar-conta?retomar=tok64'));
    expect((await screen.findByTestId('resume-failed')).textContent).toContain(t.resume.failed);
    expect(await screen.findByTestId('resume-retry')).toBeTruthy();
    expect(loc()).toContain('retomar=tok64');
  });

  it('recarregar com a seleção já recebida não consome o token de novo', async () => {
    // 1ª abertura: o catálogo ainda carrega; a seleção chega e fica guardada (sem o token)
    catalogState.settled = false;
    resumeSignupOrder.mockResolvedValue(selection());
    const first = render(pageTree('/criar-conta?retomar=tok64'));
    await vi.waitFor(() => expect(sessionStorage.getItem(RESUME_KEY)).not.toBeNull());
    expect(resumeSignupOrder).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(RESUME_KEY)).not.toContain('tok64');
    first.unmount();

    // recarregou com o mesmo link: não chama de novo e aplica a seleção guardada
    catalogState.settled = true;
    render(pageTree('/criar-conta?retomar=tok64'));
    await screen.findByText('Deluxe');
    expect(resumeSignupOrder).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(RESUME_KEY)).toBeNull();
    expect(loc()).not.toContain('retomar');
  });

  it('sem o parâmetro, não chama o endpoint', async () => {
    render(pageTree('/criar-conta'));
    expect((await screen.findByTestId('plan-stub')).textContent).toBe('default');
    expect(resumeSignupOrder).not.toHaveBeenCalled();
  });
});
