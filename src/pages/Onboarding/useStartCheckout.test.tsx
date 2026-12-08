// @vitest-environment jsdom
// T955-F2 — sessão do Embedded Checkout: criada pelo `POST /public/signup`, só em memória,
// reaproveitada em "voltar e revisar" quando o payload é igual e a validade passa de 5 min.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const startSignupCheckout = vi.fn();
vi.mock('@/services/v2/Signup/signup-public-service', () => ({
  startSignupCheckout: (...a: unknown[]) => startSignupCheckout(...a),
}));

import type { SignupPayload } from '@/@types/v2/Signup';

import { checkoutPayloadKey, useStartCheckout } from './useStartCheckout';

const PAYLOAD = {
  selection: { tier: 'Deluxe', expectedTotalMonth: 1898 },
  account: { name: 'Maria', email: 'maria@exemplo.com.br', password: 'Senha2026' },
  website: '',
  captchaToken: 'cap-1',
} as unknown as SignupPayload;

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

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useStartCheckout(), { wrapper });
}

// Com chaves: `mockReset()` devolve o próprio mock e o Vitest o chamaria como teardown do teste.
beforeEach(() => {
  startSignupCheckout.mockReset();
});
afterEach(() => cleanup());

describe('checkoutPayloadKey', () => {
  it('ignora o captchaToken (uso único) e muda com qualquer outro dado', () => {
    const a = checkoutPayloadKey(PAYLOAD);
    expect(checkoutPayloadKey({ ...PAYLOAD, captchaToken: 'cap-2' })).toBe(a);
    expect(
      checkoutPayloadKey({ ...PAYLOAD, website: '', selection: { tier: 'Pro' } } as never)
    ).not.toBe(a);
  });
});

describe('useStartCheckout', () => {
  it('cria a sessão (POST) e a guarda em memória', async () => {
    startSignupCheckout.mockResolvedValue(session());
    const { result } = setup();

    let out: Awaited<ReturnType<typeof result.current.start>> | undefined;
    await act(async () => {
      out = await result.current.start(PAYLOAD);
    });

    expect(startSignupCheckout).toHaveBeenCalledTimes(1);
    expect(startSignupCheckout).toHaveBeenCalledWith(PAYLOAD);
    expect(out).toMatchObject({ kind: 'checkout', reused: false });
    expect(result.current.session).toMatchObject({
      signupUuid: 'u-1',
      claimToken: 'claim-1',
      clientSecret: 'cs_test_secret',
    });
    expect(result.current.isStarting).toBe(false);
  });

  it('não grava clientSecret nem claimToken em sessionStorage/localStorage', async () => {
    startSignupCheckout.mockResolvedValue(session());
    const { result } = setup();
    await act(async () => {
      await result.current.start(PAYLOAD);
    });
    const dump = JSON.stringify({ ...sessionStorage }) + JSON.stringify({ ...localStorage });
    expect(dump).not.toContain('cs_test_secret');
    expect(dump).not.toContain('claim-1');
  });

  it('voltar e revisar sem mudança reaproveita a sessão (sem novo POST), mesmo com outro captcha', async () => {
    startSignupCheckout.mockResolvedValue(session());
    const { result } = setup();
    await act(async () => {
      await result.current.start(PAYLOAD);
    });

    act(() => result.current.release());
    expect(result.current.session).toBeNull();

    let out: Awaited<ReturnType<typeof result.current.start>> | undefined;
    await act(async () => {
      out = await result.current.start({ ...PAYLOAD, captchaToken: 'cap-novo' });
    });

    expect(startSignupCheckout).toHaveBeenCalledTimes(1);
    expect(out).toMatchObject({ kind: 'checkout', reused: true });
    expect(result.current.session?.clientSecret).toBe('cs_test_secret');
  });

  it('com mudança nos dados faz um novo POST', async () => {
    startSignupCheckout
      .mockResolvedValueOnce(session())
      .mockResolvedValueOnce(session({ signupUuid: 'u-2', clientSecret: 'cs_test_2' }));
    const { result } = setup();
    await act(async () => {
      await result.current.start(PAYLOAD);
    });
    act(() => result.current.release());

    await act(async () => {
      await result.current.start({
        ...PAYLOAD,
        account: { ...PAYLOAD.account, name: 'Maria S.' },
      });
    });

    expect(startSignupCheckout).toHaveBeenCalledTimes(2);
    expect(result.current.session?.signupUuid).toBe('u-2');
  });

  it('sessão com menos de 5 minutos de validade não é reaproveitada', async () => {
    startSignupCheckout
      .mockResolvedValueOnce(
        session({ expiresAt: new Date(Date.now() + 2 * 60 * 1000).toISOString() })
      )
      .mockResolvedValueOnce(session({ clientSecret: 'cs_test_novo' }));
    const { result } = setup();
    await act(async () => {
      await result.current.start(PAYLOAD);
    });
    expect(result.current.findReusable(PAYLOAD)).toBeNull();
    act(() => result.current.release());

    await act(async () => {
      await result.current.start(PAYLOAD);
    });

    expect(startSignupCheckout).toHaveBeenCalledTimes(2);
    expect(result.current.session?.clientSecret).toBe('cs_test_novo');
  });

  it('discard esquece a sessão e o claim token (nada a reaproveitar)', async () => {
    startSignupCheckout.mockResolvedValue(session());
    const { result } = setup();
    await act(async () => {
      await result.current.start(PAYLOAD);
    });

    act(() => result.current.discard());

    expect(result.current.session).toBeNull();
    expect(result.current.findReusable(PAYLOAD)).toBeNull();
  });

  it('202 (envio por e-mail): devolve { kind: "email" }, sem sessão e sem cache', async () => {
    startSignupCheckout.mockResolvedValue({
      data: { emailHint: 'm***@x.com', expiresInHours: 24 },
    });
    const { result } = setup();

    let out: Awaited<ReturnType<typeof result.current.start>> | undefined;
    await act(async () => {
      out = await result.current.start(PAYLOAD);
    });

    expect(out).toEqual({
      kind: 'email',
      submitted: { emailHint: 'm***@x.com', expiresInHours: 24 },
    });
    expect(result.current.session).toBeNull();
    expect(result.current.findReusable(PAYLOAD)).toBeNull();
  });

  it('resposta sem sessão nem aviso de e-mail é erro (nada é montado)', async () => {
    startSignupCheckout.mockResolvedValue({ data: {} });
    const { result } = setup();

    await act(async () => {
      await expect(result.current.start(PAYLOAD)).rejects.toThrow(
        'SIGNUP_CHECKOUT_INVALID_RESPONSE'
      );
    });

    expect(result.current.session).toBeNull();
  });

  it('sessão sem claimToken/signupUuid é erro (nada é montado)', async () => {
    startSignupCheckout.mockResolvedValue(session({ claimToken: '' }));
    const { result } = setup();

    await act(async () => {
      await expect(result.current.start(PAYLOAD)).rejects.toThrow(
        'SIGNUP_CHECKOUT_INVALID_RESPONSE'
      );
    });

    expect(result.current.session).toBeNull();
  });

  it('falha do POST propaga o erro ao chamador e não deixa sessão', async () => {
    const failure = Object.assign(new Error('x'), { response: { status: 503 } });
    startSignupCheckout.mockRejectedValue(failure);
    const { result } = setup();

    await act(async () => {
      await expect(result.current.start(PAYLOAD)).rejects.toBe(failure);
    });

    expect(result.current.session).toBeNull();
  });

  it('resposta que chega depois de sair do passo não reativa o checkout', async () => {
    let resolve: (v: unknown) => void = () => undefined;
    startSignupCheckout.mockReturnValue(new Promise((r) => (resolve = r)));
    const { result } = setup();

    let pending: Promise<unknown> = Promise.resolve();
    act(() => {
      pending = result.current.start(PAYLOAD);
    });
    act(() => result.current.release()); // saiu do passo durante o POST
    await act(async () => {
      resolve(session());
      await pending;
    });

    expect(result.current.session).toBeNull();
    // mas a sessão fica em cache para a próxima entrada no passo
    expect(result.current.findReusable(PAYLOAD)).not.toBeNull();
  });
});
