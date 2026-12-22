// src/pages/BaseRegistrations/TaxReform/csts/index.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma › CST do CBS/IBS (OBFI5070; porte do front oficial, ajustes fiscais 18-21/12/2026). Rota
// /cadastros-base/tabelas-da-reforma/cst (`tax-reform_view`; `tax-reform_edit` libera gravar), item `cad-ref-cst`. Uma
// linha por CST, com os oito indicadores lado a lado; os indicadores são dado da lei e os que o cálculo ainda não lê
// mostram "Ainda não usado pelo Cerne". Sem situação (decisão do dono 17/12).
// -----------------------------------------------------------------------------

import { useMemo } from 'react';

import { TaxReformListPanel } from '../shared/TaxReformListPanel';
import { TaxReformScreenFrame } from '../shared/TaxReformScreenFrame';
import { useTaxReformContext } from '../shared/useTaxReformContext';
import { buildCstsConfig } from './cstsConfig';

export default function TaxReformCsts() {
  const { languageGB } = useTaxReformContext();
  const t = languageGB.taxReform.csts;
  const config = useMemo(() => buildCstsConfig(t), [t]);

  return (
    <TaxReformScreenFrame title={t.title} subtitle={t.subtitle}>
      <TaxReformListPanel config={config} testId="tax-reform-csts" />
    </TaxReformScreenFrame>
  );
}
