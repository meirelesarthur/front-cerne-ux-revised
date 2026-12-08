// src/pages/Planos/Contratacao/pricing-quantity.test.ts
// F1 da UT-000982 (ARQUITETURA-precificacao-por-quantidade §2, §6, §7): funções puras do modelo por
// quantidade, paridade com `pricing-cases-quantity.json` (o mesmo arquivo da API) e o adaptador
// (catálogo único, sem união de modelos).

import { describe, expect, it } from 'vitest';

import fixture from '@/test/fixtures/subscription/pricing-cases-quantity.json';

import type { ApiQuantityCatalog, ApiQuote, QuoteRequestBody } from '@/@types/v2/Subscription';

import { QUANTITY_CATALOG, QUANTITY_CATALOG_SEED_VERSION } from './catalog';
import {
  CatalogAdapterError,
  seedQuantityCatalogState,
  simulateQuantityQuote,
  toAnyCatalogState,
  toQuantityCatalogState,
} from './catalog-adapter';
import { addonBlocks, graduatedAmount, stepUnitCents } from './pricing';

interface ParityCase {
  name: string;
  request: QuoteRequestBody;
  expected: Record<string, unknown>;
}
const cases = (fixture as unknown as { catalogVersion: string; cases: ParityCase[] }).cases;

const r2 = (v: unknown) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v);

// O JSON que a API publica para o seed (§3.4).
// function apiQuantityCatalog(): ApiQuantityCatalog {
function apiQuantityCatalog(): ApiQuantityCatalog {
  const q = QUANTITY_CATALOG;
  const steps = (t: ApiQuantityCatalog['addonPrice']['cab']) => t;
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
    addonPrice: { cab: steps(table('cab')), ha: steps(table('ha')) },
    mixedAddonFactor: 0.7,
    seatsIncluded: { Pro: 5, Deluxe: 10, Enterprise: 20 },
    extraSeatPrice: q.extraSeatPrice,
    accent: q.accent,
    annualBilledMonths: 10,
    modules: q.modules,
    consult: q.consult,
    gia: { extraPackPrice: 29, extraPackMessages: 1000 },
  };
}

describe('funções puras do modelo por quantidade', () => {
  it('addonBlocks: arredonda para cima, inclusive hectares decimais', () => {
    expect(addonBlocks(500, 500, 100)).toBe(0);
    expect(addonBlocks(300, 500, 100)).toBe(0);
    expect(addonBlocks(501, 500, 100)).toBe(1);
    expect(addonBlocks(1200, 500, 100)).toBe(7);
    expect(addonBlocks(200.5, 200, 100)).toBe(1);
    expect(addonBlocks(300.01, 200, 100)).toBe(2);
  });

  it('graduatedAmount: corte do degrau em 3.000 e degrau descartado quando o incluído já passou dele', () => {
    const steps = QUANTITY_CATALOG.addonPrice.cab.Pro;
    expect(graduatedAmount(45, 500, 100, steps).totalCents).toBe(25 * 2000 + 20 * 800);
    expect(graduatedAmount(25, 500, 100, steps).steps).toHaveLength(1);
    const cut = [
      { upToTotal: 1000, unitPrice: 5 },
      { upToTotal: null, unitPrice: 3 },
    ];
    // incluído 1.000 = corte: o 1º degrau some (0 blocos) e tudo cai no último.
    expect(graduatedAmount(4, 1000, 100, cut)).toEqual({
      totalCents: 1200,
      steps: [{ blocks: 4, unitCents: 300, totalCents: 1200 }],
    });
  });

  it('stepUnitCents: fator da mista arredonda meio para cima', () => {
    expect(stepUnitCents(25, 0.7)).toBe(1750);
    expect(stepUnitCents(42, 0.7)).toBe(2940);
    expect(stepUnitCents(0.07, 0.5)).toBe(4); // 7 × 0,5 = 3,5 → 4
    expect(stepUnitCents(20)).toBe(2000);
  });
});

describe('paridade da cotação por quantidade (pricing-cases-quantity.json)', () => {
  it('a fixture é a do seed local', () => {
    expect((fixture as { catalogVersion: string }).catalogVersion).toBe(
      QUANTITY_CATALOG_SEED_VERSION
    );
  });

  it.each(cases.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    const local = simulateQuantityQuote(c.request) as unknown as Record<string, unknown>;
    for (const [key, expected] of Object.entries(c.expected)) {
      if (key === 'addons') {
        const got = local.addons as Array<Record<string, unknown>>;
        const exp = expected as Array<Record<string, unknown>>;
        expect(got.map((a) => a.measure)).toEqual(exp.map((a) => a.measure));
        exp.forEach((e, i) => {
          for (const k of ['requested', 'included', 'blockSize', 'blocks', 'contracted']) {
            expect(got[i][k], `${c.name} › addons[${i}].${k}`).toEqual(e[k]);
          }
          expect(r2(got[i].total)).toEqual(r2(e.total));
          const gs = got[i].steps as Array<Record<string, number>>;
          const es = e.steps as Array<Record<string, number>>;
          expect(gs.map((s) => [s.blocks, r2(s.unitPrice), r2(s.total)])).toEqual(
            es.map((s) => [s.blocks, r2(s.unit), r2(s.total)])
          );
        });
      } else {
        expect(
          typeof local[key] === 'number' ? r2(local[key]) : local[key],
          `${c.name} › ${key}`
        ).toEqual(typeof expected === 'number' ? r2(expected) : expected);
      }
    }
  });

  it('valores do contrato §2.3', () => {
    const total = (name: string) =>
      (simulateQuantityQuote(cases.find((c) => c.name.startsWith(name))!.request) as ApiQuote)
        .totalMonth;
    expect(total('Pro cab 1.200')).toBe(329);
    expect(total('Pro cab 5.000')).toBe(849);
    expect(total('Enterprise cab 5.000')).toBe(1430);
    expect(total('Pro ha 1.000')).toBe(445);
    expect(total('Deluxe mista 1.250 cab + 900 ha (§2.3)')).toBe(719.5);
  });
});

describe('adaptador do catálogo por quantidade', () => {
  it('toAnyCatalogState devolve o estado por quantidade', () => {
    const any = toAnyCatalogState(apiQuantityCatalog());
    expect(any.pricingModel).toBe('quantity');
    expect(any.catalog.addonPrice).toEqual(QUANTITY_CATALOG.addonPrice);
  });

  it('o catálogo da API reproduz o seed e as cotações', () => {
    const state = toQuantityCatalogState(apiQuantityCatalog());
    expect(state.catalog.addonPrice).toEqual(QUANTITY_CATALOG.addonPrice);
    expect(state.catalog.included).toEqual(QUANTITY_CATALOG.included);
    const body = cases[0].request;
    expect(simulateQuantityQuote(body, state.catalog).totalMonth).toBe(329);
  });

  it('mixedAddonPrice do servidor não reaplica o fator', () => {
    const api = apiQuantityCatalog();
    api.mixedAddonPrice = {
      cab: Object.fromEntries(
        Object.entries(api.addonPrice.cab).map(([t, l]) => [t, l.map((s) => ({ ...s, price: 1 }))])
      ),
      ha: api.addonPrice.ha,
    };
    const state = toQuantityCatalogState(api);
    const body = cases.find((c) =>
      c.name.startsWith('Deluxe mista 1.250 cab + 900 ha (§2.3)')
    )!.request;
    // valores do servidor usados como vieram: cab 3 × R$ 1,00; ha 5 × R$ 42,00 (sem reaplicar 0,7)
    expect(simulateQuantityQuote(body, state.catalog).totalMonth).toBe(733);
  });

  it('catálogo inválido vira erro honesto', () => {
    const api = apiQuantityCatalog();
    api.included.Pro.cab = 450; // não múltiplo do bloco
    expect(() => toQuantityCatalogState(api)).toThrow(CatalogAdapterError);
    const api2 = apiQuantityCatalog();
    api2.mixedAddonFactor = 1.5;
    expect(() => toQuantityCatalogState(api2)).toThrow(CatalogAdapterError);
  });

  it('seed local por quantidade', () => {
    const seed = seedQuantityCatalogState();
    expect(seed.source).toBe('fallback');
    expect(seed.version).toBe(QUANTITY_CATALOG_SEED_VERSION);
  });
});
