// src/pages/Planos/Contratacao/useSubscriptionCatalog.test.ts
// F3 de 109/CONTRATOS/FRONT-precificacao.md §5 — leitura do catálogo:
// publicado → modelo da API; 404 CATALOG_NOT_PUBLISHED → seed de referência (D-FE-03);
// qualquer outro erro → erro honesto (sem seed silencioso).

import {
  AxiosError,
  AxiosHeaders,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ApiCatalog } from '@/@types/v2/Subscription';

const catalogMock = vi.hoisted(() => vi.fn());

vi.mock('@/services/v2/Subscription/subscription-public-service', () => ({
  getPublicCatalog: (...args: unknown[]) => catalogMock(...args),
  postPublicQuote: vi.fn(),
}));

import { QUANTITY_CATALOG, QUANTITY_CATALOG_SEED_VERSION } from './catalog';
import { fetchCatalogState } from './useSubscriptionCatalog';

function apiError(status: number, data: unknown) {
  // Mesmo formato dos helpers que já passam no repo (`useRequest.businessError.test.tsx`):
  // config com `headers`, resposta completa e o config repassado ao AxiosError.
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
  const response: AxiosResponse = { status, statusText: '', headers: {}, config, data };
  return new AxiosError('erro', 'ERR_BAD_REQUEST', config, undefined, response);
}

const addonTable = (m: 'cab' | 'ha') =>
  Object.fromEntries(
    Object.entries(QUANTITY_CATALOG.addonPrice[m]).map(([tier, list]) => [
      tier,
      list.map((s) => ({ upToTotal: s.upToTotal, price: s.unitPrice })),
    ])
  );

const published: ApiCatalog = {
  version: '2026-11-01',
  pricingModel: 'quantity',
  isReference: false,
  currency: 'BRL',
  tiers: ['Pro', 'Deluxe', 'Enterprise'],
  sizeUnits: QUANTITY_CATALOG.sizeUnits,
  included: QUANTITY_CATALOG.included,
  basePrice: QUANTITY_CATALOG.basePrice,
  mixedBasePrice: QUANTITY_CATALOG.mixedBasePrice,
  addonPrice: { cab: addonTable('cab'), ha: addonTable('ha') },
  mixedAddonFactor: 0.7,
  seatsIncluded: { Pro: 5, Deluxe: 10, Enterprise: 20 },
  extraSeatPrice: QUANTITY_CATALOG.extraSeatPrice,
  accent: QUANTITY_CATALOG.accent,
  annualBilledMonths: 10,
  modules: QUANTITY_CATALOG.modules,
  consult: QUANTITY_CATALOG.consult,
  gia: {
    tiers: QUANTITY_CATALOG.gia.tiers,
    levels: QUANTITY_CATALOG.gia.levels,
    extraPackPrice: 29,
    extraPackMessages: 1000,
  },
};

beforeEach(() => catalogMock.mockReset());

describe('fetchCatalogState', () => {
  it('catálogo publicado vira estado da API (envio liberado)', async () => {
    catalogMock.mockResolvedValue({ success: true, data: published, meta: null });
    const state = await fetchCatalogState();
    expect(state.source).toBe('api');
    expect(state.version).toBe('2026-11-01');
    expect(state.isReference).toBe(false);
  });

  it('404 CATALOG_NOT_PUBLISHED cai no seed de referência por quantidade (v2; envio desligado)', async () => {
    catalogMock.mockRejectedValueOnce(
      apiError(404, { success: false, errors: { code: ['CATALOG_NOT_PUBLISHED'] } })
    );
    const state = await fetchCatalogState();
    expect(state.source).toBe('fallback');
    expect(state.isReference).toBe(true);
    expect(state.pricingModel).toBe('quantity');
    expect(state.version).toBe(QUANTITY_CATALOG_SEED_VERSION);
    expect(state.catalog).toBe(QUANTITY_CATALOG);
  });

  it('404 sem o código de domínio é erro (rota errada não vira seed)', async () => {
    const error = apiError(404, { success: false, message: 'Not Found' });
    catalogMock.mockRejectedValueOnce(error);
    await expect(fetchCatalogState()).rejects.toBe(error);
  });

  it('5xx e catálogo incompatível são erro', async () => {
    const error = apiError(500, { success: false });
    catalogMock.mockRejectedValueOnce(error);
    await expect(fetchCatalogState()).rejects.toBe(error);

    catalogMock.mockResolvedValueOnce({
      success: true,
      data: { ...published, tiers: ['Pro', 'Gold', 'Enterprise'] },
    });
    await expect(fetchCatalogState()).rejects.toThrow();
  });
});
