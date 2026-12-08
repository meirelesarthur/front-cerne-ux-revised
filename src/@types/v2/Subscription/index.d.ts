// src/@types/v2/Subscription/index.d.ts
// -----------------------------------------------------------------------------
// Contrato da API de catálogo comercial e assinatura (UT-000893/894/896,
// 109/CONTRATOS/ARQUITETURA-catalogo-assinatura.md §4 e §10.7). Chaves em camelCase
// como a API devolve; `uuid` sempre, nunca `id`; dinheiro em reais (número JSON,
// inteiro quando não há centavos). Modelo de preço único: por quantidade (`pricingModel:
// "quantity"`); o modelo por faixa (`band`) saiu do produto
// (109/CONTRATOS/ARQUITETURA-remocao-faixas.md §5).
// -----------------------------------------------------------------------------

import type { PlanUsage } from '@/@types/v2/PlanUsage';

/** Envelope `ApiResponse` (`success`, `message`, `data`, `errors`, `meta`). */
export interface ApiEnvelope<T, M = null> {
  success: boolean;
  message?: string | null;
  data: T;
  errors?: Record<string, string[]> | null;
  meta?: M;
}

export type ApiMeasure = 'cab' | 'ha' | 'mix';
/** Modelo de preço do catálogo: um só, `quantity` (campo mantido, constante — D-R4 da remoção das faixas). */
export type ApiPricingModel = 'quantity';
export type ApiBillingCycle = 'monthly' | 'annual';

/** Linha de módulo/serviço na cotação. */
export interface ApiQuoteLine {
  key: string;
  name: string;
  price: number;
}

// ---- GET /public/subscription/catalog -------------------------------------

export interface ApiCatalogModule {
  key: string;
  name: string;
  description: string;
  /** Código do nível que inclui o módulo, ou `"Nenhum"`. */
  includedIn: string;
  /** `null` = não vendido avulso. */
  price: number | null;
}

export interface ApiCatalogGia {
  typicalPerDay?: number;
  worstPerDay?: number;
  daysPerMonth?: number;
  extraPackPrice?: number;
  extraPackMessages?: number;
  tiers?: Record<
    string,
    {
      level: string;
      window: number;
      economy: number;
      inherits: string | null;
      capabilities: Array<{
        title?: string;
        text: string;
        status: 'available' | 'build' | 'decide';
      }>;
    }
  >;
  levels?: Array<{
    level: string;
    scope: 'all' | 'future';
    capabilities: Array<{ title?: string; text: string; status: 'available' | 'build' | 'decide' }>;
  }>;
}

/** Campos do catálogo que não dependem da medida (acessos, módulos, GB Consult, GIA, marca). */
export interface ApiCatalogCommon {
  version: string;
  isReference: boolean;
  currency: string;
  tiers: string[];
  /** `null` = acessos ilimitados (JSON não tem `Infinity`). */
  seatsIncluded: Record<string, number | null>;
  extraSeatPrice: Record<string, number>;
  accent: Record<string, string>;
  annualBilledMonths: number;
  modules: ApiCatalogModule[];
  consult: Array<{ key: string; name: string; price: number; description: string }>;
  gia: ApiCatalogGia;
  planDescription?: Record<string, string>;
  planHighlights?: Record<string, { inherits: string | null; items: string[] }>;
}

export interface ApiQuantitySizeUnit {
  word: string;
  short: string;
  /** Tamanho do bloco do adicional (100). */
  blockSize: number;
  /** Legado: sempre nulo/ausente — não há teto de autoatendimento (decisão do dono). */
  selfServiceMax?: number | null;
  /** Fim visual do campo de quantidade. */
  max: number;
}

/** Degrau do adicional: preço mensal por bloco até `upToTotal` (total = incluído + adicional). */
export interface ApiAddonStep {
  /** `null` = sem teto (último degrau). */
  upToTotal: number | null;
  /** R$/mês por bloco. */
  price: number;
}

/** Medida → plano → degraus. */
export type ApiAddonPrice = Record<'cab' | 'ha', Record<string, ApiAddonStep[]>>;

/** Catálogo por quantidade (v2, `ARQUITETURA-precificacao-por-quantidade` §3.4 e §6). */
export interface ApiQuantityCatalog extends ApiCatalogCommon {
  pricingModel: 'quantity';
  sizeUnits: Record<'cab' | 'ha', ApiQuantitySizeUnit>;
  /** Incluído por plano e medida (valem para a tabela única e para a mista). */
  included: Record<string, Record<'cab' | 'ha', number>>;
  basePrice: Record<string, number>;
  mixedBasePrice: Record<string, number>;
  /** Tabela única: a fonte dos degraus. */
  addonPrice: ApiAddonPrice;
  /** Fator da mista (0,7). */
  mixedAddonFactor: number;
  /** Degraus da mista já calculados pelo servidor (o front não reaplica o fator). Mesma forma de `addonPrice`. */
  mixedAddonPrice?: ApiAddonPrice;
}

/** Catálogo publicado: um só modelo (por quantidade). */
export type ApiCatalog = ApiQuantityCatalog;

export interface ApiCatalogMeta {
  catalogUuid?: string;
  publishedAt?: string;
}

// ---- POST /public/subscription/quote ---------------------------------------

/** Corpo da cotação (também a base do `POST /subscription/requests`). */
export interface QuoteRequestBody {
  tier: string;
  measure: ApiMeasure;
  heads?: number;
  hectares?: number;
  users: number;
  modules: string[];
  consult: string;
  billingCycle: ApiBillingCycle;
  catalogVersion?: string;
}

export interface ApiQuoteLimits {
  animalsLimit: number | null;
  haLimit: number | null;
}

/** Degrau usado numa linha de adicional da cotação por quantidade. */
export interface ApiQuoteAddonStep {
  blocks: number;
  /** R$ por bloco. */
  unitPrice: number;
  /** R$ do degrau (blocos × preço do bloco). */
  total: number;
}

/** Adicional de uma medida na cotação por quantidade (`QuoteAddonLineData`, dinheiro em reais). */
export interface ApiQuoteAddon {
  measure: 'cab' | 'ha';
  requested: number;
  included: number;
  blockSize: number;
  blocks: number;
  /** Incluído + blocos × bloco = o limite contratado. */
  contracted: number;
  steps: ApiQuoteAddonStep[];
  total: number;
}

export interface ApiQuote {
  catalogVersion: string;
  tier: string;
  measure: ApiMeasure;
  /** Sempre `quantity`; ausente só numa cotação congelada de pedido antigo. */
  pricingModel?: ApiPricingModel;
  /** Uma linha por medida contratada. */
  addons?: ApiQuoteAddon[];
  /** Σ dos adicionais em R$. */
  addonsTotal?: number;
  base: number;
  seatsIncluded: number | null;
  extraSeats: number;
  seatsTotal: number;
  includedModules: ApiQuoteLine[];
  addedModules: ApiQuoteLine[];
  modulesTotal: number;
  softwareMonth: number;
  consult: ApiQuoteLine | null;
  totalMonth: number;
  billingCycle: ApiBillingCycle;
  annualMonthly: number;
  chargeNow: number;
  valid: boolean;
  invalidModules: string[];
  limits: ApiQuoteLimits;
}

// ---- GET /subscription ------------------------------------------------------
// Fonte ÚNICA do `GET /subscription` no front: a Minha assinatura (F4), a contratação
// (F3) e o card de consumo do Meu perfil (UT-000889) leem a mesma resposta/query.

export type SubscriptionSource = 'subscription' | 'legacy_plan' | 'none';

export interface TenantSubscriptionLimits {
  animalsLimit: number | null;
  haLimit: number | null;
  source: string | null;
}

/** Perfil de acesso do contratante gerado pelo plano (T953-2). `null` na API = legado/sem perfil. */
export interface TenantPlanProfile {
  roleUuid: string;
  name: string;
  tier: string | null;
  activity: 'pec' | 'agri' | 'mix' | string | null;
  /** Chaves dos módulos avulsos contratados. */
  addons: string[];
  permissionsCount: number;
  mapVersion: string | number | null;
  recalculatedAt: string | null;
}

/**
 * Bloco `billing` do `GET /subscription` (T954-S4, §8.5): cobrança pelo Stripe. `null` para quem não
 * tem assinatura Stripe (legado, comercial ou teste). Datas `YYYY-MM-DD`; nenhum valor monetário aqui.
 */
export interface TenantSubscriptionBilling {
  provider: 'stripe' | string;
  /** `active`, `past_due`, `canceled`; outros valores do Stripe chegam crus. */
  billingStatus: string;
  billingCycle: ApiBillingCycle | null;
  paidThrough: string | null;
  accessUntil: string | null;
  inGracePeriod: boolean;
  /** URL hospedada da fatura em aberto (Stripe); `null` sem fatura pendente. */
  pendingInvoiceUrl: string | null;
  cancelAtPeriodEnd: boolean;
  /** Quando a assinatura foi cancelada (ISO ou `YYYY-MM-DD`). Opcional: ausente/`null` não quebra a tela. */
  canceledAt?: string | null;
  /** Fase B (§6.4): há `stripe_customer_id`, então o portal do cliente pode ser aberto. Opcional (API antiga). */
  portalAvailable?: boolean;
}

/** Uma medida do bloco `quantities` do `GET /subscription` (§4 da ARQUITETURA-precificacao-por-quantidade). */
export interface TenantSubscriptionQuantity {
  included: number;
  contracted: number;
  blocks: number;
  /** Consumo atual (`ResolveTenantPlanUsageAction`). */
  used: number | null;
  /** `null` = sem limite. Opcional: o limite da medida é o próprio `contracted`. */
  limit?: number | null;
  /** Fase B (§6.4): consumo/contratado, 0 a 1 com duas casas (aviso a 90%, B5). Opcional (API antiga). */
  usageRatio?: number | null;
}

export interface TenantSubscriptionQuantities {
  heads: TenantSubscriptionQuantity | null;
  hectares: TenantSubscriptionQuantity | null;
}

export interface TenantSubscription {
  source: SubscriptionSource;
  uuid: string | null;
  status: 'active' | 'trialing' | string | null;
  catalogVersion: string | null;
  tier: string | null;
  measure: ApiMeasure | null;
  declared: { heads: number | null; hectares: number | null } | null;
  /** Quantidades contratadas. Opcional (API antiga). */
  quantities?: TenantSubscriptionQuantities | null;
  seats: { contracted: number; included: number | null; extra: number } | null;
  modules: Array<{ key: string; name: string; price: number; included: boolean }>;
  consult: ApiQuoteLine | null;
  billingCycle: ApiBillingCycle | null;
  amounts: {
    base: number;
    seatsTotal: number;
    modulesTotal: number;
    softwareMonth: number;
    consultMonth: number;
    totalMonth: number;
    chargePerCycle: number;
  } | null;
  limits: TenantSubscriptionLimits;
  legacyPlan: { uuid: string; name: string; value: number; expiresAt: string | null } | null;
  startedAt: string | null;
  trialEndsAt: string | null;
  origin: 'self_service' | 'commercial' | null;
  afterTrial: {
    source: SubscriptionSource;
    tier: string | null;
    legacyPlanName: string | null;
    limits: TenantSubscriptionLimits;
  } | null;
  pendingRequest: { uuid: string; status: string; createdAt: string | null } | null;
  /** Consumo do contratante (UT-000889): `limit = null` = sem limite. Opcional na API. */
  usage?: PlanUsage | null;
  /** Perfil do plano (UT-000953). Opcional (API antiga) e `null` para legado. */
  planProfile?: TenantPlanProfile | null;
  /** Cobrança Stripe (T954-S4). Opcional (API antiga) e `null` sem assinatura Stripe. */
  billing?: TenantSubscriptionBilling | null;
  /** Fase B (§6.4): seleção vigente, para montar o configurador de troca. Opcional (API antiga). */
  currentSelection?: SubscriptionCurrentSelection | null;
  /** Fase B (§6.4): troca aberta (agendada, 3DS ou pagamento pendente); `null` = nenhuma. */
  pendingChange?: SubscriptionPendingChange | null;
  /** Fase B (§6.4): se a assinatura pode ser trocada agora e, se não, por quê. */
  changeable?: SubscriptionChangeable | null;
}

// ---- POST/GET /subscription/requests ----------------------------------------

export interface SubscriptionRequestBody extends QuoteRequestBody {
  /** Total mensal que o cliente viu (com GB Consult); o servidor confere (409 `QUOTE_CHANGED`). */
  expectedTotalMonth: number;
  kind?: 'new' | 'change';
  contactName?: string;
  contactPhone?: string;
  message?: string;
}

export type SubscriptionRequestOutcome = 'trial_started' | 'pending_review';

export interface SubscriptionRequest {
  uuid: string;
  kind: 'new' | 'change';
  status: string;
  autoApproved: boolean;
  catalogVersion: string | null;
  selection: Record<string, unknown>;
  quote: ApiQuote;
  totalMonth: number;
  chargePerCycle: number;
  contactName: string | null;
  contactPhone: string | null;
  message: string | null;
  createdAt: string | null;
}

/** Resposta 201 do `POST /subscription/requests` (§10.7). */
export interface SubscriptionRequestCreated extends SubscriptionRequest {
  outcome: SubscriptionRequestOutcome;
  /** `TRIAL_ALREADY_USED` ou `null`. */
  reason: string | null;
  trialSubscription: {
    uuid: string;
    status: string;
    origin: string;
    tier: string;
    trialEndsAt: string | null;
    limits: TenantSubscriptionLimits;
  } | null;
}

// ---- Back-office comercial: /admin/subscription-requests (UT-000897, F6) -------
// Usuários de PLATAFORMA (`subscription_requests_view`/`_edit` + papel de plataforma
// no servidor). Rotas sem `X-Farm-Id` (não são de fazenda nem de contratante).

export interface AdminUserRef {
  uuid: string;
  name: string;
}

/** Item da listagem/detalhe (`AdminSubscriptionRequestResource`). */
export interface AdminSubscriptionRequest extends SubscriptionRequest {
  tenant: { uuid: string; name: string | null } | null;
  requestedBy: AdminUserRef | null;
  /** Total que o cliente viu no envio (`expectedTotalMonth`). */
  clientTotal: number | null;
  decidedBy: AdminUserRef | null;
  decidedAt: string | null;
  decisionNotes: string | null;
  resultingSubscriptionUuid: string | null;
}

/** Filtro da listagem (guardado no estado paginado da grid). */
export interface AdminSubscriptionRequestFilter {
  status?: string;
  /** uuid do contratante. */
  tenant?: string;
  /** Rótulo do contratante, só para reidratar o filtro (não vai à API). */
  tenant_label?: string;
}

/** Paginação do `ApiResponse::paginated`. */
export interface ApiPaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

/** Corpo do `PUT .../{uuid}/approve`. O comercial aprova pela cotação: sem overrides de limite/preço (D-R1). */
export interface ApproveSubscriptionRequestPayload {
  notes?: string;
}

/** Corpo do `PUT .../{uuid}/reject`. */
export interface RejectSubscriptionRequestPayload {
  reason: string;
}

/** Resposta da aprovação (`SubscriptionApprovalResource`). */
export interface SubscriptionApproval {
  request: AdminSubscriptionRequest;
  subscription: {
    uuid: string;
    status: string;
    catalogVersion: string;
    tier: string;
    measure: ApiMeasure;
    seatsContracted: number;
    seatsIncluded: number | null;
    extraSeats: number;
    consult: string | null;
    billingCycle: ApiBillingCycle;
    basePrice: number;
    softwareMonthly: number;
    totalMonthly: number;
    chargePerCycle: number;
    animalsLimit: number | null;
    haLimit: number | null;
    limitsSource: string;
    modules: Array<{ key: string; name: string; price: number; included: boolean }>;
    startedAt: string;
  };
  supersededSubscriptionUuid: string | null;
  supersededTrialUuid: string | null;
  accessPlanChanged: boolean;
  /** Perfil de acesso do contratante recalculado na aprovação (UT-000954). Ausente em API antiga. */
  planProfileChanged?: boolean;
  accessPlan: { uuid: string; name: string; expiresAt: string | null } | null;
}

// ---- Fase B: troca de plano e de quantidade (ARQUITETURA-fase-b-troca-de-plano §6) ----------
// Dinheiro em reais (número JSON, 2 casas); datas ISO 8601 com fuso (`nextRecurringAt`: `YYYY-MM-DD`).

/** Seleção vigente do `GET /subscription` (§6.4); base do configurador e da compra em um clique. */
export interface SubscriptionCurrentSelection {
  tier: string;
  measure: ApiMeasure;
  heads: number | null;
  hectares: number | null;
  users: number;
  modules: string[];
  consult: string | null;
  billingCycle: ApiBillingCycle;
  catalogVersion: string | null;
  pricingModel: ApiPricingModel;
}

/** Motivo de a assinatura não poder ser trocada (§6.4). */
export type SubscriptionNotChangeableReason =
  | 'NO_STRIPE_SUBSCRIPTION'
  | 'BILLING_NOT_ACTIVE'
  | 'BILLING_DIVERGENCE'
  | 'CANCEL_SCHEDULED'
  | 'SUBSCRIPTION_CHANGE_IN_PROGRESS';

export interface SubscriptionChangeable {
  allowed: boolean;
  /** `null` quando `allowed`. */
  reason: SubscriptionNotChangeableReason | null;
}

/** Estados da troca (§2.1). `previewed` e `expired` não chegam ao front como troca aberta. */
export type SubscriptionChangeStatus =
  | 'previewed'
  | 'pending_payment'
  | 'requires_action'
  | 'scheduled'
  | 'applied'
  | 'failed'
  | 'canceled'
  | 'expired';

/** Estados abertos: travam nova troca e pedem acompanhamento (§2.1). */
export type SubscriptionChangeOpenStatus = 'pending_payment' | 'requires_action' | 'scheduled';

/** Quando a troca vale: na hora ou na renovação. */
export type SubscriptionChangeTiming = 'immediate' | 'at_renewal';

/** Códigos de `failureCode` da troca `failed` (§6.3). */
export type SubscriptionChangeFailureCode =
  | 'CARD_DECLINED'
  | 'AUTHENTICATION_FAILED'
  | 'PENDING_UPDATE_EXPIRED'
  | 'SCHEDULE_FAILED'
  | 'SCHEDULE_CANCELED_OUTSIDE';

/** Códigos de `reasons` da prévia (§6.2): o front mapeia para texto; a API não manda texto livre. */
export type SubscriptionChangeReason =
  | 'TIER_UP'
  | 'TIER_DOWN'
  | 'MORE_BLOCKS'
  | 'FEWER_BLOCKS'
  | 'MORE_SEATS'
  | 'FEWER_SEATS'
  | 'MODULE_ADDED'
  | 'MODULE_REMOVED'
  | 'CONSULT_CHANGED'
  | 'CYCLE_CHANGED'
  | 'ACTIVITY_ADDED'
  | 'ACTIVITY_REMOVED';

/** Códigos de erro de domínio da troca (`errors.code`, §6.1). */
export type SubscriptionChangeErrorCode =
  | 'SUBSCRIPTION_NOT_CHANGEABLE'
  | 'SUBSCRIPTION_CHANGE_IN_PROGRESS'
  | 'SUBSCRIPTION_CHANGE_NOOP'
  | 'SUBSCRIPTION_CHANGE_BELOW_USAGE'
  | 'SUBSCRIPTION_CHANGE_PREVIEW_EXPIRED'
  | 'SUBSCRIPTION_CHANGE_PREVIEW_CHANGED'
  | 'SUBSCRIPTION_CHANGE_INVALID_STATE'
  | 'CATALOG_NOT_PUBLISHED'
  | 'BILLING_UNAVAILABLE';

/** Corpo do `POST /subscription/changes/preview`: igual ao da cotação pública, sem `catalogVersion` (§3.1). */
export type SubscriptionChangePreviewBody = Omit<QuoteRequestBody, 'catalogVersion'>;

/** Mínimos pelo uso (D4, §3.4); `null` = a medida não existe na assinatura alvo/atual. */
export interface SubscriptionChangeMinimums {
  heads: number | null;
  hectares: number | null;
  users: number;
}

/** Lado "atual" da prévia (§6.2). */
export interface SubscriptionChangeCurrent {
  tier: string;
  measure: ApiMeasure;
  billingCycle: ApiBillingCycle;
  pricingModel: ApiPricingModel;
  heads: { contracted: number; blocks: number } | null;
  hectares: { contracted: number; blocks: number } | null;
  users: number;
  modules: string[];
  consult: string | null;
  totalMonth: number;
}

export interface SubscriptionChangeProrationLine {
  /** Descrição do Stripe, só para exibição. */
  description: string;
  /** Negativo = crédito. */
  amount: number;
}

/** 200 do `POST /subscription/changes/preview` (§6.2). */
export interface SubscriptionChangePreview {
  previewUuid: string;
  /** Prévia vale 10 min (§2.1). */
  expiresAt: string;
  timing: SubscriptionChangeTiming;
  /** Imediata: agora; na renovação: `nextRecurringAt`. */
  effectiveAt: string;
  reasons: SubscriptionChangeReason[];
  current: SubscriptionChangeCurrent;
  /** `SubscriptionQuoteResource` do alvo (mesmo formato da cotação pública). */
  target: ApiQuote;
  minimums: SubscriptionChangeMinimums;
  /** `at_renewal` = 0. */
  amountDueNow: number;
  /** Crédito no saldo, abatido na próxima fatura. */
  credit: number;
  nextRecurring: number;
  /** `YYYY-MM-DD`. */
  nextRecurringAt: string;
  /** Vazio em `at_renewal`. */
  prorationLines: SubscriptionChangeProrationLine[];
  /**
   * `false` = o Stripe devolveu mais linhas do que a prévia traz: a tela mostra só o total e avisa
   * que o detalhe vai no e-mail/fatura. Ausente (API sem o campo) vale `true`.
   */
  prorationLinesComplete?: boolean;
  lostModules: string[];
  lostActivities: string[];
  catalogVersion: string;
}

/**
 * Corpo do `POST /subscription/changes`. O contrato (§6.1) fixa `previewUuid` e
 * `expectedAmountDueCents` (centavos inteiros, ao contrário do resto, que vem em reais).
 */
export interface SubscriptionChangeCreateBody {
  previewUuid: string;
  expectedAmountDueCents: number;
}

/** Alvo resumido da troca (§6.3). */
export interface SubscriptionChangeTarget {
  tier: string;
  measure: ApiMeasure;
  heads?: { contracted: number } | null;
  hectares?: { contracted: number } | null;
  users: number;
  billingCycle: ApiBillingCycle;
}

/** Troca (201 do `POST /changes`; 200 do `GET`, `sync` e `DELETE`). */
export interface SubscriptionChange {
  uuid: string;
  status: SubscriptionChangeStatus;
  timing: SubscriptionChangeTiming;
  effectiveAt: string;
  amountDueNow: number;
  nextRecurring: number;
  /** Só em `requires_action`. */
  clientSecret?: string | null;
  /** Só em `failed`. */
  failureCode: SubscriptionChangeFailureCode | null;
  appliedAt: string | null;
  target: SubscriptionChangeTarget;
}

/** Troca aberta no `GET /subscription` (§6.4). */
export interface SubscriptionPendingChange {
  uuid: string;
  status: SubscriptionChangeOpenStatus | SubscriptionChangeStatus;
  timing: SubscriptionChangeTiming;
  effectiveAt: string;
  target: SubscriptionChangeTarget;
  nextRecurring: number;
}

/** 201 do `POST /subscription/billing-portal`. */
export interface BillingPortalSession {
  url: string;
}
