// src/pages/Onboarding/signup-payload.ts
// -----------------------------------------------------------------------------
// Monta o corpo do `POST /public/signup` (109/CONTRATOS/ARQUITETURA-cadastro-publico.md §3.1) a
// partir do pedido do configurador (`OnboardingOrder`), da conta, do contratante e do aceite.
//  - `selection`: `plan → tier`, `unit → measure`, `size → heads|hectares`, `sizeHa → hectares`
//    (medida mista), `users`, `modules[].key`, `consult.key`, `billing → billingCycle`,
//    `totalMonth → expectedTotalMonth` (o servidor só CONFERE este valor).
//  - `website` (honeypot) SEMPRE `""`.
//  - `captchaToken` só quando houver token.
//  - Rascunho: `toDraft` nunca carrega senha.
// -----------------------------------------------------------------------------

import type { SignupPayload, SignupSelection } from '@/@types/v2/Signup';

import {
  EMPTY_CONTRACTOR,
  type AccountData,
  type ContractorData,
  type OnboardingDraft,
} from './types';

import type { OnboardingOrder } from '@/pages/Planos/Contratacao/order';

export function orderToSelection(
  order: OnboardingOrder,
  catalogVersion?: string,
  expectedTotalMonth?: number
): SignupSelection {
  const selection: SignupSelection = {
    tier: order.plan,
    measure: order.unit,
    users: order.users,
    modules: order.modules.map((m) => m.key),
    consult: order.consult?.key ?? null,
    billingCycle: order.billing,
    expectedTotalMonth: expectedTotalMonth ?? order.totalMonth,
  };

  if (order.unit === 'ha') {
    selection.hectares = order.size;
  } else {
    selection.heads = order.size;
    if (order.unit === 'mix') selection.hectares = order.sizeHa ?? 0;
  }

  if (catalogVersion) selection.catalogVersion = catalogVersion;
  return selection;
}

const orNull = (value: string): string | null => (value.trim() === '' ? null : value.trim());

export interface BuildSignupPayloadInput {
  order: OnboardingOrder;
  catalogVersion?: string;
  /** Total mensal já reconfirmado após um 409 `QUOTE_CHANGED`. */
  expectedTotalMonth?: number;
  account: AccountData;
  contractor: ContractorData;
  consents: { termsVersion: string; privacyVersion: string; marketing: boolean };
  captchaToken?: string;
}

export function buildSignupPayload(input: BuildSignupPayloadInput): SignupPayload {
  const { order, catalogVersion, expectedTotalMonth, account, contractor, consents, captchaToken } =
    input;

  const payload: SignupPayload = {
    selection: orderToSelection(order, catalogVersion, expectedTotalMonth),
    account: {
      name: account.name.trim(),
      email: account.email.trim().toLowerCase(),
      password: account.password,
      passwordConfirmation: account.passwordConfirmation,
    },
    contractor: {
      document: contractor.document.trim(),
      legalName: contractor.legalName.trim(),
      tradeName: orNull(contractor.tradeName),
      cellphone: contractor.cellphone.trim(),
      phone: orNull(contractor.phone),
      contactName: orNull(contractor.contactName) ?? account.name.trim(),
      address: {
        zip: contractor.zip.trim(),
        street: contractor.street.trim(),
        number: contractor.number.trim(),
        complement: orNull(contractor.complement),
        district: orNull(contractor.district),
        cityIbge: contractor.cityIbge.trim(),
      },
    },
    consents: {
      termsVersion: consents.termsVersion,
      privacyVersion: consents.privacyVersion,
      marketing: consents.marketing,
    },
    website: '',
  };

  if (captchaToken) payload.captchaToken = captchaToken;
  return payload;
}

/**
 * Rascunho para o `sessionStorage` (LGPD): SÓ passo, seleção de plano, nome e e-mail. Senha,
 * documento (CPF/CNPJ), celular, telefone, endereço e a preferência de marketing ficam apenas em
 * memória e se perdem ao recarregar.
 */
export function toDraft(draft: OnboardingDraft): OnboardingDraft {
  const account = draft.account ? { name: draft.account.name, email: draft.account.email } : null;
  return {
    step: draft.step,
    order: draft.order,
    account,
    marketing: false,
    contractor: EMPTY_CONTRACTOR,
  };
}
