// @vitest-environment jsdom
// F5 — reenvio com espera de 60 s; resposta neutra (nunca revela se há pedido).
import { ChakraProvider } from '@chakra-ui/react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { getLanguageRouter } from '@/utils/get-language-route';

import { languageContextTypes } from '@/constants/languages';

const lang = getLanguageRouter(languageContextTypes.BR)!;
vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ languageGB: lang }) }));

import { ResendBox } from './ResendBox';
import { fieldInput } from './test-helpers';
const t = lang.subscription.signup.email;

function renderBox(
  onResend = vi.fn().mockResolvedValue(undefined),
  props: { email?: string; startCooling?: boolean } = { email: 'maria@exemplo.com.br' }
) {
  render(
    <ChakraProvider value={system}>
      <ResendBox {...props} onResend={onResend} />
    </ChakraProvider>
  );
  return onResend;
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('ResendBox', () => {
  it('começa em espera de 60 s (botão desabilitado com contagem)', () => {
    const onResend = renderBox();
    const button = screen.getByRole('button', {
      name: t.resendWait.replace('{s}', '60'),
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(onResend).not.toHaveBeenCalled();
  });

  it('após 60 s habilita, reenvia uma vez, mostra a mensagem neutra e volta à espera', async () => {
    const onResend = renderBox();

    // O contador reagenda um timeout por segundo (efeito a cada render): avança 1 s por vez.
    for (let i = 0; i < 60; i += 1) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }
    const button = screen.getByRole('button', { name: t.resend }) as HTMLButtonElement;
    expect(button.disabled).toBe(false);

    await act(async () => {
      fireEvent.click(button);
    });

    expect(onResend).toHaveBeenCalledTimes(1);
    expect(onResend).toHaveBeenCalledWith('maria@exemplo.com.br');
    expect(screen.getByTestId('signup-resend-message').textContent).toBe(t.resent);
    expect(screen.getByRole('button', { name: t.resendWait.replace('{s}', '60') })).toBeTruthy();
  });

  it('sem e-mail conhecido pede o e-mail e só habilita com um válido', async () => {
    const onResend = renderBox(undefined, { startCooling: false });
    const button = screen.getByRole('button', { name: t.resend }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);

    fireEvent.change(fieldInput(t.emailLabel), { target: { value: 'novo@exemplo.com.br' } });
    expect(button.disabled).toBe(false);

    await act(async () => {
      fireEvent.click(button);
    });
    expect(onResend).toHaveBeenCalledWith('novo@exemplo.com.br');
  });
});
