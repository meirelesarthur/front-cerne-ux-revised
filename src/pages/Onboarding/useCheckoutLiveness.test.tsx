// @vitest-environment jsdom
// K-12 — `useCheckoutLiveness`: quando consulta o `/status` (foco, 30 s, aviso de outra aba,
// vencimento), o limitador (intervalo mínimo, 429, sem consultas paralelas) e o que o canal leva.
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const getStatus = vi.fn();
vi.mock('@/services/v2/Signup/signup-public-service', () => ({
  getSignupCheckoutStatus: (...a: unknown[]) => getStatus(...a),
}));

import {
  announceCheckoutSession,
  LIVENESS_CHANNEL,
  useCheckoutLiveness,
  type SessionLoss,
} from './useCheckoutLiveness';

/** Barramento mínimo de BroadcastChannel (instâncias com o mesmo nome se entregam, menos a emissora). */
const instances: FakeChannel[] = [];
const posted: unknown[] = [];
class FakeChannel {
  onmessage: ((e: { data: unknown }) => void) | null = null;
  closed = false;
  constructor(public name: string) {
    instances.push(this);
  }
  postMessage(data: unknown) {
    posted.push(data);
    instances
      .filter((c) => c !== this && !c.closed && c.name === this.name)
      .forEach((c) => c.onmessage?.({ data }));
  }
  close() {
    this.closed = true;
  }
}

const SESSION = {
  signupUuid: 'u-1',
  claimToken: 'claim-1',
  expiresAt: new Date(Date.now() + 3 * 3600 * 1000).toISOString(),
};
const ok = (status: string) => ({ data: { status } });
const http = (status: number, data: unknown = {}) =>
  Object.assign(new Error('x'), { isAxiosError: true, response: { status, data } });

function setup(over: Partial<Parameters<typeof useCheckoutLiveness>[0]> = {}) {
  const onLost = vi.fn<(k: SessionLoss) => void>();
  const view = renderHook(
    (props: Parameters<typeof useCheckoutLiveness>[0]) => useCheckoutLiveness(props),
    { initialProps: { session: SESSION, enabled: true, onLost, ...over } }
  );
  return { onLost, ...view };
}

const flush = () => act(async () => void (await Promise.resolve()));
const focus = () => act(async () => void window.dispatchEvent(new Event('focus')));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('BroadcastChannel', FakeChannel);
  getStatus.mockReset();
  getStatus.mockResolvedValue(ok('awaiting_payment'));
  instances.length = 0;
  posted.length = 0;
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useCheckoutLiveness', () => {
  it('foco: consulta o status; "superseded" avisa e "awaiting_payment"/"paid" não', async () => {
    const { onLost } = setup();
    await focus();
    expect(getStatus).toHaveBeenCalledWith('u-1', 'claim-1');
    expect(onLost).not.toHaveBeenCalled();

    getStatus.mockResolvedValue(ok('paid'));
    await act(async () => void vi.advanceTimersByTime(6000));
    await focus();
    expect(onLost).not.toHaveBeenCalled();

    getStatus.mockResolvedValue(ok('superseded'));
    await act(async () => void vi.advanceTimersByTime(6000));
    await focus();
    expect(onLost).toHaveBeenCalledWith('superseded');
  });

  it('"expired" e 410 viram sessão expirada', async () => {
    getStatus.mockResolvedValue(ok('expired'));
    const first = setup();
    await focus();
    expect(first.onLost).toHaveBeenCalledWith('expired');
    first.unmount();

    getStatus.mockRejectedValue(http(410, { code: 'SIGNUP_CLAIM_INVALID' }));
    const second = setup();
    await focus();
    expect(second.onLost).toHaveBeenCalledWith('expired');
  });

  it('a cada 30 s com a janela visível; nunca com a janela oculta', async () => {
    setup();
    await act(async () => void vi.advanceTimersByTime(30_000));
    expect(getStatus).toHaveBeenCalledTimes(1);
    await act(async () => void vi.advanceTimersByTime(30_000));
    expect(getStatus).toHaveBeenCalledTimes(2);

    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    await act(async () => void vi.advanceTimersByTime(60_000));
    expect(getStatus).toHaveBeenCalledTimes(2);
  });

  it('foco repetido dentro do intervalo mínimo faz uma consulta só', async () => {
    setup();
    await focus();
    await focus();
    await focus();
    expect(getStatus).toHaveBeenCalledTimes(1);
  });

  it('não consulta em paralelo', async () => {
    let resolve: (v: unknown) => void = () => undefined;
    getStatus.mockImplementation(() => new Promise((r) => (resolve = r)));
    setup({ minGapMs: 0 });
    await focus();
    await focus();
    expect(getStatus).toHaveBeenCalledTimes(1);
    resolve(ok('awaiting_payment'));
    await flush();
  });

  it('429 suspende as consultas pelo tempo pedido (retryAfterSeconds) e retoma depois', async () => {
    getStatus.mockRejectedValue(http(429, { errors: { retryAfterSeconds: 45 } }));
    const { onLost } = setup({ minGapMs: 0 });
    await focus();
    expect(getStatus).toHaveBeenCalledTimes(1);

    await act(async () => void vi.advanceTimersByTime(30_000)); // o intervalo cai dentro da espera
    await focus();
    expect(getStatus).toHaveBeenCalledTimes(1);

    getStatus.mockResolvedValue(ok('awaiting_payment'));
    await act(async () => void vi.advanceTimersByTime(16_000));
    await focus();
    expect(getStatus.mock.calls.length).toBeGreaterThan(1);
    expect(onLost).not.toHaveBeenCalled();
  });

  it('falha de rede é silenciosa', async () => {
    getStatus.mockRejectedValue(new Error('Network Error'));
    const { onLost } = setup();
    await focus();
    expect(onLost).not.toHaveBeenCalled();
  });

  it('aviso de outra aba com outro uuid consulta na hora; o mesmo uuid ou o próprio aviso não', async () => {
    const { onLost } = setup();
    getStatus.mockResolvedValue(ok('superseded'));

    announceCheckoutSession('u-1'); // mesmo pedido (esta mesma janela): ignorado
    await flush();
    expect(getStatus).not.toHaveBeenCalled();

    // outra janela (id diferente) anuncia uma sessão nova
    const other = new FakeChannel(LIVENESS_CHANNEL);
    other.postMessage({ type: 'session-created', signupUuid: 'u-2', from: 'outra-janela' });
    await flush();
    expect(getStatus).toHaveBeenCalledTimes(1);
    expect(onLost).toHaveBeenCalledWith('superseded');
  });

  it('o canal leva só tipo, uuid e id da janela: nunca claimToken nem clientSecret', () => {
    announceCheckoutSession('u-9');
    expect(posted).toHaveLength(1);
    const message = posted[0] as Record<string, unknown>;
    expect(Object.keys(message).sort()).toEqual(['from', 'signupUuid', 'type']);
    expect(JSON.stringify(message)).not.toMatch(/claim|secret/i);
  });

  it('no vencimento da sessão confirma com o servidor', async () => {
    setup({
      session: { ...SESSION, expiresAt: new Date(Date.now() + 120_000).toISOString() },
    });
    getStatus.mockResolvedValue(ok('expired'));
    const { onLost } = setup({
      session: { ...SESSION, expiresAt: new Date(Date.now() + 120_000).toISOString() },
    });
    await act(async () => void vi.advanceTimersByTime(121_500));
    expect(getStatus).toHaveBeenCalled();
    expect(onLost).toHaveBeenCalledWith('expired');
  });

  it('desativado ou sem sessão: nenhuma consulta nem canal aberto', async () => {
    setup({ enabled: false });
    setup({ session: null });
    await focus();
    await act(async () => void vi.advanceTimersByTime(60_000));
    expect(getStatus).not.toHaveBeenCalled();
    expect(instances).toHaveLength(0);
  });

  it('sem BroadcastChannel no navegador: degrada em silêncio e o foco continua valendo', async () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    const { onLost } = setup();
    expect(() => announceCheckoutSession('u-1')).not.toThrow();
    getStatus.mockResolvedValue(ok('superseded'));
    await focus();
    expect(onLost).toHaveBeenCalledWith('superseded');
  });
});
