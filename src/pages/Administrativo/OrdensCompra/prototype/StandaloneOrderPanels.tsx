// src/pages/Administrativo/OrdensCompra/prototype/StandaloneOrderPanels.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO — blocos de leitura da Nova ordem avulsa:
//   - `StandaloneOrderPath` (decisão do dono de 02/12/2026): "Caminho da ordem",
//     se ela nasce ativa, vai para a alçada ou não pode ser criada. 29/12/2026
//     (front oficial): sem o caminho, diz o que falta preencher; valor acima da
//     maior alçada também impede criar (`isBlockedRoute`);
//   - `StandaloneSplitNotice` (29/12/2026, front oficial): produto + serviço viram
//     duas ordens; mostra os itens e o total de cada uma e como a divisão funciona.
// -----------------------------------------------------------------------------

import { Box, SimpleGrid, Text } from '@chakra-ui/react';

import { BlockNotice } from '@/components/ui/BlockNotice';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { fillTemplate } from '@/pages/CadastrosBase/OperacoesFiscais/productFilterText';

import { RequestTabHeader } from '../../Solicitacao/RequestTabParts';
import { isBlockedRoute } from '../parametrizacoes/purchaseParameters';
import { bandLabel } from '../parametrizacoes/purchaseParametersService';

import type { StandaloneApprovalPreview, StandaloneOrderPart } from './purchaseOrderEntity';

function usePrototypeTexts() {
  const { languageGB } = useLanguage();
  return languageGB.requestPurchases.requestPurchase.form.prototype;
}

export function StandaloneOrderPath({
  preview,
  farmName,
  waiting,
}: {
  preview: StandaloneApprovalPreview | undefined;
  farmName: string;
  /** O que falta para calcular o caminho. */
  waiting: string;
}) {
  const proto = usePrototypeTexts();
  const text = proto.purchaseOrder;
  const bandTemplates = { ...proto.parameters, any: proto.parameters.anyValue };
  return (
    <Box mt={8}>
      {/* 02/12 (alta fidelidade): "a avulsa não passa pela ciência" (perfil Completo) no hint do título. */}
      <RequestTabHeader
        title={proto.orderFlow.standalone.sections.path}
        hint={preview?.route === 'approval' && preview.profile === 'completo' ? text.pathNoScience : undefined}
      />
      {preview ? (
        <BlockNotice tone={isBlockedRoute(preview.route) ? 'warn' : 'ok'}>
          <Text fontSize="sm" mb={1}>
            {text.pathValue.replace('{value}', formatCurrencyBRL(preview.value))}
          </Text>
          <Text fontSize="sm" fontWeight="medium">
            {text.pathRoutes[preview.route]
              .replace('{limit}', formatCurrencyBRL(preview.auto.value ?? 0))
              .replace('{used}', formatCurrencyBRL(preview.auto.used))
              .replace('{type}', preview.operation_type?.name ?? '—')
              .replace('{band}', preview.band ? bandLabel(preview.band, bandTemplates, formatCurrencyBRL) : '—')
              .replace('{required}', String(preview.required))
              .replace('{names}', preview.approvers.map((person) => person.name).join(', ') || '—')
              .replace('{farm}', farmName)}
          </Text>
        </BlockNotice>
      ) : (
        <Text fontSize="sm" color="fg.muted" role="status">
          {waiting}
        </Text>
      )}
    </Box>
  );
}

export function StandaloneSplitNotice({ orders, itemNames }: { orders: StandaloneOrderPart[]; itemNames: string[] }) {
  const text = usePrototypeTexts().orderFlow.serviceInPurchase.split;
  if (orders.length < 2) return null;
  return (
    <Box data-testid="standalone-split">
      <BlockNotice tone="info" mt={6} title={text.title} reason={text.description}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} my={3}>
          {orders.map((order) => (
            <Box key={order.group} bg="cardBG" borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="lg" p={4}>
              <Text fontWeight="semibold">{text[order.group]}</Text>
              <Text fontSize="sm" color="fg.muted">
                {fillTemplate(text.items, { count: String(order.item_indexes.length) })}
              </Text>
              {order.item_indexes.map((index) => (
                <Text key={index} fontSize="sm">
                  {itemNames[index]}
                </Text>
              ))}
              <Text mt={2} fontWeight="medium">
                {fillTemplate(text.total, { value: formatCurrencyBRL(order.payable) })}
              </Text>
            </Box>
          ))}
        </SimpleGrid>
        <Text fontSize="sm" fontWeight="semibold">
          {text.rulesTitle}
        </Text>
        <Box as="ul" pl={5} listStyleType="disc">
          {[text.rules.freight, text.rules.expenses, text.rules.installments, text.rules.approval].map((rule) => (
            <Text as="li" key={rule} fontSize="sm">
              {rule}
            </Text>
          ))}
        </Box>
      </BlockNotice>
    </Box>
  );
}
