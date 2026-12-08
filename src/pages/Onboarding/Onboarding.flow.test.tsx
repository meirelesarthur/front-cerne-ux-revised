// @vitest-environment jsdom
// F5/T955-F1/F2 — orquestração de `/criar-conta` em 4 passos (Plano, Conta, Contratante, Pagamento):
// passos lineares e bloqueados, voltar do pagamento ao contratante sem perder dados, Stripe Embedded
// Checkout (201: sessão criada ao entrar no passo, reaproveitada em "voltar e revisar",
// `onComplete` → `/complete` → login automático, fallback, estorno e erros do checkout) e 202 neutro
// (envio por e-mail, `SIGNUP_CHECKOUT_ENABLED=false`) → "Confira seu e-mail" no passo 4:
// `website:""`, versões do `legal`, 409 QUOTE_CHANGED reconfirma, 422 volta ao passo do campo, CONSENT_VERSION_OUTDATED recarrega o
// legal, 429 mostra espera, rascunho sem senha, clientSecret/claimToken fora de qualquer storage.
// Passo do configurador e formulários de conta/contratante são STUBS (testados à parte); o Stripe
// (`@stripe/react-stripe-js`) é mockado; o polling do `/complete` é testado em `useCompleteSignup.test`.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { getLanguageRouter } from '@/utils/get-language-route';

import { languageContextTypes } from '@/constants/languages';

import { DRAFT_KEY } from './types';

import type { OnboardingOrder } from '@/pages/Planos/Contratacao/order';

// `useNavigate` do componente é um espião (login etc.); o histórico real do `MemoryRouter` é
// dirigido pela sonda (`HistoryProbe`) com o `useNavigate` verdadeiro: voltar/avançar do navegador.
const actualRouter = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
let history: { back: () => void; forward: () => void } = {
  back: () => undefined,
  forward: () => undefined,
};

function HistoryProbe() {
  const go = actualRouter.useNavigate();
  const location = useLocation();
  history = { back: () => go(-1), forward: () => go(1) };
  return <div data-testid="loc">{location.pathname + location.search}</div>;
}

const lang = getLanguageRouter(languageContextTypes.BR)!;
const t = lang.subscription.signup;
const navigate = vi.fn();
const startSignupCheckout = vi.fn();
const getSignupCheckoutStatus = vi.fn();
const completeResult = vi.fn();
const completeExternalLogin = vi.fn();
const authState = { isAuthenticated: false };
const captchaState = { enabled: false };
let checkoutOptions: { clientSecret: string; onComplete: () => void } | null = null;
const resendSignupConfirmation = vi.fn();
const legalRefetch = vi.fn();
const billingRefetch = vi.fn();
const billingState = { isLoading: false, isError: false, publishableKey: 'pk_test_1' };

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
let currentOrder: OnboardingOrder = ORDER;
/** `initialOrder` recebido pela etapa Plano a cada montagem (K-02). */
const planInitialOrders: (OnboardingOrder | undefined)[] = [];
let contractorToSubmit: typeof CONTRACTOR;
/** Props de senha/aceite que a Conta recebeu a cada montagem (K-11). */
const accountProps: { initialSecret: unknown; initialAccepted: unknown }[] = [];

const CONTRACTOR = {
  document: '12.345.678/0001-95',
  legalName: 'Santa Fé Ltda',
  tradeName: '',
  phone: '',
  cellphone: '(65) 99999-0000',
  contactName: 'Maria',
  zip: '78000-000',
  street: 'Rodovia',
  number: 'S/N',
  complement: '',
  district: '',
  cityIbge: '5103403',
  cityLabel: 'Cuiabá — MT',
};

vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ languageGB: lang }) }));
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigate };
});
vi.mock('@/services/v2/Signup/signup-public-service', () => ({
  startSignupCheckout: (...a: unknown[]) => startSignupCheckout(...a),
  resendSignupConfirmation: (...a: unknown[]) => resendSignupConfirmation(...a),
  getSignupCheckoutStatus: (...a: unknown[]) => getSignupCheckoutStatus(...a),
}));
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    isAuthenticated: authState.isAuthenticated,
    completeExternalLogin: (...a: unknown[]) => completeExternalLogin(...a),
  }),
}));
// ON-1C: a celebração em tela cheia (`PaymentSuccessOverlay`, ~4,8 s de animação) vira um dublê que
// mostra os textos e chama `onFinish` na montagem — o login automático continua acontecendo só
// depois da celebração, como no app (a sessão é gravada no `onFinish`).
const overlayFinished = vi.fn();
vi.mock('@/components/ui/PaymentSuccessOverlay', async () => {
  const { useEffect } = await import('react');
  return {
    PaymentSuccessOverlay: ({
      title,
      createdLabel,
      enteringLabel,
      onFinish,
    }: {
      title: string;
      createdLabel: string;
      enteringLabel: string;
      onFinish: () => void;
    }) => {
      useEffect(() => {
        overlayFinished();
        onFinish();
        // dispara uma vez por montagem, como o componente real
      }, []);
      return (
        <div data-testid="payment-success-overlay">
          {title} {createdLabel} · {enteringLabel}
        </div>
      );
    },
  };
});
vi.mock('./useCompleteSignup', () => ({
  useCompleteSignup: () => ({
    complete: (...a: unknown[]) => completeResult(...a),
    cancel: vi.fn(),
    isPending: false,
  }),
}));
vi.mock('@/lib/stripe', () => ({
  getStripePromise: (key: string) => Promise.resolve({ key }),
}));
vi.mock('@stripe/react-stripe-js', () => ({
  EmbeddedCheckoutProvider: ({
    children,
    options,
  }: {
    children: React.ReactNode;
    options: { clientSecret: string; onComplete: () => void };
  }) => {
    checkoutOptions = options;
    return <div data-testid="stripe-provider">{children}</div>;
  },
  EmbeddedCheckout: () => <div data-testid="stripe-embedded" />,
}));
vi.mock('./useBillingConfig', () => ({
  useBillingConfig: () => ({
    isLoading: billingState.isLoading,
    isError: billingState.isError,
    data:
      billingState.isLoading || billingState.isError
        ? undefined
        : { publishableKey: billingState.publishableKey, currency: 'brl' },
    refetch: billingRefetch,
  }),
}));
vi.mock('@/pages/Planos/Contratacao/useSubscriptionCatalog', () => ({
  useSubscriptionCatalog: () => ({ data: { version: 'cat-v1' } }),
}));
vi.mock('./useSignupLegal', () => ({
  useSignupLegal: () => ({
    data: {
      terms: { version: '2026-10-30', url: 'https://x/t' },
      privacy: { version: '2026-10-31', url: 'https://x/p' },
      supportUrl: 'https://wa.me/5565999990000',
      captcha: { enabled: captchaState.enabled, siteKey: null },
    },
    isLoading: false,
    isError: false,
    refetch: legalRefetch,
  }),
}));
vi.mock('@/pages/Planos/Contratacao', () => ({
  default: ({
    onboarding,
  }: {
    onboarding: { initialOrder?: OnboardingOrder; onContinue: (o: OnboardingOrder) => void };
  }) => {
    planInitialOrders.push(onboarding.initialOrder);
    return <button onClick={() => onboarding.onContinue(currentOrder)}>stub-plan-continue</button>;
  },
}));
vi.mock('./steps/StepAccount', () => ({
  StepAccount: ({
    onSubmit,
    serverErrors,
    initialSecret,
    initialAccepted,
    onDraftChange,
  }: {
    onSubmit: (a: unknown, c: unknown) => void;
    serverErrors: Record<string, string>;
    initialSecret?: unknown;
    initialAccepted?: unknown;
    onDraftChange?: (d: { name: string; email: string }) => void;
  }) => {
    accountProps.push({ initialSecret, initialAccepted });
    return (
      <div>
        <div data-testid="account-errors">{JSON.stringify(serverErrors)}</div>
        <button
          onClick={() =>
            onDraftChange?.({ name: 'Maria Digitando', email: 'digitando@exemplo.com' })
          }
        >
          stub-account-type
        </button>
        <button
          onClick={() =>
            onSubmit(
              {
                name: 'Maria',
                email: 'maria@exemplo.com.br',
                password: 'Senha2026',
                passwordConfirmation: 'Senha2026',
              },
              { marketing: true }
            )
          }
        >
          stub-account-submit
        </button>
      </div>
    );
  },
}));
vi.mock('./steps/StepContractor', () => ({
  StepContractor: ({ onSubmit }: { onSubmit: (c: unknown) => void }) => (
    <button onClick={() => onSubmit(contractorToSubmit)}>stub-contractor-submit</button>
  ),
}));

import Onboarding from './index';

const http = (status: number, data: unknown = {}) =>
  Object.assign(new Error('x'), { isAxiosError: true, response: { status, data } });

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
});

const pageTree = (initialEntry = '/criar-conta') => (
  <MemoryRouter initialEntries={[initialEntry]}>
    <QueryClientProvider client={queryClient}>
      <ChakraProvider value={system}>
        <HistoryProbe />
        <Onboarding />
      </ChakraProvider>
    </QueryClientProvider>
  </MemoryRouter>
);

function renderPage(initialEntry = '/criar-conta') {
  return render(pageTree(initialEntry));
}

const loc = () => screen.getByTestId('loc').textContent;

const session = (over: Record<string, unknown> = {}) => ({
  data: {
    signupUuid: 'u-1',
    claimToken: 'claim-1',
    clientSecret: 'cs_test_secret',
    expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    billingCycle: 'monthly',
    amountDueCents: 189800,
    currency: 'brl',
    ...over,
  },
});

const status = (value: string) => ({ data: { status: value } });

const PROVISIONED = {
  kind: 'provisioned',
  data: {
    status: 'provisioned',
    login: { token: 'tok', active_farm_uuid: null, accessState: 'active' },
    tenant: { uuid: 't-1', name: 'Santa Fé Ltda' },
    subscription: {
      uuid: 's-1',
      status: 'active',
      billingCycle: 'monthly',
      paidThrough: '2026-12-10',
    },
  },
};

/** Chega ao passo 4 e espera o Embedded Checkout montar. */
async function reachCheckout() {
  renderPage();
  await goToPayment();
  await screen.findByTestId('stripe-provider');
}

/** Dispara o `onComplete` do Embedded Checkout (pagamento confirmado pelo Stripe). */
async function payAndComplete() {
  await act(async () => {
    checkoutOptions?.onComplete();
  });
}

async function goToContractor() {
  fireEvent.click(screen.getByText('stub-plan-continue'));
  fireEvent.click(screen.getByText('stub-account-submit'));
  return screen.findByText('stub-contractor-submit');
}

/** Contratante preenchido → passo 4 (pagamento). */
async function goToPayment() {
  await goToContractor();
  fireEvent.click(screen.getByText('stub-contractor-submit'));
}

/** Cadastro por e-mail: o servidor responde 202 e o passo 4 vira "Confira seu e-mail". */
async function enterPayment() {
  renderPage();
  await goToPayment();
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  [
    navigate,
    startSignupCheckout,
    getSignupCheckoutStatus,
    completeResult,
    completeExternalLogin,
    resendSignupConfirmation,
    legalRefetch,
    billingRefetch,
    overlayFinished,
  ].forEach((m) => m.mockReset());
  startSignupCheckout.mockImplementation(async () => session());
  getSignupCheckoutStatus.mockImplementation(async () => status('awaiting_payment'));
  completeExternalLogin.mockResolvedValue(undefined);
  currentOrder = ORDER;
  planInitialOrders.length = 0;
  accountProps.length = 0;
  contractorToSubmit = CONTRACTOR;
  checkoutOptions = null;
  authState.isAuthenticated = false;
  captchaState.enabled = false;
  billingState.isLoading = false;
  billingState.isError = false;
  billingState.publishableKey = 'pk_test_1';
});
afterEach(() => cleanup());

describe('Onboarding (/criar-conta)', () => {
  it('passos posteriores ficam bloqueados até o plano ser escolhido; o suporte está visível', () => {
    renderPage();
    expect((document.getElementById('signup-step-account') as HTMLButtonElement).disabled).toBe(
      true
    );
    expect((document.getElementById('signup-step-contractor') as HTMLButtonElement).disabled).toBe(
      true
    );
    expect((document.getElementById('signup-step-payment') as HTMLButtonElement).disabled).toBe(
      true
    );
    expect(screen.getByTestId('signup-support')).toBeTruthy();
  });

  it('são 4 passos, na ordem Plano, Conta, Contratante, Pagamento (sem Teste grátis nem E-mail)', () => {
    renderPage();
    const ids = Array.from(document.querySelectorAll('[role="tab"]')).map((el) => el.id);
    expect(ids).toEqual([
      'signup-step-plan',
      'signup-step-account',
      'signup-step-contractor',
      'signup-step-payment',
    ]);
    expect(document.getElementById('signup-step-trial')).toBeNull();
    expect(document.getElementById('signup-step-email')).toBeNull();
    expect(document.getElementById('signup-step-payment')?.textContent).toContain(t.steps.payment);
  });

  it('o contratante avança ao pagamento e o 201 monta o Embedded Checkout', async () => {
    renderPage();
    await goToPayment();
    expect(await screen.findByTestId('stripe-provider')).toBeTruthy();
    expect(screen.getByRole('heading', { name: t.payment.title })).toBeTruthy();
    expect(startSignupCheckout).toHaveBeenCalledTimes(1);
    expect((document.getElementById('signup-step-payment') as HTMLButtonElement).disabled).toBe(
      false
    );
    // resumo: valor de agora vem do pedido (sem "teste grátis")
    expect(screen.getByText(t.summary.cycleMonthly)).toBeTruthy();
  });

  it('pagamento: erro da configuração pública mostra a mensagem e "Tentar de novo"', async () => {
    billingState.isError = true;
    renderPage();
    await goToPayment();
    expect((await screen.findByTestId('signup-payment-error')).textContent).toContain(
      t.payment.configError
    );
    fireEvent.click(screen.getByText(t.payment.configRetry));
    expect(billingRefetch).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('stripe-provider')).toBeNull();
    expect(startSignupCheckout).not.toHaveBeenCalled(); // sem chave pública não há sessão
  });

  it('pagamento: carregando a configuração mostra o estado de carregamento', async () => {
    billingState.isLoading = true;
    renderPage();
    await goToPayment();
    expect(await screen.findByTestId('signup-payment-loading')).toBeTruthy();
  });

  it('do pagamento dá para voltar ao contratante (dados mantidos) e revisar', async () => {
    renderPage();
    await goToPayment();
    await screen.findByTestId('stripe-provider');
    fireEvent.click(screen.getByText(`← ${t.back}`));
    expect(await screen.findByText('stub-contractor-submit')).toBeTruthy();
    // o passo 4 continua liberado (contratante já preenchido)
    expect((document.getElementById('signup-step-payment') as HTMLButtonElement).disabled).toBe(
      false
    );
  });

  it('voltar ao Plano reabre o configurador com o pedido salvo (K-02), pelo indicador de etapas', async () => {
    renderPage();
    expect(planInitialOrders.at(-1)).toBeUndefined(); // 1ª vez: sem pedido
    await goToContractor();
    fireEvent.click(document.getElementById('signup-step-plan') as HTMLButtonElement);
    await screen.findByText('stub-plan-continue');
    expect(planInitialOrders.at(-1)).toEqual(ORDER);
  });

  it('voltar ao Plano reabre com o pedido salvo também pelo "← Voltar" repetido (K-02)', async () => {
    renderPage();
    await goToContractor();
    fireEvent.click(screen.getByText(`← ${t.back}`));
    await screen.findByText('stub-account-submit');
    fireEvent.click(screen.getByText(`← ${t.back}`));
    await screen.findByText('stub-plan-continue');
    expect(planInitialOrders.at(-1)).toEqual(ORDER);
  });

  it('A3-06: nome e e-mail digitados vão ao rascunho da sessão antes do envio, sem senha', async () => {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ step: 'account', order: ORDER }));
    renderPage();
    fireEvent.click(screen.getByText('stub-account-type'));
    await waitFor(() => expect(sessionStorage.getItem(DRAFT_KEY) ?? '').toContain('digitando@'));
    const saved = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? '{}');
    expect(saved.account).toEqual({ name: 'Maria Digitando', email: 'digitando@exemplo.com' });
    expect(saved.step).toBe('account');
    expect(JSON.stringify(saved)).not.toContain('assword');

    // "recarregar": uma nova montagem restaura a conta do rascunho
    cleanup();
    renderPage();
    expect(screen.getByText('stub-account-submit')).toBeTruthy();
    const lastSaved = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? '{}');
    expect(lastSaved.account.email).toBe('digitando@exemplo.com');
  });

  it('rascunho antigo com step "trial" ou "email" volta para a conta', () => {
    for (const old of ['trial', 'email']) {
      sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ step: old, order: ORDER, account: { name: 'Maria', email: 'm@x.com' } })
      );
      renderPage();
      expect(screen.getByText('stub-account-submit')).toBeTruthy();
      cleanup();
    }
  });

  it('fluxo completo: envia com website "", versões do legal, catálogo e marketing; 202 → Confira seu e-mail', async () => {
    let resolveSubmit: (v: unknown) => void = () => undefined;
    startSignupCheckout.mockReturnValue(new Promise((resolve) => (resolveSubmit = resolve)));
    renderPage();
    await goToContractor();

    // o rascunho já existe, mas sem senha
    expect(sessionStorage.getItem(DRAFT_KEY)).toBeTruthy();
    expect(sessionStorage.getItem(DRAFT_KEY)).not.toContain('Senha2026');

    fireEvent.click(screen.getByText('stub-contractor-submit'));

    // LGPD: com o envio em andamento, o rascunho NÃO ganhou documento, celular nem endereço
    await waitFor(() => expect(startSignupCheckout).toHaveBeenCalledTimes(1));
    const draftRaw = sessionStorage.getItem(DRAFT_KEY) ?? '';
    for (const secret of ['12.345.678/0001-95', '99999-0000', 'Rodovia', '5103403'])
      expect(draftRaw).not.toContain(secret);
    // M1: a cópia de outra aba (localStorage) segue a mesma regra de LGPD
    const copyRaw = localStorage.getItem('cerne-signup-abandoned-v1') ?? '';
    for (const secret of ['Senha2026', '12.345.678/0001-95', '99999-0000', 'Rodovia', '5103403'])
      expect(copyRaw).not.toContain(secret);

    resolveSubmit({ data: { emailHint: 'm***@exemplo.com.br', expiresInHours: 24 } });

    await screen.findByTestId('signup-check-email');
    expect(startSignupCheckout).toHaveBeenCalledTimes(1);
    const payload = startSignupCheckout.mock.calls[0][0];
    expect(payload.website).toBe('');
    expect(payload.selection).toMatchObject({
      tier: 'Deluxe',
      measure: 'cab',
      heads: 1200,
      catalogVersion: 'cat-v1',
      expectedTotalMonth: 1898,
      modules: ['fiscal'],
    });
    expect(payload.consents).toEqual({
      termsVersion: '2026-10-30',
      privacyVersion: '2026-10-31',
      marketing: true,
    });
    expect(payload.account.password).toBe('Senha2026');
    expect(payload.contractor.address.cityIbge).toBe('5103403');

    // 202 neutro: dica do e-mail, 24 h; rascunho limpo; nenhum checkout montado
    expect(
      screen.getByText(
        t.email.body.replace('{email}', 'm***@exemplo.com.br').replace('{hours}', '24')
      )
    ).toBeTruthy();
    expect(screen.queryByTestId('stripe-provider')).toBeNull();
    expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull();
    // M1: a cópia de retomada em outra aba também some, e nunca guardou senha/documento/endereço
    expect(localStorage.getItem('cerne-signup-abandoned-v1')).toBeNull();
  });

  it('409 QUOTE_CHANGED: mostra valor antigo e novo e reenvia com o novo total ao confirmar', async () => {
    startSignupCheckout
      .mockRejectedValueOnce(
        http(409, { code: 'QUOTE_CHANGED', data: { quote: { totalMonth: 2100 } } })
      )
      .mockResolvedValueOnce({ data: { emailHint: 'm***@x.com', expiresInHours: 24 } });
    await enterPayment();

    await screen.findByTestId('signup-quote-changed');
    fireEvent.click(screen.getByText(t.errors.quoteChangedConfirm));

    await screen.findByTestId('signup-check-email');
    expect(startSignupCheckout).toHaveBeenCalledTimes(2);
    expect(startSignupCheckout.mock.calls[1][0].selection.expectedTotalMonth).toBe(2100);
  });

  it('422 por campo volta ao passo da conta com o erro no campo', async () => {
    startSignupCheckout.mockRejectedValue(
      http(422, { errors: { 'account.email': ['E-mail inválido'] } })
    );
    await enterPayment();

    await waitFor(() =>
      expect(screen.getByTestId('account-errors').textContent).toContain('E-mail inválido')
    );
  });

  it('422 CONSENT_VERSION_OUTDATED recarrega o legal e volta à conta', async () => {
    startSignupCheckout.mockRejectedValue(
      http(422, { errors: { code: ['CONSENT_VERSION_OUTDATED'] } })
    );
    await enterPayment();

    await screen.findByTestId('account-errors');
    expect(legalRefetch).toHaveBeenCalled();
    expect(screen.getByTestId('signup-form-error').textContent).toContain(t.errors.consentOutdated);
  });

  it('429 mostra a mensagem de espera e permanece no passo', async () => {
    startSignupCheckout.mockRejectedValue(http(429));
    await enterPayment();

    await waitFor(() =>
      expect(screen.getByTestId('signup-form-error').textContent).toContain(t.errors.rateLimited)
    );
    expect(screen.queryByTestId('stripe-provider')).toBeNull();
  });

  it('"Já tenho conta" leva ao login', () => {
    renderPage();
    fireEvent.click(screen.getByText(t.enter));
    expect(navigate).toHaveBeenCalledWith('/login');
  });
});

describe('Onboarding — passo 4: Stripe Embedded Checkout (T955-F2)', () => {
  it('ao entrar no passo pede a sessão e monta o checkout só com o clientSecret', async () => {
    let resolveStart: (v: unknown) => void = () => undefined;
    startSignupCheckout.mockImplementation(
      () => new Promise((resolve) => (resolveStart = resolve))
    );
    renderPage();
    await goToPayment();

    // sessão sendo criada: carregando, sem checkout
    expect(await screen.findByTestId('signup-checkout-starting')).toBeTruthy();
    expect(screen.queryByTestId('stripe-provider')).toBeNull();
    await waitFor(() => expect(startSignupCheckout).toHaveBeenCalledTimes(1));

    resolveStart(session());
    await screen.findByTestId('stripe-provider');
    expect(screen.getByTestId('stripe-embedded')).toBeTruthy();
    expect(checkoutOptions?.clientSecret).toBe('cs_test_secret');
    expect(screen.queryByTestId('signup-checkout-starting')).toBeNull();

    // o mesmo corpo do cadastro: honeypot vazio, seleção, versões do legal, senha, contratante
    const payload = startSignupCheckout.mock.calls[0][0];
    expect(payload.website).toBe('');
    expect(payload.selection).toMatchObject({
      tier: 'Deluxe',
      catalogVersion: 'cat-v1',
      expectedTotalMonth: 1898,
    });
    expect(payload.consents).toEqual({
      termsVersion: '2026-10-30',
      privacyVersion: '2026-10-31',
      marketing: true,
    });
    expect(payload.account.password).toBe('Senha2026');
    expect(payload.contractor.address.cityIbge).toBe('5103403');
    expect(payload.captchaToken).toBeUndefined();
  });

  it('clientSecret e claimToken nunca vão a sessionStorage, localStorage nem ao rascunho', async () => {
    await reachCheckout();
    const dump = JSON.stringify({ ...sessionStorage }) + JSON.stringify({ ...localStorage });
    expect(dump).not.toContain('cs_test_secret');
    expect(dump).not.toContain('claim-1');
    // a senha também fica só em memória
    expect(dump).not.toContain('Senha2026');
  });

  it('voltar e revisar sem mudança reaproveita a sessão: sem novo POST', async () => {
    await reachCheckout();
    fireEvent.click(screen.getByText(`← ${t.back}`));
    await screen.findByText('stub-contractor-submit');
    expect(screen.queryByTestId('stripe-provider')).toBeNull(); // desmontou ao sair do passo

    fireEvent.click(screen.getByText('stub-contractor-submit'));
    await screen.findByTestId('stripe-provider');

    expect(startSignupCheckout).toHaveBeenCalledTimes(1);
    expect(checkoutOptions?.clientSecret).toBe('cs_test_secret');
  });

  it('voltar, mudar um dado do contratante e seguir faz um novo POST (nova sessão)', async () => {
    startSignupCheckout
      .mockImplementationOnce(async () => session())
      .mockImplementationOnce(async () =>
        session({ signupUuid: 'u-2', claimToken: 'claim-2', clientSecret: 'cs_test_novo' })
      );
    await reachCheckout();
    fireEvent.click(screen.getByText(`← ${t.back}`));
    await screen.findByText('stub-contractor-submit');

    contractorToSubmit = { ...CONTRACTOR, legalName: 'Santa Fé Agropecuária Ltda' };
    fireEvent.click(screen.getByText('stub-contractor-submit'));

    await waitFor(() => expect(startSignupCheckout).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(checkoutOptions?.clientSecret).toBe('cs_test_novo'));
    expect(startSignupCheckout.mock.calls[1][0].contractor.legalName).toBe(
      'Santa Fé Agropecuária Ltda'
    );
  });

  it('sessão com menos de 5 minutos de validade é refeita ao voltar ao passo', async () => {
    startSignupCheckout
      .mockImplementationOnce(async () =>
        session({ expiresAt: new Date(Date.now() + 2 * 60 * 1000).toISOString() })
      )
      .mockImplementationOnce(async () => session({ clientSecret: 'cs_test_novo' }));
    await reachCheckout();
    fireEvent.click(screen.getByText(`← ${t.back}`));
    await screen.findByText('stub-contractor-submit');
    fireEvent.click(screen.getByText('stub-contractor-submit'));

    await waitFor(() => expect(startSignupCheckout).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(checkoutOptions?.clientSecret).toBe('cs_test_novo'));
  });

  it('onComplete: "Confirmando pagamento…", conclui com o uuid e o claim da sessão e grava o login', async () => {
    let resolveComplete: (v: unknown) => void = () => undefined;
    completeResult.mockImplementation(() => new Promise((resolve) => (resolveComplete = resolve)));
    authState.isAuthenticated = true;
    await reachCheckout();
    // M1: durante o pedido existe a cópia (só plano/nome/e-mail) para retomar em outra aba
    expect(localStorage.getItem('cerne-signup-abandoned-v1')).not.toBeNull();

    await payAndComplete();
    expect(await screen.findByTestId('signup-payment-confirming')).toBeTruthy();
    // M1: pagamento recebido → a cópia some
    expect(localStorage.getItem('cerne-signup-abandoned-v1')).toBeNull();
    expect(screen.queryByTestId('stripe-provider')).toBeNull();
    expect(completeResult).toHaveBeenCalledWith('u-1', 'claim-1');
    // pagamento feito: a navegação fica travada (sem "Voltar")
    expect(screen.queryByText(`← ${t.back}`)).toBeNull();
    expect((document.getElementById('signup-step-contractor') as HTMLButtonElement).disabled).toBe(
      true
    );

    await act(async () => {
      resolveComplete(PROVISIONED);
    });

    await waitFor(() => expect(completeExternalLogin).toHaveBeenCalledTimes(1));
    expect(completeExternalLogin).toHaveBeenCalledWith(PROVISIONED.data.login);
    // ON-1C (D-ON-17): a celebração aparece antes do login, com "Conta criada · entrando no Cerne…"
    expect(overlayFinished).toHaveBeenCalledTimes(1);
    const overlay = screen.getByTestId('payment-success-overlay');
    expect(overlay.textContent).toContain(t.success.created);
    expect(overlay.textContent).toContain(t.success.entering);
    // com a sessão propagada, sai do cadastro (a PublicRoute também redireciona)
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/', { replace: true }));
    // rascunho, senha e segredos limpos
    expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull();
    const dump = JSON.stringify({ ...sessionStorage }) + JSON.stringify({ ...localStorage });
    expect(dump).not.toContain('cs_test_secret');
    expect(dump).not.toContain('claim-1');
  });

  it('só navega depois que a sessão foi gravada e propagada (isAuthenticated)', async () => {
    completeResult.mockResolvedValue(PROVISIONED);
    authState.isAuthenticated = false;
    await reachCheckout();

    await payAndComplete();

    await waitFor(() => expect(completeExternalLogin).toHaveBeenCalledTimes(1));
    expect(navigate).not.toHaveBeenCalled();
  });

  it('tempo esgotado: "Pagamento recebido" + botão de login com o e-mail; sem voltar', async () => {
    completeResult.mockResolvedValue({ kind: 'timeout' });
    await reachCheckout();

    await payAndComplete();

    const box = await screen.findByTestId('signup-payment-fallback');
    expect(box.textContent).toContain(t.payment.fallbackTitle);
    expect(box.textContent).toContain(t.payment.fallbackBody);
    expect(completeExternalLogin).not.toHaveBeenCalled();
    expect(screen.queryByText(`← ${t.back}`)).toBeNull();
    // suporte visível
    expect(screen.getByTestId('signup-support')).toBeTruthy();

    fireEvent.click(within(box).getByText(t.payment.fallbackLogin));
    expect(navigate).toHaveBeenCalledWith('/login?email=maria%40exemplo.com.br');
    expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull();
  });

  it('410 (claim vencido ou já usado) cai no mesmo fallback do tempo esgotado', async () => {
    completeResult.mockResolvedValue({ kind: 'invalid' });
    await reachCheckout();

    await payAndComplete();

    expect(await screen.findByTestId('signup-payment-fallback')).toBeTruthy();
    expect(completeExternalLogin).not.toHaveBeenCalled();
  });

  it('409 SIGNUP_PAYMENT_REFUNDED: mensagem de estorno e suporte, sem botão de login', async () => {
    completeResult.mockResolvedValue({ kind: 'refunded' });
    await reachCheckout();

    await payAndComplete();

    const box = await screen.findByTestId('signup-payment-refunded');
    expect(box.textContent).toContain(t.payment.refundedTitle);
    expect(box.textContent).toContain(t.payment.refundedBody);
    expect(within(box).queryByText(t.payment.fallbackLogin)).toBeNull();
    expect(screen.getByTestId('signup-support')).toBeTruthy();
    expect(completeExternalLogin).not.toHaveBeenCalled();
  });

  it('erro ao gravar a sessão depois de pago cai no fallback (a conta já existe)', async () => {
    completeResult.mockResolvedValue(PROVISIONED);
    completeExternalLogin.mockRejectedValue(new Error('perfil'));
    await reachCheckout();

    await payAndComplete();

    expect(await screen.findByTestId('signup-payment-fallback')).toBeTruthy();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('409 SIGNUP_IDENTITY_UNAVAILABLE leva ao Contratante (D-111-05) com a mensagem única e o atalho "Esqueci minha senha"', async () => {
    startSignupCheckout.mockRejectedValue(http(409, { code: 'SIGNUP_IDENTITY_UNAVAILABLE' }));
    renderPage();
    await goToPayment();

    await screen.findByText('stub-contractor-submit');
    expect(screen.getByTestId('signup-form-error').textContent).toContain(
      t.errors.identityUnavailable
    );
    expect(screen.queryByTestId('stripe-provider')).toBeNull();
    fireEvent.click(screen.getByTestId('signup-identity-forgot'));
    expect(navigate).toHaveBeenCalledWith('/forgot-password');
  });

  it('409 SIGNUP_ALREADY_PAID leva ao login com o e-mail', async () => {
    startSignupCheckout.mockRejectedValue(http(409, { code: 'SIGNUP_ALREADY_PAID' }));
    renderPage();
    await goToPayment();

    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith('/login?email=maria%40exemplo.com.br')
    );
    expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull();
  });

  it('503 BILLING_UNAVAILABLE: "pagamento indisponível agora", suporte e nova tentativa', async () => {
    startSignupCheckout
      .mockRejectedValueOnce(http(503, { code: 'BILLING_UNAVAILABLE' }))
      .mockImplementationOnce(async () => session());
    renderPage();
    await goToPayment();

    const box = await screen.findByTestId('signup-checkout-error');
    expect(box.textContent).toContain(t.payment.checkoutUnavailable);
    expect(screen.getByTestId('signup-support')).toBeTruthy();
    expect(screen.queryByTestId('stripe-provider')).toBeNull();

    fireEvent.click(screen.getByText(t.payment.checkoutRetry));
    await screen.findByTestId('stripe-provider');
    expect(startSignupCheckout).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId('signup-checkout-error')).toBeNull();
  });

  it('erro genérico ao criar a sessão: mensagem, "Tentar de novo" e permanece no passo', async () => {
    startSignupCheckout
      .mockRejectedValueOnce(http(500))
      .mockImplementationOnce(async () => session());
    renderPage();
    await goToPayment();

    expect((await screen.findByTestId('signup-checkout-error')).textContent).toContain(
      t.payment.checkoutError
    );
    expect(screen.getByTestId('signup-form-error').textContent).toContain(t.errors.generic);

    fireEvent.click(screen.getByText(t.payment.checkoutRetry));
    await screen.findByTestId('stripe-provider');
    // a nova tentativa limpa o erro do formulário
    expect(screen.queryByTestId('signup-form-error')).toBeNull();
  });

  it('429 mostra só a mensagem de espera (sem o painel "Não foi possível preparar o pagamento")', async () => {
    startSignupCheckout.mockRejectedValueOnce(http(429));
    renderPage();
    await goToPayment();

    await waitFor(() =>
      expect(screen.getByTestId('signup-form-error').textContent).toContain(t.errors.rateLimited)
    );
    expect(screen.queryByTestId('signup-checkout-error')).toBeNull();
    expect(screen.queryByText(t.payment.checkoutError)).toBeNull();
    // FE-07: o único "Tentar de novo" é o do alerta do topo (depois da espera), não o do painel
    expect(screen.queryAllByText(t.payment.checkoutRetry)).toHaveLength(1);
    expect(within(screen.getByTestId('signup-form-error')).getByText(t.errors.retry)).toBeTruthy();
    expect(screen.queryByTestId('signup-checkout-starting')).toBeNull();
    expect(screen.queryByTestId('stripe-provider')).toBeNull();
  });

  it('409 QUOTE_CHANGED no checkout: mostra os valores e refaz a sessão com o novo total', async () => {
    startSignupCheckout
      .mockRejectedValueOnce(
        http(409, { code: 'QUOTE_CHANGED', data: { quote: { totalMonth: 2100 } } })
      )
      .mockImplementationOnce(async () => session());
    renderPage();
    await goToPayment();

    await screen.findByTestId('signup-quote-changed');
    expect(screen.queryByTestId('signup-checkout-error')).toBeNull(); // o alerta tem as ações
    fireEvent.click(screen.getByText(t.errors.quoteChangedConfirm));

    await screen.findByTestId('stripe-provider');
    expect(startSignupCheckout).toHaveBeenCalledTimes(2);
    expect(startSignupCheckout.mock.calls[1][0].selection.expectedTotalMonth).toBe(2100);
    expect(screen.queryByTestId('signup-quote-changed')).toBeNull();
  });

  it('422 por campo volta ao passo do campo (sem checkout)', async () => {
    startSignupCheckout.mockRejectedValue(
      http(422, { errors: { 'account.email': ['E-mail inválido'] } })
    );
    renderPage();
    await goToPayment();

    await waitFor(() =>
      expect(screen.getByTestId('account-errors').textContent).toContain('E-mail inválido')
    );
    expect(screen.queryByTestId('stripe-provider')).toBeNull();
  });

  it('CAPTCHA ligado e sem token válido: volta à conta sem pedir a sessão', async () => {
    captchaState.enabled = true;
    renderPage();
    await goToPayment();

    await waitFor(() =>
      expect(screen.getByTestId('account-errors').textContent).toContain(t.account.errors.captcha)
    );
    expect(startSignupCheckout).not.toHaveBeenCalled();
  });

  it('chave pública ausente na configuração: não pede a sessão e oferece nova tentativa', async () => {
    billingState.publishableKey = '';
    renderPage();
    await goToPayment();

    expect((await screen.findByTestId('signup-payment-error')).textContent).toContain(
      t.payment.configError
    );
    expect(startSignupCheckout).not.toHaveBeenCalled();
  });

  it('a configuração que chega depois de entrar no passo dispara o pedido da sessão uma vez', async () => {
    billingState.isLoading = true;
    const view = renderPage();
    await goToPayment();
    expect(await screen.findByTestId('signup-payment-loading')).toBeTruthy();
    expect(startSignupCheckout).not.toHaveBeenCalled();

    billingState.isLoading = false;
    view.rerender(pageTree());

    await screen.findByTestId('stripe-provider');
    expect(startSignupCheckout).toHaveBeenCalledTimes(1);
  });

  it('202 não monta o checkout: só o aviso "Confira seu e-mail" (sem texto de faixa)', async () => {
    startSignupCheckout.mockResolvedValue({
      data: { emailHint: 'm***@x.com', expiresInHours: 24 },
    });
    await enterPayment();

    await screen.findByTestId('signup-check-email');
    expect(startSignupCheckout).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('stripe-provider')).toBeNull();
    expect(document.body.textContent ?? '').not.toMatch(/faixa/i);
  });
});

// ---------------------------------------------------------------------------------------------
// TASK-111-FE-03: etapas na URL (K-10), pedido salvo (K-02), resumo (K-05), senha e aceite (K-11),
// ids/botões (K-23) e espera do 429 (K-04).
// ---------------------------------------------------------------------------------------------
describe('Onboarding — K-10 etapas na URL e histórico do navegador', () => {
  const seedDraft = (step: string) =>
    sessionStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ step, order: ORDER, account: { name: 'Maria', email: 'm@x.com' } })
    );

  it('sem etapa na URL, normaliza para ?etapa=plano; a etapa acompanha o avanço', async () => {
    renderPage();
    await waitFor(() => expect(loc()).toBe('/criar-conta?etapa=plano'));
    await goToContractor();
    expect(loc()).toBe('/criar-conta?etapa=contratante');
    fireEvent.click(screen.getByText('stub-contractor-submit'));
    await screen.findByTestId('stripe-provider');
    expect(loc()).toBe('/criar-conta?etapa=pagamento');
  });

  it('?etapa adiante do permitido cai na última alcançável (sem dados → plano; sem senha → conta)', async () => {
    renderPage('/criar-conta?etapa=pagamento');
    await screen.findByText('stub-plan-continue');
    await waitFor(() => expect(loc()).toBe('/criar-conta?etapa=plano'));
    cleanup();

    seedDraft('account');
    renderPage('/criar-conta?etapa=pagamento');
    await screen.findByText('stub-account-submit');
    await waitFor(() => expect(loc()).toBe('/criar-conta?etapa=conta'));
    expect(startSignupCheckout).not.toHaveBeenCalled();
  });

  it('recarregar mantém a etapa permitida (?etapa=conta com o rascunho)', async () => {
    seedDraft('account');
    renderPage('/criar-conta?etapa=conta');
    expect(await screen.findByText('stub-account-submit')).toBeTruthy();
    expect(loc()).toBe('/criar-conta?etapa=conta');
  });

  it('voltar e avançar do navegador percorrem as etapas sem sair do cadastro e sem novo POST', async () => {
    await reachCheckout();
    expect(startSignupCheckout).toHaveBeenCalledTimes(1);

    act(() => history.back());
    await screen.findByText('stub-contractor-submit');
    expect(loc()).toBe('/criar-conta?etapa=contratante');
    expect(screen.queryByTestId('stripe-provider')).toBeNull();

    act(() => history.back());
    await screen.findByText('stub-account-submit');
    expect(loc()).toBe('/criar-conta?etapa=conta');

    act(() => history.forward());
    await screen.findByText('stub-contractor-submit');
    act(() => history.forward());
    await screen.findByTestId('stripe-provider');
    expect(loc()).toBe('/criar-conta?etapa=pagamento');

    // a sessão do checkout foi reaproveitada e o cadastro nunca foi desmontado
    expect(startSignupCheckout).toHaveBeenCalledTimes(1);
    expect(checkoutOptions?.clientSecret).toBe('cs_test_secret');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('voltar do navegador ao Plano reabre o configurador com o pedido salvo (K-02, pela URL)', async () => {
    renderPage();
    await goToContractor();
    act(() => history.back());
    await screen.findByText('stub-account-submit');
    act(() => history.back());
    await screen.findByText('stub-plan-continue');
    expect(loc()).toBe('/criar-conta?etapa=plano');
    expect(planInitialOrders.at(-1)).toEqual(ORDER);
  });

  it('pagamento confirmado (travado): o voltar do navegador não sai da etapa', async () => {
    completeResult.mockReturnValue(new Promise(() => undefined)); // fica em "Confirmando"
    await reachCheckout();
    await payAndComplete();
    await screen.findByText(t.payment.confirming);

    act(() => history.back());
    await waitFor(() => expect(loc()).toBe('/criar-conta?etapa=pagamento'));
    expect(screen.getByText(t.payment.confirming)).toBeTruthy();
    expect(screen.queryByText('stub-contractor-submit')).toBeNull();
  });
});

describe('Onboarding — K-05 resumo do pagamento', () => {
  it('mostra base, extras (N × preço), módulo avulso e fecha com o total', async () => {
    renderPage();
    await goToContractor();
    const panel = screen.getByText(t.summary.title).closest('div')!.parentElement!;
    const text = panel.textContent ?? '';
    expect(text).toContain(lang.subscription.summary.choices); // um bloco "O que você escolheu"
    expect(text).toContain('Plano Deluxe');
    expect(text).toContain('R$ 1.000'); // valor base
    // acessos numa linha: quantos, de onde vêm e o valor dos extras
    expect(text).toContain('8 acessos');
    expect(text).toContain('5 no plano + 3 extras de R$ 50');
    expect(text).toContain('+ R$ 150');
    expect(within(panel).getByText('Fiscal')).toBeTruthy();
    expect(text).toContain('+ R$ 99');
    // o total é a última coisa do resumo
    expect(text.lastIndexOf(t.summary.dueNow)).toBeGreaterThan(text.indexOf('Fiscal'));
    expect(text.indexOf('R$ 1.898')).toBeGreaterThan(text.indexOf('Fiscal'));
  });

  it('sem acessos extras mostra os acessos dentro do plano; anual traz a soma mensal e o equivalente a 10 meses', async () => {
    currentOrder = {
      ...ORDER,
      users: 5,
      extraSeats: 0,
      extraSeatsTotal: 0,
      modules: [],
      billing: 'annual',
      softwareMonth: 1000,
      totalMonth: 1000,
      chargeNow: 10000,
    } as OnboardingOrder;
    renderPage();
    await goToContractor();
    const text = screen.getByText(t.summary.title).closest('div')!.parentElement!.textContent ?? '';
    expect(text).toContain(`5 acessos${lang.subscription.summary.withinPlan}`);
    expect(text).not.toContain('Fiscal');
    expect(text).toContain(t.summary.annualMonthlySum);
    expect(text).toContain(t.summary.annualEquivalent.replace('{n}', '10'));
    expect(text).toContain('R$ 10.000');
  });
});

describe('Onboarding — K-11 senha e aceite mantidos; 409 de identidade', () => {
  it('voltar à Conta devolve a senha e o aceite (só memória; nada no sessionStorage)', async () => {
    renderPage();
    await goToContractor();
    expect(accountProps.at(-1)).toEqual({ initialSecret: null, initialAccepted: false });
    fireEvent.click(screen.getByText(`← ${t.back}`));
    await screen.findByText('stub-account-submit');
    expect(accountProps.at(-1)).toEqual({
      initialSecret: { password: 'Senha2026', passwordConfirmation: 'Senha2026' },
      initialAccepted: true,
    });
    expect(sessionStorage.getItem(DRAFT_KEY)).not.toContain('Senha2026');
  });

  it('voltar ao Plano e avançar de novo mantém a senha e o aceite na Conta', async () => {
    renderPage();
    await goToContractor();
    fireEvent.click(document.getElementById('signup-step-plan') as HTMLButtonElement);
    await screen.findByText('stub-plan-continue');
    fireEvent.click(screen.getByText('stub-plan-continue'));
    await screen.findByText('stub-account-submit');
    expect(accountProps.at(-1)).toEqual({
      initialSecret: { password: 'Senha2026', passwordConfirmation: 'Senha2026' },
      initialAccepted: true,
    });
  });

  it('409 de identidade: abre o Contratante com a dica neutra, a Conta mantém senha e aceite, e o reenvio limpa o alerta', async () => {
    startSignupCheckout.mockRejectedValueOnce(http(409, { code: 'SIGNUP_IDENTITY_UNAVAILABLE' }));
    renderPage();
    await goToPayment();

    await screen.findByText('stub-contractor-submit');
    expect(loc()).toBe('/criar-conta?etapa=contratante');
    expect(screen.getByTestId('signup-form-error').textContent).toContain(
      t.errors.identityUnavailable
    );
    expect(screen.getByTestId('signup-identity-hint').textContent).toBe(
      t.errors.identityUnavailableHint
    );

    // a Conta continua preenchida
    fireEvent.click(document.getElementById('signup-step-account') as HTMLButtonElement);
    await screen.findByText('stub-account-submit');
    expect(accountProps.at(-1)).toMatchObject({
      initialSecret: { password: 'Senha2026' },
      initialAccepted: true,
    });
    fireEvent.click(document.getElementById('signup-step-contractor') as HTMLButtonElement);
    await screen.findByText('stub-contractor-submit');

    // reenviar (documento corrigido) some com o alerta e segue ao pagamento
    fireEvent.click(screen.getByText('stub-contractor-submit'));
    await screen.findByTestId('stripe-provider');
    expect(screen.queryByTestId('signup-form-error')).toBeNull();
    expect(startSignupCheckout).toHaveBeenCalledTimes(2);
  });

  it('o "voltar" do navegador depois do 409 não refaz o envio do pagamento', async () => {
    startSignupCheckout.mockRejectedValue(http(409, { code: 'SIGNUP_IDENTITY_UNAVAILABLE' }));
    renderPage();
    await goToPayment();
    await screen.findByText('stub-contractor-submit');
    // a entrada do pagamento que falhou foi substituída: voltar cai no Contratante anterior
    act(() => history.back());
    await screen.findByText('stub-contractor-submit');
    expect(loc()).toBe('/criar-conta?etapa=contratante');
    expect(startSignupCheckout).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('stripe-provider')).toBeNull();
  });
});

describe('Onboarding — K-23 botões sem submit implícito', () => {
  it('"← Voltar" e "Entrar" têm type="button"', async () => {
    renderPage();
    expect(screen.getByText(t.enter).getAttribute('type')).toBe('button');
    await goToContractor();
    expect(screen.getByText(`← ${t.back}`).getAttribute('type')).toBe('button');
  });
});

describe('Onboarding — K-04 espera real do 429', () => {
  const http429 = (data: unknown, headers: Record<string, string> = {}) =>
    Object.assign(new Error('x'), {
      isAxiosError: true,
      response: { status: 429, data, headers },
    });

  it('mostra o tempo de errors.retryAfterSeconds (arredondado para cima) e o link do suporte', async () => {
    startSignupCheckout.mockRejectedValue(
      http429({ code: 'RATE_LIMITED', errors: { retryAfterSeconds: 7201 } })
    );
    await enterPayment();
    const box = await screen.findByTestId('signup-form-error');
    expect(box.textContent).toContain(t.errors.rateLimitedWait.replace('{time}', '3 h'));
    expect(box.textContent).not.toContain('alguns minutos');
    const link = within(screen.getByTestId('signup-rate-limited-support')).getByRole('link');
    expect(link.getAttribute('href')).toBe('https://wa.me/5565999990000');
    expect(link.textContent).toBe(t.errors.rateLimitedSupport);
  });

  it.each([
    ['email', 'rateLimitedWaitEmail'],
    ['document', 'rateLimitedWaitDocument'],
    ['ip', 'rateLimitedWait'],
  ] as const)('limitScope "%s" mostra a mensagem do motivo', async (limitScope, key) => {
    startSignupCheckout.mockRejectedValue(
      http429({ code: 'RATE_LIMITED', errors: { retryAfterSeconds: 150, limitScope } })
    );
    await enterPayment();
    const box = await screen.findByTestId('signup-form-error');
    expect(box.textContent).toContain(t.errors[key].replace('{time}', '3 min'));
  });

  it('sem o tempo no corpo, usa o cabeçalho Retry-After', async () => {
    startSignupCheckout.mockRejectedValue(http429({}, { 'retry-after': '150' }));
    await enterPayment();
    const box = await screen.findByTestId('signup-form-error');
    expect(box.textContent).toContain(t.errors.rateLimitedWait.replace('{time}', '3 min'));
  });

  it('sem nenhum tempo, mantém o texto genérico e sem convite ao suporte no alerta', async () => {
    startSignupCheckout.mockRejectedValue(http429({}));
    await enterPayment();
    const box = await screen.findByTestId('signup-form-error');
    expect(box.textContent).toContain(t.errors.rateLimited);
    expect(screen.queryByTestId('signup-rate-limited-support')).toBeNull();
  });

  it('"Tentar de novo" só aparece quando a espera termina e refaz o envio', async () => {
    startSignupCheckout.mockRejectedValueOnce(http429({ errors: { retryAfterSeconds: 1 } }));
    startSignupCheckout.mockResolvedValue(session());
    await enterPayment();
    await screen.findByTestId('signup-form-error');
    expect(startSignupCheckout).toHaveBeenCalledTimes(1);
    // durante a espera não há botão
    expect(screen.queryByTestId('signup-rate-retry')).toBeNull();
    const button = await screen.findByTestId('signup-rate-retry', {}, { timeout: 3000 });
    expect(button.textContent).toContain(t.errors.retry);
    fireEvent.click(button);
    await screen.findByTestId('stripe-provider');
    expect(startSignupCheckout).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId('signup-form-error')).toBeNull();
  });

  it('429 sem tempo conhecido mostra o botão na hora', async () => {
    startSignupCheckout.mockRejectedValue(http429({}));
    await enterPayment();
    expect(await screen.findByTestId('signup-rate-retry')).toBeTruthy();
  });
});

describe('Onboarding — K-12 sessão substituída por outra janela', () => {
  const focusWindow = () => act(async () => void window.dispatchEvent(new Event('focus')));

  it('ao voltar o foco, "substituído" desmonta o checkout e mostra o aviso (nunca "Tudo pronto")', async () => {
    await reachCheckout();
    expect(getSignupCheckoutStatus).not.toHaveBeenCalled();

    getSignupCheckoutStatus.mockResolvedValue(status('superseded'));
    await focusWindow();

    const box = await screen.findByTestId('signup-session-lost');
    expect(box.getAttribute('data-kind')).toBe('superseded');
    expect(box.textContent).toContain(t.payment.sessionLostTitle);
    expect(getSignupCheckoutStatus).toHaveBeenCalledWith('u-1', 'claim-1');
    expect(screen.queryByTestId('stripe-provider')).toBeNull();
    expect(screen.queryByTestId('payment-success-overlay')).toBeNull();
    expect(screen.queryByTestId('signup-checkout-starting')).toBeNull();
  });

  it('"Pagar com o pedido desta janela" descarta a sessão antiga e cria uma sessão nova', async () => {
    await reachCheckout();
    getSignupCheckoutStatus.mockResolvedValue(status('superseded'));
    await focusWindow();
    await screen.findByTestId('signup-session-lost');
    expect(startSignupCheckout).toHaveBeenCalledTimes(1);

    startSignupCheckout.mockImplementationOnce(async () =>
      session({ signupUuid: 'u-2', claimToken: 'claim-2', clientSecret: 'cs_test_new' })
    );
    getSignupCheckoutStatus.mockResolvedValue(status('awaiting_payment'));
    fireEvent.click(screen.getByTestId('signup-session-resume'));

    await screen.findByTestId('stripe-provider');
    expect(startSignupCheckout).toHaveBeenCalledTimes(2);
    expect(checkoutOptions?.clientSecret).toBe('cs_test_new');
    expect(screen.queryByTestId('signup-session-lost')).toBeNull();
  });

  it('"Ir para o login" leva ao login com o e-mail', async () => {
    await reachCheckout();
    getSignupCheckoutStatus.mockResolvedValue(status('superseded'));
    await focusWindow();
    await screen.findByTestId('signup-session-lost');

    fireEvent.click(screen.getByTestId('signup-session-login'));
    expect(navigate).toHaveBeenCalled();
    expect(String(navigate.mock.calls[0][0])).toContain('/login');
  });

  it('com a sessão perdida, voltar e entrar de novo no pagamento não recria a sessão sozinho', async () => {
    await reachCheckout();
    getSignupCheckoutStatus.mockResolvedValue(status('superseded'));
    await focusWindow();
    await screen.findByTestId('signup-session-lost');

    act(() => history.back());
    await screen.findByText('stub-contractor-submit');
    act(() => history.forward());
    await screen.findByTestId('signup-session-lost');
    expect(startSignupCheckout).toHaveBeenCalledTimes(1);
  });

  it('sessão expirada: aviso próprio, sem cobrança, com a mesma ação de retomar', async () => {
    await reachCheckout();
    getSignupCheckoutStatus.mockResolvedValue(status('expired'));
    await focusWindow();

    const box = await screen.findByTestId('signup-session-lost');
    expect(box.getAttribute('data-kind')).toBe('expired');
    expect(box.textContent).toContain(t.payment.sessionExpiredTitle);
    expect(screen.getByTestId('signup-session-resume')).toBeTruthy();
  });

  it('pago (status "paid"): nada muda; o pagamento segue pelo onComplete', async () => {
    await reachCheckout();
    getSignupCheckoutStatus.mockResolvedValue(status('paid'));
    await focusWindow();
    await waitFor(() => expect(getSignupCheckoutStatus).toHaveBeenCalled());

    expect(screen.queryByTestId('signup-session-lost')).toBeNull();
    expect(screen.getByTestId('stripe-provider')).toBeTruthy();

    completeResult.mockResolvedValue(PROVISIONED);
    await payAndComplete();
    await waitFor(() => expect(completeResult).toHaveBeenCalledWith('u-1', 'claim-1'));
  });

  it('410 SIGNUP_CLAIM_INVALID no status é tratado como sessão expirada', async () => {
    await reachCheckout();
    getSignupCheckoutStatus.mockRejectedValue(http(410, { code: 'SIGNUP_CLAIM_INVALID' }));
    await focusWindow();

    const box = await screen.findByTestId('signup-session-lost');
    expect(box.getAttribute('data-kind')).toBe('expired');
  });

  it('429 ou falha de rede no status são silenciosos: o checkout continua', async () => {
    await reachCheckout();
    getSignupCheckoutStatus.mockRejectedValue(http(429, { errors: { retryAfterSeconds: 30 } }));
    await focusWindow();
    await waitFor(() => expect(getSignupCheckoutStatus).toHaveBeenCalledTimes(1));
    expect(screen.queryByTestId('signup-session-lost')).toBeNull();
    expect(screen.getByTestId('stripe-provider')).toBeTruthy();
  });

  it('o claimToken e o clientSecret não vão a storage depois do aviso', async () => {
    await reachCheckout();
    getSignupCheckoutStatus.mockResolvedValue(status('superseded'));
    await focusWindow();
    await screen.findByTestId('signup-session-lost');

    const dump = JSON.stringify({ ...sessionStorage }) + JSON.stringify({ ...localStorage });
    expect(dump).not.toContain('claim-1');
    expect(dump).not.toContain('cs_test_secret');
  });
});
