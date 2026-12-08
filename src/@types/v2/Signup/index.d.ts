// src/@types/v2/Signup/index.d.ts
// -----------------------------------------------------------------------------
// Cadastro público (F5; UT-000898/899; 109/CONTRATOS/ARQUITETURA-cadastro-publico.md §3).
// Rotas públicas (sem sessão, sem `X-Farm-Id`):
//   GET  /public/signup/legal    → SignupLegal
//   POST /public/signup          → 202 neutro (SignupSubmitted); 409 QUOTE_CHANGED; 422 por campo
//   POST /public/signup/confirm  → 201 SignupConfirmed; 410 token inválido; 409 conflito; 503
//   POST /public/signup → 201 SignupCheckoutSession; POST /public/signup/{uuid}/complete
//     → 200 SignupCompleted | 202 SignupProcessing | 410 | 409 (ARQUITETURA-stripe-fase-a §3)
//   POST /public/signup/resend   → 202 neutro
//   POST /public/password/forgot → 202 neutro; POST /public/password/reset → 200; 410
// -----------------------------------------------------------------------------

export interface SignupEnvelope<T> {
  success: boolean;
  message: string | null;
  data: T;
  errors?: Record<string, string[]> | null;
  meta?: unknown;
  code?: string;
}

/** `GET /public/signup/cities` (K-13): `ibge` é o código aceito em `cityIbge` no cadastro. */
export interface SignupCity {
  ibge: string;
  name: string;
  uf: string;
}

export interface SignupLegalDoc {
  version: string;
  url: string | null;
}

export interface SignupLegal {
  terms: SignupLegalDoc;
  privacy: SignupLegalDoc;
  /** Link de suporte (WhatsApp) — `null` se não configurado. */
  supportUrl: string | null;
  captcha: { enabled: boolean; siteKey: string | null };
}

export interface SignupSelection {
  tier: string;
  measure: string;
  heads?: number;
  hectares?: number;
  users: number;
  modules: string[];
  consult: string | null;
  billingCycle: 'monthly' | 'annual';
  catalogVersion?: string;
  expectedTotalMonth: number;
}

export interface SignupAccount {
  name: string;
  email: string;
  password: string;
  passwordConfirmation: string;
}

export interface SignupAddress {
  zip: string;
  street: string;
  number: string;
  complement: string | null;
  district: string | null;
  cityIbge: string;
}

export interface SignupContractor {
  document: string;
  legalName: string;
  tradeName: string | null;
  cellphone: string;
  phone: string | null;
  contactName: string | null;
  address: SignupAddress;
}

export interface SignupConsents {
  termsVersion: string;
  privacyVersion: string;
  marketing: boolean;
}

export interface SignupPayload {
  selection: SignupSelection;
  account: SignupAccount;
  contractor: SignupContractor;
  consents: SignupConsents;
  /** Honeypot: SEMPRE `""`. */
  website: '';
  captchaToken?: string;
}

export interface SignupSubmitted {
  emailHint: string | null;
  expiresInHours: number;
}

export type SignupConfirmOutcome = 'trial_started' | 'pending_review';

export interface SignupConfirmed {
  outcome: SignupConfirmOutcome;
  email: string;
  tenant?: { uuid: string; name: string; personType: 'pf' | 'pj' } | null;
  trialSubscription?: { status: string; tier: string; trialEndsAt: string } | null;
  accessUntil?: string | null;
  nextStep?: string | null;
}

/**
 * `POST /public/signup` com o checkout ligado → 201 (ARQUITETURA-stripe-fase-a §3.1). `clientSecret` e
 * `claimToken` NUNCA vão a log, rascunho, storage, URL ou toast: só memória.
 */
export interface SignupCheckoutSession {
  signupUuid: string;
  claimToken: string;
  clientSecret: string;
  expiresAt: string;
  billingCycle: 'monthly' | 'annual';
  amountDueCents: number;
  currency: string;
}

/** `POST /public/signup/{uuid}/status` (K-12): estado do pedido, só leitura. */
export type SignupCheckoutStatusValue = 'awaiting_payment' | 'superseded' | 'expired' | 'paid';

export interface SignupCheckoutStatus {
  status: SignupCheckoutStatusValue;
}

/** `POST /public/signup/resume` (K-27): seleção salva, sem preço (o front recota) e sem dado pessoal. */
export interface SignupResume {
  selection: {
    tier: string;
    measure: string;
    heads?: number | null;
    hectares?: number | null;
    users: number;
    modules?: string[] | null;
    consult?: string | null;
    billingCycle?: 'monthly' | 'annual' | null;
    catalogVersion?: string | null;
  };
}

/** Mesmo corpo de `data` do `POST /auth/login` (`LoginResource`), lido pelo AuthContext. */
export interface SignupLoginData {
  user?: unknown;
  farms?: unknown;
  active_farm_uuid?: string | null;
  token?: string | null;
  accessState?: 'active' | 'expired' | null;
  [key: string]: unknown;
}

/** `POST /public/signup/{uuid}/complete` → 200 (conta criada + login). */
export interface SignupCompleted {
  status: 'provisioned';
  login: SignupLoginData;
  tenant: { uuid: string; name: string };
  subscription: { uuid: string; status: string; billingCycle: string; paidThrough: string };
}

/** `POST /public/signup/{uuid}/complete` → 202 (sessão ainda não paga ou criação em curso). */
export interface SignupProcessing {
  status: 'processing';
}

export interface PasswordResetBody {
  email: string;
  token: string;
  password: string;
  passwordConfirmation: string;
}
