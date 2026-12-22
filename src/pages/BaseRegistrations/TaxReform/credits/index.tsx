// src/pages/BaseRegistrations/TaxReform/credits/index.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma › Crédito presumido (OBFI5130; porte do front oficial, ajustes fiscais 18-21/12/2026). Rota
// /cadastros-base/tabelas-da-reforma/credito-presumido (`tax-reform_view`; `tax-reform_edit` libera gravar), item
// `cad-ref-cre`. A lista (Id | Descrição | início e final do IBS | início e final do CBS); o formulário de alterar traz
// todos os campos (Lei complementar e Configurações) na ordem do ERP. Nenhum campo entra no cálculo: "Ainda não usado
// pelo Cerne" aparece UMA vez, acima da lista, e some dos cabeçalhos das colunas.
// Versão mais simples que a do oficial (prioridade da entrega): sem o painel de detalhe do crédito escolhido.
// -----------------------------------------------------------------------------

import { useMemo } from 'react';

import { Stack, Text } from '@chakra-ui/react';

import { TaxReformListPanel } from '../shared/TaxReformListPanel';
import { TaxReformScreenFrame } from '../shared/TaxReformScreenFrame';
import { useTaxReformContext } from '../shared/useTaxReformContext';
import { buildCreditsConfig } from './creditsConfig';

export default function TaxReformCredits() {
  const { languageGB } = useTaxReformContext();
  const t = languageGB.taxReform.credits;
  const config = useMemo(() => buildCreditsConfig(t), [t]);

  return (
    <TaxReformScreenFrame title={t.title} subtitle={t.subtitle}>
      <Stack gap={4}>
        <Text fontSize="sm" color="fg.muted" data-testid="credits-not-used-once">
          {t.notUsedOnce}
        </Text>
        <TaxReformListPanel config={config} hideUnusedInHeader testId="tax-reform-credits" />
      </Stack>
    </TaxReformScreenFrame>
  );
}
