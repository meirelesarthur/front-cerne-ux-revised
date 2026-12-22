// src/pages/BaseRegistrations/TaxReform/shared/useTaxReformContext.ts
// -----------------------------------------------------------------------------
// Tabelas da reforma (porte do front oficial, ajustes fiscais 18-21/12/2026) — o que toda tela e todo diálogo das
// tabelas precisam do ambiente: textos do idioma, permissões (`tax-reform_view` vê; `tax-reform_edit` grava) e o
// contexto de formatação (idioma, Sim/Não, vazio). Quem só consulta nunca vê ação de gravar: `canEdit` é falso e os
// botões nem aparecem.
// -----------------------------------------------------------------------------

import { useMemo } from 'react';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { TAX_REFORM_EDIT_PERMISSION, TAX_REFORM_VIEW_PERMISSION } from './taxReformRoutes';
import { localeFromLanguage, type TaxReformFormatContext } from './taxReformFormat';

export function useTaxReformContext() {
  const { languageGB, languageInUse } = useLanguage();
  const { can } = usePermissions();
  const text = languageGB.taxReform.common;
  const canView = can(TAX_REFORM_VIEW_PERMISSION);
  const canEdit = can(TAX_REFORM_EDIT_PERMISSION);
  const locale = localeFromLanguage(languageInUse);

  const format = useMemo<TaxReformFormatContext>(
    () => ({ locale, yes: text.yes, no: text.no, empty: text.noValue }),
    [locale, text.yes, text.no, text.noValue]
  );

  return { languageGB, text, kit: languageGB.fiscalKit, canView, canEdit, locale, format };
}
