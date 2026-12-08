// src/pages/Onboarding/signup-errors.ts
// -----------------------------------------------------------------------------
// Classifica o erro de `POST /public/signup` (e do reenvio) para a tela. O `code` pode vir na RAIZ
// do envelope (`code`) ou em `errors.code[0]` (exceções de domínio); lemos os dois. Status decide
// quando não há `code`. Nenhuma senha/token é lida ou devolvida aqui.
// -----------------------------------------------------------------------------

import { isAxiosError } from 'axios';

import type { OnboardingStep } from './types';

/** Quem estourou o limite: a conexão (`ip`), o e-mail ou o CPF/CNPJ. */
export type LimitScope = 'ip' | 'email' | 'document';

export type SignupErrorKind =
  | { kind: 'quote_changed'; newTotalMonth: number | null }
  | { kind: 'modules_unavailable' }
  | { kind: 'consent_outdated' }
  | { kind: 'captcha_failed' }
  | { kind: 'validation'; step: OnboardingStep; fields: Record<string, string> }
  | { kind: 'identity_unavailable' }
  | { kind: 'already_paid' }
  | { kind: 'billing_unavailable' }
  | {
      kind: 'rate_limited';
      retryAfterSeconds: number | null;
      /** Motivo do limite (`errors.limitScope` da API); ausente quando a API não informa. */
      limitScope?: LimitScope;
    }
  | { kind: 'catalog_unavailable' }
  | { kind: 'unavailable' }
  | { kind: 'unknown' };

export function readErrorCode(error: unknown): string | undefined {
  if (!isAxiosError(error)) return undefined;
  const data = error.response?.data as
    { code?: unknown; errors?: { code?: unknown } | null } | undefined;
  if (typeof data?.code === 'string') return data.code;
  const nested = data?.errors?.code;
  if (Array.isArray(nested) && typeof nested[0] === 'string') return nested[0];
  if (typeof nested === 'string') return nested;
  return undefined;
}

// Espera do 429 (K-04): `errors.retryAfterSeconds` (corpo, sempre acessível ao navegador) ou, na
// falta dele, o cabeçalho `Retry-After` (segundos ou data HTTP). Sem nenhum dos dois → `null`.
function readRetryAfterSeconds(error: unknown): number | null {
  if (!isAxiosError(error)) return null;
  const body = error.response?.data as
    { errors?: { retryAfterSeconds?: unknown } | null } | undefined;
  const fromBody = Number(body?.errors?.retryAfterSeconds);
  if (Number.isFinite(fromBody) && fromBody > 0) return Math.ceil(fromBody);

  const headers = error.response?.headers as Record<string, unknown> | undefined;
  const raw = headers?.['retry-after'] ?? headers?.['Retry-After'];
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const seconds = Number(raw);
  if (Number.isFinite(seconds) && seconds > 0) return Math.ceil(seconds);
  const date = typeof raw === 'string' ? Date.parse(raw) : Number.NaN;
  if (Number.isFinite(date)) {
    const diff = Math.ceil((date - Date.now()) / 1000);
    if (diff > 0) return diff;
  }
  return null;
}

// Motivo do 429 (`errors.limitScope`: string ou lista de uma string). Valor desconhecido = ausente.
function readLimitScope(error: unknown): LimitScope | undefined {
  if (!isAxiosError(error)) return undefined;
  const body = error.response?.data as { errors?: { limitScope?: unknown } | null } | undefined;
  const raw = body?.errors?.limitScope;
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value === 'ip' || value === 'email' || value === 'document' ? value : undefined;
}

// Espera legível, arredondada PARA CIMA na maior unidade que cabe: "30 s", "2 min", "3 h".
export function formatWait(seconds: number, locale: string = 'pt-BR'): string {
  const secs = Math.max(1, Math.ceil(seconds));
  const [value, unit] =
    secs < 60
      ? [secs, 'second']
      : secs < 3600
        ? [Math.ceil(secs / 60), 'minute']
        : [Math.ceil(secs / 3600), 'hour'];
  return new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'short' }).format(value);
}

/** Passo do formulário a que pertence o campo da API (`account.email` → `account`). */
export function stepForField(field: string): OnboardingStep {
  const root = field.split('.')[0];
  if (root === 'selection') return 'plan';
  if (root === 'contractor') return 'contractor';
  return 'account'; // account.*, consents.*, captchaToken
}

/** 422 por campo → { passo mais cedo afetado, campos → 1ª mensagem }. */
export function mapSignupFieldErrors(errors: Record<string, unknown> | null | undefined): {
  step: OnboardingStep;
  fields: Record<string, string>;
} | null {
  if (!errors || typeof errors !== 'object') return null;

  const fields: Record<string, string> = {};
  const order: OnboardingStep[] = ['plan', 'account', 'contractor', 'payment'];
  let step: OnboardingStep | null = null;

  for (const [field, messages] of Object.entries(errors)) {
    if (field === 'code') continue;
    const message = Array.isArray(messages)
      ? messages.find((m) => typeof m === 'string')
      : messages;
    if (typeof message !== 'string' || !message) continue;
    fields[field] = message;
    const fieldStep = stepForField(field);
    if (step === null || order.indexOf(fieldStep) < order.indexOf(step)) step = fieldStep;
  }

  return step ? { step, fields } : null;
}

export function classifySignupError(error: unknown): SignupErrorKind {
  if (!isAxiosError(error) || !error.response) return { kind: 'unknown' };

  const { status } = error.response;
  const data = error.response.data as
    | {
        data?: { quote?: { totalMonth?: unknown } | null } | null;
        errors?: Record<string, unknown> | null;
      }
    | undefined;
  const code = readErrorCode(error);

  if (status === 409 && code === 'QUOTE_CHANGED') {
    const total = data?.data?.quote?.totalMonth;
    return { kind: 'quote_changed', newTotalMonth: typeof total === 'number' ? total : null };
  }
  if (status === 409 && code === 'SIGNUP_IDENTITY_UNAVAILABLE') {
    return { kind: 'identity_unavailable' };
  }
  if (status === 409 && code === 'SIGNUP_ALREADY_PAID') return { kind: 'already_paid' };
  if (status === 429) {
    const limitScope = readLimitScope(error);
    return {
      kind: 'rate_limited',
      retryAfterSeconds: readRetryAfterSeconds(error),
      ...(limitScope ? { limitScope } : {}),
    };
  }
  if (status === 404 && code === 'CATALOG_NOT_PUBLISHED') return { kind: 'catalog_unavailable' };
  if (status === 503) {
    return code === 'BILLING_UNAVAILABLE'
      ? { kind: 'billing_unavailable' }
      : { kind: 'unavailable' };
  }

  if (status === 422) {
    if (code === 'CONSENT_VERSION_OUTDATED') return { kind: 'consent_outdated' };
    if (code === 'CAPTCHA_FAILED') return { kind: 'captcha_failed' };
    if (code === 'MODULE_NOT_AVAILABLE_IN_TIER') return { kind: 'modules_unavailable' };
    const mapped = mapSignupFieldErrors(data?.errors);
    if (mapped) return { kind: 'validation', ...mapped };
  }

  return { kind: 'unknown' };
}

export type ConfirmErrorKind = 'invalid' | 'conflict' | 'unavailable' | 'rate_limited' | 'unknown';

/** Erro de `POST /public/signup/confirm`: 410 → mensagem única; 409 → suporte; 503; 429. */
export function classifyConfirmError(error: unknown): ConfirmErrorKind {
  if (!isAxiosError(error) || !error.response) return 'unknown';
  switch (error.response.status) {
    case 410:
    case 422: // token malformado: mesma mensagem única
      return 'invalid';
    case 409:
      return 'conflict';
    case 503:
      return 'unavailable';
    case 429:
      return 'rate_limited';
    default:
      return 'unknown';
  }
}

// Erro de `POST /public/signup/{uuid}/complete` (o pagamento JÁ foi feito, então só 410/409 encerram):
//  - `invalid`: 410 `SIGNUP_CLAIM_INVALID` (mensagem única), 404 ou 422 (claim malformado);
//  - `refunded`: 409 `SIGNUP_PAYMENT_REFUNDED`;
//  - `retry`: 429, 5xx ou falha de rede, que o polling tenta de novo até esgotar o tempo.
export type CompleteErrorKind = 'invalid' | 'refunded' | 'retry';

export function classifyCompleteError(error: unknown): CompleteErrorKind {
  if (!isAxiosError(error) || !error.response) return 'retry';
  const { status } = error.response;
  if (status === 409) return 'refunded';
  if (status === 410 || status === 404 || status === 422) return 'invalid';
  return 'retry';
}
