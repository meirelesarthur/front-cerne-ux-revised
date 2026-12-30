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
//   - `QuotationApprovalRound`: com a Cotação "Aguardando aprovação", a rodada da
//     alçada, o rateio do custo dos itens escolhidos (leva 2, 02/12/2026: o
//     ordenador de despesas na vez ajusta antes de aprovar) e o histórico
//     (ciência, devolução, aprovação e recusa). Desde
//     02/12/2026 é o painel COMUM `OrdensCompra/parametrizacoes/ApprovalRoundPanel`
//     (o mesmo da Ordem avulsa, decisão do dono de 02/12/2026); aqui ficam só o
//     resumo, a recusa e o que acontece ao decidir (as Ordens só nascem quando o
//     número necessário de aprovadores aprova).
// ~~No protótipo escolhe-se a pessoa~~: desde 29/12/2026 (front oficial), decide só quem está logado e na vez.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';
import { useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { HintIcon } from '@/components/ui/HintIcon';
import {
  SimpleTable,
  type SimpleTableColumn,
  type SimpleTableRow,
} from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { PrototypeJustifyDialog } from '../../Solicitacao/prototype/PrototypeOrderActions';
import { RequestTabHeader } from '../../Solicitacao/RequestTabParts';
import { costInPurchase } from '../../OrdensCompra/prototype/costApportionment';
import {
  CostApportionmentDialog,
  CostApportionmentSection,
} from '../../OrdensCompra/prototype/CostApportionmentPanel';
import {
  apportionmentPayload,
  saveApportionment,
} from '../../OrdensCompra/prototype/costApportionmentService';
import { purchaseOrderEntityQueryKey } from '../../OrdensCompra/prototype/purchaseOrderEntity';
import {
  ApprovalRoundPanel,
  ParameterNotice,
} from '../../OrdensCompra/parametrizacoes/ApprovalRoundPanel';
import { isBlockedRoute, type PersonRef } from '../../OrdensCompra/parametrizacoes/purchaseParameters';
import { bandLabel } from '../../OrdensCompra/parametrizacoes/purchaseParametersService';

import {
  decideQuotationApproval,
  decideQuotationScience,
  decisionStatusOf,
  type QuotationEntity,
  quotationEntityQueryKey,
} from './quotationEntity';

const money = (value: number) => formatCurrencyBRL(value);
const names = (people: { name: string }[]) => people.map((p) => p.name).join(', ');

function useTexts() {
  const { languageGB } = useLanguage();
  const form = languageGB.requestPurchases.requestPurchase.form;
  const shared = form.prototype.parameters;
  return {
    text: form.prototype.quotationEntity,
    /** 29/12/2026: textos do fluxo da Cotação (front oficial). */
    flow: form.prototype.quotationFlow,
    /** Textos comuns da rodada de aprovação (02/12/2026, painel comum com a Ordem avulsa). */
    round: form.prototype.approvalRound,
    profiles: form.statusBar.profiles,
    shared,
    templates: { ...shared, any: shared.anyValue },
  };
}

/** Recarrega a lista das Cotações e das Ordens depois de uma decisão (e das saídas dos itens pendentes). */
export function useRefresh() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: quotationEntityQueryKey.list }),
      queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list }),
    ]);
}

export interface ParamField {
  label: string;
  value: string;
  hint?: string;
}

/** Um grupo do bloco (título curto e os campos, um dado por campo). Usado também ao finalizar a cotação. */
export function ParamGroup({ title, fields }: { title: string; fields: ParamField[] }) {
  return (
    <Box>
      <Text
        fontSize="sm"
        fontWeight="semibold"
        color="fg.muted"
        textTransform="uppercase"
        letterSpacing="0.05em"
        mb={3}
      >
        {title}
      </Text>
      <SimpleGrid columns={{ base: 1, sm: 2 }} columnGap={5} rowGap={4}>
        {fields.map((field) => (
          <Box key={field.label}>
            <Flex align="center" gap={1} mb={1}>
              <Text fontSize="sm" color="fg.muted">
                {field.label}
              </Text>
              {field.hint && <HintIcon label={field.hint} />}
            </Flex>
            <Text fontWeight="medium" color="strongText">
              {field.value}
            </Text>
          </Box>
        ))}
      </SimpleGrid>
    </Box>
  );
}

/**
 * Faixa de cotação, alçada e ciência da Cotação (enquanto ela ainda pode ser finalizada).
 * 08/12/2026 (dono): sem os atalhos "Faixas de cotação" e "Alçadas de aprovação" (muitos botões no registro), e as
 * frases longas viraram campos: em "Cotações", a faixa, quantas exige e quantas responderam; em "Aprovação", a
 * alçada, a faixa de valor, quantas aprovações, os aprovadores desta fazenda e quem não aprova aqui.
 */
export function QuotationParametersBlock({ quotation }: { quotation: QuotationEntity }) {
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
    auto: text.approvalAuto
      .replace('{limit}', money(auto.value ?? 0))
      .replace('{used}', money(auto.used)),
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
    aboveLimit: text.finishRoutes.aboveLimit,
  }[approval.route];
  // 02/12: a ciência do encarregado do solicitante (perfil Completo).
  const requester = science?.requester?.name ?? '—';
  const scienceText =
    quotation.flow_profile !== 'completo'
      ? text.scienceNotInProfile.replace('{profile}', profiles[quotation.flow_profile])
      : science?.supervisors.length
        ? text.scienceNeeded
            .replace('{names}', names(science.supervisors))
            .replace('{requester}', requester)
        : text.scienceNoSupervisor.replace('{requester}', requester);

  // Cotações: o valor (com o hint de que vale o total escolhido ao finalizar), a faixa, quantas exige e quantas
  // responderam. No Simples, sem mínimo: uma linha só.
  const quoteFields: ParamField[] = [
    { label: text.valueLabel, value: money(parameters.value), hint: text.valueHint },
    ...(quote.required === 0
      ? [{ label: text.quoteBandLabel, value: quoteText }]
      : [
          {
            label: text.quoteBandRange,
            value: quote.band ? bandLabel(quote.band, templates, money) : '—',
          },
          { label: text.quoteRequiredLabel, value: String(quote.required) },
          {
            label: text.quoteAnsweredLabel,
            value: text.quoteAnsweredValue
              .replace('{answered}', String(quotation.answered))
              .replace('{required}', String(quote.required)),
          },
        ]),
  ];

  // Aprovação: com alçada, um dado por campo; sem aprovação, automática ou sem alçada, a frase curta de sempre.
  // 08/12/2026 (dono): sem a linha de quem não aprova nesta fazenda (informação extra no registro).
  const approvalFields: ParamField[] = [
    ...(approval.route === 'approval'
      ? [
          { label: text.approvalTypeLabel, value: approval.operation_type?.name ?? '—' },
          { label: text.approvalBandLabel, value: band },
          { label: text.approvalRequiredLabel, value: String(approval.required) },
          { label: text.approversLabel, value: names(approval.approvers) || '—' },
        ]
      : [{ label: text.approvalLabel, value: approvalText }]),
    { label: text.scienceLabel, value: scienceText },
  ];

  return (
    <Box mt={8}>
      <RequestTabHeader title={text.parametersTitle} />
      <SimpleGrid columns={{ base: 1, lg: 2 }} columnGap={10} rowGap={6}>
        <ParamGroup title={text.quoteGroup} fields={quoteFields} />
        <ParamGroup title={text.approvalGroup} fields={approvalFields} />
      </SimpleGrid>
      {quote.missing > 0 && (
        <ParameterNotice>
          {text.quoteMissing
            .replace('{missing}', String(quote.missing))
            .replace('{band}', quote.band ? bandLabel(quote.band, templates, money) : '—')
            .replace('{required}', String(quote.required))}
        </ParameterNotice>
      )}
      {isBlockedRoute(approval.route) && (
        <ParameterNotice>{approvalText}</ParameterNotice>
      )}
    </Box>
  );
}

/**
 * 08/12/2026 (dono): "O que está sendo aprovado" — na ciência e na aprovação, as propostas escolhidas ao finalizar,
 * com os valores: uma tabela por fornecedor (item, quantidade, valor unitário e total; frete, desconto e total da
 * proposta), com pagamento, prazo e "aceita parcial" na linha do fornecedor, e o total a aprovar no fim. Quem aprova
 * vê exatamente o que vai virar Ordem.
 * 29/12/2026 (front oficial): quem aprova também COMPARA — no item, quanto passa do melhor preço cotado; na
 * proposta, a diferença para o fornecedor mais barato que cotou os mesmos itens. Na proposta de itens pendentes
 * ("Seguir com fornecedor"), a nota diz que a Ordem atual não muda.
 */
export function QuotationAwardedSection({ quotation }: { quotation: QuotationEntity }) {
  const { text, flow } = useTexts();
  const brief = flow.approval.brief;
  const awarded = quotation.awarded ?? [];
  const status = decisionStatusOf(quotation);
  const inRound = status === 'aguardando_ciencia' || status === 'aguardando_aprovacao';
  if (!inRound || awarded.length === 0) return null;

  const comparisonText = (comparison: { supplier: string; difference: number } | null) => {
    if (!comparison) return brief.none;
    const template =
      comparison.difference === 0 ? brief.same : comparison.difference > 0 ? brief.pricier : brief.cheaper;
    return template
      .replace('{value}', money(Math.abs(comparison.difference)))
      .replace('{provider}', comparison.supplier);
  };

  const qtyFormat = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
  const grandTotal = Math.round(awarded.reduce((sum, award) => sum + award.total, 0) * 100) / 100;
  const columns: SimpleTableColumn[] = [
    { key: 'item', header: text.awardedItem },
    { key: 'quantity', header: text.awardedQuantity, align: 'right' },
    { key: 'unit', header: text.awardedUnitPrice, align: 'right' },
    { key: 'total', header: text.awardedTotal, align: 'right' },
  ];

  return (
    <Box mt={8} data-testid="quotation-awarded">
      <RequestTabHeader title={text.awardedTitle} />
      {quotation.follow_status && (
        <Box mb={4}>
          <ParameterNotice tone="ok">
            <Text fontSize="sm" fontWeight="semibold" mb={1}>
              {flow.approval.pendingRound.label}
            </Text>
            <Text fontSize="sm">{flow.approval.pendingRound.note.replace('{code}', quotation.code)}</Text>
          </ParameterNotice>
        </Box>
      )}
      <Flex direction="column" gap={5}>
        {awarded.map((award) => {
          const conditions = [
            award.payment ? text.awardedPayment.replace('{payment}', award.payment) : null,
            award.delivery_days !== null
              ? text.awardedDelivery.replace('{days}', String(award.delivery_days))
              : null,
            award.accepts_partial ? text.awardedPartial : null,
          ].filter(Boolean);
          const rows: SimpleTableRow[] = [
            ...award.items.map((row) => ({
              key: row.item_uuid,
              cells: {
                item: row.product ?? row.description,
                quantity: qtyFormat(row.quantity),
                unit:
                  row.over_best === undefined || row.over_best === null ? (
                    money(row.unit_price)
                  ) : (
                    <Box>
                      <Text>{money(row.unit_price)}</Text>
                      <Text fontSize="sm" color={row.over_best > 0 ? 'orange.600' : 'green.700'}>
                        {row.over_best > 0
                          ? brief.overBest.replace('{value}', money(row.over_best))
                          : brief.best}
                      </Text>
                    </Box>
                  ),
                total: money(row.total),
              },
            })),
            ...(award.freight
              ? [
                  {
                    key: 'freight',
                    cells: { item: text.awardedFreight, total: `+ ${money(award.freight)}` },
                  },
                ]
              : []),
            ...(award.discount
              ? [
                  {
                    key: 'discount',
                    cells: { item: text.awardedDiscount, total: `− ${money(award.discount)}` },
                  },
                ]
              : []),
            {
              key: 'total',
              kind: 'total' as const,
              cells: { item: text.awardedProposalTotal, total: money(award.total) },
            },
          ];
          return (
            <Box key={award.provider.uuid}>
              <Flex align="baseline" justify="space-between" gap="4px 16px" wrap="wrap" mb={2}>
                <Box>
                  <Text fontWeight="semibold" color="strongText">
                    {award.provider.name}
                  </Text>
                  {award.comparison !== undefined && (
                    <Flex align="center" gap={1}>
                      <Text
                        fontSize="sm"
                        color={award.comparison && award.comparison.difference > 0 ? 'orange.600' : 'fg.muted'}
                      >
                        {comparisonText(award.comparison)}
                      </Text>
                      <HintIcon label={brief.compareHint} />
                    </Flex>
                  )}
                </Box>
                {conditions.length > 0 && (
                  <Text fontSize="sm" color="fg.muted">
                    {conditions.join(' · ')}
                  </Text>
                )}
              </Flex>
              <SimpleTable
                columns={columns}
                rows={rows}
                ariaLabel={`${text.awardedTitle}: ${award.provider.name}`}
              />
            </Box>
          );
        })}
        <Flex justify="flex-end" align="baseline" gap={3}>
          <Text fontSize="sm" color="fg.muted">
            {text.awardedGrandTotal}
          </Text>
          <Text
            fontSize="xl"
            fontWeight="bold"
            color="strongText"
            data-testid="quotation-awarded-total"
          >
            {money(grandTotal)}
          </Text>
        </Flex>
      </Flex>
    </Box>
  );
}

/**
 * 02/12/2026 (fusão com Autorizadores): "Aguardando ciência" — os encarregados do solicitante dão ciência
 * (segue para a aprovação) ou devolvem com motivo (volta para "Em análise"). Basta um encarregado.
 * 29/12/2026 (front oficial): os botões são só da PESSOA LOGADA; os outros aparecem "Aguardando <nome>".
 */
export function QuotationScienceStage({ quotation }: { quotation: QuotationEntity }) {
  const { text, templates, flow } = useTexts();
  const { user } = useAuth();
  const refreshLists = useRefresh();
  const [busy, setBusy] = useState<string | null>(null);
  const [returning, setReturning] = useState<{ uuid: string; name: string } | null>(null);
  const science = quotation.science;
  const round = quotation.approval;
  if (decisionStatusOf(quotation) !== 'aguardando_ciencia' || !science) return null;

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
      actions: person.uuid !== user?.uuid ? (
        <Text fontSize="sm" color="fg.muted">
          {flow.approval.waitingFor.replace('{name}', person.name)}
        </Text>
      ) : (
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
      {/* 02/12 (alta fidelidade): "a ciência não aprova" no hint do título. */}
      <RequestTabHeader title={text.scienceTitle} hint={text.scienceNotApproval} />
      <Text fontSize="sm" color="fg.muted" mt={-2} mb={4}>
        {text.scienceWaiting
          .replace('{requester}', science.requester.name)
          .replace('{type}', round?.operation_type?.name ?? '—')
          .replace('{band}', round ? bandLabel(round.band, templates, money) : '—')
          .replace('{required}', String(round?.required ?? 0))
          .replace('{value}', money(round?.value ?? 0))}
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
 * Rodada de aprovação ("Aguardando aprovação") e histórico de decisões da Cotação, pelo painel comum
 * (`ApprovalRoundPanel`, o mesmo da Ordem avulsa desde 02/12/2026). Aqui ficam o resumo, a recusa
 * ("volta para Em análise") e o que acontece ao decidir: com o número necessário, nascem as Ordens.
 * Leva 2 (decisões do dono de 02/12/2026): com a rodada aberta, o RATEIO do custo dos itens escolhidos
 * (só item sem armazém e serviço) em leitura; o ordenador de despesas na vez ajusta antes de aprovar, e o
 * ajuste segue para a Ordem.
 */
export function QuotationApprovalRound({
  quotation,
  onDecided,
}: {
  quotation: QuotationEntity;
  onDecided?: () => void;
}) {
  const { text, templates, round: shared } = useTexts();
  const { languageGB } = useLanguage();
  const refreshLists = useRefresh();
  const [adjustingAs, setAdjustingAs] = useState<PersonRef | null>(null);
  // Na "Aguardando ciência" a rodada já existe, mas só aparece depois da ciência.
  const round =
    decisionStatusOf(quotation) === 'aguardando_aprovacao' ? (quotation.approval ?? null) : null;
  const costLines = round ? (quotation.cost_lines ?? []) : [];
  const hasCostLines = costLines.some((line) => costInPurchase(line.cost_mode));

  async function refresh(result: QuotationEntity) {
    await refreshLists();
    if (result.follow_status === 'aguardando_aprovacao') {
      toaster.success({ title: shared.approvedToast });
    } else if (result.status === 'finalizada') {
      toaster.success({
        title: text.finishedToast.replace('{count}', String(result.orders.length)),
      });
      onDecided?.();
    } else if (result.status === 'aguardando_aprovacao') {
      toaster.success({ title: shared.approvedToast });
    }
  }

  return (
    <>
      <ApprovalRoundPanel
        round={round}
        summary={
          round
            ? text.approvalWaiting
                .replace('{approved}', String(round.approved))
                .replace('{required}', String(round.required))
                .replace('{type}', round.operation_type?.name ?? '—')
                .replace('{band}', bandLabel(round.band, templates, money))
                .replace('{value}', money(round.value))
            : undefined
        }
        log={quotation.approval_log ?? []}
        logTitle={text.approvalLogTitle}
        farm={quotation.farm}
        rejectTitle={text.rejectTitle}
        rejectDescription={text.rejectDescription}
        onApprove={async (uuid) =>
          refresh(await decideQuotationApproval(quotation.uuid, 'approve', uuid))
        }
        onReject={async (uuid, note) => {
          // Recusa: o aviso é o do próprio diálogo de justificativa.
          await decideQuotationApproval(quotation.uuid, 'reject', uuid, note);
          await refreshLists();
        }}
        apportionment={hasCostLines ? { onAdjust: setAdjustingAs } : undefined}
      />
      {/* Leva 2 (02/12/2026): o rateio dos itens escolhidos, em leitura, enquanto a rodada está aberta. */}
      {round && costLines.length > 0 && <CostApportionmentSection lines={costLines} />}
      <CostApportionmentDialog
        isOpen={!!adjustingAs}
        onClose={() => setAdjustingAs(null)}
        lines={costLines}
        farmUuid={quotation.farm.uuid}
        editorName={adjustingAs?.name ?? ''}
        onSave={async (lines) => {
          if (!adjustingAs) return;
          await saveApportionment<QuotationEntity>(
            'quotations',
            quotation.uuid,
            adjustingAs.uuid,
            apportionmentPayload(lines)
          );
          await refreshLists();
          toaster.success({
            title:
              languageGB.requestPurchases.requestPurchase.form.prototype.costApportionment.saved,
          });
        }}
      />
    </>
  );
}
