// @vitest-environment jsdom
// F5 — passo 2: aceite dos termos com as versões do `legal` é obrigatório; marketing separado e
// desmarcado; senha só em memória (devolvida ao pai, nunca persistida).
import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { getLanguageRouter } from '@/utils/get-language-route';

import { languageContextTypes } from '@/constants/languages';

const lang = getLanguageRouter(languageContextTypes.BR)!;
vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ languageGB: lang }) }));

import { StepAccount, type LegalState } from './StepAccount';

import { fieldInput } from '../test-helpers';
const t = lang.subscription.signup.account;
const legalReady: LegalState = {
  data: {
    terms: { version: '2026-10-30', url: 'https://x/termos' },
    privacy: { version: '2026-10-30', url: 'https://x/privacidade' },
    supportUrl: null,
    captcha: { enabled: false, siteKey: null },
  },
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
};

function renderStep(
  legal: LegalState = legalReady,
  serverErrors: Record<string, string> = {},
  extra: Partial<React.ComponentProps<typeof StepAccount>> = {}
) {
  const onSubmit = vi.fn();
  render(
    <ChakraProvider value={system}>
      <StepAccount
        initial={null}
        initialMarketing={false}
        legal={legal}
        serverErrors={serverErrors}
        onSubmit={onSubmit}
        {...extra}
      />
    </ChakraProvider>
  );
  return onSubmit;
}

function fill(password = 'Senha2026') {
  fireEvent.change(fieldInput(/^Nome completo/), { target: { value: 'Maria Produtora' } });
  fireEvent.change(fieldInput(/^E-mail/), { target: { value: 'maria@exemplo.com.br' } });
  fireEvent.change(fieldInput(/^Senha/), { target: { value: password } });
}

afterEach(() => cleanup());

describe('StepAccount', () => {
  it('A3-06: nome e e-mail vão ao rascunho a cada digitação; a senha nunca', () => {
    const onDraftChange = vi.fn();
    renderStep(legalReady, {}, { onDraftChange });
    fireEvent.change(fieldInput(/^Nome completo/), { target: { value: 'Maria' } });
    expect(onDraftChange).toHaveBeenLastCalledWith({ name: 'Maria', email: '' });
    fireEvent.change(fieldInput(/^E-mail/), { target: { value: 'maria@exemplo.com.br' } });
    expect(onDraftChange).toHaveBeenLastCalledWith({
      name: 'Maria',
      email: 'maria@exemplo.com.br',
    });
    const calls = onDraftChange.mock.calls.length;
    fireEvent.change(fieldInput(/^Senha/), { target: { value: 'Senha2026' } });
    expect(onDraftChange).toHaveBeenCalledTimes(calls);
    expect(JSON.stringify(onDraftChange.mock.calls)).not.toContain('Senha2026');
  });

  it('sem aceitar os termos não avança', () => {
    const onSubmit = renderStep();
    fill();
    fireEvent.click(screen.getByText(t.submit));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(t.errors.terms)).toBeTruthy();
  });

  it('com termos aceitos avança com a conta e marketing desmarcado por padrão', async () => {
    const onSubmit = renderStep();
    fill();
    const [terms, marketing] = screen.getAllByRole('checkbox') as HTMLInputElement[];
    expect(marketing.checked).toBe(false);
    fireEvent.click(terms);
    // O Checkbox (zag) propaga o estado de forma assíncrona: espera o aceite refletir antes de enviar.
    await waitFor(() => expect(terms.checked).toBe(true));
    fireEvent.click(screen.getByText(t.submit));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        {
          name: 'Maria Produtora',
          email: 'maria@exemplo.com.br',
          password: 'Senha2026',
          passwordConfirmation: 'Senha2026',
        },
        { marketing: false }
      )
    );
  });

  it('links dos termos e da política vêm do legal', () => {
    renderStep();
    expect((screen.getByText(t.termsLink) as HTMLAnchorElement).getAttribute('href')).toBe(
      'https://x/termos'
    );
    expect((screen.getByText(t.privacyLink) as HTMLAnchorElement).getAttribute('href')).toBe(
      'https://x/privacidade'
    );
  });

  it('senha fraca bloqueia', () => {
    const onSubmit = renderStep();
    fill('senhafraca');
    fireEvent.click(screen.getAllByRole('checkbox')[0]);
    fireEvent.click(screen.getByText(t.submit));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('legal ainda carregando: sem checkbox de aceite e mensagem de carregamento', () => {
    renderStep({ ...legalReady, data: undefined, isLoading: true });
    expect(screen.getByText(t.legalLoading)).toBeTruthy();
    expect(screen.getAllByRole('checkbox')).toHaveLength(1); // só o marketing
  });

  it('erro do servidor por campo aparece no campo (422)', () => {
    renderStep(legalReady, { 'account.email': 'E-mail inválido' });
    expect(screen.getByText('E-mail inválido')).toBeTruthy();
  });

  // K-11: voltar à Conta (ou o 409 de identidade) devolve senha e aceite, que vivem só em memória.
  it('inicia com a senha e o aceite recebidos e envia sem digitar de novo', async () => {
    const onSubmit = renderStep(
      legalReady,
      {},
      {
        initial: { name: 'Maria Produtora', email: 'maria@exemplo.com.br' },
        initialSecret: { password: 'Senha2026', passwordConfirmation: 'Senha2026' },
        initialAccepted: true,
      }
    );
    expect((fieldInput(/^Senha/) as HTMLInputElement).value).toBe('Senha2026');
    const [terms] = screen.getAllByRole('checkbox') as HTMLInputElement[];
    await waitFor(() => expect(terms.checked).toBe(true));

    fireEvent.click(screen.getByText(t.submit));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        {
          name: 'Maria Produtora',
          email: 'maria@exemplo.com.br',
          password: 'Senha2026',
          passwordConfirmation: 'Senha2026',
        },
        { marketing: false }
      )
    );
  });

  it('sem senha nem aceite recebidos, começa vazia e desmarcada', () => {
    renderStep();
    expect((fieldInput(/^Senha/) as HTMLInputElement).value).toBe('');
    expect((screen.getAllByRole('checkbox')[0] as HTMLInputElement).checked).toBe(false);
  });

  describe('TASK-111-FE-09 — foco no primeiro erro e confirmação vazia', () => {
    const base = lang.subscription.onboarding.account;

    it('tudo vazio: foco no Nome (1º campo com erro) e termos marcados como inválidos', async () => {
      renderStep();
      fireEvent.click(screen.getByText(t.submit));
      await waitFor(() => expect(document.activeElement).toBe(fieldInput(/^Nome completo/)));
      const terms = screen.getAllByRole('checkbox')[0] as HTMLInputElement;
      expect(terms.getAttribute('aria-invalid')).toBe('true');
      const describedBy = terms.getAttribute('aria-describedby');
      expect(document.getElementById(describedBy as string)?.textContent).toBe(t.errors.terms);
    });

    it('só o e-mail inválido: foco no E-mail', async () => {
      renderStep();
      fill();
      fireEvent.change(fieldInput(/^E-mail/), { target: { value: 'abc@' } });
      fireEvent.click(screen.getByText(t.submit));
      await waitFor(() => expect(document.activeElement).toBe(fieldInput(/^E-mail/)));
    });

    it('só os termos faltando: foco no checkbox de aceite', async () => {
      renderStep();
      fill();
      fireEvent.click(screen.getByText(t.submit));
      const terms = screen.getAllByRole('checkbox')[0];
      await waitFor(() => expect(document.activeElement).toBe(terms));
    });

    it('senha vazia: mensagem da senha e nenhum campo de confirmação (08/12/2026)', () => {
      renderStep();
      fireEvent.click(screen.getByText(t.submit));
      expect(screen.getByText(base.errors.passwordShort)).toBeTruthy();
      expect(screen.queryByLabelText(/^Confirmar senha/)).toBeNull();
    });
  });

  describe('regras da senha', () => {
    const met = () =>
      [...screen.getByTestId('password-checklist').querySelectorAll('li')].map(
        (li) => li.getAttribute('data-met') === 'true'
      );

    it('são conferidas enquanto se digita', () => {
      renderStep();
      expect(met()).toEqual([false, false, false]);
      fireEvent.change(fieldInput(/^Senha/), { target: { value: 'abc' } });
      expect(met()).toEqual([false, true, false]);
      fireEvent.change(fieldInput(/^Senha/), { target: { value: 'abc12345' } });
      expect(met()).toEqual([true, true, true]);
      // leitor de tela ouve o estado de cada regra atendida
      expect(screen.getAllByText(`, ${t.passwordRuleMet}`)).toHaveLength(3);
    });

    it('o envio leva a confirmação igual à senha (contrato da API sem mudança)', async () => {
      const onSubmit = renderStep();
      fill('Senha2026');
      const [terms] = screen.getAllByRole('checkbox') as HTMLInputElement[];
      fireEvent.click(terms);
      await waitFor(() => expect(terms.checked).toBe(true));
      fireEvent.click(screen.getByText(t.submit));
      await waitFor(() =>
        expect(onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({ password: 'Senha2026', passwordConfirmation: 'Senha2026' }),
          expect.anything()
        )
      );
    });
  });
});
