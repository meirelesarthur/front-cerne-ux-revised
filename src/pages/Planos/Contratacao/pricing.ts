// src/pages/Planos/Contratacao/pricing.ts
// Regra de preço da contratação — funções PURAS (sem React), cobertas por `pricing-quantity.test.ts`
// e pela paridade com o servidor (casos de `pricing-cases-quantity.json`). Modelo único: por
// quantidade (o modelo por faixa saiu do produto). O SERVIDOR é a verdade do preço: este cálculo
// serve ao simulador (ao vivo, sem chamada a cada clique); o envio manda `expectedTotalMonth`
// e o servidor confere (409 `QUOTE_CHANGED`). Ajustes em relação ao UX:
//  - `annualMonthly` em centavos inteiros, como o servidor (`intdiv(total × meses + 6, 12)`);
//  - totais do pedido (`orderTotals`): o desconto anual vale sobre o TOTAL com GB Consult (D13);
//  - sem os cálculos de custo da GIA (custo interno fora do catálogo público, D-FE-02).

import {
  QUANTITY_CATALOG,
  type CatalogModule,
  type AddonStep,
  type MeasureUnit,
  type PlanTier,
  type QuantityCatalog,
  type SizeUnit,
} from './catalog';

/** Valor em centavos inteiros (evita o erro de ponto flutuante nas somas e divisões). */
const toCents = (value: number) => Math.round(value * 100);

export const RANK: Record<PlanTier | 'Nenhum', number> = {
  Pro: 0,
  Deluxe: 1,
  Enterprise: 2,
  Nenhum: 9,
};

export interface Selection {
  plan: PlanTier;
  users: number;
  /** Chaves dos módulos marcados pelo usuário. */
  modules: ReadonlySet<string>;
  unit: SizeUnit;
  /** Tamanho da fazenda na medida escolhida (cabeças na mista). */
  size: number;
  /** Hectares — só na mista (unit 'mix'), onde o tamanho tem duas medidas. */
  sizeHa?: number;
  /** Chave do serviço GB Consult (`none` = sem serviço). */
  consult: string;
}

export type QuoteInput = Pick<Selection, 'users' | 'modules' | 'unit' | 'size' | 'sizeHa'>;

/** Plano mínimo em que um módulo pode ser usado (avulso → qualquer um; senão, o que o inclui). */
export const minTierFor = (m: CatalogModule): PlanTier =>
  m.price === null ? (m.includedIn as PlanTier) : 'Pro';

export const isIncluded = (tier: PlanTier, m: CatalogModule) => RANK[tier] >= RANK[m.includedIn];

/**
 * Mensalidade equivalente no anual (10 de 12 meses), arredondada a 2 casas meio-para-cima
 * — mesma regra do servidor: `intdiv(totalCents × annualBilledMonths + 6, 12)`.
 */
export const annualMonthly = (
  month: number,
  catalog: Pick<QuantityCatalog, 'annualBilledMonths'> = QUANTITY_CATALOG
) => Math.round((toCents(month) * catalog.annualBilledMonths) / 12) / 100;

export const annualTotal = (
  month: number,
  catalog: Pick<QuantityCatalog, 'annualBilledMonths'> = QUANTITY_CATALOG
) => month * catalog.annualBilledMonths;

// Valor mensal do serviço GB Consult escolhido (0 = sem serviço).
export const consultPrice = (
  key: string,
  catalog: Pick<QuantityCatalog, 'consult'> = QUANTITY_CATALOG
) => catalog.consult.find((c) => c.key === key)?.price ?? 0;

/**
 * Aplica a escolha de um módulo: se ele só existe em plano acima do atual, devolve o plano
 * ajustado (e `adjustedTo`) para a UI avisar. Desmarcar nunca muda o plano.
 */
export function toggleModule(
  sel: Selection,
  moduleKey: string,
  checked: boolean,
  catalog: Pick<QuantityCatalog, 'modules'> = QUANTITY_CATALOG
): { selection: Selection; adjustedTo?: PlanTier; module: CatalogModule } {
  const module = catalog.modules.find((m) => m.key === moduleKey)!;
  const modules = new Set(sel.modules);
  if (!checked) {
    modules.delete(moduleKey);
    return { selection: { ...sel, modules }, module };
  }
  modules.add(moduleKey);
  const need = minTierFor(module);
  if (RANK[need] > RANK[sel.plan]) {
    return { selection: { ...sel, plan: need, modules }, adjustedTo: need, module };
  }
  return { selection: { ...sel, modules }, module };
}

/**
 * Ao rebaixar o plano, remove módulos "só no plano X" que deixaram de existir; devolve quais saíram.
 */
export function pruneUnavailable(
  sel: Selection,
  catalog: Pick<QuantityCatalog, 'modules'> = QUANTITY_CATALOG
): { selection: Selection; removed: CatalogModule[] } {
  const removed = catalog.modules.filter(
    (m) => sel.modules.has(m.key) && m.price === null && RANK[sel.plan] < RANK[m.includedIn]
  );
  if (removed.length === 0) return { selection: sel, removed };
  const modules = new Set(sel.modules);
  removed.forEach((m) => modules.delete(m.key));
  return { selection: { ...sel, modules }, removed };
}

export const formatBRL = (value: number) =>
  `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/,00$/, '')}`;

export type BillingCycle = 'monthly' | 'annual';

export interface OrderTotals {
  /** Software por mês (plano + acessos extras + módulos). */
  softwareMonth: number;
  /** GB Consult por mês (0 = sem serviço). */
  consultMonth: number;
  /** Total por mês com o GB Consult (é o `expectedTotalMonth` do envio). */
  totalMonth: number;
  /** Mensalidade equivalente no anual, sobre o total com GB Consult (D13). */
  annualMonthly: number;
  /** Cobrado por ciclo: o mês, ou 10 meses no anual. */
  chargeNow: number;
}

/** Totais do pedido como o servidor calcula (`softwareMonth`, `totalMonth`, `annualMonthly`, `chargeNow`). */
export function orderTotals(
  q: Pick<QuantityQuote, 'month'>,
  consultKey: string,
  billing: BillingCycle,
  catalog: Pick<QuantityCatalog, 'consult' | 'annualBilledMonths'> = QUANTITY_CATALOG
): OrderTotals {
  const consultMonth = consultPrice(consultKey, catalog);
  const totalMonth = (toCents(q.month) + toCents(consultMonth)) / 100;
  return {
    softwareMonth: q.month,
    consultMonth,
    totalMonth,
    annualMonthly: annualMonthly(totalMonth, catalog),
    chargeNow:
      billing === 'annual' ? (toCents(totalMonth) * catalog.annualBilledMonths) / 100 : totalMonth,
  };
}

// ---- Cotação por quantidade --------------------------------------------
// Espelha a §2.2 de 109/CONTRATOS/ARQUITETURA-precificacao-por-quantidade.md. Tudo em
// centavos inteiros (mesma ordem de operações do servidor); o dinheiro só vira reais na
// saída. Paridade com a API: `pricing-cases-quantity.json`.

// Medidas contratadas por atividade: `cab` e `ha` uma só; `mix` as duas.
// export const measuresOf = (unit: SizeUnit): MeasureUnit[] =>
export const measuresOf = (unit: SizeUnit): MeasureUnit[] =>
  unit === 'mix' ? ['cab', 'ha'] : [unit];

// Quantidade pedida na medida (cabeças = `size`; hectares = `size` em `ha`, `sizeHa` na mista).
// export function requestedQuantity(
export function requestedQuantity(
  unit: SizeUnit,
  measure: MeasureUnit,
  size: number,
  sizeHa = 0
): number {
  if (unit === 'mix') return measure === 'cab' ? size : sizeHa;
  return size;
}

// Quantidade em centésimos, inteiro (hectares com decimais sem erro de ponto flutuante).
// const toHundredths = (quantity: number) => Math.round(quantity * 100);
const toHundredths = (quantity: number) => Math.round(quantity * 100);

// Blocos adicionais: `ceil(max(0, q − incluído) / blockSize)`, em centésimos inteiros.
// Abaixo (ou igual) do incluído = 0 blocos (paga só a base).
// export function addonBlocks(quantity: number, included: number, blockSize: number): number {
export function addonBlocks(quantity: number, included: number, blockSize: number): number {
  const excess = Math.max(0, toHundredths(quantity) - included * 100);
  const block = blockSize * 100;
  return Math.floor((excess + block - 1) / block);
}

// Preço do bloco em centavos; na mista aplica o fator com arredondamento meio para cima.
// export function stepUnitCents(unitPrice: number, mixedFactor?: number): number {
export function stepUnitCents(unitPrice: number, mixedFactor?: number): number {
  const cents = toCents(unitPrice);
  if (mixedFactor === undefined) return cents;
  const factorBp = Math.round(mixedFactor * 10000);
  return Math.floor((cents * factorBp + 5000) / 10000);
}

export interface AddonStepLine {
  blocks: number;
  /** Centavos por bloco. */
  unitCents: number;
  totalCents: number;
}

export interface GraduatedAmount {
  totalCents: number;
  /** Só os degraus usados (com pelo menos 1 bloco). */
  steps: AddonStepLine[];
}

// Valor graduado do adicional: cada degrau cobra os blocos cujo topo (no TOTAL, incluído +
// adicional) cabe nele. Degraus em blocos = `(upToTotal − incluído) / blockSize`; o que fica em
// 0 ou menos (incluído já passou do corte) é descartado. `mixedFactor` aplica o fator da mista
// ao preço do bloco; sem ele o preço é usado como veio (tabela única ou mista do servidor).
// export function graduatedAmount(
export function graduatedAmount(
  blocks: number,
  included: number,
  blockSize: number,
  steps: readonly AddonStep[],
  mixedFactor?: number
): GraduatedAmount {
  const lines: AddonStepLine[] = [];
  let previousTop = 0;
  let totalCents = 0;
  for (const step of steps) {
    const top =
      step.upToTotal === null
        ? Number.POSITIVE_INFINITY
        : Math.round((step.upToTotal - included) / blockSize);
    if (top <= 0) continue;
    const used = Math.max(0, Math.min(blocks, top) - previousTop);
    previousTop = top;
    if (used === 0) continue;
    const unitCents = stepUnitCents(step.unitPrice, mixedFactor);
    lines.push({ blocks: used, unitCents, totalCents: used * unitCents });
    totalCents += used * unitCents;
  }
  return { totalCents, steps: lines };
}

export interface QuantityAddon {
  measure: MeasureUnit;
  requested: number;
  included: number;
  blockSize: number;
  blocks: number;
  /** Incluído + blocos × bloco: o limite contratado nesta medida. */
  contracted: number;
  steps: AddonStepLine[];
  totalCents: number;
}

// Adicional de uma medida (plano `tier`) na tabela única ou na mista.
// export function quantityAddon(
export function quantityAddon(
  tier: PlanTier,
  measure: MeasureUnit,
  requested: number,
  mixed: boolean,
  catalog: QuantityCatalog
): QuantityAddon {
  const { blockSize } = catalog.sizeUnits[measure];
  const included = catalog.included[tier][measure];
  const blocks = addonBlocks(requested, included, blockSize);
  // Preço da mista vindo do servidor não reaplica o fator; sem ele, deriva da tabela única.
  const serverMixed = mixed ? catalog.mixedAddonPrice?.[measure]?.[tier] : undefined;
  const steps = serverMixed ?? catalog.addonPrice[measure][tier];
  const factor = mixed && !serverMixed ? catalog.mixedAddonFactor : undefined;
  const graduated = graduatedAmount(blocks, included, blockSize, steps, factor);
  return {
    measure,
    requested,
    included,
    blockSize,
    blocks,
    contracted: included + blocks * blockSize,
    steps: graduated.steps,
    totalCents: graduated.totalCents,
  };
}

// Limites contratados (blocos inteiros): só as medidas da atividade; `null` = medida não contratada.
// export function contractedLimits(
export function contractedLimits(
  tier: PlanTier,
  sel: QuoteInput,
  catalog: QuantityCatalog
): { animalsLimit: number | null; haLimit: number | null } {
  const measures = measuresOf(sel.unit);
  const contracted = (m: MeasureUnit) =>
    measures.includes(m)
      ? quantityAddon(
          tier,
          m,
          requestedQuantity(sel.unit, m, sel.size, sel.sizeHa),
          sel.unit === 'mix',
          catalog
        ).contracted
      : null;
  return { animalsLimit: contracted('cab'), haLimit: contracted('ha') };
}

// Módulos que a pessoa deixa de ter ao trocar do plano `from` para o `to` (K-17): os incluídos no
// `from` (e os avulsos marcados) que o `to` não inclui e que também não pode vender avulso. Um
// avulso marcado que o `to` vende (`price` ≠ null) é cobrado na cotação do `to`, então não se perde.
export function modulesLost(
  from: PlanTier,
  to: PlanTier,
  sel: Pick<Selection, 'modules'>,
  catalog: Pick<QuantityCatalog, 'modules'> = QUANTITY_CATALOG
): CatalogModule[] {
  return catalog.modules.filter((m) => {
    const had = isIncluded(from, m) || sel.modules.has(m.key);
    if (!had || isIncluded(to, m)) return false;
    return !(sel.modules.has(m.key) && m.price !== null);
  });
}

export interface QuantityQuote {
  tier: PlanTier;
  /** Preço base do plano (tabela única ou mista), em R$. */
  base: number;
  /** Uma linha por medida contratada. */
  addons: QuantityAddon[];
  /** Σ dos adicionais, em R$. */
  addonsTotal: number;
  /** Acessos acima do incluído no plano. */
  extraSeats: number;
  seatsTotal: number;
  addedModules: CatalogModule[];
  includedModules: CatalogModule[];
  modulesTotal: number;
  /** R$/mês do software (base + adicionais + acessos + módulos). */
  month: number;
  valid: boolean;
  limits: { animalsLimit: number | null; haLimit: number | null };
}

// Cotação do plano no modelo por quantidade (`softwareMonth` = `month`).
// export function quoteQuantity(
export function quoteQuantity(
  tier: PlanTier,
  sel: QuoteInput,
  catalog: QuantityCatalog
): QuantityQuote {
  const mixed = sel.unit === 'mix';
  const addons = measuresOf(sel.unit).map((m) =>
    quantityAddon(tier, m, requestedQuantity(sel.unit, m, sel.size, sel.sizeHa), mixed, catalog)
  );
  const addonsCents = addons.reduce((sum, a) => sum + a.totalCents, 0);

  const extraSeats = Math.max(0, sel.users - catalog.seatsIncluded[tier]);
  const seatsTotal = extraSeats * catalog.extraSeatPrice[tier];
  const addedModules: CatalogModule[] = [];
  const includedModules: CatalogModule[] = [];
  let valid = true;
  for (const m of catalog.modules) {
    if (!sel.modules.has(m.key)) continue;
    if (isIncluded(tier, m)) includedModules.push(m);
    else if (m.price === null) valid = false;
    else addedModules.push(m);
  }
  const modulesCents = addedModules.reduce((sum, m) => sum + toCents(m.price ?? 0), 0);

  const baseCents = toCents((mixed ? catalog.mixedBasePrice : catalog.basePrice)[tier]);
  return {
    tier,
    base: baseCents / 100,
    addons,
    addonsTotal: addonsCents / 100,
    extraSeats,
    seatsTotal,
    addedModules,
    includedModules,
    modulesTotal: modulesCents / 100,
    month: (baseCents + addonsCents + toCents(seatsTotal) + modulesCents) / 100,
    valid,
    limits: contractedLimits(tier, sel, catalog),
  };
}

// Cotações dos 3 planos por quantidade e o mais barato entre os que atendem.
// export function compareTiersQuantity(sel: QuoteInput, catalog: QuantityCatalog) {
export function compareTiersQuantity(sel: QuoteInput, catalog: QuantityCatalog) {
  const quotes = catalog.tiers.map((t) => quoteQuantity(t, sel, catalog));
  const valid = quotes.filter((q) => q.valid);
  const cheapest = valid.reduce((a, b) => (b.month < a.month ? b : a), valid[0]);
  return { quotes, cheapest };
}

export interface AddonStepRow {
  /** Teto do degrau no TOTAL (incluído + adicional); `null` = sem teto. */
  upToTotal: number | null;
  /** Centavos por bloco (na mista, já com o fator, como o servidor). */
  unitCents: number;
}

// Degraus do adicional do plano para exibir a graduação ("R$ 20 por bloco até 3.000; R$ 8 acima").
// Descarta os degraus que o incluído do plano já ultrapassou (mesma regra de `graduatedAmount`).
// export function addonStepTable(
export function addonStepTable(
  tier: PlanTier,
  measure: MeasureUnit,
  mixed: boolean,
  catalog: QuantityCatalog
): AddonStepRow[] {
  const included = catalog.included[tier][measure];
  const serverMixed = mixed ? catalog.mixedAddonPrice?.[measure]?.[tier] : undefined;
  const steps = serverMixed ?? catalog.addonPrice[measure][tier];
  const factor = mixed && !serverMixed ? catalog.mixedAddonFactor : undefined;
  return steps
    .filter((s) => s.upToTotal === null || s.upToTotal > included)
    .map((s) => ({ upToTotal: s.upToTotal, unitCents: stepUnitCents(s.unitPrice, factor) }));
}
