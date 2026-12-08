// src/pages/CadastrosBase/Emissores/prototype/implantacao/FiscalSetupHomeCard.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (07/12/2026; não portar enquanto a API não existir) — cartão "Configuração fiscal incompleta" do
// Início (ESP-14, regra 11; decisão do dono de 07/12/2026, que fecha a PF9-5). É a porta de volta para quem
// abandonou a implantação: aparece só para quem consulta emissores (`issue_view`) e enquanto falta item que se aplica
// no checklist da configuração fiscal; some sozinho quando o checklist fecha ou quando o contratante respondeu que
// não emite nota. Componente autocontido (a Home só o acrescenta, atrás de `FISCAL_PROTOTYPE`).
//
// Regra pura: `setupHomeCard` (`utils/fiscalSetupChecklist.ts`), a mesma conta do checklist. Peça do kit:
// `BlockNotice` (motivo, o que falta e o caminho).
// -----------------------------------------------------------------------------

import { Box } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { BlockNotice } from '@/components/ui/BlockNotice';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { setupHomeCard } from '@/utils/fiscalSetupChecklist';

import { FISCAL_CHECKLIST_ROUTE, fiscalSetupQueryKey, getFiscalChecklist } from '@/pages/Fiscal/prototype/fiscalSetupService';
import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';

export function FiscalSetupHomeCard() {
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const text = languageGB.fiscalSetup.homeCard;
  const allowed = can('issue_view');

  const query = useQuery({
    queryKey: [fiscalSetupQueryKey.checklist],
    queryFn: getFiscalChecklist,
    enabled: allowed,
    refetchOnWindowFocus: false,
  });

  const card = query.data ? setupHomeCard(query.data.result) : null;
  if (!allowed || !card?.show) return null;

  return (
    <Box mb={6} data-testid="fiscal-setup-home-card">
      <BlockNotice
        reason={text.title}
        nextStep={countLabel(card.missing, text.missingOne, text.missingMany)}
        action={{ label: text.action, to: FISCAL_CHECKLIST_ROUTE }}
        mt={0}
      />
    </Box>
  );
}

export default FiscalSetupHomeCard;
