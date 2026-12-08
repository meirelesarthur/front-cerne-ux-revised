// src/pages/Planos/Contratacao/subscription-errors.ts
// Leitura DEFENSIVA dos erros de domínio da assinatura no envelope `ApiResponse`
// (`errors.code = ['QUOTE_CHANGED']` etc., ARQUITETURA-catalogo-assinatura.md §4.5/§10.7).
// Nada de acesso direto a `error.response.data` sem guarda; nada de detalhe interno na tela.

import { isAxiosError } from 'axios';

import type { ApiQuote } from '@/@types/v2/Subscription';

export const SUBSCRIPTION_ERROR = {
  catalogNotPublished: 'CATALOG_NOT_PUBLISHED',
  quoteChanged: 'QUOTE_CHANGED',
  moduleNotAvailable: 'MODULE_NOT_AVAILABLE_IN_TIER',
  subscriptionConflict: 'SUBSCRIPTION_CONFLICT',
  managedByStripe: 'SUBSCRIPTION_MANAGED_BY_STRIPE',
} as const;

interface ErrorBody {
  data?: unknown;
  errors?: Record<string, unknown> | null;
}

function body(error: unknown): ErrorBody | null {
  if (!isAxiosError(error)) return null;
  const data = error.response?.data;
  return data && typeof data === 'object' ? (data as ErrorBody) : null;
}

export function httpStatusOf(error: unknown): number | null {
  return isAxiosError(error) ? (error.response?.status ?? null) : null;
}

/** Primeiro `errors.code` do envelope (ex.: `QUOTE_CHANGED`). */
export function apiErrorCode(error: unknown): string | null {
  const code = body(error)?.errors?.code;
  if (Array.isArray(code) && typeof code[0] === 'string') return code[0];
  return typeof code === 'string' ? code : null;
}

/** Chaves dos módulos recusados (`errors.modules` do 422 `MODULE_NOT_AVAILABLE_IN_TIER`). */
export function apiErrorModules(error: unknown): string[] {
  const modules = body(error)?.errors?.modules;
  return Array.isArray(modules) ? modules.filter((m): m is string => typeof m === 'string') : [];
}

/** Cotação nova do servidor no 409 `QUOTE_CHANGED` (`data.quote`). */
export function apiChangedQuote(error: unknown): ApiQuote | null {
  const data = body(error)?.data as { quote?: unknown } | null | undefined;
  const quote = data && typeof data === 'object' ? data.quote : null;
  return quote && typeof quote === 'object' && typeof (quote as ApiQuote).totalMonth === 'number'
    ? (quote as ApiQuote)
    : null;
}

export function isCatalogNotPublished(error: unknown): boolean {
  return (
    httpStatusOf(error) === 404 && apiErrorCode(error) === SUBSCRIPTION_ERROR.catalogNotPublished
  );
}

/**
 * 422 com `errors.catalogVersion`: a versão enviada não é mais a publicada (o catálogo foi
 * republicado durante a simulação). A tela recarrega o catálogo e pede revisão (F3-01).
 */
export function isCatalogVersionOutdated(error: unknown): boolean {
  if (httpStatusOf(error) !== 422) return false;
  const field = body(error)?.errors?.catalogVersion;
  return Array.isArray(field) ? field.length > 0 : field !== undefined && field !== null;
}
