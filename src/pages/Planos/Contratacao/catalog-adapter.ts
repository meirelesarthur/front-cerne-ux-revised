// src/pages/Planos/Contratacao/catalog-adapter.ts
// -----------------------------------------------------------------------------
// Adaptador entre a API do catálogo/cotação (UT-000893/894) e o modelo do simulador
// (`catalog.ts`/`pricing.ts`) — F3 de 109/CONTRATOS/FRONT-precificacao.md §4.1. Modelo de
// preço único: por quantidade (o modelo por faixa saiu do produto). Funções PURAS (cobertas
// por `catalog-adapter.test.ts` e `pricing-quantity.test.ts`).
//
// - `toQuantityCatalogState(api)` (`toAnyCatalogState` devolve o mesmo): `seatsIncluded
//   null → Infinity`; campos aditivos (`version`, `isReference`, `planDescription`,
//   `planHighlights`) guardados à parte; nível desconhecido, tabela incompleta ou
//   `pricingModel` diferente de `quantity` = erro honesto (nunca preenche com o seed).
// - `seedQuantityCatalogState()`: catálogo local de referência, só para o 404
//   `CATALOG_NOT_PUBLISHED` (D-FE-03) — envio desligado.
// - `toQuoteBody(selection, billing, version)`: `plan→tier`, `unit→measure`,
//   `size→heads|hectares`, `sizeHa→hectares` (mista), `modules Set→array`,
//   `consult` (`none` quando vazio), `billing→billingCycle`.
// - `simulateQuantityQuote(body, catalog)`: a cotação LOCAL no formato da API, usada na
//   paridade com o servidor.
// -----------------------------------------------------------------------------

import type {
  ApiAddonPrice,
  ApiAddonStep,
  ApiCatalog,
  ApiCatalogCommon,
  ApiQuantityCatalog,
  ApiQuote,
  ApiQuoteLine,
  QuoteRequestBody,
  TenantSubscription,
} from '@/@types/v2/Subscription';

import {
  PLAN_DESCRIPTION,
  PLAN_HIGHLIGHTS,
  QUANTITY_CATALOG,
  QUANTITY_CATALOG_SEED_VERSION,
  type AddonPriceTable,
  type AddonStep,
  type CatalogModule,
  type MeasureUnit,
  type QuantityCatalog,
  type GiaLevel,
  type GiaTier,
  type IncludedIn,
  type PlanHighlight,
  type PlanTier,
  type SizeUnit,
} from './catalog';
import {
  isIncluded,
  orderTotals,
  quoteQuantity,
  type BillingCycle,
  type Selection,
} from './pricing';

/** Níveis que o simulador conhece (a ordem define o `RANK`). */
export const KNOWN_TIERS: readonly PlanTier[] = ['Pro', 'Deluxe', 'Enterprise'];

/** Catálogo da API incompatível com o simulador (vira estado de erro na tela). */
export class CatalogAdapterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CatalogAdapterError';
  }
}

const isTier = (value: string): value is PlanTier =>
  (KNOWN_TIERS as readonly string[]).includes(value);

function perTier<T>(
  record: Record<string, T> | undefined,
  what: string,
  map: (value: T) => unknown = (v) => v
) {
  const out = {} as Record<PlanTier, unknown>;
  for (const tier of KNOWN_TIERS) {
    if (!record || !(tier in record))
      throw new CatalogAdapterError(`${what}: nível ${tier} ausente`);
    out[tier] = map(record[tier]);
  }
  return out;
}

const EMPTY_GIA_TIER: GiaTier = {
  level: 'Suporte',
  window: 0,
  economy: 0,
  inherits: null,
  capabilities: [],
};

type CommonParts = Omit<
  QuantityCatalog,
  | 'pricingModel'
  | 'sizeUnits'
  | 'included'
  | 'basePrice'
  | 'mixedBasePrice'
  | 'addonPrice'
  | 'mixedAddonFactor'
  | 'mixedAddonPrice'
>;

// Partes independentes da medida: acessos, módulos, GB Consult, GIA e cor de marca.
function commonCatalogParts(api: ApiCatalogCommon): CommonParts {
  const tiers = Array.isArray(api.tiers) ? api.tiers : [];
  if (tiers.length !== KNOWN_TIERS.length || !tiers.every(isTier)) {
    throw new CatalogAdapterError(`níveis inesperados: ${tiers.join(', ')}`);
  }

  const modules: CatalogModule[] = (api.modules ?? []).map((m) => {
    if (m.includedIn !== 'Nenhum' && !isTier(m.includedIn)) {
      throw new CatalogAdapterError(`módulo ${m.key}: nível ${m.includedIn} desconhecido`);
    }
    return {
      key: m.key,
      name: m.name,
      description: m.description ?? '',
      includedIn: m.includedIn as IncludedIn,
      price: m.price === null || m.price === undefined ? null : Number(m.price),
    };
  });

  const common: CommonParts = {
    tiers: [...KNOWN_TIERS],
    // JSON não tem Infinity: acessos ilimitados chegam como `null` (D3 da API).
    seatsIncluded: perTier(api.seatsIncluded, 'seatsIncluded', (v) =>
      v === null ? Infinity : Number(v)
    ) as QuantityCatalog['seatsIncluded'],
    extraSeatPrice: perTier(api.extraSeatPrice, 'extraSeatPrice', (v) =>
      Number(v)
    ) as QuantityCatalog['extraSeatPrice'],
    // Cor é dado de marca do catálogo; sem ela, usa o token do tema do plano (nunca hex solto).
    accent: Object.fromEntries(
      KNOWN_TIERS.map((t) => [t, api.accent?.[t] ?? QUANTITY_CATALOG.accent[t]])
    ) as QuantityCatalog['accent'],
    annualBilledMonths: Number(api.annualBilledMonths),
    modules,
    consult: (api.consult ?? []).map((c) => ({
      key: c.key,
      name: c.name,
      price: Number(c.price),
      description: c.description ?? '',
    })),
    gia: {
      typicalPerDay: api.gia?.typicalPerDay,
      worstPerDay: api.gia?.worstPerDay,
      daysPerMonth: api.gia?.daysPerMonth,
      extraPackPrice: Number(api.gia?.extraPackPrice ?? 0),
      extraPackMessages: Number(api.gia?.extraPackMessages ?? 0),
      tiers: Object.fromEntries(
        KNOWN_TIERS.map((t) => {
          const tier = api.gia?.tiers?.[t];
          return [
            t,
            tier
              ? {
                  ...tier,
                  level: tier.level as GiaLevel,
                  inherits: tier.inherits as GiaLevel | null,
                }
              : EMPTY_GIA_TIER,
          ];
        })
      ) as QuantityCatalog['gia']['tiers'],
      levels: api.gia?.levels ?? [],
    },
  };

  if (!(common.annualBilledMonths > 0))
    throw new CatalogAdapterError('annualBilledMonths inválido');
  if (!common.consult.some((c) => c.key === 'none')) {
    common.consult.unshift({ key: 'none', name: '', price: 0, description: '' });
  }
  return common;
}

// Textos do catálogo (descrição e destaques por plano).
function planTexts(api: ApiCatalogCommon) {
  return {
    planDescription: Object.fromEntries(
      KNOWN_TIERS.map((t) => [t, api.planDescription?.[t] ?? ''])
    ) as Record<PlanTier, string>,
    planHighlights: Object.fromEntries(
      KNOWN_TIERS.map((t) => [t, api.planHighlights?.[t] ?? { inherits: null, items: [] }])
    ) as Record<PlanTier, PlanHighlight>,
  };
}

/** Estado do catálogo do simulador (catálogo por quantidade + metadados da versão). */
export interface QuantityCatalogState {
  pricingModel: 'quantity';
  catalog: QuantityCatalog;
  /** Versão do catálogo (vai no corpo da cotação/solicitação). */
  version: string;
  /** Catálogo de referência (valores ilustrativos). */
  isReference: boolean;
  /** `api` = versão publicada; `fallback` = seed local por 404 (envio desligado, D-FE-03). */
  source: 'api' | 'fallback';
  planDescription: Record<PlanTier, string>;
  planHighlights: Record<PlanTier, PlanHighlight>;
}

/** Nome estável do estado do catálogo para os consumidores (um só modelo: igual a `QuantityCatalogState`). */
export type AnyCatalogState = QuantityCatalogState;

const MEASURES: readonly MeasureUnit[] = ['cab', 'ha'];

const isMultiple = (value: number, block: number) => Math.round(value * 100) % (block * 100) === 0;

function toAddonSteps(
  steps: ApiAddonStep[] | undefined,
  block: number,
  included: number,
  what: string
): AddonStep[] {
  if (!Array.isArray(steps) || steps.length === 0) {
    throw new CatalogAdapterError(`${what}: degraus ausentes`);
  }
  let previous = 0;
  return steps.map((step, i) => {
    const last = i === steps.length - 1;
    const price = Number(step.price);
    if (!(price > 0)) throw new CatalogAdapterError(`${what}: preço do degrau ${i + 1} inválido`);
    if (last) {
      if (step.upToTotal !== null)
        throw new CatalogAdapterError(`${what}: o último degrau não tem teto`);
      return { upToTotal: null, unitPrice: price };
    }
    const top = step.upToTotal === null ? NaN : Number(step.upToTotal);
    if (!(top > previous) || !isMultiple(top, block)) {
      throw new CatalogAdapterError(`${what}: teto do degrau ${i + 1} inválido`);
    }
    if (included > top) {
      // Degrau já coberto pelo incluído: o cálculo o descarta; só confere que é múltiplo do bloco.
      previous = top;
      return { upToTotal: top, unitPrice: price };
    }
    previous = top;
    return { upToTotal: top, unitPrice: price };
  });
}

function toAddonTable(
  api: ApiAddonPrice | undefined,
  blocks: Record<MeasureUnit, number>,
  included: Record<PlanTier, Record<MeasureUnit, number>>,
  what: string
): AddonPriceTable {
  const out = {} as AddonPriceTable;
  for (const m of MEASURES) {
    const perTierSteps = {} as Record<PlanTier, AddonStep[]>;
    for (const t of KNOWN_TIERS) {
      perTierSteps[t] = toAddonSteps(api?.[m]?.[t], blocks[m], included[t][m], `${what}.${m}.${t}`);
    }
    out[m] = perTierSteps;
  }
  return out;
}

// Catálogo da API → modelo do simulador por quantidade. `pricingModel` diferente de `quantity`
// (servidor antigo com catálogo por faixa) é erro honesto.
export function toQuantityCatalogState(api: ApiQuantityCatalog): QuantityCatalogState {
  const model = (api as { pricingModel?: string }).pricingModel;
  if (model !== 'quantity') {
    throw new CatalogAdapterError(`modelo de preço não suportado: ${String(model)}`);
  }
  const common = commonCatalogParts(api);

  const sizeUnits = {} as QuantityCatalog['sizeUnits'];
  const blocks = {} as Record<MeasureUnit, number>;
  for (const m of MEASURES) {
    const info = api.sizeUnits?.[m];
    if (!info) throw new CatalogAdapterError(`sizeUnits.${m} ausente`);
    const blockSize = Number(info.blockSize);
    if (!(blockSize > 0)) throw new CatalogAdapterError(`sizeUnits.${m}.blockSize inválido`);
    blocks[m] = blockSize;
    sizeUnits[m] = {
      blockSize,
      selfServiceMax: Number(info.selfServiceMax ?? info.max),
      max: Number(info.max),
      word: info.word,
      short: info.short,
    };
  }

  const included = perTier(api.included, 'included', (v) => {
    const out = {} as Record<MeasureUnit, number>;
    for (const m of MEASURES) {
      const value = Number(v?.[m]);
      if (!(value >= 0) || !isMultiple(value, blocks[m])) {
        throw new CatalogAdapterError(`included.${m}: esperado múltiplo de ${blocks[m]}`);
      }
      if (sizeUnits[m].selfServiceMax < value) {
        throw new CatalogAdapterError(`sizeUnits.${m}.selfServiceMax abaixo do incluído`);
      }
      out[m] = value;
    }
    return out;
  }) as QuantityCatalog['included'];

  const factor = Number(api.mixedAddonFactor);
  if (!(factor > 0 && factor <= 1)) throw new CatalogAdapterError('mixedAddonFactor inválido');

  const catalog: QuantityCatalog = {
    ...common,
    pricingModel: 'quantity',
    sizeUnits,
    included,
    basePrice: perTier(api.basePrice, 'basePrice', (v) =>
      Number(v)
    ) as QuantityCatalog['basePrice'],
    mixedBasePrice: perTier(api.mixedBasePrice, 'mixedBasePrice', (v) =>
      Number(v)
    ) as QuantityCatalog['mixedBasePrice'],
    addonPrice: toAddonTable(api.addonPrice, blocks, included, 'addonPrice'),
    mixedAddonFactor: factor,
    ...(api.mixedAddonPrice
      ? { mixedAddonPrice: toAddonTable(api.mixedAddonPrice, blocks, included, 'mixedAddonPrice') }
      : {}),
  };

  return {
    pricingModel: 'quantity',
    catalog,
    version: api.version,
    isReference: !!api.isReference,
    source: 'api',
    ...planTexts(api),
  };
}

// Entrada estável do catálogo da API (um só modelo: o mesmo que `toQuantityCatalogState`).
export function toAnyCatalogState(api: ApiCatalog): AnyCatalogState {
  return toQuantityCatalogState(api);
}

// Seed local do catálogo por quantidade — SÓ para o 404 `CATALOG_NOT_PUBLISHED` (envio desligado).
export function seedQuantityCatalogState(): QuantityCatalogState {
  return {
    pricingModel: 'quantity',
    catalog: QUANTITY_CATALOG,
    version: QUANTITY_CATALOG_SEED_VERSION,
    isReference: true,
    source: 'fallback',
    planDescription: PLAN_DESCRIPTION,
    planHighlights: PLAN_HIGHLIGHTS,
  };
}

/** Seleção do simulador → corpo da cotação/solicitação. */
export function toQuoteBody(
  selection: Selection,
  billing: BillingCycle,
  catalogVersion?: string
): QuoteRequestBody {
  const body: QuoteRequestBody = {
    tier: selection.plan,
    measure: selection.unit,
    users: selection.users,
    modules: [...selection.modules],
    consult: selection.consult || 'none',
    billingCycle: billing,
  };
  if (selection.unit === 'ha') {
    body.hectares = selection.size;
  } else {
    body.heads = selection.size;
    if (selection.unit === 'mix') body.hectares = selection.sizeHa ?? 0;
  }
  if (catalogVersion) body.catalogVersion = catalogVersion;
  return body;
}

/** Corpo da cotação → seleção do simulador (ida e volta de `toQuoteBody`). */
export function fromQuoteBody(body: QuoteRequestBody): {
  selection: Selection;
  billing: BillingCycle;
} {
  const unit = body.measure as SizeUnit;
  const size = unit === 'ha' ? Number(body.hectares ?? 0) : Number(body.heads ?? 0);
  const selection: Selection = {
    plan: body.tier as PlanTier,
    users: body.users,
    modules: new Set(body.modules ?? []),
    unit,
    size,
    consult: body.consult || 'none',
  };
  if (unit === 'mix') selection.sizeHa = Number(body.hectares ?? 0);
  return { selection, billing: body.billingCycle ?? 'monthly' };
}

const line = (key: string, name: string, price: number): ApiQuoteLine => ({ key, name, price });

/** Cotação LOCAL no formato da resposta do `POST /public/subscription/quote`. */
export function simulateQuantityQuote(
  body: QuoteRequestBody,
  catalog: QuantityCatalog = QUANTITY_CATALOG,
  catalogVersion = QUANTITY_CATALOG_SEED_VERSION
): ApiQuote {
  const { selection, billing } = fromQuoteBody(body);
  const q = quoteQuantity(selection.plan, selection, catalog);
  const totals = orderTotals(q, selection.consult, billing, catalog);
  const consult = catalog.consult.find((c) => c.key === selection.consult);
  const invalidModules = catalog.modules
    .filter(
      (m) => selection.modules.has(m.key) && !isIncluded(selection.plan, m) && m.price === null
    )
    .map((m) => m.key);
  const seats = catalog.seatsIncluded[selection.plan];

  return {
    catalogVersion: body.catalogVersion ?? catalogVersion,
    tier: selection.plan,
    measure: body.measure,
    pricingModel: 'quantity',
    addons: q.addons.map((a) => ({
      measure: a.measure,
      requested: a.requested,
      included: a.included,
      blockSize: a.blockSize,
      blocks: a.blocks,
      contracted: a.contracted,
      steps: a.steps.map((s) => ({
        blocks: s.blocks,
        unitPrice: s.unitCents / 100,
        total: s.totalCents / 100,
      })),
      total: a.totalCents / 100,
    })),
    addonsTotal: q.addonsTotal,
    base: q.base,
    seatsIncluded: seats === Infinity ? null : seats,
    extraSeats: q.extraSeats,
    seatsTotal: q.seatsTotal,
    includedModules: q.includedModules.map((m) => line(m.key, m.name, 0)),
    addedModules: q.addedModules.map((m) => line(m.key, m.name, m.price ?? 0)),
    modulesTotal: q.modulesTotal,
    softwareMonth: totals.softwareMonth,
    consult: consult ? line(consult.key, consult.name, consult.price) : null,
    totalMonth: totals.totalMonth,
    billingCycle: billing,
    annualMonthly: totals.annualMonthly,
    chargeNow: totals.chargeNow,
    valid: q.valid,
    invalidModules,
    limits: q.limits,
  };
}

/**
 * Assinatura atual (`GET /subscription`) → seleção do simulador, para o "Plano atual" e a
 * comparação. Só quando `source = subscription` com nível conhecido; plano legado e
 * "sem plano" não viram seleção (a tela mostra o nome do legado à parte).
 */
export function selectionFromSubscription(sub: TenantSubscription | null | undefined): {
  selection: Selection;
  billing: BillingCycle;
} | null {
  if (!sub || sub.source !== 'subscription' || !sub.tier || !isTier(sub.tier) || !sub.measure)
    return null;
  const heads = sub.declared?.heads ?? 0;
  const hectares = sub.declared?.hectares ?? 0;
  const selection: Selection = {
    plan: sub.tier,
    users: sub.seats?.contracted ?? 1,
    modules: new Set(sub.modules.map((m) => m.key)),
    unit: sub.measure,
    size: sub.measure === 'ha' ? hectares : heads,
    consult: sub.consult?.key ?? 'none',
  };
  if (sub.measure === 'mix') selection.sizeHa = hectares;
  return { selection, billing: sub.billingCycle ?? 'monthly' };
}
