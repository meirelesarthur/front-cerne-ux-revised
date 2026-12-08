// @vitest-environment jsdom
// src/pages/Planos/Contratacao/Configurator.change.test.tsx
// Fase B, F1 (§7.1 de ARQUITETURA-fase-b-troca-de-plano): `Configurator` com a prop `change` —
// seleção inicial pela assinatura vigente (`initialOverride`), mínimos pelo uso travando os campos
// e ação "Revisar troca" no lugar do envio ao comercial. Sem `change`, o comportamento atual é
// coberto por `ContratacaoPlano*.test.tsx`; aqui só se confere o piso padrão (incluído do plano).

import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import type { TenantSubscription } from '@/@types/v2/Subscription';

import { seedQuantityCatalogState } from './catalog-adapter';
import { Configurator, type ConfiguratorChange } from './Configurator';

const apiCatalog = { ...seedQuantityCatalogState(), source: 'api' as const, isReference: false };

function renderConfigurator(
  change?: ConfiguratorChange,
  canSubmit = true,
  currentSubscription: TenantSubscription | null = null
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <Configurator
            catalogState={apiCatalog}
            currentSubscription={currentSubscription}
            canSubmit={canSubmit}
            change={change}
          />
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );
}

const field = (label: string) =>
  (screen.queryAllByLabelText(label) as HTMLInputElement[]).find((el) => el.type === 'text') ??
  null;
const range = (label: string) =>
  (screen.queryAllByLabelText(label) as HTMLInputElement[]).find((el) => el.type === 'range') ??
  null;
const CAB = 'Quantidade de cabeças';
const ACESSOS = 'Quantidade de acessos';

afterEach(cleanup);

describe('Configurator com `change`', () => {
  it('parte da seleção vigente (initialOverride) e trava os campos nos mínimos', () => {
    renderConfigurator({
      minimums: { heads: 1200, hectares: null, users: 7 },
      initialOverride: { plan: 'Pro', unit: 'cab', size: 1500, users: 8 },
      minimumHints: {
        heads: 'Você usa 1.180 cab; o mínimo é 1.200',
        users: 'Você tem 7 acessos em uso',
      },
      reviewLabel: 'Revisar troca',
      onReview: vi.fn(),
    });

    expect(field(CAB)!.value).toBe('1500');
    expect(range(CAB)!.min).toBe('1200'); // piso = mínimo pelo uso, acima do incluído do Pro (500)
    expect(field(ACESSOS)!.value).toBe('8');
    expect(range(ACESSOS)!.min).toBe('7'); // acima dos 5 incluídos do Pro
    expect(screen.getByText('▲ Você usa 1.180 cab; o mínimo é 1.200')).toBeTruthy();
    expect(screen.getByText('▲ Você tem 7 acessos em uso')).toBeTruthy();

    // digitar abaixo do mínimo não aplica enquanto digita; ao sair sobe ao mínimo (K-07)
    fireEvent.change(field(CAB)!, { target: { value: '500' } });
    expect(field(CAB)!.value).toBe('500'); // rascunho do campo em blocos…
    fireEvent.blur(field(CAB)!);
    expect(field(CAB)!.value).toBe('1200'); // …que sobe ao mínimo ao sair

    // o − para exatamente no mínimo
    const dec = screen.getByLabelText('Menos um bloco') as HTMLButtonElement;
    for (let i = 0; i < 5; i++) fireEvent.click(dec);
    expect(field(CAB)!.value).toBe('1200');
    expect(dec.disabled).toBe(true);

    // acessos: nunca abaixo de 7
    fireEvent.change(field(ACESSOS)!, { target: { value: '1' } });
    fireEvent.blur(field(ACESSOS)!);
    expect(field(ACESSOS)!.value).toBe('7');
  });

  it('seleção inicial abaixo do mínimo sobe para o mínimo', () => {
    renderConfigurator({
      minimums: { heads: 1200, users: 7 },
      initialOverride: { plan: 'Pro', unit: 'cab', size: 800, users: 5 },
      reviewLabel: 'Revisar troca',
      onReview: vi.fn(),
    });
    expect(field(CAB)!.value).toBe('1200');
    expect(field(ACESSOS)!.value).toBe('7');
  });

  it('"Revisar troca" entrega o pedido montado e não há envio ao comercial', () => {
    const onReview = vi.fn();
    renderConfigurator({
      minimums: { heads: 1200, users: 4 },
      initialOverride: { plan: 'Pro', unit: 'cab', size: 1200, users: 5 },
      reviewLabel: 'Revisar troca',
      onReview,
    });
    expect(screen.queryByText('Enviar solicitação')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Revisar troca' }));
    expect(onReview).toHaveBeenCalledTimes(1);
    const order = onReview.mock.calls[0][0];
    expect(order).toMatchObject({
      plan: 'Pro',
      unit: 'cab',
      size: 1200,
      users: 5,
      billing: 'monthly',
    });
    expect(order).not.toHaveProperty('pricingModel');
    expect(order).not.toHaveProperty('band');
    expect(order).not.toHaveProperty('openRange');
    expect(order.addons[0]).toMatchObject({ measure: 'cab', blocks: 7, contracted: 1200 });
  });

  it('prévia em andamento desliga o botão; sem permissão não há botão', () => {
    const base = {
      minimums: { heads: 0, users: 0 },
      reviewLabel: 'Revisar troca',
      onReview: vi.fn(),
    };
    const { unmount } = renderConfigurator({ ...base, reviewing: true });
    // com `loading` o rótulo some atrás do spinner: o botão do resumo é o único desabilitado em carga
    const loadingButtons = screen
      .getAllByRole('button')
      .filter((b) => b.hasAttribute('data-loading') || b.hasAttribute('aria-busy'));
    expect(loadingButtons).toHaveLength(1);
    expect((loadingButtons[0] as HTMLButtonElement).disabled).toBe(true);
    unmount();
    renderConfigurator(base, false);
    expect(screen.queryByRole('button', { name: 'Revisar troca' })).toBeNull();
  });

  it('cartões de plano: a seleção vigente conta como ajustada (compara pela quantidade atual)', () => {
    // Deluxe no incluído (1.000 cab, 10 acessos): fora do modo troca seria "não ajustado" (Pro = R$ 189)
    renderConfigurator({
      minimums: { heads: 1000, hectares: null, users: 1 },
      initialOverride: { plan: 'Deluxe', unit: 'cab', size: 1000, users: 10 },
      reviewLabel: 'Revisar troca',
      onReview: vi.fn(),
    });
    const card = (name: RegExp) => screen.getByRole('radio', { name }).textContent ?? '';
    expect(card(/Pro/)).not.toContain('R$ 189'); // Pro para 1.000 cab (500 incluídas)
    expect(card(/Deluxe/)).toContain('R$ 390');
  });

  describe('seleção vinda da assinatura vigente (sem `change`)', () => {
    const deluxe1500 = {
      source: 'subscription',
      tier: 'Deluxe',
      measure: 'cab',
      declared: { heads: 1500, hectares: null },
      seats: { contracted: 10 },
      modules: [],
      consult: null,
      billingCycle: 'monthly',
    } as unknown as TenantSubscription;
    const card = (name: RegExp) => screen.getByRole('radio', { name }).textContent ?? '';

    it('conta como ajustada: cards comparam pela quantidade atual e a quantidade não acompanha o plano', () => {
      renderConfigurator(undefined, true, deluxe1500);
      expect(field(CAB)!.value).toBe('1500');
      expect(card(/Pro/)).not.toContain('R$ 189'); // Pro para 1.500 cab
      expect(card(/Deluxe/)).not.toContain('R$ 390/'); // Deluxe para 1.500 cab
      // Pro: 1.500 cab continuam (acima do incluído); não "volta" para 500
      fireEvent.click(screen.getByRole('radio', { name: /Pro/ }));
      expect(field(CAB)!.value).toBe('1500');
      expect(card(/Pro/)).not.toContain('R$ 189');
      // Enterprise inclui 2.000: o piso do plano sobe a quantidade, mas os cards seguem comparando
      fireEvent.click(screen.getByRole('radio', { name: /Enterprise/ }));
      expect(field(CAB)!.value).toBe('2000');
      expect(card(/Pro/)).not.toContain('R$ 189');
      expect(card(/Deluxe/)).not.toContain('R$ 390');
    });

    it('sem assinatura: cada card no próprio preço base até ajustar', () => {
      renderConfigurator(undefined, true, null);
      fireEvent.click(screen.getByRole('radio', { name: /Deluxe/ }));
      expect(field(CAB)!.value).toBe('1000'); // acompanha o incluído do plano
      expect(card(/Pro/)).toContain('R$ 189');
      expect(card(/Deluxe/)).toContain('R$ 390');
      expect(card(/Enterprise/)).toContain('R$ 890');
    });
  });

  it('troca: Enterprise → Pro mantém a vigente (K-03)', async () => {
    renderConfigurator({
      minimums: { heads: 0, users: 0 },
      initialOverride: { plan: 'Pro', unit: 'cab', size: 1200, users: 8 },
      reviewLabel: 'Revisar troca',
      onReview: vi.fn(),
    });
    fireEvent.click(screen.getByRole('radio', { name: /Enterprise/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('2000'));
    expect(field(ACESSOS)!.value).toBe('20');
    fireEvent.click(screen.getByRole('radio', { name: /Pro/ }));
    await waitFor(() => expect(field(CAB)!.value).toBe('1200'));
    expect(field(ACESSOS)!.value).toBe('8');
  });

  it('troca acima da régua pede confirmação antes de "Revisar troca" (K-08)', () => {
    const onReview = vi.fn();
    renderConfigurator({
      minimums: { heads: 0, users: 0 },
      initialOverride: { plan: 'Pro', unit: 'cab', size: 30000, users: 5 },
      reviewLabel: 'Revisar troca',
      onReview,
    });
    expect(screen.getByTestId('above-scale-confirm').textContent).toContain(
      '30.000 cab está bem acima do comum. Confirma?'
    );
    expect(screen.queryByRole('button', { name: 'Revisar troca' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Sim, a quantidade está certa' }));
    fireEvent.click(screen.getByRole('button', { name: 'Revisar troca' }));
    expect(onReview).toHaveBeenCalledTimes(1);
  });

  it('troca dentro da régua não pede confirmação (K-08)', () => {
    renderConfigurator({
      minimums: { heads: 0, users: 0 },
      initialOverride: { plan: 'Pro', unit: 'cab', size: 20000, users: 100 },
      reviewLabel: 'Revisar troca',
      onReview: vi.fn(),
    });
    expect(screen.queryByTestId('above-scale-confirm')).toBeNull();
    expect(screen.getByRole('button', { name: 'Revisar troca' })).toBeTruthy();
  });

  it('sem `change`: o piso continua sendo o incluído do plano', () => {
    renderConfigurator(undefined);
    expect(range(CAB)!.min).toBe('500');
    expect(range(ACESSOS)!.min).toBe('5');
    expect(screen.queryByRole('button', { name: 'Revisar troca' })).toBeNull();
  });
});
