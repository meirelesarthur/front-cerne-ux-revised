// src/pages/BaseRegistrations/TaxReform/rules/index.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma › CST x Classe Tributária (OBFI5090; porte do front oficial, ajustes fiscais 18-21/12/2026). Rota
// /cadastros-base/tabelas-da-reforma/cst-x-classe (`tax-reform_view`; `tax-reform_edit` libera gravar), item
// `cad-ref-par`. A lista dos parâmetros (CST, classe, Dt. início, Dt. final, percentuais, situação), com filtro por CST e
// por classe e paginação do servidor; cada linha abre as Regras de escolha já no par (ação "Abrir as regras de escolha do
// par"). Documentos permitidos são escolha múltipla no formulário.
// Versão mais simples que a do oficial (prioridade da entrega): sem o painel de detalhe da linha escolhida (grupos,
// documentos, RBSN, Doação e as contagens das regras de escolha) — os mesmos dados estão no "Alterar".
// -----------------------------------------------------------------------------

import { useMemo } from 'react';

import { Text } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';

import { TaxReformListPanel } from '../shared/TaxReformListPanel';
import { TaxReformScreenFrame } from '../shared/TaxReformScreenFrame';
import { useTaxReformContext } from '../shared/useTaxReformContext';
import { buildRulesConfig, choicePairPath, hideRulePairStatusToggle, objectCode } from './rulesConfig';

export default function TaxReformRules() {
  const { languageGB } = useTaxReformContext();
  const navigate = useNavigate();
  const t = languageGB.taxReform.rules;
  const config = useMemo(() => buildRulesConfig(t), [t]);

  return (
    <TaxReformScreenFrame title={t.title} subtitle={t.subtitle}>
      <TaxReformListPanel
        config={config}
        extraFilters={[
          { name: 'cst_code', label: t.filters.cst, maxLength: 5 },
          { name: 'classification_code', label: t.filters.classification, maxLength: 20 },
        ]}
        isProtectedRow={hideRulePairStatusToggle}
        rowExtraActions={(row) => [
          {
            key: 'choice',
            label: t.choice.rowAction,
            icon: 'git-branch',
            onClick: () => navigate(choicePairPath(objectCode(row, 'cst'), objectCode(row, 'classification'))),
          },
        ]}
        testId="tax-reform-rules"
      />
      <Text fontSize="sm" color="fg.muted">
        {t.note}
      </Text>
    </TaxReformScreenFrame>
  );
}
