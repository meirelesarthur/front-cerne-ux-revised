// src/pages/Fiscal/prototype/fiscalSetupTexts.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F9, 03/12/2026; não portar enquanto a API não existir) — monta os textos das recusas das
// regras puras do assistente de implantação e do checklist (`utils/fiscalSetupChecklist.ts`,
// `utils/activityToOperations.ts`) a partir do i18n. A tela usa o idioma da pessoa; o simulador
// (`mocks/dev-api/handlers/fiscalSetupDemo.ts`) usa o PT-BR, para recusar com a mesma frase (critério geral 11).
// Sem chamada à API (o simulador importa este arquivo).
// -----------------------------------------------------------------------------

import type { ActivityPackageTexts } from '@/utils/activityToOperations';
import type {
  NotApplicableTexts,
  SetupAccountantTexts,
  SetupCertificateTexts,
  SetupIssuerTexts,
} from '@/utils/fiscalSetupChecklist';

import type { ModuleFiscalIssuers } from '@/@types/language/module-fiscal-issuers';
import type { ModuleFiscalSetup } from '@/@types/language/module-fiscal-setup';

import { issuerDocumentTexts } from './fiscalTexts';

export function setupIssuerTexts(
  text: ModuleFiscalSetup,
  issuers: ModuleFiscalIssuers
): SetupIssuerTexts {
  const { errors } = text.issuer;
  return {
    name: errors.name,
    issues_invoice: errors.issuesInvoice,
    regime: errors.regime,
    uf: errors.uf,
    farm: errors.farm,
    document: issuerDocumentTexts(issuers),
    extra: {
      city: errors.city,
      street: errors.street,
      street_number: errors.streetNumber,
      district: errors.district,
      zip_code: errors.zipCode,
      email: errors.email,
      perc_pis_padrao: errors.pis,
      perc_cofins_padrao: errors.cofins,
    },
  };
}

export function setupCertificateTexts(
  text: ModuleFiscalSetup,
  issuers: ModuleFiscalIssuers
): SetupCertificateTexts {
  return {
    certificate_missing: text.certificate.errors.certificateMissing,
    certificate_expired: text.certificate.errors.certificateExpired,
    series: issuers.errors.series,
  };
}

export function setupAccountantTexts(text: ModuleFiscalSetup): SetupAccountantTexts {
  return {
    accountant: text.accountant.errors.accountant,
    name: text.accountant.errors.name,
    email: text.accountant.errors.email,
  };
}

export function activityPackageTexts(text: ModuleFiscalSetup): ActivityPackageTexts {
  return {
    activities: {
      none: text.activities.errors.none,
      only_unsupported: text.activities.errors.onlyUnsupported,
    },
    selection: { empty: text.package.errors.empty, not_offered: text.package.errors.notOffered },
  };
}

export function notApplicableTexts(text: ModuleFiscalSetup): NotApplicableTexts {
  return text.checklist.notApplicable.errors;
}
