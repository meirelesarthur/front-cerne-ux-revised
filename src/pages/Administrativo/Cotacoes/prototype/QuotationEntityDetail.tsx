// src/pages/Administrativo/Cotacoes/prototype/QuotationEntityDetail.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 4) — detalhe da
// COTAÇÃO: etapas do perfil no topo, dados (fazenda, comprador, data, prazo de
// resposta, Operação, perfil), a ORIGEM (link para a Solicitação ou "Cotação
// direta") e as abas:
//   - Fornecedores: a mesma aba de cotações da Solicitação (`RequestQuotationTab`),
//     com o envio da Onda 3 e o mapa de cotações; trabalha pelo uuid do próprio
//     pedido (~~registro de apoio `support_uuid`~~, 02/12/2026);
//   - Itens;
//   - Ordens de compra: as Ordens que a Cotação gerou e os itens em ordem
//     (`itemCoverage`). A Cotação mostra as Ordens; a Ordem mostra a Cotação.
// Rodapé: "Finalizar e gerar ordens" (`FinishQuotationDialog`) e, desde a Onda 5
// (02/12/2026, sobra da Onda 4), "Cancelar cotação" (com justificativa), só
// enquanto não finalizada: a Cotação fica Cancelada e não gera Ordens.
// Onda 6 (02/12/2026): bloco "Faixa de cotação e alçada" (o mínimo de cotações
// respondidas da faixa do valor e quem vai aprovar); "Finalizar e gerar ordens"
// só habilita com o mínimo; acima da aprovação automática a Cotação fica
// "Aguardando aprovação" com os aprovadores da alçada (`QuotationApprovalPanel`).
// Fusão com Autorizadores (02/12/2026): no perfil Completo, antes, "Aguardando
// ciência" com os encarregados do solicitante (`QuotationScienceStage`); a
// Ciência é a etapa de verdade entre Cotação e Aprovação na faixa do topo.
// Decisão do dono (02/12/2026, objeto único): a Cotação é a etapa Cotação do
// pedido — mesmo uuid e código da Solicitação. A Operação vem da Solicitação e
// pode ser trocada enquanto Aberta (ou Em análise). A origem é a etapa
// Solicitação do mesmo pedido (data e solicitante, com link). Finalizada, o
// pedido anda para a Ordem: a tela fica para leitura, com o aviso "Este pedido
// agora está em Ordem de compra" (`StageNotice`), e a aba das Ordens mostra o
// pedido e os filhos por fornecedor ("0022-2"…).
// Rota `/administrativo/ordens-de-compra/cotacoes/:uuid`.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Spinner, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { Select } from '@/components/Form/Select';
import { FormContainer } from '@/components/Layout/FormContainer';
import {
  SimpleTable,
  type SimpleTableColumn,
  type SimpleTableRow,
} from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';

import { columnsForm } from '@/constants/coluns-form';

import {
  listOperationOptions,
  operationQueryKey,
} from '@/pages/CadastrosBase/OperacoesFiscais/operationService';

import { itemCoverage } from '../../Solicitacao/prototype/generateOrders';
import { PrototypeJustifyDialog } from '../../Solicitacao/prototype/PrototypeOrderActions';
import {
  CodeLink,
  ProcessParty,
  ProcessStepsBar,
} from '../../Solicitacao/prototype/PurchaseOrderProcessBar';
import { quotationSteps } from '../../Solicitacao/prototype/purchaseOrderSteps';
import { StageNotice } from '../../Solicitacao/prototype/StageNotice';
import { RequestQuotationTab } from '../../Solicitacao/RequestQuotationTab';
import { RequestTabEmpty, RequestTabHeader } from '../../Solicitacao/RequestTabParts';
import {
  purchaseOrderEntityPath,
  purchaseOrderStatusColor,
} from '../../OrdensCompra/prototype/purchaseOrderEntity';

import { FinishQuotationDialog } from './FinishQuotationDialog';
import {
  QuotationApprovalRound,
  QuotationAwardedSection,
  QuotationParametersBlock,
  QuotationScienceStage,
} from './QuotationApprovalPanel';
import { QuotationProposalsOverview } from './QuotationProposalsOverview';
import {
  cancelQuotation,
  changeQuotationOperation,
  fetchQuotation,
  QUOTATION_ENTITY_PATH,
  quotationEntityPath,
  quotationEntityQueryKey,
  requestViewPath,
} from './quotationEntity';
import {
  canCancelQuotation,
  canFinishQuotation,
  legacyRequestStatusOf,
  quotationStatusColor,
} from './quotationEntityRules';

const qty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

type QuotationTab = 'suppliers' | 'items' | 'orders';

export default function QuotationEntityDetail() {
  const { languageGB } = useLanguage();
  const form = languageGB.requestPurchases.requestPurchase.form;
  const text = form.prototype.quotationEntity;
  const { uuid = '' } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<QuotationTab>('suppliers');
  const [finishOpen, setFinishOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: quotationEntityQueryKey.detail(uuid),
    queryFn: () => fetchQuotation(uuid),
    enabled: !!uuid,
  });

  // 02/12/2026: a Operação vem da Solicitação e pode ser trocada enquanto a Cotação está aberta.
  const operationEditable =
    !!data &&
    data.stage === 'cotacao' &&
    (data.status === 'aberta' || data.status === 'em_analise');
  const { data: operations = [] } = useQuery({
    queryKey: [operationQueryKey.options, 'entrada'],
    queryFn: () => listOperationOptions('entrada'),
    enabled: operationEditable,
  });
  const operationOptions = operations.map((o) => ({ label: o.name, value: o.uuid }));
  const [changingOperation, setChangingOperation] = useState(false);

  async function changeOperation(operationUuid: string) {
    if (!data || operationUuid === data.operation?.uuid) return;
    setChangingOperation(true);
    try {
      await changeQuotationOperation(uuid, operationUuid);
      await queryClient.invalidateQueries({ queryKey: quotationEntityQueryKey.list });
      toaster.success({ title: text.operationChanged });
    } finally {
      setChangingOperation(false);
    }
  }

  if (isLoading || !data) {
    return (
      <Flex justify="center" py={16}>
        <Spinner />
      </Flex>
    );
  }

  const itemColumns: SimpleTableColumn[] = [
    { key: 'index', header: '#' },
    { key: 'item', header: text.item },
    { key: 'quantity', header: text.quantity, align: 'right' },
  ];
  const itemRows: SimpleTableRow[] = data.items.map((item, index) => ({
    key: item.uuid,
    cells: {
      index: <Text color="fg.muted">{index + 1}</Text>,
      item: (
        <Box minW="220px">
          <Text fontWeight="medium">{item.product ?? item.description}</Text>
          {item.product && item.product !== item.description && (
            <Text fontSize="sm" color="fg.muted">
              {item.description}
            </Text>
          )}
        </Box>
      ),
      quantity: qty(item.quantity),
    },
  }));

  const orderColumns: SimpleTableColumn[] = [
    { key: 'code', header: form.prototype.purchaseOrder.code },
    { key: 'provider', header: text.orderProvider },
    { key: 'items', header: text.orderItems, align: 'right' },
    { key: 'total', header: text.orderTotal, align: 'right' },
    { key: 'status', header: text.orderStatus },
  ];
  const orderRows: SimpleTableRow[] = data.orders.map((order) => ({
    key: order.uuid,
    cells: {
      code: <CodeLink to={purchaseOrderEntityPath(order.uuid)}>{order.code}</CodeLink>,
      provider: order.provider.name,
      items: order.items.length,
      total: <Text fontWeight="semibold">{formatCurrencyBRL(order.total)}</Text>,
      status: (
        <StatusTag
          size="sm"
          label={order.status_label}
          color={purchaseOrderStatusColor(order.status)}
        />
      ),
    },
  }));

  // Itens em ordem: reaproveita a regra do antigo "Gerar ordens" (`itemCoverage`).
  const coverage = itemCoverage(data.items, data.orders);
  const coverageColumns: SimpleTableColumn[] = [
    { key: 'item', header: text.item },
    { key: 'requested', header: text.requested, align: 'right' },
    { key: 'ordered', header: text.ordered, align: 'right' },
    { key: 'pending', header: text.pending, align: 'right' },
  ];
  const coverageRows: SimpleTableRow[] = data.items.map((item) => ({
    key: item.uuid,
    cells: {
      item: item.product ?? item.description,
      requested: qty(coverage[item.uuid].requested),
      ordered: qty(coverage[item.uuid].ordered),
      pending: (
        <Text
          as="span"
          fontWeight="semibold"
          color={coverage[item.uuid].pending > 0 ? 'orange.600' : 'green.700'}
        >
          {qty(coverage[item.uuid].pending)}
        </Text>
      ),
    },
  }));

  // Aberta ou Em análise: ainda pode ser finalizada (com resposta e o mínimo da faixa).
  const awaitingFinish =
    (data.status === 'aberta' || data.status === 'em_analise') && data.answered > 0;

  const tabs: { key: QuotationTab; label: string; count?: number }[] = [
    { key: 'suppliers', label: text.suppliersTitle, count: data.invited },
    { key: 'items', label: text.itemsTitle, count: data.items.length },
    { key: 'orders', label: text.ordersTitle, count: data.orders.length },
  ];

  return (
    <FormContainer
      title={`${text.detailTitle} ${data.code}`}
      subtitle={text.detailSubtitle}
      headerActions={
        <StatusTag label={text.statuses[data.status]} color={quotationStatusColor(data.status)} />
      }
      footer={
        <>
          {/* 08/12/2026 (padrão de rodapé): perigo à esquerda do grupo, principal na ponta direita. */}
          {canCancelQuotation(data) && (
            <Button
              title={text.cancelButton}
              action="cancel"
              variant="outline_danger"
              type="button"
              onClick={() => setCancelOpen(true)}
            />
          )}
          <Button
            title={text.back}
            action="back"
            variant="secondary"
            type="button"
            onClick={() => navigate(QUOTATION_ENTITY_PATH)}
          />
          {/* Regra vigente de 02/12: o mínimo de cotações é o da faixa do TOTAL ESCOLHIDO, então o
              diálogo é quem decide (e bloqueia); o bloco "Faixa de cotação e alçada" só estima.
              ~~Desabilitado pelo mínimo da faixa do melhor preço de cada item (Onda 6).~~ */}
          {awaitingFinish && (
            <Button
              title={text.finishButton}
              action="finish"
              type="button"
              onClick={() => setFinishOpen(true)}
              disabled={!canFinishQuotation(data)}
            />
          )}
        </>
      }
    >
      {/* 02/12/2026 (objeto único): finalizada, o pedido anda para a Ordem — aqui fica para leitura. */}
      {data.stage !== 'cotacao' && <StageNotice stage={data.stage} uuid={data.uuid} />}
      <ProcessStepsBar
        steps={quotationSteps(data.status, data.flow_profile, {
          scienceSkipped: data.science_skipped,
        })}
        ariaLabel={text.stepsAriaLabel}
        parties={
          <>
            <ProcessParty label={text.buyer} value={data.buyer?.name} empty="—" />
            <ProcessParty
              label={text.columns.answered}
              value={text.answeredOf
                .replace('{answered}', String(data.answered))
                .replace('{invited}', String(data.invited))}
              empty="—"
            />
          </>
        }
      />

      <RequestTabHeader title={text.generalTitle} />
      <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6}>
        <InputReadOnly label={text.description} value={data.description} />
        <InputReadOnly label={text.farm} value={data.farm.description} />
        {/* 02/12/2026: herdada da Solicitação; troca enquanto a Cotação está aberta (o tipo acompanha). */}
        {operationEditable ? (
          <Select
            name="quotation_operation"
            label={text.operation}
            options={operationOptions}
            value={operationOptions.find((o) => o.value === data.operation?.uuid) ?? null}
            onChange={(option) => option && changeOperation(option.value)}
            tooltip={text.operationHint}
            isDisabled={changingOperation}
            loading={changingOperation}
            noClearable
          />
        ) : (
          <InputReadOnly label={text.operation} value={data.operation?.name ?? '—'} />
        )}
        <InputReadOnly label={text.date} value={formatDate(data.date)} />
        <InputReadOnly
          label={text.deadline}
          value={data.deadline ? formatDate(data.deadline) : text.noDeadline}
        />
        <InputReadOnly label={text.profile} value={form.statusBar.profiles[data.flow_profile]} />
        {data.status === 'cancelada' && data.cancel_note && (
          <InputReadOnly label={text.cancelNote} value={data.cancel_note} />
        )}
      </SimpleGrid>

      {/* "Cada um mostra só o passo anterior": a Cotação mostra a etapa Solicitação do mesmo pedido
          (02/12/2026: mesmo código; o link abre a Solicitação para leitura, com o aviso da etapa atual). */}
      <Box mt={8}>
        <RequestTabHeader title={text.originTitle} />
        {data.round_of ? (
          // 08/12/2026: nova rodada de cotação — os itens que nenhuma proposta aprovada do pai cobriu.
          <Flex gap={2} align="baseline" wrap="wrap">
            <Text>{text.proposals.roundOf}</Text>
            <CodeLink to={quotationEntityPath(data.round_of.uuid)}>{data.round_of.code}</CodeLink>
          </Flex>
        ) : data.origin ? (
          <Flex gap={2} align="baseline" wrap="wrap">
            <Text>{text.originFrom}</Text>
            <CodeLink to={requestViewPath(data.origin.uuid)}>{data.origin.code}</CodeLink>
            <Text color="fg.muted">
              —{' '}
              {text.originRequest
                .replace('{date}', data.origin.date ? formatDate(data.origin.date) : '—')
                .replace('{requester}', data.origin.requester?.name ?? '—')}
            </Text>
          </Flex>
        ) : (
          <RequestTabEmpty>{text.originDirect}</RequestTabEmpty>
        )}
      </Box>

      {/* Onda 6 (02/12): quantas cotações a faixa exige e a alçada que vai aprovar; depois de
          finalizar acima da aprovação automática, os aprovadores e as decisões. */}
      {(data.status === 'aberta' || data.status === 'em_analise') && (
        <QuotationParametersBlock quotation={data} />
      )}
      {/* 08/12/2026 (dono): cotando, as propostas lado a lado e o preço por item (só leitura). */}
      <QuotationProposalsOverview quotation={data} />
      {/* 08/12/2026 (dono): na ciência e na aprovação, o que está sendo aprovado, com os valores. */}
      <QuotationAwardedSection quotation={data} />
      {/* 02/12: ciência do encarregado do solicitante (perfil Completo), antes da aprovação. */}
      <QuotationScienceStage quotation={data} />
      <QuotationApprovalRound quotation={data} onDecided={() => setTab('orders')} />

      <Box mt={8}>
        {/* @ts-ignore - custom variant (mesmo uso da Solicitação) */}
        <Tabs.Root
          value={tab}
          onValueChange={(details: { value: string }) => setTab(details.value as QuotationTab)}
          variant="outline"
        >
          {/* @ts-ignore */}
          <Tabs.List>
            {tabs.map((t) => (
              // @ts-ignore
              <Tabs.Trigger key={t.key} value={t.key}>
                {t.count ? `${t.label} (${t.count})` : t.label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {/* @ts-ignore */}
          <Tabs.Content value="suppliers">
            {/* Mesma aba da Solicitação, pelo uuid do próprio pedido (02/12/2026, objeto único; ~~registro
                de apoio~~): envio (Onda 3), mapa e respostas. */}
            <RequestQuotationTab
              requestPurchaseUuid={data.uuid}
              requestPurchaseStatus={legacyRequestStatusOf(data.status)}
              requestPurchaseCode={data.code}
              requestPurchaseDescription={data.description}
              requestPurchaseFarmDescription={data.farm.description}
              hideSendToAuthorization
              itemsLocked={data.status !== 'aberta' && data.status !== 'em_analise'}
            />
          </Tabs.Content>
          {/* @ts-ignore */}
          <Tabs.Content value="items">
            <Box pt={4}>
              <SimpleTable columns={itemColumns} rows={itemRows} ariaLabel={text.itemsTitle} />
            </Box>
          </Tabs.Content>
          {/* @ts-ignore */}
          <Tabs.Content value="orders">
            <Box pt={4}>
              {data.orders.length ? (
                <>
                  <SimpleTable
                    columns={orderColumns}
                    rows={orderRows}
                    ariaLabel={text.ordersTitle}
                  />
                  {/* 08/12/2026: o que nenhuma proposta aprovada cobriu seguiu para uma nova rodada de cotação. */}
                  {(data.next_rounds ?? [])
                    .filter((round) => round.stage === 'cotacao')
                    .map((round) => (
                      <Flex key={round.uuid} gap={2} align="baseline" wrap="wrap" mt={4}>
                        <Text fontWeight="medium">{text.proposals.nextRound}</Text>
                        <CodeLink to={quotationEntityPath(round.uuid)}>{round.code}</CodeLink>
                        <Text color="fg.muted">
                          —{' '}
                          {text.proposals.nextRoundItems.replace(
                            '{count}',
                            String(round.items_count)
                          )}
                        </Text>
                      </Flex>
                    ))}
                  <Box mt={6}>
                    <RequestTabHeader title={text.coverageTitle} />
                    <SimpleTable
                      columns={coverageColumns}
                      rows={coverageRows}
                      ariaLabel={text.coverageTitle}
                    />
                  </Box>
                </>
              ) : (
                <RequestTabEmpty>{text.noOrders}</RequestTabEmpty>
              )}
            </Box>
          </Tabs.Content>
        </Tabs.Root>
      </Box>

      <FinishQuotationDialog
        isOpen={finishOpen}
        onClose={() => setFinishOpen(false)}
        quotation={data}
        onDone={() => setTab('orders')}
      />
      {/* Onda 5: cancelar com confirmação e justificativa; a lista e o detalhe recarregam juntos. */}
      <PrototypeJustifyDialog
        isOpen={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title={text.cancelTitle}
        description={text.cancelDescription}
        onConfirm={async (justify) => {
          await cancelQuotation(uuid, justify);
          await queryClient.invalidateQueries({ queryKey: quotationEntityQueryKey.list });
        }}
      />
    </FormContainer>
  );
}
