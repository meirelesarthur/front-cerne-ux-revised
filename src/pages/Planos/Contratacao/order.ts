// src/pages/Planos/Contratacao/order.ts
// Pedido montado no configurador de planos e entregue ao onboarding ("Criar conta"): o que o
// cliente escolheu e quanto isso custa. Só dados — a tela de pagamento e o resumo formatam.

import {
  QUANTITY_CATALOG,
  type MeasureUnit,
  type PlanTier,
  type QuantityCatalog,
  type SizeUnit,
} from './catalog';
import {
  isIncluded,
  orderTotals,
  quoteQuantity,
  type BillingCycle,
  type Selection,
} from './pricing';

export interface OnboardingOrderModule {
  key: string;
  name: string;
  price: number;
}

/** Adicional de uma medida (modelo por quantidade, UT-000982). */
export interface OnboardingOrderAddon {
  measure: MeasureUnit;
  /** Quantidade que o plano já inclui. */
  included: number;
  /** Tamanho do bloco do adicional. */
  blockSize: number;
  /** Blocos adicionais cobrados. */
  blocks: number;
  /** Incluído + blocos × bloco: o limite contratado nesta medida. */
  contracted: number;
  /** Valor do adicional (R$/mês). */
  total: number;
}

export interface OnboardingOrder {
  plan: PlanTier;
  unit: SizeUnit;
  size: number;
  /** Hectares, só na mista (unit 'mix'). */
  sizeHa?: number;
  /** Uma linha por medida contratada. */
  addons?: OnboardingOrderAddon[];
  /** Σ dos adicionais (R$/mês). */
  addonsTotal?: number;
  users: number;
  /** Valor base do plano (R$/mês), antes de adicionais, acessos extras e módulos. */
  base: number;
  /** Acessos incluídos no plano, extras contratados e o valor deles (R$/mês). */
  seatsIncluded: number;
  extraSeats: number;
  extraSeatsTotal: number;
  modules: OnboardingOrderModule[];
  consult: { key: string; name: string; price: number } | null;
  billing: 'monthly' | 'annual';
  /** Software por mês (plano + acessos extras + módulos), sem GB Consult. */
  softwareMonth: number;
  /** Total por mês com o GB Consult. */
  totalMonth: number;
  /** Valor cobrado agora: o mês, ou o equivalente a 10 meses no anual. */
  chargeNow: number;
}

// Pedido salvo → seleção do configurador (K-02): ao voltar ao passo "Plano" ele reabre como estava.
// Só o que o pedido guarda: `modules` são os avulsos pagos (chaves); GB Consult nunca é oferecido.
// Sem hectares no pedido (só cabeças ou só ha), `sizeHa` fica ausente: quem usa preenche o padrão.
export function selectionFromOrder(order: OnboardingOrder): Selection {
  return {
    plan: order.plan,
    users: order.users,
    modules: new Set(order.modules.map((m) => m.key)),
    unit: order.unit,
    size: order.size,
    sizeHa: order.unit === 'mix' ? order.sizeHa : undefined,
    consult: 'none',
  };
}

// Seleção → pedido, recotando pelo catálogo recebido (a mesma conta do configurador). Serve ao botão
// "Continuar" do configurador e à retomada do pedido por link (K-27), que só traz a seleção.
export function orderFromSelection(
  selection: Selection,
  billing: BillingCycle,
  catalog: QuantityCatalog
): OnboardingOrder {
  const quote = quoteQuantity(selection.plan, selection, catalog);
  const totals = orderTotals(quote, selection.consult, billing, catalog);
  return {
    plan: selection.plan,
    unit: selection.unit,
    size: selection.size,
    sizeHa: selection.unit === 'mix' ? (selection.sizeHa ?? 400) : undefined,
    addons: quote.addons.map((a) => ({
      measure: a.measure,
      included: a.included,
      blockSize: a.blockSize,
      blocks: a.blocks,
      contracted: a.contracted,
      total: a.totalCents / 100,
    })),
    addonsTotal: quote.addonsTotal,
    users: selection.users,
    base: quote.base,
    seatsIncluded: catalog.seatsIncluded[selection.plan],
    extraSeats: quote.extraSeats,
    extraSeatsTotal: quote.seatsTotal,
    modules: quote.addedModules.map((m) => ({ key: m.key, name: m.name, price: m.price ?? 0 })),
    consult: null,
    billing,
    softwareMonth: totals.softwareMonth,
    totalMonth: totals.totalMonth,
    chargeNow: totals.chargeNow,
  };
}

/** Seleção salva no servidor (`POST /public/signup/resume` → `data.selection`), sem preço. */
export interface ResumeSelection {
  tier: string;
  measure: string;
  heads?: number | null;
  hectares?: number | null;
  users: number;
  modules?: string[] | null;
  billingCycle?: string | null;
  catalogVersion?: string | null;
}

export interface ResumedOrder {
  order: OnboardingOrder;
  /** Os valores podem ter mudado: outra versão do catálogo ou módulo que já não existe/vende. */
  changed: boolean;
}

const TIERS: PlanTier[] = ['Pro', 'Deluxe', 'Enterprise'];
const positive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

// Seleção recebida → pedido recotado pelo catálogo atual (K-27). `null` = seleção inválida (tier,
// medida ou quantidade fora do esperado): quem chama abre o configurador no padrão.
export function resumeOrderFromSelection(
  sel: ResumeSelection,
  catalogState: { catalog: QuantityCatalog; version: string }
): ResumedOrder | null {
  const { catalog } = catalogState;
  const plan = TIERS.find((t) => t.toLowerCase() === String(sel.tier).toLowerCase());
  const unit = sel.measure as SizeUnit;
  if (!plan || !['cab', 'ha', 'mix'].includes(unit)) return null;
  const heads = sel.heads ?? undefined;
  const hectares = sel.hectares ?? undefined;
  const size = unit === 'ha' ? hectares : heads;
  if (!positive(size) || (unit === 'mix' && !positive(hectares))) return null;
  if (!Number.isInteger(sel.users) || sel.users < 1) return null;

  let changed = !!sel.catalogVersion && sel.catalogVersion !== catalogState.version;
  const keys = new Set<string>();
  for (const key of sel.modules ?? []) {
    const m = catalog.modules.find((c) => c.key === key);
    // sumiu do catálogo, ou só existe em plano acima do escolhido: sai e o valor muda
    if (!m || (!isIncluded(plan, m) && m.price === null)) changed = true;
    else keys.add(key);
  }

  const selection: Selection = {
    plan,
    users: sel.users,
    modules: keys,
    unit,
    size,
    sizeHa: unit === 'mix' ? hectares : undefined,
    consult: 'none',
  };
  const billing: BillingCycle = sel.billingCycle === 'annual' ? 'annual' : 'monthly';
  return { order: orderFromSelection(selection, billing, catalog), changed };
}

// ---- Linhas do resumo do pagamento (K-05) ------------------------------------
// As mesmas parcelas do configurador, todas lidas do pedido (sem chamada nova). A soma é feita em
// centavos para fechar com `softwareMonth` sem resto de ponto flutuante.

export type OrderSummaryLine =
  | { kind: 'base'; amount: number }
  | { kind: 'addon'; measure: MeasureUnit; blocks: number; blockSize: number; amount: number }
  | { kind: 'extraSeats'; count: number; unitPrice: number; amount: number }
  | { kind: 'module'; key: string; name: string; amount: number };

export interface OrderSummary {
  /** Parcelas que somam o software por mês: base, adicionais, acessos extras e módulos. */
  lines: OrderSummaryLine[];
  /** Soma das parcelas (R$/mês); igual a `order.softwareMonth` num pedido consistente. */
  monthSum: number;
  /** Quanto a soma cobra agora: o mês, ou `billedMonths` meses no anual (regra 10/12 do servidor). */
  chargeSum: number;
}

const toCents = (v: number) => Math.round(v * 100);

export function summaryLines(
  order: OnboardingOrder,
  billedMonths: number = QUANTITY_CATALOG.annualBilledMonths
): OrderSummary {
  const lines: OrderSummaryLine[] = [{ kind: 'base', amount: order.base }];
  for (const a of order.addons ?? []) {
    if (a.blocks > 0) {
      lines.push({
        kind: 'addon',
        measure: a.measure,
        blocks: a.blocks,
        blockSize: a.blockSize,
        amount: a.total,
      });
    }
  }
  if (order.extraSeats > 0) {
    lines.push({
      kind: 'extraSeats',
      count: order.extraSeats,
      unitPrice: order.extraSeatsTotal / order.extraSeats,
      amount: order.extraSeatsTotal,
    });
  }
  for (const m of order.modules) {
    lines.push({ kind: 'module', key: m.key, name: m.name, amount: m.price });
  }
  const cents = lines.reduce((sum, l) => sum + toCents(l.amount), 0);
  return {
    lines,
    monthSum: cents / 100,
    chargeSum: (order.billing === 'annual' ? cents * billedMonths : cents) / 100,
  };
}
