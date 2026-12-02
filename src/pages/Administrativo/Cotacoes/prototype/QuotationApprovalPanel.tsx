// src/pages/Administrativo/Cotacoes/prototype/QuotationApprovalPanel.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 6) — as parametrizações
// ligadas ao detalhe da COTAÇÃO:
//   - `QuotationParametersBlock`: o valor da Cotação, a faixa de cotação (quantas
//     respondidas exige e quantas faltam), quem vai aprovar (aprovação
//     automática, alçada do tipo de operação + faixa de valor, ou sem alçada) e,
//     desde a fusão com Autorizadores (02/12/2026), a ciência do encarregado e
//     os aprovadores que ficam de fora por não controlarem a fazenda;
//   - `QuotationScienceStage` (02/12/2026): com a Cotação "Aguardando ciência"
//     (perfil Completo), os encarregados do solicitante e "Dar ciência como
//     <pessoa>" / "Devolver" (com motivo, volta para "Em análise"). A ciência
//     não aprova (decisão do dono de 02/12/2026);
//   - `QuotationApprovalRound`: com a Cotação "Aguardando aprovação", os
//     aprovadores da alçada e a VEZ de cada um (regras vigentes de 02/12/2026,
//     `approvalTurn`): a 1ª aprovação é de um aprovador liberado da faixa (o
//     encarregado de outro aprovador da faixa espera: "Aguardando <nome>"); na
//     dupla aprovação, a 2ª é do encarregado de quem aprovou primeiro, mesmo fora
//     da faixa (se ele não controla a fazenda, aviso sem bloquear). "Aprovar como
//     <pessoa>" / "Recusar" só para quem está na vez; e o histórico (ciência,
//     devolução, aprovação e recusa, com quando e o parecer).
// No protótipo escolhe-se a pessoa; na API, é quem está logado. As Ordens só
// nascem quando o número necessário de aprovadores aprova.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
import { approverValidAt } from '../../OrdensCompra/parametrizacoes/approvers';
import {
  approvalStages,
  approvalTurn,
  approvalWaitingFor,
} from '../../OrdensCompra/parametrizacoes/purchaseParameters';
import {
  APPROVAL_TIERS_PATH,
  bandLabel,
  fetchApprovers,
  purchaseParametersQueryKey,
  QUOTE_BANDS_PATH,
} from '../../OrdensCompra/parametrizacoes/purchaseParametersService';

import {
  decideQuotationApproval,
  decideQuotationScience,
  type QuotationApprovalEntry,
  type QuotationEntity,
  quotationEntityQueryKey,
} from './quotationEntity';

const money = (value: number) => formatCurrencyBRL(value);
/** Data e hora locais da decisão (o registro vem em ISO/UTC). */
const dateTime = (iso: string) => format(new Date(iso), 'dd/MM/yyyy HH:mm');
const names = (people: { name: string }[]) => people.map((p) => p.name).join(', ');

function useTexts() {
  const { languageGB } = useLanguage();
  const form = languageGB.requestPurchases.requestPurchase.form;
  const shared = form.prototype.parameters;
  return {
    text: form.prototype.quotationEntity,
    profiles: form.statusBar.profiles,
    shared,
    templates: { ...shared, any: shared.anyValue },
  };
}

/** Recarrega a lista das Cotações e das Ordens depois de uma decisão. */
function useRefresh() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: quotationEntityQueryKey.list }),
      queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list }),
    ]);
}

/** Aviso em destaque (token de alerta do tema). */
function Warn({ children }: { children: string }) {
  return (
    <Box mt={4} px={4} py={3} borderRadius="lg" bg="feedBack.warn" color="feedBack.warnMain">
      <Text fontSize="sm" fontWeight="medium">
        {children}
      </Text>
    </Box>
  );
}

/** Faixa de cotação, alçada e ciência da Cotação (enquanto ela ainda pode ser finalizada). */
export function QuotationParametersBlock({ quotation }: { quotation: QuotationEntity }) {
  const navigate = useNavigate();
  const { text, templates, profiles } = useTexts();
  const parameters = quotation.parameters;
  if (!parameters) return null;

  const { quote, approval, auto, science } = parameters;
  const band = approval.band ? bandLabel(approval.band, templates, money) : '—';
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
      .replace('{band}', band)
      .replace('{required}', String(approval.required))
      .replace('{count}', String(approval.approvers.length))
      .replace('{names}', names(approval.approvers)),
    noRule: text.approvalNoRule.replace('{type}', approval.operation_type?.name ?? '—'),
    noApprover: text.approvalNoApprover
      .replace('{farm}', quotation.farm.description)
      .replace('{type}', approval.operation_type?.name ?? '—')
      .replace('{band}', band)
      .replace('{required}', String(approval.required))
      .replace('{count}', String(approval.approvers.length)),
  }[approval.route];
  // 02/12: a ciência do encarregado do solicitante (perfil Completo).
  const requester = science?.requester?.name ?? '—';
  const scienceText =
    quotation.flow_profile !== 'completo'
      ? text.scienceNotInProfile.replace('{profile}', profiles[quotation.flow_profile])
      : science?.supervisors.length
        ? text.scienceNeeded.replace('{names}', names(science.supervisors)).replace('{requester}', requester)
        : text.scienceNoSupervisor.replace('{requester}', requester);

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
      <SimpleGrid columns={{ base: 1, md: 2 }} columnGap={5} rowGap={4}>
        {[
          { label: text.valueLabel, value: money(parameters.value) },
          { label: text.quoteBandLabel, value: quoteText },
          { label: text.scienceLabel, value: scienceText },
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
      {(approval.excluded ?? []).length > 0 && (
        <Text fontSize="sm" color="fg.muted" mt={3}>
          {text.approvalExcluded.replace('{names}', names(approval.excluded))}
        </Text>
      )}
      {quote.missing > 0 && (
        <Warn>
          {text.quoteMissing
            .replace('{missing}', String(quote.missing))
            .replace('{band}', quote.band ? bandLabel(quote.band, templates, money) : '—')
            .replace('{required}', String(quote.required))}
        </Warn>
      )}
      {(approval.route === 'noRule' || approval.route === 'noApprover') && <Warn>{approvalText}</Warn>}
      <Text fontSize="sm" color="fg.muted" mt={2}>
        {text.valueHint}
      </Text>
    </Box>
  );
}

function decisionTag(entry: QuotationApprovalEntry | undefined, text: ReturnType<typeof useTexts>['text']) {
  if (!entry) return <StatusTag size="sm" label={text.decisionPending} color="orange.600" />;
  const tag = {
    approved: { label: text.decisionApproved, color: 'green.700' },
    rejected: { label: text.decisionRejected, color: 'red.600' },
    acknowledged: { label: text.decisionAcknowledged, color: 'teal.600' },
    returned: { label: text.decisionReturned, color: 'orange.600' },
  }[entry.decision];
  return <StatusTag size="sm" label={tag.label} color={tag.color} />;
}

/**
 * 02/12/2026 (fusão com Autorizadores): "Aguardando ciência" — os encarregados do solicitante dão ciência
 * (segue para a aprovação) ou devolvem com motivo (volta para "Em análise"). Basta um encarregado.
 */
export function QuotationScienceStage({ quotation }: { quotation: QuotationEntity }) {
  const { text, templates } = useTexts();
  const refreshLists = useRefresh();
  const [busy, setBusy] = useState<string | null>(null);
  const [returning, setReturning] = useState<{ uuid: string; name: string } | null>(null);
  const science = quotation.science;
  const round = quotation.approval;
  if (quotation.status !== 'aguardando_ciencia' || !science) return null;

  async function acknowledge(uuid: string) {
    setBusy(uuid);
    try {
      await decideQuotationScience(quotation.uuid, 'acknowledge', uuid);
      await refreshLists();
      toaster.success({ title: text.acknowledgedToast });
    } finally {
      setBusy(null);
    }
  }

  const columns: SimpleTableColumn[] = [
    { key: 'supervisor', header: text.supervisor },
    { key: 'actions', header: '', align: 'right' },
  ];
  const rows: SimpleTableRow[] = science.supervisors.map((person) => ({
    key: person.uuid,
    cells: {
      supervisor: <Text fontWeight="medium">{person.name}</Text>,
      actions: (
        <Flex gap={2} justify="flex-end" wrap="wrap">
          <Button
            title={text.acknowledgeAs.replace('{name}', person.name)}
            size="sm"
            type="button"
            onClick={() => acknowledge(person.uuid)}
            loading={busy === person.uuid}
            disabled={!!busy}
          />
          <Button
            title={text.returnAs}
            variant="outline"
            size="sm"
            type="button"
            onClick={() => setReturning(person)}
            disabled={!!busy}
          />
        </Flex>
      ),
    },
  }));

  return (
    <Box mt={8}>
      <RequestTabHeader title={text.scienceTitle} />
      <Text fontSize="sm" color="fg.muted" mt={-2} mb={1}>
        {text.scienceWaiting
          .replace('{requester}', science.requester.name)
          .replace('{type}', round?.operation_type?.name ?? '—')
          .replace('{band}', round ? bandLabel(round.band, templates, money) : '—')
          .replace('{required}', String(round?.required ?? 0))
          .replace('{value}', money(round?.value ?? 0))}
      </Text>
      <Text fontSize="sm" color="fg.muted" mb={4}>
        {text.scienceNotApproval}
      </Text>
      <SimpleTable columns={columns} rows={rows} ariaLabel={text.scienceTitle} />
      <PrototypeJustifyDialog
        isOpen={!!returning}
        onClose={() => setReturning(null)}
        title={text.returnTitle.replace('{name}', returning?.name ?? '')}
        description={text.returnDescription}
        onConfirm={async (note) => {
          if (!returning) return;
          await decideQuotationScience(quotation.uuid, 'return', returning.uuid, note);
          await refreshLists();
        }}
      />
    </Box>
  );
}

/**
 * Rodada de aprovação ("Aguardando aprovação"), com a vez de cada um (1ª pela faixa; na dupla aprovação,
 * a 2ª do encarregado de quem aprovou), e o histórico de decisões.
 */
export function QuotationApprovalRound({ quotation, onDecided }: { quotation: QuotationEntity; onDecided?: () => void }) {
  const { text, templates } = useTexts();
  const refreshLists = useRefresh();
  const [busy, setBusy] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<{ uuid: string; name: string } | null>(null);
  // Na "Aguardando ciência" a rodada já existe, mas só aparece depois da ciência.
  const round = quotation.status === 'aguardando_aprovacao' ? quotation.approval : null;
  // Cadastro de Aprovadores: hierarquia ("É encarregado de"), ativos e fazendas.
  const { data: registry = [] } = useQuery({
    queryKey: purchaseParametersQueryKey.approvers,
    queryFn: fetchApprovers,
    enabled: !!round,
  });
  const log = quotation.approval_log ?? [];
  if (!round && log.length === 0) return null;

  async function refresh(result: QuotationEntity) {
    await refreshLists();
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

  // 02/12 (regras vigentes): a 1ª aprovação é de um aprovador liberado da faixa (o encarregado de outro
  // aprovador da faixa espera por ele); na dupla aprovação, a 2ª é do encarregado de quem aprovou.
  const approverUuids = (round?.approvers ?? []).map((a) => a.uuid);
  const decisions = round?.decisions ?? [];
  const roundRules = { approver_uuids: approverUuids, required: round?.required ?? 1, decisions };
  const turn = approvalTurn(roundRules, registry);
  const nameOf = (uuid: string) =>
    registry.find((a) => a.user_uuid === uuid)?.name ?? round?.approvers.find((a) => a.uuid === uuid)?.name ?? uuid;
  // Linhas: os aprovadores da faixa, quem já decidiu e, na dupla aprovação, o(s) encarregado(s) da vez.
  const people = [
    ...new Set([...approverUuids, ...decisions.map((d) => d.user_uuid), ...(turn.kind === 'supervisor' ? turn.approvers : [])]),
  ];
  const stages = approvalStages(approverUuids, registry);
  const approvedCount = decisions.filter((d) => d.decision === 'approved').length;
  // Encarregado da vez que não controla a fazenda da Cotação: avisa e não bloqueia (premissa de 02/12).
  const outsideFarm =
    turn.kind === 'supervisor'
      ? turn.approvers.filter((uuid) => !approverValidAt(registry.find((a) => a.user_uuid === uuid), quotation.farm.uuid))
      : [];

  const columns: SimpleTableColumn[] = [
    { key: 'approver', header: text.approver },
    { key: 'decision', header: text.decision },
    { key: 'at', header: text.decidedAt },
    { key: 'actions', header: '', align: 'right' },
  ];
  const rows: SimpleTableRow[] = people.map((uuid) => {
    const person = { uuid, name: nameOf(uuid) };
    const entry = decisions.find((d) => d.user_uuid === uuid);
    const open = turn.kind !== 'done' && turn.approvers.includes(uuid);
    const waiting =
      !entry && turn.kind === 'tier' && approverUuids.includes(uuid)
        ? approvalWaitingFor(approverUuids, registry, decisions, uuid)
        : [];
    const bossOf = turn.kind === 'supervisor' && turn.approvers.includes(uuid) && !approverUuids.includes(uuid) ? turn.of : null;
    return {
      key: uuid,
      cells: {
        approver: (
          <Box>
            <Text fontWeight="medium">{person.name}</Text>
            {bossOf && (
              <Text fontSize="sm" color="fg.muted">
                {text.approvalSupervisorOf.replace('{name}', nameOf(bossOf))}
              </Text>
            )}
          </Box>
        ),
        decision: (
          <Box>
            {decisionTag(entry, text)}
            {entry?.via_science && (
              <Text fontSize="sm" color="fg.muted">
                {text.viaScience}
              </Text>
            )}
          </Box>
        ),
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
        ) : waiting.length ? (
          <Text fontSize="sm" color="fg.muted">
            {text.approvalWaitingFor.replace('{names}', waiting.map(nameOf).join(', '))}
          </Text>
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
    key: `${entry.user_uuid}-${entry.at}-${entry.decision}-${index}`,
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
          <Text fontSize="sm" color="fg.muted" mt={-2} mb={1}>
            {text.approvalWaiting
              .replace('{approved}', String(round.approved))
              .replace('{required}', String(round.required))
              .replace('{type}', round.operation_type?.name ?? '—')
              .replace('{band}', bandLabel(round.band, templates, money))
              .replace('{value}', money(round.value))}
          </Text>
          {/* Como a ordem funciona nesta rodada. */}
          {(round.required > 1 || stages.length > 1) && (
            <Text fontSize="sm" color="fg.muted" mb={1}>
              {round.required > 1 ? text.approvalChainHint : text.approvalHierarchyHint}
            </Text>
          )}
          {turn.kind === 'supervisor' && turn.approvers.length > 0 && (
            <Text fontSize="sm" fontWeight="medium" color="strongText" mb={1}>
              {text.approvalTurnSupervisor
                .replace('{n}', String(approvedCount + 1))
                .replace('{names}', turn.approvers.map(nameOf).join(', '))
                .replace('{of}', nameOf(turn.of))}
            </Text>
          )}
          <Box mb={4} />
          <SimpleTable columns={columns} rows={rows} ariaLabel={text.approvalTitle} />
          {turn.kind === 'supervisor' && turn.approvers.length === 0 && (
            <Warn>
              {text.approvalNoSupervisor.replace('{of}', nameOf(turn.of)).replace('{n}', String(approvedCount + 1))}
            </Warn>
          )}
          {outsideFarm.map((uuid) => (
            <Warn key={uuid}>
              {text.approvalSupervisorFarm.replace('{name}', nameOf(uuid)).replace('{farm}', quotation.farm.description)}
            </Warn>
          ))}
          {round.excluded && round.excluded.length > 0 && (
            <Text fontSize="sm" color="fg.muted" mt={3}>
              {text.approvalExcluded.replace('{names}', names(round.excluded))}
            </Text>
          )}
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
