// src/pages/Administrativo/Solicitacao/prototype/PurchaseOrderProcessBar.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (só com `PURCHASE_ORDER_PROTOTYPE`) — faixa do topo com as ETAPAS
// do processo de compra (`StepTrack`, regra em `purchaseOrderSteps.ts`; as que
// o perfil de fluxo pula não aparecem) e, à direita, dados curtos.
//   - `ProcessStepsBar`: a faixa genérica, usada pela Solicitação, pela
//     Cotação e pela Ordem (Onda 4, 01/12/2026: "etapas por perfil mostradas
//     nas três telas").
//   - `PurchaseOrderProcessBar`: a da Solicitação — Comprador e a ETAPA atual do
//     pedido (link para a tela dela). 26/11: Fornecedor e Previsão saíram (são da
//     Ordem); Onda 4: "Ordens de compra geradas" saiu (as Ordens são da Cotação).
//     Decisão do dono (02/12/2026, objeto único): ~~a Cotação COT-xxxx em que ela
//     virou~~ — o pedido muda de etapa; a faixa mostra onde ele está agora.
// `flow_profile` e `buyer` ainda não existem na API: vêm dos dados de
// demonstração (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`).
// -----------------------------------------------------------------------------

import type { ReactNode } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';
import { Link } from 'react-router-dom';

import { StepTrack, type StepTrackItem } from '@/components/ui/StepTrack';

import { useLanguage } from '@/hooks/useLanguage';

import type { RequestPurchaseData } from '@/@types/v2/RequestPurchases';

import { orderSteps, type PurchaseOrderStep, purchaseOrderSteps, quotationSteps } from './purchaseOrderSteps';
import type { PurchaseOrderPrototypeFields } from './prototypeFields';
import { StageLink } from './StageNotice';

function PartyLabel({ children }: { children: string }) {
  return (
    <Text fontSize="xs" color="fg.muted" fontWeight="medium" textTransform="uppercase" letterSpacing="0.05em">
      {children}
    </Text>
  );
}

/** Um dado curto à direita da faixa (rótulo em cima, valor embaixo). */
export function ProcessParty({ label, value, empty }: { label: string; value?: ReactNode; empty: string }) {
  return (
    <Box minW={0}>
      <PartyLabel>{label}</PartyLabel>
      <Text
        as="div"
        fontSize="base"
        fontWeight={value ? 'semibold' : 'medium'}
        color={value ? 'strongText' : 'fg.muted'}
        lineClamp="1"
        title={typeof value === 'string' ? value : undefined}
      >
        {value || empty}
      </Text>
    </Box>
  );
}

/** Faixa de etapas do processo de compra; `parties` ficam à direita (opcional). */
export function ProcessStepsBar({
  steps,
  ariaLabel,
  parties,
}: {
  steps: PurchaseOrderStep[];
  ariaLabel: string;
  parties?: ReactNode;
}) {
  const { languageGB } = useLanguage();
  const labels = languageGB.requestPurchases.requestPurchase.form.statusBar.steps;
  // Etapa que o perfil não tem NÃO aparece (decisão do dono, 25/11): nada de
  // etapa riscada; a numeração conta só as que existem.
  const items: StepTrackItem[] = steps
    .filter((step) => step.state !== 'skipped')
    .map((step) => ({ key: step.key, label: labels[step.key], state: step.state }));

  return (
    <Flex
      gap={6}
      align="center"
      wrap={{ base: 'wrap', lg: 'nowrap' }}
      mb={6}
      px={5}
      py={4}
      borderWidth="1px"
      borderColor="semanticNeutral.200"
      borderRadius="xl"
      bg="cardBG"
    >
      <Box flex="1" minW="420px">
        <StepTrack items={items} ariaLabel={ariaLabel} />
      </Box>
      {parties && (
        <Flex
          gap={6}
          flexShrink={0}
          pl={{ base: 0, lg: 6 }}
          borderLeftWidth={{ base: 0, lg: '1px' }}
          borderColor="semanticNeutral.200"
          w={{ base: 'full', lg: 'auto' }}
          maxW={{ lg: '560px' }}
        >
          {parties}
        </Flex>
      )}
    </Flex>
  );
}

/** Link de código (mesma aparência dos códigos das listas); não dispara o clique da linha. */
export function CodeLink({ to, children }: { to: string; children: string }) {
  return (
    <Link to={to} onClick={(event) => event.stopPropagation()}>
      <Text as="span" fontFamily="mono" color="primaryMain" textDecoration="underline">
        {children}
      </Text>
    </Link>
  );
}

interface PurchaseOrderProcessBarProps {
  data: RequestPurchaseData & PurchaseOrderPrototypeFields;
  /** Sem uso desde 26/11 (a previsão é da Ordem); mantido para não mudar quem chama. */
  canChangeForecast?: boolean;
}

export function PurchaseOrderProcessBar({ data }: PurchaseOrderProcessBarProps) {
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const text = languageGB.requestPurchases.requestPurchase.form.statusBar;
  const profile = data.flow_profile ?? 'padrao';
  const stage = data.stage ?? 'solicitacao';
  const quotation = data.quotation_stage ?? null;

  // 02/12/2026 (objeto único): a faixa mostra onde o pedido está — na Ordem, as etapas da Ordem; na
  // Cotação, as da Cotação; na Solicitação, pela situação dela.
  const steps =
    stage === 'ordem'
      ? orderSteps(data.status, profile)
      : stage === 'cotacao' && quotation
        ? quotationSteps(quotation.status, profile, { scienceSkipped: quotation.science_skipped })
        : purchaseOrderSteps(data.status, profile, data.cancelled_at_step);

  return (
    <ProcessStepsBar
      steps={steps}
      ariaLabel={text.stepsAriaLabel}
      parties={
        <>
          <ProcessParty label={text.buyer} value={data.buyer?.name} empty={text.notDefined} />
          <ProcessParty label={proto.stage.column} value={<StageLink stage={stage} uuid={data.uuid} />} empty="—" />
        </>
      }
    />
  );
}
