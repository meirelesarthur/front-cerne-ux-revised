// F5 — classificação dos erros do envio/confirmação (202/409/422/429/503/410).
import { AxiosError } from 'axios';
import { describe, expect, it } from 'vitest';

import {
  classifyCompleteError,
  classifyConfirmError,
  classifySignupError,
  formatWait,
  mapSignupFieldErrors,
  readErrorCode,
  stepForField,
} from './signup-errors';

const err = (status: number, data: unknown, headers: Record<string, string> = {}) =>
  new AxiosError('x', 'ERR', undefined, undefined, {
    status,
    data,
    statusText: '',
    headers,
    config: {} as never,
  });

describe('formatWait', () => {
  it('arredonda para cima na maior unidade: segundos, minutos, horas', () => {
    expect(formatWait(30)).toBe('30 s');
    expect(formatWait(61)).toBe('2 min');
    expect(formatWait(120)).toBe('2 min');
    expect(formatWait(3600)).toBe('1 h');
    expect(formatWait(2 * 3600 + 1)).toBe('3 h');
    expect(formatWait(0.2)).toBe('1 s');
  });

  it('usa a unidade do idioma', () => {
    expect(formatWait(7200, 'en-US')).toBe('2 hr');
    expect(formatWait(120, 'es-ES')).toBe('2 min');
  });
});

describe('readErrorCode', () => {
  it('lê o code na raiz ou em errors.code[0]', () => {
    expect(readErrorCode(err(409, { code: 'QUOTE_CHANGED' }))).toBe('QUOTE_CHANGED');
    expect(readErrorCode(err(422, { errors: { code: ['CONSENT_VERSION_OUTDATED'] } }))).toBe(
      'CONSENT_VERSION_OUTDATED'
    );
    expect(readErrorCode(err(500, {}))).toBeUndefined();
    expect(readErrorCode(new Error('x'))).toBeUndefined();
  });
});

describe('classifySignupError', () => {
  it('409 QUOTE_CHANGED traz o novo total', () => {
    expect(
      classifySignupError(
        err(409, { code: 'QUOTE_CHANGED', data: { quote: { totalMonth: 2100 } } })
      )
    ).toEqual({
      kind: 'quote_changed',
      newTotalMonth: 2100,
    });
    expect(
      classifySignupError(err(409, { errors: { code: ['QUOTE_CHANGED'] }, data: null }))
    ).toEqual({
      kind: 'quote_changed',
      newTotalMonth: null,
    });
  });

  it('429, 503, 404 CATALOG_NOT_PUBLISHED', () => {
    expect(classifySignupError(err(429, {}))).toEqual({
      kind: 'rate_limited',
      retryAfterSeconds: null,
    });
    expect(classifySignupError(err(503, {})).kind).toBe('unavailable');
    expect(classifySignupError(err(404, { code: 'CATALOG_NOT_PUBLISHED' })).kind).toBe(
      'catalog_unavailable'
    );
  });

  // K-04: o tempo real de espera vem do corpo (`errors.retryAfterSeconds`) ou do cabeçalho.
  it('429 com errors.retryAfterSeconds traz a espera (corpo tem prioridade sobre o cabeçalho)', () => {
    const body = { code: 'RATE_LIMITED', errors: { retryAfterSeconds: 7200 } };
    expect(classifySignupError(err(429, body))).toEqual({
      kind: 'rate_limited',
      retryAfterSeconds: 7200,
    });
    expect(classifySignupError(err(429, body, { 'retry-after': '30' }))).toEqual({
      kind: 'rate_limited',
      retryAfterSeconds: 7200,
    });
  });

  it('429 sem o tempo no corpo usa o cabeçalho Retry-After (segundos ou data HTTP)', () => {
    expect(classifySignupError(err(429, {}, { 'retry-after': '90' }))).toEqual({
      kind: 'rate_limited',
      retryAfterSeconds: 90,
    });
    const inTwoMin = new Date(Date.now() + 120_000).toUTCString();
    const kind = classifySignupError(err(429, {}, { 'retry-after': inTwoMin }));
    expect(kind.kind).toBe('rate_limited');
    const secs = (kind as { retryAfterSeconds: number }).retryAfterSeconds;
    expect(secs).toBeGreaterThan(100);
    expect(secs).toBeLessThanOrEqual(120);
  });

  it('429 com errors.limitScope (ip, email, document) traz o motivo; valor desconhecido é ignorado', () => {
    for (const limitScope of ['ip', 'email', 'document'] as const) {
      expect(
        classifySignupError(err(429, { errors: { retryAfterSeconds: 30, limitScope } }))
      ).toEqual({ kind: 'rate_limited', retryAfterSeconds: 30, limitScope });
    }
    expect(
      classifySignupError(err(429, { errors: { retryAfterSeconds: 30, limitScope: ['email'] } }))
    ).toEqual({ kind: 'rate_limited', retryAfterSeconds: 30, limitScope: 'email' });
    expect(
      classifySignupError(err(429, { errors: { retryAfterSeconds: 30, limitScope: 'outro' } }))
    ).toEqual({ kind: 'rate_limited', retryAfterSeconds: 30 });
  });

  it('429 com tempo inválido (0, texto) cai em null', () => {
    expect(
      classifySignupError(
        err(429, { errors: { retryAfterSeconds: 'abc' } }, { 'retry-after': 'x' })
      )
    ).toEqual({ kind: 'rate_limited', retryAfterSeconds: null });
    expect(classifySignupError(err(429, { errors: { retryAfterSeconds: 0 } }))).toEqual({
      kind: 'rate_limited',
      retryAfterSeconds: null,
    });
  });

  it('422 CONSENT_VERSION_OUTDATED e MODULE_NOT_AVAILABLE_IN_TIER', () => {
    expect(
      classifySignupError(err(422, { errors: { code: ['CONSENT_VERSION_OUTDATED'] } })).kind
    ).toBe('consent_outdated');
    expect(
      classifySignupError(err(422, { errors: { code: ['MODULE_NOT_AVAILABLE_IN_TIER'] } })).kind
    ).toBe('modules_unavailable');
  });

  it('422 por campo volta ao passo MAIS CEDO afetado', () => {
    const result = classifySignupError(
      err(422, {
        errors: {
          'contractor.address.zip': ['CEP inválido'],
          'account.email': ['E-mail inválido'],
        },
      })
    );
    expect(result).toEqual({
      kind: 'validation',
      step: 'account',
      fields: { 'contractor.address.zip': 'CEP inválido', 'account.email': 'E-mail inválido' },
    });
  });

  it('sem resposta (rede) e status inesperado = unknown', () => {
    expect(classifySignupError(new Error('x')).kind).toBe('unknown');
    expect(classifySignupError(err(500, {})).kind).toBe('unknown');
  });
});

describe('stepForField / mapSignupFieldErrors', () => {
  it('prefixo → passo', () => {
    expect(stepForField('selection.modules')).toBe('plan');
    expect(stepForField('account.password')).toBe('account');
    expect(stepForField('consents.termsVersion')).toBe('account');
    expect(stepForField('contractor.document')).toBe('contractor');
  });

  it('ignora `code` e valores vazios', () => {
    expect(mapSignupFieldErrors({ code: ['X'] })).toBeNull();
    expect(mapSignupFieldErrors(null)).toBeNull();
  });
});

describe('classifyConfirmError', () => {
  it('410 → invalid (mensagem única); 409 → conflict; 503; 429', () => {
    expect(classifyConfirmError(err(410, {}))).toBe('invalid');
    expect(classifyConfirmError(err(409, {}))).toBe('conflict');
    expect(classifyConfirmError(err(503, {}))).toBe('unavailable');
    expect(classifyConfirmError(err(429, {}))).toBe('rate_limited');
    expect(classifyConfirmError(new Error('x'))).toBe('unknown');
  });
});

describe('classifySignupError — checkout (T955-F2)', () => {
  it('409 SIGNUP_IDENTITY_UNAVAILABLE e SIGNUP_ALREADY_PAID (code na raiz ou em errors.code)', () => {
    expect(classifySignupError(err(409, { code: 'SIGNUP_IDENTITY_UNAVAILABLE' })).kind).toBe(
      'identity_unavailable'
    );
    expect(classifySignupError(err(409, { errors: { code: ['SIGNUP_ALREADY_PAID'] } })).kind).toBe(
      'already_paid'
    );
  });

  it('409 QUOTE_CHANGED continua valendo (não confunde com os novos códigos)', () => {
    expect(classifySignupError(err(409, { code: 'QUOTE_CHANGED' })).kind).toBe('quote_changed');
  });

  it('503 BILLING_UNAVAILABLE é distinto do 503 genérico', () => {
    expect(classifySignupError(err(503, { code: 'BILLING_UNAVAILABLE' })).kind).toBe(
      'billing_unavailable'
    );
    expect(classifySignupError(err(503, { errors: { code: ['BILLING_UNAVAILABLE'] } })).kind).toBe(
      'billing_unavailable'
    );
    expect(classifySignupError(err(503, {})).kind).toBe('unavailable');
  });
});

describe('classifyCompleteError', () => {
  it('410, 404 e 422 encerram como inválido (mensagem única)', () => {
    expect(classifyCompleteError(err(410, { code: 'SIGNUP_CLAIM_INVALID' }))).toBe('invalid');
    expect(classifyCompleteError(err(404, {}))).toBe('invalid');
    expect(classifyCompleteError(err(422, {}))).toBe('invalid');
  });

  it('409 é pagamento estornado', () => {
    expect(classifyCompleteError(err(409, { code: 'SIGNUP_PAYMENT_REFUNDED' }))).toBe('refunded');
  });

  it('429, 5xx e falha de rede repetem a chamada (o pagamento já foi feito)', () => {
    expect(classifyCompleteError(err(429, {}))).toBe('retry');
    expect(classifyCompleteError(err(500, {}))).toBe('retry');
    expect(classifyCompleteError(err(503, {}))).toBe('retry');
    expect(classifyCompleteError(new Error('Network Error'))).toBe('retry');
  });
});
