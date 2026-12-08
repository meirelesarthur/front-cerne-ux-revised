// @vitest-environment jsdom
// src/pages/Planos/Contratacao/ContratacaoPlano.quantity.test.tsx
// -----------------------------------------------------------------------------
// F2 da UT-000982 (ARQUITETURA-precificacao-por-quantidade §6 e §8) — ramo `quantity` do
// configurador, com a FRONTEIRA HTTP simulada e o adaptador/preço reais:
//  - os campos de quantidade seguem a atividade (pecuária, agricultura, mista);
//  - incluído, adicional e total contratado aparecem, com valores do catálogo;
//  - aviso de arredondamento em blocos e aviso do teto do autoatendimento;
//  - o envio manda `expectedTotalMonth` igual ao do servidor (fixture `pricing-cases-quantity.json`);
// -----------------------------------------------------------------------------

import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AxiosError, type AxiosResponse } from 'axios';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import fixture from '@/test/fixtures/subscription/pricing-cases-quantity.json';
import { system } from '@/theme';

import type {
  ApiQuantityCatalog,
  QuoteRequestBody,
  SubscriptionRequestBody,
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

import type { ConfiguratorOnboarding } from './Configurator';
import type { OnboardingOrder } from './order';
import ContratacaoPlano from './index';

interface ParityCase {
  name: string;
  request: QuoteRequestBody;
  expected: { totalMonth: number };
}
const cases = (fixture as unknown as { cases: ParityCase[] }).cases;
const totalOf = (name: string) => cases.find((c) => c.name === name)!.expected.totalMonth;

// O JSON que a API publica (§3.4), montado a partir do seed.
function publishedQuantity(): ApiQuantityCatalog {
  const q = QUANTITY_CATALOG;
  const table = (m: 'cab' | 'ha') =>
    Object.fromEntries(
      Object.entries(q.addonPrice[m]).map(([tier, list]) => [
        tier,
        list.map((s) => ({ upToTotal: s.upToTotal, price: s.unitPrice })),
      ])
    );
  return {
    version: QUANTITY_CATALOG_SEED_VERSION,
    pricingModel: 'quantity',
    isReference: false,
    currency: 'BRL',
    tiers: ['Pro', 'Deluxe', 'Enterprise'],
    sizeUnits: q.sizeUnits,
    included: q.included,
    basePrice: q.basePrice,
    mixedBasePrice: q.mixedBasePrice,
    addonPrice: { cab: table('cab'), ha: table('ha') },
    mixedAddonFactor: 0.7,
    seatsIncluded: { Pro: 5, Deluxe: 10, Enterprise: 20 },
    extraSeatPrice: q.extraSeatPrice,
    accent: q.accent,
    annualBilledMonths: 10,
    modules: q.modules,
    consult: q.consult,
    gia: {
      tiers: q.gia.tiers,
      levels: q.gia.levels,
      extraPackPrice: 29,
      extraPackMessages: 1000,
    },
  } as unknown as ApiQuantityCatalog;
}

function createdResponse(body: SubscriptionRequestBody) {
  return {
    success: true,
    data: {
      uuid: 'req-uuid',
      kind: 'new',
      status: 'pending',
      autoApproved: false,
      catalogVersion: body.catalogVersion ?? null,
      selection: {},
      quote: simulateQuantityQuote(body),
      totalMonth: body.expectedTotalMonth,
      chargePerCycle: body.expectedTotalMonth,
      contactName: null,
      contactPhone: null,
      message: null,
      createdAt: '2026-11-12T12:00:00-03:00',
      outcome: 'pending_review',
      reason: null,
      trialSubscription: null,
    },
  };
}

function renderPage(onboarding?: ConfiguratorOnboarding) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <ContratacaoPlano onboarding={onboarding} />
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );
}

// O seletor tem régua (range) e campo numérico com o mesmo rótulo: o campo é o `type=text`.
const field = (label: string) =>
  (screen.queryAllByLabelText(label) as HTMLInputElement[]).find((el) => el.type === 'text') ??
  null;
const range = (label: string) =>
  (screen.queryAllByLabelText(label) as HTMLInputElement[]).find((el) => el.type === 'range') ??
  null;
const CAB = 'Quantidade de cabeças';
const HA = 'Quantidade de hectares';
const ACESSOS = 'Quantidade de acessos';

beforeEach(() => {
  mocks.catalog.mockReset();
  mocks.quote.mockReset();
  mocks.create.mockReset();
  mocks.mine.mockReset();
  mocks.granted.clear();
  mocks.catalog.mockResolvedValue({ success: true, data: publishedQuantity(), meta: null });
  mocks.quote.mockImplementation(async (body: QuoteRequestBody) => ({
    success: true,
    data: simulateQuantityQuote(body),
  }));
});

afterEach(() => {
  cleanup();
});

describe('Contratação por quantidade — ramo quantity', () => {
  it('pecuária: só o seletor de cabeças, sem régua de tamanhos; adicional, preço do bloco e total do catálogo', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });

    // abre no incluído do Pro (500 cab), adicional nenhum; depois a pessoa escolhe 1.200
    expect(field(CAB)!.value).toBe('500');
    expect(screen.getByText('Adicional: nenhum, você paga só o valor base')).toBeTruthy();
    fireEvent.change(field(CAB)!, { target: { value: '1200' } });
    expect(field(CAB)!.value).toBe('1200');
    expect(range(CAB)!.min).toBe('500'); // mínimo = incluído do Pro
    expect(field(HA)).toBeNull();
    // não há régua de tamanhos: só o campo de quantidade
    expect(screen.queryByTestId('band-tick-1')).toBeNull();

    expect(screen.getByText('▲ 500 cab incluídos no Pro')).toBeTruthy();
    expect(screen.getByText('Adicional: 7 × bloco de 100 (700 cab) · R$ 140/mês')).toBeTruthy();
    expect(
      screen.getByText(
        'Cada bloco de 100 cab acima do incluído: R$ 20 até 3.000 cab no total; R$ 8 acima'
      )
    ).toBeTruthy();
    expect(screen.getByText('Total contratado: 1.200 cab')).toBeTruthy();
    // total do resumo = fixture (Pro cab 1.200 = R$ 329)
    expect(totalOf('Pro cab 1.200 (§2.3)')).toBe(329);
    expect(screen.getAllByText('R$ 329').length).toBeGreaterThan(0);
    // nenhum texto de faixa no resumo; a aba "Resumo dos planos" existe
    expect(document.body.textContent ?? '').not.toMatch(/faixa/i);
    expect(screen.getByRole('tab', { name: 'Resumo dos planos' })).toBeTruthy();
  });

  it('− / + andam de 100 em 100 (o bloco do catálogo) e não passam do incluído', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.change(field(CAB)!, { target: { value: '1200' } });
    fireEvent.click(screen.getByRole('button', { name: 'Mais um bloco' }));
    expect(screen.getByText('Total contratado: 1.300 cab')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Menos um bloco' }));
    fireEvent.click(screen.getByRole('button', { name: 'Menos um bloco' }));
    expect(screen.getByText('Total contratado: 1.100 cab')).toBeTruthy();
    // no incluído (500) o "−" fica desabilitado
    fireEvent.change(field(CAB)!, { target: { value: '500' } });
    expect(
      (screen.getByRole('button', { name: 'Menos um bloco' }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(screen.getByText('Adicional: nenhum, você paga só o valor base')).toBeTruthy();
  });

  it('o campo Plano fala em quantidade e a agricultura abre no incluído (200 ha)', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    expect(screen.getByText(/Preço conforme a quantidade escolhida acima/)).toBeTruthy();
    expect(document.body.textContent ?? '').not.toMatch(/faixa/i);
    fireEvent.click(screen.getByRole('tab', { name: 'Agricultura' }));
    expect(field(HA)!.value).toBe('200');
  });

  it('agricultura: só o seletor de hectares', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.click(screen.getByRole('tab', { name: 'Agricultura' }));

    expect(field(HA)).not.toBeNull();
    expect(field(CAB)).toBeNull();
    expect(screen.getByText('▲ 200 ha incluídos no Pro')).toBeTruthy();
  });

  it('mista: os dois seletores; desconto da mista do catálogo (Deluxe 1.250 cab + 900 ha)', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.click(screen.getByRole('radio', { name: /Deluxe/ }));
    fireEvent.click(screen.getByRole('tab', { name: 'Agricultura + pecuária' }));
    fireEvent.change(field(CAB)!, { target: { value: '1250' } });
    fireEvent.change(field(HA)!, { target: { value: '900' } });
    // 1.250 cab está fora do passo: ao sair do campo sobe para 1.300 e avisa
    fireEvent.blur(field(CAB)!);

    expect(field(CAB)!.value).toBe('1300');
    expect(field(HA)!.value).toBe('900');
    expect(screen.getByTestId('quantity-rounded-note').textContent).toBe(
      'Arredondado para 1.300 cab: cobrado em blocos de 100.'
    );
    expect(screen.getByText('Total contratado: 1.300 cab')).toBeTruthy();
    expect(screen.getByText('Total contratado: 900 ha')).toBeTruthy();
    // fixture: Deluxe mista 1.250 cab + 900 ha = R$ 719,50
    expect(totalOf('Deluxe mista 1.250 cab + 900 ha (§2.3)')).toBe(719.5);
    expect(screen.getAllByText('R$ 719,50').length).toBeGreaterThan(0);
  });

  it('sem teto: 50.000 cab não manda ao comercial nem vira "a partir de"', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.change(field(CAB)!, { target: { value: '50000' } });
    expect(field(CAB)!.value).toBe('50000');
    expect(screen.queryByText(/fale com o comercial/)).toBeNull();
    expect(screen.queryByText(/a partir de/)).toBeNull();
    expect(screen.queryByText(/R\$ [\d.,]+\+$/)).toBeNull();
    // 20.001 cab: o valor da fixture (R$ 2.057) aparece sem o "+" de limite aberto
    expect(totalOf('Pro cab 20.001 sem teto')).toBe(2057);
    fireEvent.change(field(CAB)!, { target: { value: '20001' } });
    expect(screen.getAllByText('R$ 2.057').length).toBeGreaterThan(0);
  });

  it('cartões de plano sem ajuste: cada um mostra o PRÓPRIO preço base e clicar em outro plano não muda os demais', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    const card = (name: RegExp) => screen.getByRole('radio', { name }).textContent ?? '';

    expect(card(/Pro/)).toContain('R$ 189');
    expect(card(/Deluxe/)).toContain('R$ 390');
    expect(card(/Enterprise/)).toContain('R$ 890');

    fireEvent.click(screen.getByRole('radio', { name: /Deluxe/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('1000'));
    expect(card(/Pro/)).toContain('R$ 189');
    expect(card(/Deluxe/)).toContain('R$ 390');
    expect(card(/Enterprise/)).toContain('R$ 890');

    fireEvent.click(screen.getByRole('radio', { name: /Enterprise/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('2000'));
    expect(card(/Pro/)).toContain('R$ 189');
    expect(card(/Deluxe/)).toContain('R$ 390');
    expect(card(/Enterprise/)).toContain('R$ 890');
  });

  it('cartões de plano depois de ajustar a quantidade: os três mostram o preço para aquela quantidade', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    const card = (name: RegExp) => screen.getByRole('radio', { name }).textContent ?? '';

    fireEvent.click(screen.getByRole('radio', { name: /Deluxe/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('1000'));
    fireEvent.change(field(CAB)!, { target: { value: '3000' } });

    expect(card(/Pro/)).toContain('R$ 689'); // Pro com 3.000 cab (500 incluídas)
    expect(card(/Pro/)).not.toContain('R$ 189');
    expect(card(/Deluxe/)).not.toContain('R$ 390');
    expect(card(/Enterprise/)).not.toContain('R$ 890/');

    // voltar a mexer de plano mantém a comparação pela quantidade ajustada
    fireEvent.click(screen.getByRole('radio', { name: /Pro/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('3000'));
    expect(card(/Pro/)).toContain('R$ 689');
  });

  it('cartões de plano: ajustar só os acessos também passa à comparação', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    const card = (name: RegExp) => screen.getByRole('radio', { name }).textContent ?? '';
    fireEvent.click(screen.getByRole('radio', { name: /Deluxe/ }));
    await waitFor(() => expect(field(ACESSOS)!.value).toBe('10'));
    expect(card(/Pro/)).toContain('R$ 189');
    fireEvent.change(field(ACESSOS)!, { target: { value: '12' } });
    // a quantidade de cabeças segue no incluído do Deluxe (1.000): o Pro, com 500 incluídas, soma o adicional
    expect(card(/Pro/)).not.toContain('R$ 189');
  });

  it('cartões de plano na mista: sem ajuste cada um no preço base; ajustou cab ou ha, compara', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    const card = (name: RegExp) => screen.getByRole('radio', { name }).textContent ?? '';
    fireEvent.click(screen.getByRole('radio', { name: /Deluxe/ }));
    fireEvent.click(screen.getByRole('tab', { name: 'Agricultura + pecuária' }));
    await waitFor(() => expect(field(HA)).not.toBeNull());
    // mista no incluído do Deluxe (1.000 cab / 400 ha): cada um no próprio base da tabela mista
    // (o Pro continua R$ 259, não sobe para R$ 373,80 com a quantidade do Deluxe)
    expect(field(CAB)!.value).toBe('1000');
    expect(field(HA)!.value).toBe('400');
    expect(card(/Pro/)).toContain('R$ 259');
    expect(card(/Deluxe/)).toContain('R$ 520');
    expect(card(/Enterprise/)).toContain('R$ 1.190');

    // ajustou os hectares: os três passam a mostrar o preço para a quantidade (Pro com 1.000 cab/900 ha)
    fireEvent.change(field(HA)!, { target: { value: '900' } });
    expect(card(/Pro/)).not.toContain('R$ 259');
    expect(card(/Deluxe/)).not.toContain('R$ 520');
  });

  it('trocar de plano sobe o valor ao incluído do novo plano (Enterprise inclui 2.000 cab)', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    expect(field(CAB)!.value).toBe('500');
    fireEvent.click(screen.getByRole('radio', { name: /Enterprise/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('2000'));
    expect(range(CAB)!.min).toBe('2000');
    expect(totalOf('Enterprise cab 2.000 incluído')).toBe(890);
    expect(screen.getAllByText('R$ 890').length).toBeGreaterThan(0);
  });

  it('trocar de plano sem ajustar acompanha o incluído: Enterprise → Deluxe → Pro (cab 2000→1000→500, acessos 20→10→5)', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.click(screen.getByRole('radio', { name: /Enterprise/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('2000'));
    expect(field(ACESSOS)!.value).toBe('20');
    fireEvent.click(screen.getByRole('radio', { name: /Deluxe/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('1000'));
    expect(field(ACESSOS)!.value).toBe('10');
    fireEvent.click(screen.getByRole('radio', { name: /Pro/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('500'));
    expect(field(ACESSOS)!.value).toBe('5');
  });

  it('valor ajustado pela pessoa é mantido na troca de plano', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.click(screen.getByRole('radio', { name: /Enterprise/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('2000'));
    fireEvent.change(field(CAB)!, { target: { value: '3500' } });
    fireEvent.change(field(ACESSOS)!, { target: { value: '25' } });
    fireEvent.click(screen.getByRole('radio', { name: /Deluxe/ }));
    await waitFor(() => expect(screen.getByText(/10 acessos incluídos no Deluxe/)).toBeTruthy());
    expect(field(CAB)!.value).toBe('3500');
    expect(field(ACESSOS)!.value).toBe('25');
  });

  it('ajustado abaixo do incluído do novo plano sobe para o incluído', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.change(field(CAB)!, { target: { value: '700' } });
    fireEvent.change(field(ACESSOS)!, { target: { value: '7' } });
    fireEvent.click(screen.getByRole('radio', { name: /Enterprise/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('2000'));
    expect(field(ACESSOS)!.value).toBe('20');
  });

  it('digitar abaixo do incluído não é aplicado enquanto digita: ao sair sobe ao mínimo (K-07)', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.change(field(CAB)!, { target: { value: '1200' } });
    fireEvent.change(field(CAB)!, { target: { value: '' } });
    expect(field(CAB)!.value).toBe('');
    fireEvent.change(field(CAB)!, { target: { value: '100' } });
    expect(screen.getByText('Total contratado: 1.200 cab')).toBeTruthy();
    fireEvent.blur(field(CAB)!);
    expect(field(CAB)!.value).toBe('500');
  });

  it('envio: expectedTotalMonth igual ao do servidor (fixture) e corpo com heads', async () => {
    mocks.granted.add('subscription_manage');
    mocks.create.mockImplementation(async (body: SubscriptionRequestBody) => createdResponse(body));
    renderPage();

    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.change(field(CAB)!, { target: { value: '1200' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Solicitar contratação' }));
    await waitFor(() => expect(mocks.quote).toHaveBeenCalledTimes(1));
    expect(mocks.quote.mock.calls[0][0] as QuoteRequestBody).toMatchObject({
      tier: 'Pro',
      measure: 'cab',
      heads: 1200,
      catalogVersion: QUANTITY_CATALOG_SEED_VERSION,
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Enviar solicitação' }));
    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(1));
    const sent = mocks.create.mock.calls[0][0] as SubscriptionRequestBody;
    expect(sent.expectedTotalMonth).toBe(totalOf('Pro cab 1.200 (§2.3)'));
  });

  it('seed do 404 CATALOG_NOT_PUBLISHED é o catálogo por quantidade, com envio desligado', async () => {
    mocks.granted.add('subscription_manage');
    mocks.catalog.mockRejectedValue(
      new AxiosError('erro', 'ERR_BAD_REQUEST', undefined, undefined, {
        status: 404,
        data: { success: false, errors: { code: ['CATALOG_NOT_PUBLISHED'] } },
        statusText: '',
        headers: {},
        config: {},
      } as AxiosResponse)
    );
    renderPage();
    const button = (await screen.findByRole('button', {
      name: 'Solicitar contratação',
    })) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(field(CAB)).not.toBeNull();
  });
});

// ---------------------------------------------------------------------------------------------
// TASK-111-FE-02: K-02 (pedido salvo), K-03 (pedido x efetivo), K-07/K-08 (avisos e confirmação),
// K-16 (etapa "Módulos"), K-17 (dica do plano mais barato) e K-19 (legenda), K-01 (linha de extras).
// ---------------------------------------------------------------------------------------------
const selectedPlan = () =>
  (screen.getAllByRole('radio') as HTMLElement[]).find(
    (el) => el.getAttribute('aria-checked') === 'true'
  )?.textContent ?? '';

function savedOrder(over: Partial<OnboardingOrder>): OnboardingOrder {
  return {
    plan: 'Deluxe',
    unit: 'ha',
    size: 800,
    users: 12,
    base: 0,
    seatsIncluded: 10,
    extraSeats: 2,
    extraSeatsTotal: 0,
    modules: [{ key: 'ven', name: 'Vendas e pedidos', price: 190 }],
    consult: null,
    billing: 'annual',
    softwareMonth: 0,
    totalMonth: 0,
    chargeNow: 0,
    ...over,
  };
}

describe('K-02 — o configurador abre com o pedido salvo', () => {
  it('voltar ao plano mantém nível, medida, quantidade, acessos, ciclo e módulos', async () => {
    const onContinue = vi.fn();
    const order = savedOrder({});
    renderPage({ continueLabel: 'Continuar', onContinue, initialOrder: order });
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });

    expect(selectedPlan()).toContain('Deluxe');
    expect(field(HA)!.value).toBe('800');
    expect(field(CAB)).toBeNull();
    expect(field(ACESSOS)!.value).toBe('12');
    expect(screen.getByRole('tab', { name: /Anual/ }).getAttribute('aria-selected')).toBe('true');

    // botão único (08/12/2026): no plano ele leva aos módulos (obrigatório antes da conta); lá o avulso continua
    // marcado e só então "Continuar" devolve o mesmo pedido
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Escolher módulos →' }));
    expect((document.getElementById('module-ven') as HTMLInputElement | null)?.checked).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    const out = onContinue.mock.calls[0][0] as OnboardingOrder;
    expect(out).toMatchObject({
      plan: 'Deluxe',
      unit: 'ha',
      size: 800,
      users: 12,
      billing: 'annual',
    });
    expect(out.modules.map((m) => m.key)).toEqual(['ven']);
    expect(out.chargeNow).toBeGreaterThan(0);
  });

  it('mista com cabeças e hectares', async () => {
    renderPage({
      continueLabel: 'Continuar',
      onContinue: vi.fn(),
      initialOrder: savedOrder({
        plan: 'Pro',
        unit: 'mix',
        size: 800,
        sizeHa: 300,
        users: 7,
        modules: [],
        billing: 'monthly',
      }),
    });
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    expect(field(CAB)!.value).toBe('800');
    expect(field(HA)!.value).toBe('300');
    expect(field(ACESSOS)!.value).toBe('7');
    expect(screen.getByRole('tab', { name: 'Mensal' }).getAttribute('aria-selected')).toBe('true');
  });
});

describe('K-03 — a quantidade pedida volta ao descer de nível', () => {
  it('Pro 1.200 cab → Deluxe → Enterprise (2.000) → Pro volta com 1.200', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.change(field(CAB)!, { target: { value: '1200' } });
    fireEvent.click(screen.getByRole('radio', { name: /Deluxe/ }));
    await waitFor(() => expect(screen.getByText(/10 acessos incluídos no Deluxe/)).toBeTruthy());
    expect(field(CAB)!.value).toBe('1200');
    fireEvent.click(screen.getByRole('radio', { name: /Enterprise/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('2000'));
    fireEvent.click(screen.getByRole('radio', { name: /Pro/ }));
    await waitFor(() => expect(screen.getByText(/5 acessos incluídos no Pro/)).toBeTruthy());
    expect(field(CAB)!.value).toBe('1200');
  });

  it('mista 800/300/7 acessos → Enterprise → Pro volta com 800/300/7', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.click(screen.getByRole('tab', { name: 'Agricultura + pecuária' }));
    fireEvent.change(field(CAB)!, { target: { value: '800' } });
    fireEvent.change(field(HA)!, { target: { value: '300' } });
    fireEvent.change(field(ACESSOS)!, { target: { value: '7' } });
    fireEvent.click(screen.getByRole('radio', { name: /Enterprise/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('2000'));
    expect(field(HA)!.value).toBe('800');
    expect(field(ACESSOS)!.value).toBe('20');
    fireEvent.click(screen.getByRole('radio', { name: /Pro/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('800'));
    expect(field(HA)!.value).toBe('300');
    expect(field(ACESSOS)!.value).toBe('7');
  });

  it('o que subiu ao piso por ser menor não vira pedido: volta a acompanhar o incluído', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.click(screen.getByRole('radio', { name: /Enterprise/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('2000'));
    fireEvent.change(field(CAB)!, { target: { value: '150' } });
    fireEvent.blur(field(CAB)!);
    expect(field(CAB)!.value).toBe('2000');
    fireEvent.click(screen.getByRole('radio', { name: /Pro/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('500'));
  });
});

describe('K-07 / K-08 — avisos de ajuste', () => {
  it('abaixo do mínimo: sobe ao mínimo com o aviso do plano e some na próxima edição', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.click(screen.getByRole('radio', { name: /Enterprise/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('2000'));
    fireEvent.change(field(CAB)!, { target: { value: '150' } });
    fireEvent.blur(field(CAB)!);
    expect(screen.getByTestId('quantity-min-note').textContent).toBe(
      'Ajustado ao mínimo do plano: 2.000 cab.'
    );
    fireEvent.change(field(CAB)!, { target: { value: '2500' } });
    expect(screen.queryByTestId('quantity-min-note')).toBeNull();
  });

  it('hectares no Enterprise: 150 → 800 com o aviso', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.click(screen.getByRole('radio', { name: /Enterprise/ }));
    fireEvent.click(screen.getByRole('tab', { name: 'Agricultura' }));
    fireEvent.change(field(HA)!, { target: { value: '150' } });
    fireEvent.blur(field(HA)!);
    expect(field(HA)!.value).toBe('800');
    expect(screen.getByTestId('quantity-min-note').textContent).toBe(
      'Ajustado ao mínimo do plano: 800 ha.'
    );
  });

  it('acessos: abaixo do mínimo e acima do limite mostram os avisos', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.change(field(ACESSOS)!, { target: { value: '2' } });
    fireEvent.blur(field(ACESSOS)!);
    expect(field(ACESSOS)!.value).toBe('5');
    expect(screen.getByTestId('quantity-min-note').textContent).toBe(
      'Ajustado ao mínimo do plano: 5 acessos.'
    );
    fireEvent.change(field(ACESSOS)!, { target: { value: '100001' } });
    expect(field(ACESSOS)!.value).toBe('100000');
    expect(screen.getByTestId('quantity-max-note').textContent).toBe('Máximo do campo: 100.000.');
  });

  it('cabeças: 1.000.001 vira 1.000.000 com o aviso do máximo; "1000000" cabe inteiro', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.change(field(CAB)!, { target: { value: '1000001' } });
    expect(field(CAB)!.value).toBe('1000000');
    expect(screen.getByTestId('quantity-max-note').textContent).toBe('Máximo do campo: 1.000.000.');
  });

  it('só números inteiros: a vírgula cola como parte inteira e o aviso aparece no campo', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.change(field(ACESSOS)!, { target: { value: '12,5' } });
    expect(field(ACESSOS)!.value).toBe('12');
    expect(screen.getByText('Use só números inteiros.')).toBeTruthy();
  });
});

describe('K-08 — confirmação em linha acima da régua (D-111-02)', () => {
  const onboarding = () => ({ continueLabel: 'Continuar', onContinue: vi.fn() });

  it('200.000 cab pede confirmação, sem link ao comercial; confirmar libera o botão', async () => {
    const ob = onboarding();
    renderPage(ob);
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.change(field(CAB)!, { target: { value: '200000' } });

    const box = screen.getByTestId('above-scale-confirm');
    expect(box.textContent).toContain('200.000 cab está bem acima do comum. Confirma?');
    expect(document.body.textContent ?? '').not.toMatch(/equipe comercial/i);
    expect(screen.queryByRole('button', { name: 'Escolher módulos →' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Sim, a quantidade está certa' }));
    expect(screen.queryByTestId('above-scale-confirm')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Escolher módulos →' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(ob.onContinue).toHaveBeenCalledTimes(1);
  });

  it('a confirmação cai quando o valor muda', async () => {
    renderPage(onboarding());
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.change(field(CAB)!, { target: { value: '200000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sim, a quantidade está certa' }));
    expect(screen.queryByTestId('above-scale-confirm')).toBeNull();
    fireEvent.change(field(CAB)!, { target: { value: '200100' } });
    expect(screen.getByTestId('above-scale-confirm')).toBeTruthy();
  });

  it('20.000 cab (fim da régua) não pede confirmação; 20.001 pede', async () => {
    renderPage(onboarding());
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.change(field(CAB)!, { target: { value: '20000' } });
    expect(screen.queryByTestId('above-scale-confirm')).toBeNull();
    expect(screen.getByRole('button', { name: 'Escolher módulos →' })).toBeTruthy();
    fireEvent.change(field(CAB)!, { target: { value: '20001' } });
    fireEvent.blur(field(CAB)!); // arredonda ao bloco (20.100)
    expect(screen.getByTestId('above-scale-confirm')).toBeTruthy();
  });

  it('hectares: 6.000 não pede; acima pede', async () => {
    renderPage(onboarding());
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.click(screen.getByRole('tab', { name: 'Agricultura' }));
    fireEvent.change(field(HA)!, { target: { value: '6000' } });
    expect(screen.queryByTestId('above-scale-confirm')).toBeNull();
    fireEvent.change(field(HA)!, { target: { value: '7000' } });
    expect(screen.getByTestId('above-scale-confirm').textContent).toContain(
      '7.000 ha está bem acima do comum'
    );
  });

  it('acessos: 100 não pede; 101 pede (com a unidade acessos)', async () => {
    renderPage(onboarding());
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.change(field(ACESSOS)!, { target: { value: '100' } });
    expect(screen.queryByTestId('above-scale-confirm')).toBeNull();
    fireEvent.change(field(ACESSOS)!, { target: { value: '101' } });
    expect(screen.getByTestId('above-scale-confirm').textContent).toContain(
      '101 acessos está bem acima do comum'
    );
  });
});

describe('K-01 / K-16 / K-17 / K-19 — textos do configurador', () => {
  it('linha de custo dos acessos extras sob o campo', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    expect(screen.queryByTestId('accesses-extra-line')).toBeNull();
    fireEvent.change(field(ACESSOS)!, { target: { value: '8' } });
    const price = QUANTITY_CATALOG.extraSeatPrice.Pro;
    const line = screen.getByTestId('accesses-extra-line').textContent ?? '';
    expect(line).toContain('Acessos extras: 3 ×');
    expect(line).toContain(`R$ ${3 * price}`);
  });

  it('a etapa se chama "Módulos" e nenhuma tela do configurador fala em serviços', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    expect(document.getElementById('config-step-modules') as HTMLElement).toBeTruthy();
    expect(document.body.textContent ?? '').not.toMatch(/servi[çc]os?/i);
    // a etapa 2 (a descrição de módulos do catálogo pode citar "serviços"; o rótulo e o título não)
    fireEvent.click(document.getElementById('config-step-modules') as HTMLElement);
    expect(screen.getByText('Módulos adicionais')).toBeTruthy();
  });

  it('legenda da régua: "{n} cab incluídos no Pro" (não parece teto)', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    expect(screen.getByText('▲ 500 cab incluídos no Pro')).toBeTruthy();
    expect(document.body.textContent ?? '').not.toMatch(/Limite de \d/);
  });

  it('dica do plano mais barato diz o que se perde (Enterprise com quantidade que um plano menor atende)', async () => {
    renderPage();
    await screen.findByRole('complementary', { name: 'Resumo da configuração' });
    fireEvent.click(screen.getByRole('radio', { name: /Enterprise/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('2000'));
    const tip = await screen.findByText(/sai R\$ .* a menos por mês, mas não inclui: /);
    // até 3 nomes e o resto como "e mais N"
    expect(tip.textContent).toMatch(/não inclui: [^,]+, [^,]+, .+ e mais \d+\.$/);
    expect(tip.textContent).toMatch(/^O (Pro|Deluxe) sai /);
  });
});
