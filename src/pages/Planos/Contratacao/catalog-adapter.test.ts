// src/pages/Planos/Contratacao/catalog-adapter.test.ts
// F3 de 109/CONTRATOS/FRONT-precificacao.md §5 — adaptador API ↔ simulador:
// `null → Infinity`, ida e volta do corpo, mista com `sizeHa`, `consult` vazio,
// nível desconhecido vira erro (nunca seed silencioso), assinatura atual → seleção.

import { describe, expect, it } from 'vitest';

import type { ApiCatalog, ApiQuantityCatalog, TenantSubscription } from '@/@types/v2/Subscription';

import { PLAN_DESCRIPTION, QUANTITY_CATALOG, QUANTITY_CATALOG_SEED_VERSION } from './catalog';
import {
  CatalogAdapterError,
  fromQuoteBody,
  seedQuantityCatalogState,
  selectionFromSubscription,
  simulateQuantityQuote,
  toAnyCatalogState,
  toQuantityCatalogState,
  toQuoteBody,
} from './catalog-adapter';
import { quoteQuantity, type Selection } from './pricing';

// Catálogo como a API publica (mesmos valores do seed, sem custo interno da GIA).
function apiCatalog(overrides: Partial<ApiQuantityCatalog> = {}): ApiQuantityCatalog {
  const q = QUANTITY_CATALOG;
  const table = (m: 'cab' | 'ha') =>
    Object.fromEntries(
      Object.entries(q.addonPrice[m]).map(([tier, list]) => [
        tier,
        list.map((s) => ({ upToTotal: s.upToTotal, price: s.unitPrice })),
      ])
    );
  return {
    version: QUANTITY_CATALOG_SEED_VERSION,
    pricingModel: 'quantity',
    isReference: true,
    currency: 'BRL',
    tiers: ['Pro', 'Deluxe', 'Enterprise'],
    sizeUnits: q.sizeUnits,
    included: q.included,
    basePrice: q.basePrice,
    mixedBasePrice: q.mixedBasePrice,
    addonPrice: { cab: table('cab'), ha: table('ha') },
    mixedAddonFactor: 0.7,
    seatsIncluded: { Pro: 5, Deluxe: 10, Enterprise: null },
    extraSeatPrice: q.extraSeatPrice,
    accent: q.accent,
    annualBilledMonths: 10,
    modules: q.modules,
    consult: q.consult,
    gia: {
      tiers: q.gia.tiers,
      levels: q.gia.levels,
      extraPackPrice: 29,
      extraPackMessages: 1000,
    },
    planDescription: { Pro: 'desc Pro', Deluxe: 'desc Deluxe', Enterprise: 'desc Ent' },
    planHighlights: {
      Pro: { inherits: null, items: ['a'] },
      Deluxe: { inherits: 'Pro', items: ['b'] },
      Enterprise: { inherits: 'Deluxe', items: ['c'] },
    },
    ...overrides,
  };
}

const baseSelection = (patch: Partial<Selection> = {}): Selection => ({
  plan: 'Deluxe',
  users: 12,
  modules: new Set(['sup', 'conf']),
  unit: 'mix',
  size: 1200,
  sizeHa: 900,
  consult: 'fis',
  ...patch,
});

describe('toQuantityCatalogState', () => {
  it('acessos ilimitados: null → Infinity; aditivos guardados à parte', () => {
    const state = toQuantityCatalogState(apiCatalog());
    expect(state.catalog.seatsIncluded.Enterprise).toBe(Infinity);
    expect(state.catalog.seatsIncluded.Pro).toBe(5);
    expect(state.version).toBe('2026-11-12-qty-ref');
    expect(state.isReference).toBe(true);
    expect(state.source).toBe('api');
    expect(state.planDescription.Deluxe).toBe('desc Deluxe');
    expect(state.planHighlights.Enterprise.inherits).toBe('Deluxe');
    // aditivos não vazam para o modelo do simulador
    expect('version' in state.catalog).toBe(false);
  });

  it('com Infinity, acesso extra nunca é cobrado', () => {
    const { catalog } = toQuantityCatalogState(apiCatalog());
    const q = quoteQuantity(
      'Enterprise',
      { users: 80, modules: new Set(), unit: 'cab', size: 100 },
      catalog
    );
    expect(q.extraSeats).toBe(0);
    expect(q.seatsTotal).toBe(0);
  });

  it('a cotação com o catálogo da API é igual à do seed (mesma versão)', () => {
    const { catalog } = toQuantityCatalogState(
      apiCatalog({ seatsIncluded: { Pro: 5, Deluxe: 10, Enterprise: 20 } })
    );
    const body = toQuoteBody(baseSelection(), 'annual');
    expect(simulateQuantityQuote(body, catalog)).toEqual(
      simulateQuantityQuote(body, QUANTITY_CATALOG)
    );
  });

  it('nível desconhecido ou tabela incompleta é erro (sem preencher com o seed)', () => {
    expect(() => toQuantityCatalogState(apiCatalog({ tiers: ['Pro', 'Deluxe', 'Gold'] }))).toThrow(
      CatalogAdapterError
    );
    expect(() =>
      toQuantityCatalogState(
        apiCatalog({
          basePrice: { Pro: 1, Deluxe: 2 },
        })
      )
    ).toThrow(CatalogAdapterError);
    expect(() =>
      toQuantityCatalogState(
        apiCatalog({
          modules: [{ key: 'x', name: 'X', description: '', includedIn: 'Gold', price: null }],
        })
      )
    ).toThrow(CatalogAdapterError);
  });

  it('catálogo sem activitiesIncluded (DEC-468) adapta sem erro e sem a chave', () => {
    const state = toQuantityCatalogState(apiCatalog());
    expect(state.catalog).not.toHaveProperty('activitiesIncluded');
  });

  it('catálogo antigo com activitiesIncluded adapta e ignora a chave', () => {
    const legacy = {
      ...apiCatalog(),
      activitiesIncluded: { Pro: 1, Deluxe: 2, Enterprise: 'todas' },
    } as ApiCatalog;
    let state: ReturnType<typeof toQuantityCatalogState> | undefined;
    expect(() => {
      state = toQuantityCatalogState(legacy);
    }).not.toThrow();
    expect(state?.catalog).not.toHaveProperty('activitiesIncluded');
  });

  it('sem planDescription/planHighlights: textos vazios, nunca o seed', () => {
    const state = toQuantityCatalogState(
      apiCatalog({ planDescription: undefined, planHighlights: undefined })
    );
    expect(state.planDescription.Pro).toBe('');
    expect(state.planHighlights.Pro.items).toEqual([]);
  });
});

describe('seedQuantityCatalogState (404 CATALOG_NOT_PUBLISHED)', () => {
  it('é o catálogo local de referência, marcado como fallback', () => {
    const state = seedQuantityCatalogState();
    expect(state.source).toBe('fallback');
    expect(state.isReference).toBe(true);
    expect(state.version).toBe(QUANTITY_CATALOG_SEED_VERSION);
    expect(state.catalog).toBe(QUANTITY_CATALOG);
    expect(state.planDescription).toBe(PLAN_DESCRIPTION);
  });
});

describe('toQuoteBody / fromQuoteBody', () => {
  it('mista: heads = tamanho, hectares = sizeHa; módulos em array; ciclo e versão', () => {
    const body = toQuoteBody(baseSelection(), 'annual', '2026-11-12-qty-ref');
    expect(body).toEqual({
      tier: 'Deluxe',
      measure: 'mix',
      heads: 1200,
      hectares: 900,
      users: 12,
      modules: ['sup', 'conf'],
      consult: 'fis',
      billingCycle: 'annual',
      catalogVersion: '2026-11-12-qty-ref',
    });
  });

  it('pecuária manda só heads; agricultura manda só hectares', () => {
    const cab = toQuoteBody(baseSelection({ unit: 'cab', size: 800, sizeHa: 400 }), 'monthly');
    expect(cab.heads).toBe(800);
    expect(cab.hectares).toBeUndefined();
    const ha = toQuoteBody(baseSelection({ unit: 'ha', size: 700, sizeHa: 400 }), 'monthly');
    expect(ha.hectares).toBe(700);
    expect(ha.heads).toBeUndefined();
  });

  it('consult vazio vira "none"; sem versão não manda catalogVersion', () => {
    const body = toQuoteBody(baseSelection({ consult: '' }), 'monthly');
    expect(body.consult).toBe('none');
    expect('catalogVersion' in body).toBe(false);
  });

  it('ida e volta preserva a seleção', () => {
    for (const sel of [
      baseSelection(),
      baseSelection({ unit: 'cab', sizeHa: undefined }),
      baseSelection({ unit: 'ha', size: 300, sizeHa: undefined }),
    ]) {
      const { selection, billing } = fromQuoteBody(toQuoteBody(sel, 'annual'));
      expect(billing).toBe('annual');
      expect(selection.plan).toBe(sel.plan);
      expect(selection.unit).toBe(sel.unit);
      expect(selection.size).toBe(sel.size);
      expect(selection.users).toBe(sel.users);
      expect([...selection.modules]).toEqual([...sel.modules]);
      expect(selection.consult).toBe(sel.consult);
      if (sel.unit === 'mix') expect(selection.sizeHa).toBe(sel.sizeHa);
    }
  });
});

describe('toAnyCatalogState', () => {
  it('um só modelo: devolve o estado por quantidade', () => {
    const state = toAnyCatalogState(apiCatalog());
    expect(state.pricingModel).toBe('quantity');
    expect(state.catalog.basePrice).toEqual(QUANTITY_CATALOG.basePrice);
  });

  it('catálogo sem pricingModel "quantity" é erro honesto (sem fallback silencioso)', () => {
    const legacy = { ...apiCatalog(), pricingModel: undefined } as unknown as ApiCatalog;
    expect(() => toAnyCatalogState(legacy)).toThrow(CatalogAdapterError);
  });
});

describe('selectionFromSubscription', () => {
  const sub = (patch: Partial<TenantSubscription>): TenantSubscription => ({
    source: 'subscription',
    uuid: 'u',
    status: 'active',
    catalogVersion: '2026-11-12-qty-ref',
    tier: 'Deluxe',
    measure: 'mix',
    declared: { heads: 1200, hectares: 900 },
    seats: { contracted: 12, included: 10, extra: 2 },
    modules: [{ key: 'sup', name: 'Compras', price: 290, included: false }],
    consult: { key: 'fis', name: 'Fiscal', price: 489 },
    billingCycle: 'annual',
    amounts: null,
    limits: { animalsLimit: 3000, haLimit: 1500, source: 'quantity' },
    legacyPlan: null,
    startedAt: null,
    trialEndsAt: null,
    origin: null,
    afterTrial: null,
    pendingRequest: null,
    ...patch,
  });

  it('assinatura nova vira seleção (plano atual)', () => {
    const r = selectionFromSubscription(sub({}));
    expect(r?.selection.plan).toBe('Deluxe');
    expect(r?.selection.size).toBe(1200);
    expect(r?.selection.sizeHa).toBe(900);
    expect(r?.selection.users).toBe(12);
    expect([...(r?.selection.modules ?? [])]).toEqual(['sup']);
    expect(r?.billing).toBe('annual');
  });

  it('plano legado, sem plano ou nível desconhecido: sem seleção', () => {
    expect(selectionFromSubscription(sub({ source: 'legacy_plan', tier: null }))).toBeNull();
    expect(selectionFromSubscription(sub({ source: 'none', tier: null }))).toBeNull();
    expect(selectionFromSubscription(sub({ tier: 'Gold' }))).toBeNull();
    expect(selectionFromSubscription(null)).toBeNull();
  });
});
