// src/pages/BaseRegistrations/TaxReform/recipients/index.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma › Classificação do destinatário (OBFI5120; porte do front oficial, ajustes fiscais 18-21/12/2026).
// Rota /cadastros-base/tabelas-da-reforma/classificacao-destinatario (`tax-reform_view`; `tax-reform_edit` libera
// gravar), item `cad-ref-des`. Colunas e campos na ordem do documento (decisão do dono 19/12, "A"): Id, Descrição,
// Contribuinte?, Produtor?, Simples Nacional?, Cooperativa?, Decl. créd. presum.? (`RECIPIENT_FLAGS`). A combinação das
// cinco marcas não repete (nem contra inativa): a recusa cai no campo do primeiro marcador ligado, com a frase "Já existe
// uma classificação com essa combinação de marcas (mesmo inativa). Edite a existente.". As classificações 1, 3 e 6 do
// PADRÃO não têm a ação de inativar (a recusa do servidor continua valendo).
// -----------------------------------------------------------------------------

import { useMemo } from 'react';

import { Text } from '@chakra-ui/react';

import { TaxReformListPanel } from '../shared/TaxReformListPanel';
import { TaxReformScreenFrame } from '../shared/TaxReformScreenFrame';
import { useTaxReformContext } from '../shared/useTaxReformContext';
import { buildRecipientsConfig, hideRecipientStatusToggle } from './recipientsConfig';

export default function TaxReformRecipients() {
  const { languageGB } = useTaxReformContext();
  const t = languageGB.taxReform.recipients;
  const config = useMemo(() => buildRecipientsConfig(t), [t]);

  return (
    <TaxReformScreenFrame title={t.title} subtitle={t.subtitle}>
      <TaxReformListPanel config={config} isProtectedRow={hideRecipientStatusToggle} testId="tax-reform-recipients" />
      <Text fontSize="sm" color="fg.muted" data-testid="tax-reform-recipients-protected-note">
        {t.protectedNote}
      </Text>
    </TaxReformScreenFrame>
  );
}
