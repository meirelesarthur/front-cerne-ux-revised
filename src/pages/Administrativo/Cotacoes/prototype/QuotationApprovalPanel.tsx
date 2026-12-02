// src/pages/Administrativo/Cotacoes/prototype/QuotationApprovalPanel.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 6) — as parametrizações
// ligadas ao detalhe da COTAÇÃO:
//   - `QuotationParametersBlock`: o valor da Cotação, a faixa de cotação (quantas
//     respondidas exige e quantas faltam) e quem vai aprovar (aprovação
//     automática, alçada do tipo de operação + faixa de valor, ou sem alçada),
//     com os links para "Faixas de cotação" e "Alçadas de aprovação";
//   - `QuotationApprovalRound`: com a Cotação "Aguardando aprovação", os
//     aprovadores da alçada, quem já decidiu e "Aprovar como <pessoa>" /
//     "Recusar" (no protótipo, escolhe-se a pessoa; na API, é quem está logado);
//     e o histórico de decisões (quem aprovou ou recusou e quando).
// As Ordens só nascem quando o número necessário de aprovadores aprova.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';
import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { PrototypeJustifyDialog } from '../../Solicitacao/prototype/PrototypeOrderActions';
import { RequestTabHeader } from '../../Solicitacao/RequestTabParts';
import { purchaseOrderEntityQueryKey } from '../../OrdensCompra/prototype/purchaseOrderEntity';
import { canDecideApproval } from '../../OrdensCompra/parametrizacoes/purchaseParameters';
import {
  APPROVAL_TIERS_PATH,
  bandLabel,
  QUOTE_BANDS_PATH,
} from '../../OrdensCompra/parametrizacoes/purchaseParametersService';

import {
  decideQuotationApproval,
  type QuotationApprovalEntry,
  type QuotationEntity,
  quotationEntityQueryKey,
} from './quotationEntity';

const money = (value: number) => formatCurrencyBRL(value);
/** Data e hora locais da decisão (o registro vem em ISO/UTC). */
const dateTime = (iso: string) => format(new Date(iso), 'dd/MM/yyyy HH:mm');

function useTexts() {
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const shared = proto.parameters;
  return { text: proto.quotationEntity, shared, templates: { ...shared, any: shared.anyValue } };
}

/** Faixa de cotação e alçada da Cotação (enquanto ela ainda pode ser finalizada). */
export function QuotationParametersBlock({ quotation }: { quotation: QuotationEntity }) {
  const navigate = useNavigate();
  const { text, templates } = useTexts();
  const parameters = quotation.parameters;
  if (!parameters) return null;

  const { quote, approval, auto } = parameters;
  const quoteText =
    quote.required === 0
      ? text.quoteNoMinimum
      : text.quoteRequired
          .replace('{band}', quote.band ? bandLabel(quote.band, templates, money) : '—')
          .replace('{required}', String(quote.required))
          .replace('{answered}', String(quotation.answered));
  const approvalText = {
    direct: text.approvalSimple,
    auto: text.approvalAuto.replace('{limit}', money(auto.value ?? 0)).replace('{used}', money(auto.used)),
    approval: text.approvalTier
      .replace('{type}', approval.operation_type?.name ?? '—')
      .replace('{band}', approval.band ? bandLabel(approval.band, templates, money) : '—')
      .replace('{required}', String(approval.required))
      .replace('{count}', String(approval.approvers.length))
      .replace('{names}', approval.approvers.map((a) => a.name).join(', ')),
    noRule: text.approvalNoRule.replace('{type}', approval.operation_type?.name ?? '—'),
  }[approval.route];

  return (
    <Box mt={8}>
      <RequestTabHeader title={text.parametersTitle}>
        <Flex gap={2} wrap="wrap">
          <Button title={text.openQuoteBands} variant="outline" size="sm" type="button" onClick={() => navigate(QUOTE_BANDS_PATH)} />
          <Button
            title={text.openApprovalTiers}
            variant="outline"
            size="sm"
            type="button"
            onClick={() => navigate(APPROVAL_TIERS_PATH)}
          />
        </Flex>
      </RequestTabHeader>
      {/* Texto corrido (as frases são longas para o campo só-leitura de altura fixa). */}
      <SimpleGrid columns={{ base: 1, md: 3 }} columnGap={5} rowGap={4}>
        {[
          { label: text.valueLabel, value: money(parameters.value) },
          { label: text.quoteBandLabel, value: quoteText },
          { label: text.approvalLabel, value: approvalText },
        ].map((field) => (
          <Box key={field.label}>
            <Text fontSize="sm" color="fg.muted" mb={1}>
              {field.label}
            </Text>
            <Text fontWeight="medium" color="strongText">
              {field.value}
            </Text>
          </Box>
        ))}
      </SimpleGrid>
      {quote.missing > 0 && (
        <Box mt={4} px={4} py={3} borderRadius="lg" bg="feedBack.warn" color="feedBack.warnMain">
          <Text fontSize="sm" fontWeight="medium">
            {text.quoteMissing
              .replace('{missing}', String(quote.missing))
              .replace('{band}', quote.band ? bandLabel(quote.band, templates, money) : '—')
              .replace('{required}', String(quote.required))}
          </Text>
        </Box>
      )}
      {approval.route === 'noRule' && (
        <Box mt={4} px={4} py={3} borderRadius="lg" bg="feedBack.warn" color="feedBack.warnMain">
          <Text fontSize="sm" fontWeight="medium">
            {approvalText}
          </Text>
        </Box>
      )}
      <Text fontSize="sm" color="fg.muted" mt={2}>
        {text.valueHint}
      </Text>
    </Box>
  );
}

function decisionTag(entry: QuotationApprovalEntry | undefined, text: ReturnType<typeof useTexts>['text']) {
  if (!entry) return <StatusTag size="sm" label={text.decisionPending} color="orange.600" />;
  return entry.decision === 'approved' ? (
    <StatusTag size="sm" label={text.decisionApproved} color="green.700" />
  ) : (
    <StatusTag size="sm" label={text.decisionRejected} color="red.600" />
  );
}

/** Rodada de aprovação ("Aguardando aprovação") e o histórico de decisões. */
export function QuotationApprovalRound({ quotation, onDecided }: { quotation: QuotationEntity; onDecided?: () => void }) {
  const queryClient = useQueryClient();
  const { text, templates } = useTexts();
  const [busy, setBusy] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<{ uuid: string; name: string } | null>(null);
  const round = quotation.approval;
  const log = quotation.approval_log ?? [];
  if (!round && log.length === 0) return null;

  async function refresh(result: QuotationEntity) {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: quotationEntityQueryKey.list }),
      queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list }),
    ]);
    if (result.status === 'finalizada') {
      toaster.success({ title: text.finishedToast.replace('{count}', String(result.orders.length)) });
      onDecided?.();
    } else if (result.status === 'aguardando_aprovacao') {
      toaster.success({ title: text.approvedToast });
    }
    // Recusa: o aviso é o do próprio diálogo de justificativa.
  }

  async function approve(uuid: string) {
    setBusy(uuid);
    try {
      await refresh(await decideQuotationApproval(quotation.uuid, 'approve', uuid));
    } finally {
      setBusy(null);
    }
  }

  const columns: SimpleTableColumn[] = [
    { key: 'approver', header: text.approver },
    { key: 'decision', header: text.decision },
    { key: 'at', header: text.decidedAt },
    { key: 'actions', header: '', align: 'right' },
  ];
  const rows: SimpleTableRow[] = (round?.approvers ?? []).map((person) => {
    const entry = round?.decisions.find((d) => d.user_uuid === person.uuid);
    const open = round ? canDecideApproval(round.approvers.map((a) => a.uuid), round.decisions, person.uuid) : false;
    return {
      key: person.uuid,
      cells: {
        approver: <Text fontWeight="medium">{person.name}</Text>,
        decision: decisionTag(entry, text),
        at: entry ? dateTime(entry.at) : '—',
        actions: open ? (
          <Flex gap={2} justify="flex-end" wrap="wrap">
            <Button
              title={text.approveAs.replace('{name}', person.name)}
              size="sm"
              type="button"
              onClick={() => approve(person.uuid)}
              loading={busy === person.uuid}
              disabled={!!busy}
            />
            <Button
              title={text.rejectAs}
              variant="outline"
              size="sm"
              type="button"
              onClick={() => setRejecting(person)}
              disabled={!!busy}
            />
          </Flex>
        ) : null,
      },
    };
  });

  const logColumns: SimpleTableColumn[] = [
    { key: 'at', header: text.decidedAt },
    { key: 'approver', header: text.approver },
    { key: 'decision', header: text.decision },
    { key: 'note', header: text.decisionNote },
  ];
  const logRows: SimpleTableRow[] = [...log].reverse().map((entry, index) => ({
    key: `${entry.user_uuid}-${entry.at}-${index}`,
    cells: {
      at: dateTime(entry.at),
      approver: entry.user.name,
      decision: decisionTag(entry, text),
      note: <Text color="fg.muted">{entry.note || '—'}</Text>,
    },
  }));

  return (
    <Box mt={8}>
      {round && (
        <>
          <RequestTabHeader title={text.approvalTitle} />
          <Text fontSize="sm" color="fg.muted" mt={-2} mb={4}>
            {text.approvalWaiting
              .replace('{approved}', String(round.approved))
              .replace('{required}', String(round.required))
              .replace('{type}', round.operation_type?.name ?? '—')
              .replace('{band}', bandLabel(round.band, templates, money))
              .replace('{value}', money(round.value))}
          </Text>
          <SimpleTable columns={columns} rows={rows} ariaLabel={text.approvalTitle} />
        </>
      )}
      {log.length > 0 && (
        <Box mt={round ? 6 : 0}>
          <RequestTabHeader title={text.approvalLogTitle} />
          <SimpleTable columns={logColumns} rows={logRows} ariaLabel={text.approvalLogTitle} />
        </Box>
      )}
      <PrototypeJustifyDialog
        isOpen={!!rejecting}
        onClose={() => setRejecting(null)}
        title={text.rejectTitle.replace('{name}', rejecting?.name ?? '')}
        description={text.rejectDescription}
        onConfirm={async (note) => {
          if (!rejecting) return;
          await refresh(await decideQuotationApproval(quotation.uuid, 'reject', rejecting.uuid, note));
        }}
      />
    </Box>
  );
}
