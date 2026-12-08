// @vitest-environment jsdom
// src/pages/Planos/Contratacao/ContratacaoPlano.test.tsx
// -----------------------------------------------------------------------------
// F3 de 109/CONTRATOS/FRONT-precificacao.md §5 — tela `/planos/contratar` com a
// FRONTEIRA HTTP simulada (services públicos e autenticados) e o adaptador/preço reais:
//  - sem `subscription_manage`: simula, mas o envio vira aviso (D-FE-04);
//  - 404 `CATALOG_NOT_PUBLISHED`: aviso "valores de referência" e envio desligado (D-FE-03);
//  - erro do catálogo: mensagem + tentar de novo;
//  - envio: conferência da cotação → confirmação → `trial_started`;
//  - 409 `QUOTE_CHANGED`: reexibe o valor novo e reenvia com ele, sem perder a seleção;
//  - 422 `MODULE_NOT_AVAILABLE_IN_TIER`: marca o módulo recusado;
//  - plano legado vindo de `GET /subscription` (com `subscription_view`).
// -----------------------------------------------------------------------------

import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { AxiosError, type AxiosResponse } from 'axios';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import type {
  ApiCatalog,
  QuoteRequestBody,
  SubscriptionRequestBody,
  TenantSubscription,
} from '@/@types/v2/Subscription';

// jsdom sob Node recente expõe um `localStorage` sem API: storage em memória
// (mesmo contorno de `SystemLogsExplorer.test.tsx`).
class MemoryStorage implements Storage {
  private store = new Map<string, string>();

  get length() {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

Object.defineProperty(window, 'localStorage', {
  value: new MemoryStorage(),
  writable: true,
  configurable: true,
});

const mocks = vi.hoisted(() => ({
  catalog: vi.fn(),
  quote: vi.fn(),
  create: vi.fn(),
  mine: vi.fn(),
  granted: new Set<string>(),
}));

vi.mock('@/services/v2/Subscription/subscription-public-service', () => ({
  getPublicCatalog: (...args: unknown[]) => mocks.catalog(...args),
  postPublicQuote: (...args: unknown[]) => mocks.quote(...args),
}));

vi.mock('@/services/v2/Subscription/subscription-service', () => ({
  getMySubscription: (...args: unknown[]) => mocks.mine(...args),
  createSubscriptionRequest: (...args: unknown[]) => mocks.create(...args),
  listMySubscriptionRequests: vi.fn(),
}));

vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({
    can: (permission: string) => mocks.granted.has(permission),
    canAny: (perms: string[]) => perms.some((p) => mocks.granted.has(p)),
    canAll: (perms: string[]) => perms.every((p) => mocks.granted.has(p)),
    hasRole: () => false,
    hasFarm: true,
    isFarmScoped: () => false,
    permissions: [...mocks.granted],
  }),
}));

import { QUANTITY_CATALOG, QUANTITY_CATALOG_SEED_VERSION } from './catalog';
import { simulateQuantityQuote } from './catalog-adapter';

import ContratacaoPlano from './index';

const addonTable = (m: 'cab' | 'ha') =>
  Object.fromEntries(
    Object.entries(QUANTITY_CATALOG.addonPrice[m]).map(([tier, list]) => [
      tier,
      list.map((s) => ({ upToTotal: s.upToTotal, price: s.unitPrice })),
    ])
  );

const published: ApiCatalog = {
  version: QUANTITY_CATALOG_SEED_VERSION,
  pricingModel: 'quantity',
  isReference: false,
  currency: 'BRL',
  tiers: ['Pro', 'Deluxe', 'Enterprise'],
  sizeUnits: QUANTITY_CATALOG.sizeUnits,
  included: QUANTITY_CATALOG.included,
  basePrice: QUANTITY_CATALOG.basePrice,
  mixedBasePrice: QUANTITY_CATALOG.mixedBasePrice,
  addonPrice: { cab: addonTable('cab'), ha: addonTable('ha') },
  mixedAddonFactor: 0.7,
  seatsIncluded: { Pro: 5, Deluxe: 10, Enterprise: 20 },
  extraSeatPrice: QUANTITY_CATALOG.extraSeatPrice,
  accent: QUANTITY_CATALOG.accent,
  annualBilledMonths: 10,
  modules: QUANTITY_CATALOG.modules,
  consult: QUANTITY_CATALOG.consult,
  gia: {
    tiers: QUANTITY_CATALOG.gia.tiers,
    levels: QUANTITY_CATALOG.gia.levels,
    extraPackPrice: 29,
    extraPackMessages: 1000,
  },
  planDescription: {
    Pro: 'Descrição Pro',
    Deluxe: 'Descrição Deluxe',
    Enterprise: 'Descrição Enterprise',
  },
  planHighlights: {
    Pro: { inherits: null, items: ['Financeiro'] },
    Deluxe: { inherits: 'Pro', items: ['DRE'] },
    Enterprise: { inherits: 'Deluxe', items: ['Compras'] },
  },
};

function apiError(status: number, data: unknown) {
  return new AxiosError('erro', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    data,
    statusText: '',
    headers: {},
    config: {},
  } as AxiosResponse);
}

function createdResponse(body: SubscriptionRequestBody, patch: Record<string, unknown> = {}) {
  return {
    success: true,
    data: {
      uuid: 'req-uuid',
      kind: 'new',
      status: 'approved',
      autoApproved: true,
      catalogVersion: body.catalogVersion ?? null,
      selection: {},
      quote: simulateQuantityQuote(body),
      totalMonth: body.expectedTotalMonth,
      chargePerCycle: body.expectedTotalMonth,
      contactName: null,
      contactPhone: null,
      message: null,
      createdAt: '2026-10-30T12:00:00-03:00',
      outcome: 'trial_started',
      reason: null,
      trialSubscription: {
        uuid: 'trial-uuid',
        status: 'trialing',
        origin: 'self_service',
        tier: body.tier,
        trialEndsAt: '2026-11-13T12:00:00-03:00',
        limits: { animalsLimit: 500, haLimit: null, source: 'quantity' },
      },
      ...patch,
    },
  };
}

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <ContratacaoPlano />
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );
}

function renderPageWithRoutes() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/planos/contratar']}>
          <Routes>
            <Route path="/planos/contratar" element={<ContratacaoPlano />} />
            <Route path="/configuracoes/assinatura" element={<div>tela-minha-assinatura</div>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );
}

beforeEach(() => {
  mocks.catalog.mockReset();
  mocks.quote.mockReset();
  mocks.create.mockReset();
  mocks.mine.mockReset();
  mocks.granted.clear();
  mocks.catalog.mockResolvedValue({ success: true, data: published, meta: null });
  // A conferência devolve a cotação "do servidor" = mesma regra (paridade provada à parte).
  mocks.quote.mockImplementation(async (body: QuoteRequestBody) => ({
    success: true,
    data: simulateQuantityQuote(body),
  }));
});

afterEach(() => {
  cleanup();
});

describe('Contratação de planos — /planos/contratar', () => {
  it('sem subscription_manage: simula, mas não há botão de envio (aviso ao titular)', async () => {
    renderPage();
    expect(await screen.findByText('Resumo da configuração')).toBeTruthy();
    expect(screen.getByText(/só o titular da conta envia a solicitação/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Solicitar contratação' })).toBeNull();
    expect(mocks.mine).not.toHaveBeenCalled();
  });

  it('404 CATALOG_NOT_PUBLISHED: valores de referência e envio desligado', async () => {
    mocks.granted.add('subscription_manage');
    mocks.catalog.mockRejectedValue(
      apiError(404, { success: false, errors: { code: ['CATALOG_NOT_PUBLISHED'] } })
    );
    renderPage();
    const button = (await screen.findByRole('button', {
      name: 'Solicitar contratação',
    })) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(
      screen.getAllByText(/o catálogo comercial ainda não foi publicado/).length
    ).toBeGreaterThan(0);
    fireEvent.click(button);
    expect(mocks.quote).not.toHaveBeenCalled();
  });

  it('erro do catálogo: mensagem e tentar de novo', async () => {
    mocks.catalog.mockRejectedValueOnce(apiError(500, { success: false }));
    renderPage();
    expect(await screen.findByText('Não foi possível carregar o catálogo de planos.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('Resumo da configuração')).toBeTruthy();
  });

  it('envio: confere a cotação, confirma e mostra o teste de 14 dias ativado', async () => {
    mocks.granted.add('subscription_manage');
    mocks.create.mockImplementation(async (body: SubscriptionRequestBody) => createdResponse(body));
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Solicitar contratação' }));
    await waitFor(() => expect(mocks.quote).toHaveBeenCalledTimes(1));
    const quoteBody = mocks.quote.mock.calls[0][0] as QuoteRequestBody;
    expect(quoteBody).toMatchObject({
      tier: 'Pro',
      measure: 'cab',
      heads: 500,
      users: 5,
      consult: 'none',
      billingCycle: 'monthly',
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Enviar solicitação' }));
    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(1));
    const sent = mocks.create.mock.calls[0][0] as SubscriptionRequestBody;
    expect(sent.expectedTotalMonth).toBe(189);
    expect(sent.catalogVersion).toBe(QUANTITY_CATALOG_SEED_VERSION);

    expect(await screen.findByTestId('request-result-trial_started')).toBeTruthy();
    expect(screen.getByText('Teste de 14 dias ativado')).toBeTruthy();
  });

  it('409 QUOTE_CHANGED: mostra o valor novo e reenvia com ele, mantendo a seleção', async () => {
    mocks.granted.add('subscription_manage');
    let call = 0;
    mocks.create.mockImplementation(async (body: SubscriptionRequestBody) => {
      call += 1;
      if (call === 1) {
        const serverQuote = { ...simulateQuantityQuote(body), softwareMonth: 239, totalMonth: 239 };
        throw apiError(409, {
          success: false,
          data: { quote: serverQuote },
          errors: { code: ['QUOTE_CHANGED'] },
        });
      }
      return createdResponse(body, {
        status: 'pending',
        autoApproved: false,
        outcome: 'pending_review',
        reason: 'TRIAL_ALREADY_USED',
        trialSubscription: null,
      });
    });
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Solicitar contratação' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Enviar solicitação' }));

    expect(await screen.findByText('O valor da cotação mudou')).toBeTruthy();
    expect(screen.getByText(/Valor exibido: R\$ 189\/mês · Novo valor: R\$ 239\/mês/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar com o novo valor' }));
    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(2));
    const resent = mocks.create.mock.calls[1][0] as SubscriptionRequestBody;
    expect(resent.expectedTotalMonth).toBe(239);
    // a seleção não mudou entre os dois envios
    const first = mocks.create.mock.calls[0][0] as SubscriptionRequestBody;
    expect({ ...resent, expectedTotalMonth: 0 }).toEqual({ ...first, expectedTotalMonth: 0 });

    expect(await screen.findByTestId('request-result-pending_review')).toBeTruthy();
    // A2-06: nada de promessa de teste ou proposta — só a ativação pelo comercial.
    expect(
      screen.getAllByText(/Sua solicitação vai ao time comercial para ativação\./).length
    ).toBeGreaterThan(0);
    expect(screen.queryByText(/já usou o teste gratuito/)).toBeNull();
    expect(screen.queryByText(/14 dias de teste/)).toBeNull();
    // o resultado não promete proposta do comercial e a tela não fala em faixa.
    expect(
      within(screen.getByTestId('request-result-pending_review')).queryByText(/proposta/i)
    ).toBeNull();
    expect(document.body.textContent ?? '').not.toMatch(/faixa/i);
  });

  it('conferência divergente antes do envio já pede a reconfirmação', async () => {
    mocks.granted.add('subscription_manage');
    mocks.quote.mockImplementation(async (body: QuoteRequestBody) => ({
      success: true,
      data: { ...simulateQuantityQuote(body), softwareMonth: 209, totalMonth: 209 },
    }));
    mocks.create.mockImplementation(async (body: SubscriptionRequestBody) => createdResponse(body));
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Solicitar contratação' }));
    expect(await screen.findByText('O valor da cotação mudou')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar com o novo valor' }));
    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(1));
    expect((mocks.create.mock.calls[0][0] as SubscriptionRequestBody).expectedTotalMonth).toBe(209);
  });

  it('422 MODULE_NOT_AVAILABLE_IN_TIER: marca o módulo recusado na etapa de módulos', async () => {
    mocks.granted.add('subscription_manage');
    mocks.create.mockRejectedValue(
      apiError(422, {
        success: false,
        data: null,
        errors: { code: ['MODULE_NOT_AVAILABLE_IN_TIER'], modules: ['dre'] },
      })
    );
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Solicitar contratação' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Enviar solicitação' }));

    expect(await screen.findByText('indisponível neste plano')).toBeTruthy();
    expect(screen.getByText('Módulos adicionais')).toBeTruthy();
  });

  it('etapa 2 não oferece mais GB Consult nem o emissor fiscal adicional; o pedido não leva consult nem emi', async () => {
    mocks.granted.add('subscription_manage');
    mocks.create.mockImplementation(async (body: SubscriptionRequestBody) => createdResponse(body));
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Continuar →' }));
    expect(await screen.findByText('Módulos adicionais')).toBeTruthy();
    expect(screen.queryByText(/GB Consult/i)).toBeNull();
    expect(screen.queryByText('Emissor fiscal adicional')).toBeNull();
    expect(screen.queryByText(/qualquer plano/i)).toBeNull();

    fireEvent.click(await screen.findByRole('button', { name: 'Solicitar contratação' }));
    await waitFor(() => expect(mocks.quote).toHaveBeenCalledTimes(1));
    const quoteBody = mocks.quote.mock.calls[0][0] as QuoteRequestBody;
    expect(quoteBody.consult).toBe('none');
    expect(JSON.stringify(quoteBody.modules ?? [])).not.toContain('emi');

    fireEvent.click(await screen.findByRole('button', { name: 'Enviar solicitação' }));
    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(1));
    const sent = mocks.create.mock.calls[0][0] as SubscriptionRequestBody;
    expect(sent.consult).toBe('none');
    expect(JSON.stringify(sent.modules ?? [])).not.toContain('emi');
  });

  it('teste ativado com subscription_view: vai para a Minha assinatura (F4)', async () => {
    mocks.granted.add('subscription_manage');
    mocks.granted.add('subscription_view');
    mocks.mine.mockResolvedValue({
      success: true,
      data: {
        source: 'none',
        uuid: null,
        status: null,
        catalogVersion: null,
        tier: null,
        measure: null,
        declared: null,
        seats: null,
        modules: [],
        consult: null,
        billingCycle: null,
        amounts: null,
        limits: { animalsLimit: null, haLimit: null, source: null },
        legacyPlan: null,
        startedAt: null,
        trialEndsAt: null,
        origin: null,
        afterTrial: null,
        pendingRequest: null,
      } satisfies TenantSubscription,
    });
    mocks.create.mockImplementation(async (body: SubscriptionRequestBody) => createdResponse(body));
    renderPageWithRoutes();

    fireEvent.click(await screen.findByRole('button', { name: 'Solicitar contratação' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Enviar solicitação' }));
    expect(await screen.findByText('tela-minha-assinatura')).toBeTruthy();
  });

  it('F3-01: 422 errors.catalogVersion no envio recarrega o catálogo e mantém a seleção', async () => {
    mocks.granted.add('subscription_manage');
    mocks.create.mockRejectedValue(
      apiError(422, {
        success: false,
        message: 'A versão do catálogo informada não é a publicada.',
        errors: { catalogVersion: ['A versão do catálogo informada não é a publicada.'] },
      })
    );
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Solicitar contratação' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Enviar solicitação' }));

    // catálogo invalidado e buscado de novo; a confirmação fecha; nenhum desfecho de envio
    await waitFor(() => expect(mocks.catalog).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Enviar solicitação' })).toBeNull()
    );
    expect(screen.queryByTestId(/^request-result-/)).toBeNull();

    // a seleção não se perdeu: a nova conferência manda o mesmo corpo
    fireEvent.click(screen.getByRole('button', { name: 'Solicitar contratação' }));
    await waitFor(() => expect(mocks.quote).toHaveBeenCalledTimes(2));
    expect(mocks.quote.mock.calls[1][0]).toEqual(mocks.quote.mock.calls[0][0]);
  });

  it('F3-01: 422 errors.catalogVersion na conferência recarrega o catálogo sem abrir a confirmação', async () => {
    mocks.granted.add('subscription_manage');
    mocks.quote.mockRejectedValue(
      apiError(422, {
        success: false,
        errors: { catalogVersion: ['A versão do catálogo informada não é a publicada.'] },
      })
    );
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Solicitar contratação' }));
    await waitFor(() => expect(mocks.catalog).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('button', { name: 'Enviar solicitação' })).toBeNull();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('F3-03: no anual, a confirmação mostra o mensal equivalente e o cobrado no ciclo', async () => {
    mocks.granted.add('subscription_manage');
    renderPage();

    fireEvent.click(await screen.findByRole('tab', { name: 'Anual (2 meses grátis)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Solicitar contratação' }));

    expect(
      await screen.findByText(
        'Equivale a R$ 157,50 por mês. Cobrado agora: R$ 1.890 pelo ciclo anual (10 meses de R$ 189).'
      )
    ).toBeTruthy();
  });

  it('com subscription_view e plano legado: mostra o plano atual do legado', async () => {
    mocks.granted.add('subscription_view');
    const legacy: TenantSubscription = {
      source: 'legacy_plan',
      uuid: null,
      status: null,
      catalogVersion: null,
      tier: null,
      measure: null,
      declared: null,
      seats: null,
      modules: [],
      consult: null,
      billingCycle: null,
      amounts: null,
      limits: { animalsLimit: 500, haLimit: null, source: 'plan_role' },
      legacyPlan: { uuid: 'p-uuid', name: 'Plano Ouro', value: 300, expiresAt: null },
      startedAt: null,
      trialEndsAt: null,
      origin: null,
      afterTrial: null,
      pendingRequest: null,
    };
    mocks.mine.mockResolvedValue({ success: true, data: legacy });
    renderPage();
    expect(await screen.findByText('Plano atual: Plano Ouro')).toBeTruthy();
    expect(mocks.mine).toHaveBeenCalledTimes(1);
  });
});
