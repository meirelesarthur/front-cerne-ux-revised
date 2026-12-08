// @vitest-environment jsdom
// F5 / UT-000899 — Turnstile: desligado não injeta script; ligado injeta UMA vez, renderiza com a
// siteKey e entrega o token; sem token o passo Conta não envia; 422 CAPTCHA_FAILED reinicia o widget.
import { ChakraProvider } from '@chakra-ui/react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { getLanguageRouter } from '@/utils/get-language-route';

import { languageContextTypes } from '@/constants/languages';

const lang = getLanguageRouter(languageContextTypes.BR)!;
vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ languageGB: lang }) }));

import { classifySignupError } from './signup-errors';
import { StepAccount, type LegalState } from './steps/StepAccount';
import { fieldInput } from './test-helpers';
import { __resetTurnstileForTests, TURNSTILE_SCRIPT_ID, TURNSTILE_SRC } from './turnstile';

const t = lang.subscription.signup.account;

const legal = (enabled: boolean): LegalState => ({
  data: {
    terms: { version: '1', url: 'https://x/t' },
    privacy: { version: '1', url: 'https://x/p' },
    supportUrl: null,
    captcha: { enabled, siteKey: enabled ? '0xSITEKEY' : null },
  },
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
});

const turnstile = { render: vi.fn(), reset: vi.fn(), remove: vi.fn() };
let tsCallback: ((token: string) => void) | undefined;

function renderStep(enabled: boolean, resetKey = 0) {
  const onSubmit = vi.fn();
  const ui = (key: number) => (
    <ChakraProvider value={system}>
      <StepAccount
        initial={null}
        initialMarketing={false}
        legal={legal(enabled)}
        serverErrors={{}}
        captchaResetKey={key}
        onSubmit={onSubmit}
      />
    </ChakraProvider>
  );
  const view = render(ui(resetKey));
  return { onSubmit, rerenderWithKey: (key: number) => view.rerender(ui(key)) };
}

async function fillAndAccept() {
  fireEvent.change(fieldInput(/^Nome completo/), { target: { value: 'Maria' } });
  fireEvent.change(fieldInput(/^E-mail/), { target: { value: 'maria@exemplo.com.br' } });
  fireEvent.change(fieldInput(/^Senha/), { target: { value: 'Senha2026' } });
  fireEvent.change(fieldInput(/^Confirmar senha/), { target: { value: 'Senha2026' } });
  const terms = screen.getAllByRole('checkbox')[0] as HTMLInputElement;
  fireEvent.click(terms);
  // O Checkbox (zag) propaga o estado de forma assíncrona: espera o aceite refletir.
  await waitFor(() => expect(terms.checked).toBe(true));
}

/** Simula o `load` do script oficial: expõe `window.turnstile` e dispara o evento. */
async function loadScript() {
  const script = document.getElementById(TURNSTILE_SCRIPT_ID)!;
  turnstile.render.mockImplementation(
    (_el: HTMLElement, opts: { callback: (token: string) => void }) => {
      tsCallback = opts.callback;
      return 'widget-1';
    }
  );
  window.turnstile = turnstile;
  await act(async () => {
    script.dispatchEvent(new Event('load'));
  });
}

beforeEach(() => {
  __resetTurnstileForTests();
  document.getElementById(TURNSTILE_SCRIPT_ID)?.remove();
  delete window.turnstile;
  Object.values(turnstile).forEach((m) => m.mockReset());
  tsCallback = undefined;
});
afterEach(() => cleanup());

describe('Turnstile no passo Conta', () => {
  it('CAPTCHA desligado: nenhum script é injetado nem widget renderizado', () => {
    renderStep(false);
    expect(document.getElementById(TURNSTILE_SCRIPT_ID)).toBeNull();
    expect(document.querySelector(`script[src="${TURNSTILE_SRC}"]`)).toBeNull();
    expect(screen.queryByTestId('turnstile-widget')).toBeNull();
  });

  it('ligado: injeta o script oficial UMA vez e renderiza com a siteKey', async () => {
    renderStep(true);
    expect(document.querySelectorAll(`script[src="${TURNSTILE_SRC}"]`)).toHaveLength(1);
    await loadScript();
    expect(turnstile.render).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ sitekey: '0xSITEKEY' })
    );
  });

  it('ligado sem token: não envia e mostra o erro', async () => {
    const { onSubmit } = renderStep(true);
    await loadScript();
    await fillAndAccept();
    fireEvent.click(screen.getByText(t.submit));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(t.errors.captcha)).toBeTruthy();
  });

  it('ligado com token: envia o captchaToken junto', async () => {
    const { onSubmit } = renderStep(true);
    await loadScript();
    act(() => tsCallback?.('tok-turnstile'));
    await fillAndAccept();
    fireEvent.click(screen.getByText(t.submit));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'maria@exemplo.com.br' }),
        { marketing: false, captchaToken: 'tok-turnstile' }
      )
    );
  });

  it('captchaResetKey reinicia o widget (CAPTCHA_FAILED)', async () => {
    const { rerenderWithKey } = renderStep(true);
    await loadScript();
    rerenderWithKey(1);
    expect(turnstile.reset).toHaveBeenCalledWith('widget-1');
  });

  it('422 CAPTCHA_FAILED é classificado para o reset', () => {
    const e = Object.assign(new Error('x'), {
      isAxiosError: true,
      response: { status: 422, data: { errors: { code: ['CAPTCHA_FAILED'] } } },
    });
    expect(classifySignupError(e).kind).toBe('captcha_failed');
  });
});
