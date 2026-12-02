// src/pages/Administrativo/Solicitacao/prototype/ConvertedQuotationCard.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 4) — na Solicitação que
// virou cotação ("Aceitar e cotar"): o resumo com a situação da Cotação e o
// link para ela. Aparece na aba Cotações (no lugar da lista; o mapa e o envio
// ficam na tela da Cotação) e na aba Vínculos (a Solicitação mostra a Cotação;
// as Ordens aparecem na Cotação, não aqui).
// -----------------------------------------------------------------------------

import { Box, Flex, Text } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { StatusTag } from '@/components/ui/StatusTag';

import { useLanguage } from '@/hooks/useLanguage';

import { quotationEntityPath } from '../../Cotacoes/prototype/quotationEntity';
import { quotationStatusColor } from '../../Cotacoes/prototype/quotationEntityRules';
import { RequestTabEmpty, RequestTabHeader } from '../RequestTabParts';

import type { PurchaseOrderPrototypeFields } from './prototypeFields';

type ConvertedQuotation = NonNullable<PurchaseOrderPrototypeFields['converted_quotation']>;

export function ConvertedQuotationCard({
  quotation,
  title,
}: {
  quotation: ConvertedQuotation | null | undefined;
  /** Título da seção (aba Vínculos); sem ele, o card abre a aba Cotações. */
  title?: string;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.quotationEntity;
  const navigate = useNavigate();

  if (!quotation) {
    return title ? (
      <Box mt={6}>
        <RequestTabHeader title={title} />
        <RequestTabEmpty>{text.noQuotation}</RequestTabEmpty>
      </Box>
    ) : null;
  }

  return (
    <Box mt={title ? 6 : 0} pt={title ? 0 : 4}>
      {title && <RequestTabHeader title={title} />}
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
          <Flex gap={3} align="center" wrap="wrap" mb={1}>
            <Text fontWeight="semibold" color="strongText">
              {text.convertedTitle}
            </Text>
            <Text fontFamily="mono" fontSize="sm" color="strongText">
              {quotation.code}
            </Text>
            <StatusTag size="sm" label={text.statuses[quotation.status]} color={quotationStatusColor(quotation.status)} />
          </Flex>
          <Text fontSize="sm" color="fg.muted">
            {text.convertedText.replace('{code}', quotation.code)}
          </Text>
        </Box>
        <Button
          title={text.openQuotation.replace('{code}', quotation.code)}
          variant="outline"
          type="button"
          onClick={() => navigate(quotationEntityPath(quotation.uuid))}
        />
      </Flex>
    </Box>
  );
}
