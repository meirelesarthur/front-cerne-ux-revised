// src/pages/BaseRegistrations/TaxReform/groups/index.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma › Grupo fiscal de produto (OBFI5050; porte do front oficial, ajustes fiscais 18-21/12/2026). Rota
// /cadastros-base/tabelas-da-reforma/grupos-fiscais (`tax-reform_view`; `tax-reform_edit` libera gravar), item
// `cad-ref-gru`. Id | Descrição | Situação; o grupo é escolhido em cada produto.
// -----------------------------------------------------------------------------

import { useMemo } from 'react';

import { Text } from '@chakra-ui/react';

import { TaxReformListPanel } from '../shared/TaxReformListPanel';
import { TaxReformScreenFrame } from '../shared/TaxReformScreenFrame';
import { useTaxReformContext } from '../shared/useTaxReformContext';
import { buildGroupsConfig } from './groupsConfig';

export default function TaxReformGroups() {
  const { languageGB } = useTaxReformContext();
  const t = languageGB.taxReform.groups;
  const config = useMemo(() => buildGroupsConfig(t), [t]);

  return (
    <TaxReformScreenFrame title={t.title} subtitle={t.subtitle}>
      <TaxReformListPanel config={config} testId="tax-reform-groups" />
      <Text fontSize="sm" color="fg.muted">
        {t.note}
      </Text>
    </TaxReformScreenFrame>
  );
}
