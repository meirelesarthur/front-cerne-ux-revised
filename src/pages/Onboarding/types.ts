// src/pages/Onboarding/types.ts
// Estado do fluxo público "Criar conta" (F5). Nada sensível é persistido: a senha fica só em memória.

import type { OnboardingOrder } from '@/pages/Planos/Contratacao/order';

export type OnboardingStep = 'plan' | 'account' | 'contractor' | 'payment';
/** 4 passos: Plano, Conta, Contratante e Pagamento (o resultado do envio fica dentro do passo 4). */
export const ONBOARDING_STEPS: OnboardingStep[] = ['plan', 'account', 'contractor', 'payment'];

/** Parâmetro da URL com a etapa (K-10): `/criar-conta?etapa=conta`. */
export const STEP_PARAM = 'etapa';

/** Slugs da URL: ficam em português nos três idiomas (são rota, não texto). */
export const STEP_SLUGS: Record<OnboardingStep, string> = {
  plan: 'plano',
  account: 'conta',
  contractor: 'contratante',
  payment: 'pagamento',
};

export const stepFromSlug = (slug: string | null): OnboardingStep | null =>
  ONBOARDING_STEPS.find((s) => STEP_SLUGS[s] === slug) ?? null;

/** Passos de formulário (o passo `payment` é o pagamento / envio ao comercial). */
export const FORM_STEPS: OnboardingStep[] = ['plan', 'account', 'contractor'];

export interface AccountData {
  name: string;
  email: string;
  password: string;
  passwordConfirmation: string;
}

/** Rascunho da conta: SEM senha nem confirmação (só nome e e-mail). */
export type AccountDraft = Pick<AccountData, 'name' | 'email'>;

export interface ConsentsData {
  termsAccepted: boolean;
  marketing: boolean;
}

export interface ContractorData {
  document: string;
  legalName: string;
  tradeName: string;
  phone: string;
  cellphone: string;
  contactName: string;
  zip: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  /** Código IBGE da cidade (preenchido pelo CEP). */
  cityIbge: string;
  /** Rótulo da cidade ("Cuiabá — MT"), só exibição. */
  cityLabel: string;
  /**
   * UF e cidade escolhidas à mão (CEP não encontrado): sobrevivem a "voltar à etapa" (só memória).
   * `city` é o nome; o código IBGE fica em `cityIbge`. Não vão ao payload.
   */
  manual?: { uf: string; city: string } | null;
  /** Rua/bairro que vieram do ViaCEP (só estes são limpos num CEP novo não encontrado). */
  autoFilled?: { street: string | null; district: string | null } | null;
}

export const EMPTY_CONTRACTOR: ContractorData = {
  document: '',
  legalName: '',
  tradeName: '',
  phone: '',
  cellphone: '',
  contactName: '',
  zip: '',
  street: '',
  number: '',
  complement: '',
  district: '',
  cityIbge: '',
  cityLabel: '',
};

/**
 * Estado do fluxo em MEMÓRIA. Só `step`, `order` e `account` (nome/e-mail) são persistidos
 * (`toDraft`, LGPD); `contractor` e `marketing` nunca vão ao `sessionStorage`.
 */
export interface OnboardingDraft {
  step: OnboardingStep;
  order: OnboardingOrder | null;
  /** Sem senha. */
  account: AccountDraft | null;
  marketing: boolean;
  contractor: ContractorData;
}

export const EMPTY_DRAFT: OnboardingDraft = {
  step: 'plan',
  order: null,
  account: null,
  marketing: false,
  contractor: EMPTY_CONTRACTOR,
};

export const DRAFT_KEY = 'cerne-signup-draft-v1';

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
export const digits = (v: string) => v.replace(/\D/g, '');

/** PF = 11 dígitos; PJ = 14 (o servidor deduz o tipo do documento; não há `personType` no payload). */
export const personTypeFromDocument = (document: string): 'pf' | 'pj' | null => {
  const n = digits(document).length;
  return n === 11 ? 'pf' : n === 14 ? 'pj' : null;
};
