// @vitest-environment jsdom
// T955-F2 — conclusão do cadastro pago: `POST /public/signup/{uuid}/complete` a cada 2 s enquanto
// vier 202, até 60 s; 200 abre a sessão; 410/404/422 → inválido; 409 → estornado; falhas
// transitórias (429/5xx/rede) repetem; desmontar cancela o polling.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import { AxiosError } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const completeSignup = vi.fn();
const ensureCsrfCookie = vi.fn();
vi.mock('@/services/v2/Signup/signup-public-service', () => ({
  completeSignup: (...a: unknown[]) => completeSignup(...a),
}));
vi.mock('@/services/v2/Auth/auth-service', () => ({
  ensureCsrfCookie: (...a: unknown[]) => ensureCsrfCookie(...a),
}));

import { useCompleteSignup } from './useCompleteSignup';

const http = (status: number, data: unknown = {}) =>
  new AxiosError('x', 'ERR', undefined, undefined, {
    status,
    data,
    statusText: '',
    headers: {},
    config: {} as never,
  });

const processing = { data: { status: 'processing' } };
const provisioned = {
  data: {
    status: 'provisioned',
    login: { token: 'tok', active_farm_uuid: null, accessState: 'active' },
    tenant: { uuid: 't-1', name: 'Santa Fé' },
    subscription: {
      uuid: 's-1',
      status: 'active',
      billingCycle: 'monthly',
      paidThrough: '2026-12-10',
    },
  },
};

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useCompleteSignup(), { wrapper });
}

beforeEach(() => {
  vi.useFakeTimers();
  completeSignup.mockReset();
  ensureCsrfCookie.mockReset();
  ensureCsrfCookie.mockResolvedValue(undefined);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('useCompleteSignup', () => {
  it('200 de primeira: provisioned com o login e o uuid/claim enviados', async () => {
    completeSignup.mockResolvedValue(provisioned);
    const { result } = setup();

    let out: unknown;
    await act(async () => {
      out = await result.current.complete('u-1', 'claim-1');
    });

    expect(completeSignup).toHaveBeenCalledTimes(1);
    expect(completeSignup).toHaveBeenCalledWith('u-1', 'claim-1');
    expect(ensureCsrfCookie).toHaveBeenCalledTimes(1);
    expect(out).toEqual({ kind: 'provisioned', data: provisioned.data });
  });

  it('202 repete a cada 2 s até vir o 200', async () => {
    completeSignup
      .mockResolvedValueOnce({ data: { status: 'processing' } })
      .mockResolvedValueOnce({ data: { status: 'processing' } })
      .mockResolvedValueOnce(provisioned);
    const { result } = setup();

    let promise!: Promise<unknown>;
    act(() => {
      promise = result.current.complete('u-1', 'claim-1');
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1999);
    });
    expect(completeSignup).toHaveBeenCalledTimes(1); // ainda não passou 2 s
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(completeSignup).toHaveBeenCalledTimes(2);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    await expect(promise).resolves.toMatchObject({ kind: 'provisioned' });
    expect(completeSignup).toHaveBeenCalledTimes(3);
  });

  it('202 sem parar: tempo esgotado em 60 s (timeout)', async () => {
    completeSignup.mockResolvedValue(processing);
    const { result } = setup();

    let promise!: Promise<unknown>;
    act(() => {
      promise = result.current.complete('u-1', 'claim-1');
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(61_000);
    });

    await expect(promise).resolves.toEqual({ kind: 'timeout' });
    // 1 chamada imediata + 1 a cada 2 s durante 60 s
    expect(completeSignup).toHaveBeenCalledTimes(31);
  });

  it('410 (claim vencido/usado) encerra sem repetir', async () => {
    completeSignup.mockRejectedValue(http(410, { code: 'SIGNUP_CLAIM_INVALID' }));
    const { result } = setup();

    let out: unknown;
    await act(async () => {
      out = await result.current.complete('u-1', 'claim-1');
    });

    expect(out).toEqual({ kind: 'invalid' });
    expect(completeSignup).toHaveBeenCalledTimes(1);
  });

  it('409 SIGNUP_PAYMENT_REFUNDED encerra como estornado', async () => {
    completeSignup.mockRejectedValue(http(409, { code: 'SIGNUP_PAYMENT_REFUNDED' }));
    const { result } = setup();

    let out: unknown;
    await act(async () => {
      out = await result.current.complete('u-1', 'claim-1');
    });

    expect(out).toEqual({ kind: 'refunded' });
    expect(completeSignup).toHaveBeenCalledTimes(1);
  });

  it('429, 500 e falha de rede repetem (o pagamento já foi feito) até vir o 200', async () => {
    completeSignup
      .mockRejectedValueOnce(http(429))
      .mockRejectedValueOnce(http(500))
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValueOnce(provisioned);
    const { result } = setup();

    let promise!: Promise<unknown>;
    act(() => {
      promise = result.current.complete('u-1', 'claim-1');
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000);
    });

    await expect(promise).resolves.toMatchObject({ kind: 'provisioned' });
    expect(completeSignup).toHaveBeenCalledTimes(4);
  });

  it('falha ao obter o CSRF não impede a chamada', async () => {
    ensureCsrfCookie.mockRejectedValue(new Error('csrf'));
    completeSignup.mockResolvedValue(provisioned);
    const { result } = setup();

    let out: unknown;
    await act(async () => {
      out = await result.current.complete('u-1', 'claim-1');
    });

    expect(out).toMatchObject({ kind: 'provisioned' });
  });

  it('desmontar a tela cancela o polling', async () => {
    completeSignup.mockResolvedValue(processing);
    const { result, unmount } = setup();

    let promise!: Promise<unknown>;
    act(() => {
      promise = result.current.complete('u-1', 'claim-1');
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    const callsBefore = completeSignup.mock.calls.length;
    unmount();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });

    await expect(promise).resolves.toEqual({ kind: 'cancelled' });
    expect(completeSignup.mock.calls.length).toBe(callsBefore);
  });
});
