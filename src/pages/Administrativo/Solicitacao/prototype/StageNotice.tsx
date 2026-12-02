// src/pages/Administrativo/Solicitacao/prototype/StageNotice.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (decisão do dono de 02/12/2026) — Solicitação, Cotação e Ordem de
// compra são ETAPAS DE UM MESMO OBJETO (mesmo uuid e mesmo código). Abrir pelo
// endereço a tela de uma etapa que o objeto já passou mostra este aviso — "Este
// pedido agora está em <etapa>" — com o link para a tela da etapa atual, e o que
// aconteceu na etapa anterior continua visível para leitura (é o destino dos
// links de "Origem": cada tela mostra só o passo anterior).
//   - `StageNotice`: o aviso (topo da tela e aba Cotações da Solicitação);
//   - `StageLink`: o nome da etapa como link (coluna "Etapa" de "Criadas por mim").
// Substitui o `ConvertedQuotationCard` (Onda 4: "Convertida em cotação", COT-xxxx).
// Regras em `OrdensCompra/prototype/purchaseStage.ts` (com teste).
// -----------------------------------------------------------------------------

import { Box, Flex, Text } from '@chakra-ui/react';
import { Link, useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';

import { useLanguage } from '@/hooks/useLanguage';

import { type PurchaseStage, stagePath } from '../../OrdensCompra/prototype/purchaseStage';

/** Nome da etapa no idioma da pessoa. */
export function useStageName() {
  const { languageGB } = useLanguage();
  const names = languageGB.requestPurchases.requestPurchase.form.prototype.stage.names;
  return (stage: PurchaseStage) => names[stage];
}

interface StageNoticeProps {
  /** Etapa em que o objeto está agora. */
  stage: PurchaseStage;
  uuid: string;
  code: string;
  /** Tela onde o aviso aparece (sem margem de cima quando é a 1ª coisa da aba). */
  inTab?: boolean;
}

/** "Este pedido agora está em <etapa>", com o botão para a tela da etapa atual. */
export function StageNotice({ stage, uuid, code, inTab }: StageNoticeProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.stage;
  const stageName = useStageName()(stage);
  const navigate = useNavigate();

  return (
    <Box pt={inTab ? 4 : 0} mb={inTab ? 0 : 6}>
      <Flex
        gap={4}
        align={{ base: 'flex-start', md: 'center' }}
        direction={{ base: 'column', md: 'row' }}
        px={5}
        py={4}
        borderWidth="1px"
        borderColor="semanticNeutral.200"
        borderRadius="xl"
        bg="cardBG"
      >
        <Box flex="1" minW={0}>
          <Text fontWeight="semibold" color="strongText" mb={1}>
            {text.nowIn.replace('{stage}', stageName)}
          </Text>
          <Text fontSize="sm" color="fg.muted">
            {text.nowInHint.replace('{code}', code).replace('{stage}', stageName)}
          </Text>
        </Box>
        <Button
          title={text.open.replace('{stage}', stageName)}
          variant="outline"
          type="button"
          onClick={() => navigate(stagePath(stage, uuid))}
        />
      </Flex>
    </Box>
  );
}

/** O nome da etapa como link para a tela dela (não dispara o clique da linha). */
export function StageLink({ stage, uuid }: { stage: PurchaseStage; uuid: string }) {
  const stageName = useStageName()(stage);
  return (
    <Link to={stagePath(stage, uuid)} onClick={(event) => event.stopPropagation()}>
      <Text as="span" color="primaryMain" textDecoration="underline" whiteSpace="nowrap">
        {stageName}
      </Text>
    </Link>
  );
}
