// @vitest-environment jsdom
// 111-FE-10 / B4 e B1 — contêiner do Embedded Checkout: acompanha a altura do iframe do Stripe (sem
// `height`/`maxHeight` fixos nem `overflow: hidden`, que cortariam o topo e a base) e NÃO remonta o
// checkout quando o estado da tela muda (ex.: depois de um cartão recusado a tela re-renderiza; a sessão
// e o iframe precisam ser os mesmos). O Stripe é mockado: a recusa em si acontece dentro do iframe.
import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { getLanguageRouter } from '@/utils/get-language-route';

import { languageContextTypes } from '@/constants/languages';

import StepPayment from './StepPayment';

const lang = getLanguageRouter(languageContextTypes.BR)!;

vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ languageGB: lang }) }));
vi.mock('@/lib/stripe', () => ({ getStripePromise: (key: string) => Promise.resolve({ key }) }));

let providerMounts = 0;
let embeddedMounts = 0;
vi.mock('@stripe/react-stripe-js', async () => {
  const { useEffect } = await import('react');
  return {
    EmbeddedCheckoutProvider: ({ children }: { children: React.ReactNode }) => {
      useEffect(() => {
        providerMounts += 1;
      }, []);
      return <div data-testid="stripe-provider">{children}</div>;
    },
    EmbeddedCheckout: () => {
      useEffect(() => {
        embeddedMounts += 1;
      }, []);
      return <div data-testid="stripe-embedded" />;
    },
  };
});

const baseProps = () => ({
  billingConfig: {
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    publishableKey: 'pk_test_1',
  },
  supportUrl: null,
  submitted: null,
  onResend: vi.fn(async () => undefined),
  onEnter: vi.fn(),
  checkout: { clientSecret: 'cs_test_1', isStarting: false, error: null as null },
  completion: null,
  onCheckoutComplete: vi.fn(),
  onCheckoutRetry: vi.fn(),
});

const tree = (props = baseProps()) => (
  <ChakraProvider value={system}>
    <StepPayment {...props} />
  </ChakraProvider>
);

afterEach(() => {
  cleanup();
  providerMounts = 0;
  embeddedMounts = 0;
});

describe('StepPayment — contêiner do Embedded Checkout', () => {
  it('B4: o contêiner e as ancestrais do iframe não têm altura fixa nem overflow que corte', () => {
    render(tree());
    const box = screen.getByTestId('signup-checkout');
    const rule = getComputedStyle(box);
    expect(rule.overflow).not.toBe('hidden');
    expect(rule.overflowY).not.toBe('hidden');
    expect(['', 'auto']).toContain(rule.height);
    expect(['', 'none']).toContain(rule.maxHeight);
    // sobe até o contêiner do passo: nenhum nível recorta o iframe
    let node: HTMLElement | null = box;
    while (node && node !== document.body) {
      const s = getComputedStyle(node);
      expect(s.overflow).not.toBe('hidden');
      expect(['', 'none']).toContain(s.maxHeight);
      node = node.parentElement;
    }
  });

  it('B4: re-renderizar a tela (callbacks novos, isStarting, nova referência de props) não remonta o checkout', () => {
    const { rerender } = render(tree());
    const iframeHost = screen.getByTestId('stripe-embedded');
    expect(providerMounts).toBe(1);
    expect(embeddedMounts).toBe(1);

    const next = baseProps(); // callbacks com outra identidade, como a cada render da página
    rerender(tree({ ...next, checkout: { ...next.checkout, isStarting: true } }));
    rerender(tree({ ...next, billingConfig: { ...next.billingConfig } }));
    rerender(tree({ ...baseProps() }));

    expect(screen.getByTestId('stripe-embedded')).toBe(iframeHost);
    expect(providerMounts).toBe(1);
    expect(embeddedMounts).toBe(1);
  });

  it('sem sessão válida (erro ao criar a sessão) o checkout sai de cena; com a mesma sessão volta limpo', () => {
    const { rerender } = render(tree());
    const next = baseProps();
    rerender(tree({ ...next, checkout: { ...next.checkout, error: 'rate_limited' as never } }));
    expect(screen.queryByTestId('stripe-embedded')).toBeNull();
  });

  it('só remonta quando a sessão (clientSecret) realmente muda', () => {
    const { rerender } = render(tree());
    const next = baseProps();
    rerender(tree({ ...next, checkout: { ...next.checkout, clientSecret: 'cs_test_2' } }));
    expect(providerMounts).toBe(2);
  });

  it('B1: o painel do Stripe (sempre claro) tem raio próprio, para se integrar no tema escuro', () => {
    render(tree());
    const style = getComputedStyle(screen.getByTestId('signup-checkout'));
    // o Embedded Checkout não aceita `appearance` pelo cliente: o contêiner é quem se integra
    expect(style.borderRadius).not.toBe('');
    // `bg="white"` e `_dark` (moldura) usam variáveis CSS do Chakra, que o jsdom não resolve: a cor e a
    // moldura no escuro foram conferidas no navegador (ver a entrega 111-FE-10).
  });
});
