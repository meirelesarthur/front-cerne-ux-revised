// src/pages/Administrativo/EntradaEstoque/EntradaEstoqueNova.tsx
// -----------------------------------------------------------------------------
// Escolha do tipo da entrada de estoque (D-13, ESP-21 alt. A, entrega 2 da leva
// fiscal 1, esteira 116, FB-02). Rota `/administrativo/entrada-estoque/novo`
// (declarada pelo Lote A; permissão `anyOf` das 3 `_create`).
//
// Referência UX: UX-GAP — não existe em GB.Cerne.UX@51e08781; composição pelo
// Briefing v1.11 (ESP-21 alt. A, T-13) com o kit `HubPage` + `ModuleLinkCard`.
//
// Um cartão por tipo que a pessoa PODE criar, com a frase de "quando usar".
// Escolher navega para o caminho de criar do tipo (que NÃO muda): "Com nota"
// abre a conferência (`EntryInvoicePage`) quando a chave está ligada, ou a nota
// de entrada de hoje — quem decide é a própria rota de criar.
// A devolução ao fornecedor NÃO é um tipo: aparece só como frase de orientação.
// -----------------------------------------------------------------------------

import { useMemo } from 'react';

import { Box, Grid } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';

import { BlockNotice } from '@/components/ui/BlockNotice';
import { HubPage } from '@/components/ui/HubPage';
import type { IconName } from '@/components/ui/Icon';
import { ModuleLinkCard } from '@/components/ui/ModuleLinkCard';
import { PageHeader } from '@/components/ui/PageHeader';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import type { StockEntryType } from '@/@types/v2/StockEntries';

import { creatableTypes } from './stockEntryTypes';


const CARD_COLUMNS = {
  base: '1fr',
  md: 'repeat(3, minmax(0, 1fr))',
};

const TYPE_ICONS: Record<StockEntryType, IconName> = {
  with_invoice: 'document-check',
  without_invoice: 'package',
  internal_return: 'undo',
};

export default function EntradaEstoqueNova() {
  const navigate = useNavigate();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const text = languageGB.inputEntries.stockEntry;

  const types = useMemo(() => creatableTypes(can), [can]);

  return (
    <HubPage>
      <Box>
        <PageHeader title={text.newTitle} />

        {types.length === 0 ? (
          <BlockNotice tone="warn" mt={6} reason={text.noneCreatable} />
        ) : (
          <>
            <Box as="nav" aria-label={text.question} mt={{ base: '24px', md: '32px' }}>
              <Box as="h2" mb="12px" fontSize="lg" fontWeight="semibold" color="fg.default">
                {text.question}
              </Box>
              <Grid gap="16px" templateColumns={CARD_COLUMNS}>
                {types.map((def) => (
                  <ModuleLinkCard
                    key={def.type}
                    icon={TYPE_ICONS[def.type]}
                    title={text.types[def.type].label}
                    description={text.types[def.type].when}
                    onClick={() => navigate(def.createPath)}
                  />
                ))}
              </Grid>
            </Box>

            {/* Devolução ao fornecedor NÃO é entrada de estoque (ESP-21 a2): só orienta. */}
            <BlockNotice tone="info" mt={6} reason={text.supplierReturnHint} />
          </>
        )}
      </Box>
    </HubPage>
  );
}
