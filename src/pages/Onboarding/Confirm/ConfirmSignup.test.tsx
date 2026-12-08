// @vitest-environment jsdom
// F5 §8 — `/criar-conta/confirmar?token=`: UM único POST (mesmo em StrictMode), 201 trial/pending →
// "Entrar" para /login?email=, 410 → mensagem única + cadastrar de novo/pedir outro link, 409 → suporte,
// token removido da URL.
import { StrictMode } from 'react';

import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { getLanguageRouter } from '@/utils/get-language-route';

import { languageContextTypes } from '@/constants/languages';

const lang = getLanguageRouter(languageContextTypes.BR)!;
const navigate = vi.fn();
const confirmSignup = vi.fn();
const resendSignupConfirmation = vi.fn();

vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ languageGB: lang }) }));
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));
vi.mock('@/services/v2/Signup/signup-public-service', () => ({
  confirmSignup: (...a: unknown[]) => confirmSignup(...a),
  resendSignupConfirmation: (...a: unknown[]) => resendSignupConfirmation(...a),
}));
vi.mock('../useSignupLegal', () => ({
  useSignupLegal: () => ({ data: { supportUrl: 'https://wa.me/5565999990000' } }),
}));

import { fieldInput } from '../test-helpers';

import ConfirmSignup from './index';

const t = lang.subscription.signup.confirm;

function setUrl(search: string) {
  window.history.pushState({}, '', `/criar-conta/confirmar${search}`);
}

function renderPage() {
  return render(
    <StrictMode>
      <ChakraProvider value={system}>
        <ConfirmSignup />
      </ChakraProvider>
    </StrictMode>
  );
}

const http = (status: number) =>
  Object.assign(new Error('x'), { isAxiosError: true, response: { status, data: {} } });

beforeEach(() => {
  navigate.mockReset();
  confirmSignup.mockReset();
  resendSignupConfirmation.mockReset();
});
afterEach(() => cleanup());

describe('ConfirmSignup', () => {
  it('dispara UM único POST (StrictMode), remove o token da URL e mostra o sucesso do teste', async () => {
    setUrl('?token=tok-secreto');
    confirmSignup.mockResolvedValue({
      data: { outcome: 'trial_started', email: 'maria@exemplo.com.br' },
    });

    renderPage();

    await screen.findByTestId('confirm-success');
    expect(confirmSignup).toHaveBeenCalledTimes(1);
    expect(confirmSignup).toHaveBeenCalledWith('tok-secreto');
    expect(window.location.search).toBe('');
    expect(screen.getByText(t.trialBody.replace('{email}', 'maria@exemplo.com.br'))).toBeTruthy();

    fireEvent.click(screen.getByText(t.enter));
    expect(navigate).toHaveBeenCalledWith('/login?email=maria%40exemplo.com.br');
  });

  it('pending_review: mensagem do comercial, sem login automático', async () => {
    setUrl('?token=tok');
    confirmSignup.mockResolvedValue({ data: { outcome: 'pending_review', email: 'a@b.co' } });
    renderPage();
    await screen.findByTestId('confirm-success');
    expect(screen.getByText(t.pendingBody.replace('{email}', 'a@b.co'))).toBeTruthy();
  });

  it('410: mensagem única, "Cadastrar de novo" e "Pedir outro link" com reenvio neutro', async () => {
    setUrl('?token=vencido');
    confirmSignup.mockRejectedValue(http(410));
    resendSignupConfirmation.mockResolvedValue({});

    renderPage();
    await screen.findByTestId('confirm-invalid');
    expect(screen.getByText(t.invalidTitle)).toBeTruthy();

    fireEvent.click(screen.getByText(t.signupAgain));
    expect(navigate).toHaveBeenCalledWith('/criar-conta');

    fireEvent.change(fieldInput(lang.subscription.signup.email.emailLabel), {
      target: { value: 'maria@exemplo.com.br' },
    });
    fireEvent.click(screen.getByText(lang.subscription.signup.email.resend));
    await waitFor(() =>
      expect(resendSignupConfirmation).toHaveBeenCalledWith('maria@exemplo.com.br')
    );
  });

  it('sem token na URL: tela de link inválido e nenhum POST', () => {
    setUrl('');
    renderPage();
    expect(screen.getByTestId('confirm-invalid')).toBeTruthy();
    expect(confirmSignup).not.toHaveBeenCalled();
  });

  it('409: orienta ao suporte (canal do legal visível)', async () => {
    setUrl('?token=tok');
    confirmSignup.mockRejectedValue(http(409));
    renderPage();
    await screen.findByTestId('confirm-conflict');
    expect(screen.getByText(t.conflictBody)).toBeTruthy();
    expect(screen.getByTestId('signup-support')).toBeTruthy();
  });

  it.each([
    [503, 'confirm-unavailable', t.unavailableTitle],
    [429, 'confirm-rate_limited', t.rateLimitedTitle],
    [500, 'confirm-unknown', t.errorTitle],
  ])('erro %i tem título próprio', async (status, testId, title) => {
    setUrl('?token=tok');
    confirmSignup.mockRejectedValue(http(status));
    renderPage();
    await screen.findByTestId(testId);
    expect(screen.getByText(title)).toBeTruthy();
    expect(screen.queryByText(t.invalidTitle)).toBeNull();
  });
});
