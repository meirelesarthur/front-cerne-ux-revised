// src/pages/Fiscal/prototype/fiscalTexts.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — monta os textos das recusas
// das regras puras a partir do i18n. A tela usa o idioma da pessoa; o simulador (`mocks/dev-api/handlers/
// productFiscalDemo.ts` e `issuersDemo.ts`) usa o PT-BR, para recusar com a mesma frase (critério geral 11).
// Sem chamada à API (o simulador importa este arquivo).
// -----------------------------------------------------------------------------

import type { DocumentNumberTexts } from '@/utils/documentNumberRules';
import type { IssuerActivationTexts } from '@/utils/issuerActivation';
import type { ProductFiscalProblemTexts } from '@/utils/productFiscalCompleteness';

import type { ModuleFiscalIssuers } from '@/@types/language/module-fiscal-issuers';
import type { ModuleFiscalKit } from '@/@types/language/module-fiscal-kit';
import type { ModuleProductFiscal } from '@/@types/language/module-product-fiscal';

/** Singular ou plural ("1 nota", "2 notas"); `{count}` no plural. */
export function countLabel(count: number, one: string, many: string): string {
  return count === 1 ? one : many.replace('{count}', String(count));
}

export function productFiscalProblemTexts(text: ModuleProductFiscal, kit: ModuleFiscalKit): ProductFiscalProblemTexts {
  return {
    required: text.errors.required,
    type: text.errors.type,
    rate: text.errors.rate,
    codes: kit.codeSelect.problems,
  };
}

export function issuerDocumentTexts(text: ModuleFiscalIssuers): DocumentNumberTexts {
  return text.errors.document;
}

export function issuerActivationTexts(text: ModuleFiscalIssuers): IssuerActivationTexts {
  return { blockers: text.activation.blockers, series: text.errors.series };
}
