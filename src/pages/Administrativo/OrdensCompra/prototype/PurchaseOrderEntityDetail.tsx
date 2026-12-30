// src/pages/Administrativo/OrdensCompra/prototype/PurchaseOrderEntityDetail.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (26/11/2026) — detalhe da ORDEM DE COMPRA: fornecedor único (com
// contato), situação, fazenda, data, PREVISÃO DE ENTREGA da ordem (uma só), a
// ORIGEM — desde a Onda 4 (01/12/2026), a Cotação (link) ou "Avulsa"; ~~a
// Solicitação de origem~~ — e as etapas do perfil no topo.
// Abas que são da Ordem (saíram da Solicitação): Itens (com Recebido e Saldo),
// Entrega, Pagamento e Notas fiscais. Rota `/administrativo/ordens-de-compra/ordens/:uuid`.
// Onda 5 (reunião de 01/12/2026, feita em 02/12):
//   - a origem saiu do topo e virou a aba "Origem", depois de Notas fiscais: a
//     Cotação (link, código, data e comprador) ou "Avulsa";
//   - cada linha mostra a sua Operação; a de bonificação tem a etiqueta
//     "Bonificação", valor só informativo e fica fora do total financeiro;
//   - o recebimento é por linha (compra e bonificação separadas); com saldo em
//     qualquer linha a Ordem segue "Parcialmente recebida".
// Decisão do dono (02/12/2026): a avulsa acima da aprovação automática nasce
// "Aguardando aprovação" — o painel comum da alçada (`ApprovalRoundPanel`, o mesmo
// da Cotação) com a vez de cada um. Recusada, mostra o motivo.
// Decisão do dono (02/12/2026, objeto único): a Ordem é a etapa Ordem do pedido
// — o mesmo código da Solicitação e da Cotação. A aba "Origem" mostra o passo
// anterior: a etapa Cotação do mesmo pedido (data e comprador, com link para a
// Cotação, que fica para leitura); no filho por fornecedor ("0022-2"), o pai;
// na avulsa, "Avulsa".
// Decisões do dono (02/12/2026, leva 2 da Ordem):
//   - aba Itens: cada linha diz onde nasce o custo (item de armazém: "O custo
//     nasce na saída do estoque…"; sem armazém e serviço: na compra) e, embaixo,
//     o RATEIO do custo (só item sem armazém e serviço; `CostApportionmentSection`);
//   - na aprovação, o ordenador de despesas na vez ajusta o rateio
//     (`CostApportionmentDialog`); os demais veem em leitura;
//   - ~~"Registrar recebimento"~~ vira "VINCULAR NOTA" (o único que baixa o saldo
//     do produto) e "CONFERÊNCIA FÍSICA" (`PhysicalConferenceDialog`, registra a
//     chegada; a lista fica na aba Entrega).
// Onda F7b da fila fiscal (03/12/2026; protótipo fiscal, só com `FISCAL_PROTOTYPE`):
//   - "Gerar financeiro" na ordem recebida sem nota (ESP-25, regra 5; `GenerateFinancialDialog`); gerado, o botão
//     vira "Ver título"; a aba Pagamento mostra os títulos a pagar da ordem;
//   - ~~Operação por linha editável na Ordem gerada pela Cotação (ESP-23, regra 2)~~: 29/12/2026, só leitura;
//   - quem só consulta (Contador) vê a ordem em leitura: as ações pedem `request-purchases_edit` (cancelar saldo,
//     conferência física, editar entrega e parcelas, CT-e), `request-purchases_edit` ou `invoices_create` (Vincular
//     nota; o Faturista opera a nota) e `request-purchases_financial` (Gerar financeiro). Premissa PF7-29.
// 29/12/2026 (front oficial):
//   - topo com Total dos itens, Saldo cancelado, IBS e CBS e "Total a pagar"; a coluna "Valor com IBS/CBS" e os
//     impostos estimados (`OrderTaxesSection`); a Safra e a "Previsão original";
//   - "Editar entrega", "Editar parcelas" (a forma é de cada parcela) e "Cancelar saldo" por linha;
//   - selo de serviço e de frete, saldo por documento e "Vincular CT-e";
//   - situação das parcelas do título na aba Pagamento; "Histórico (n)" na última aba (~~em cima das abas~~);
//   - "Mais ações": transferir, assumir, informar status, PDF e envio ao fornecedor.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Spinner, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { FormContainer } from '@/components/Layout/FormContainer';
import { Badge } from '@/components/ui/Badge';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';

import { todayYmd } from '@/utils/fiscalCodeRules';
import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';
import { defaultPayableDue, orderFinancialAction, orderPayableBase } from '@/utils/payableFromPurchase';

import { columnsForm } from '@/constants/coluns-form';

import { fillTemplate } from '@/pages/CadastrosBase/OperacoesFiscais/productFilterText';
import { payablePath } from '@/pages/Financeiro/ContasAPagar/prototype/payablesService';
import { entryInvoicePath } from '@/pages/Fiscal/prototype/receivedDocumentsRules';

import {
  PrototypeDeliveryPanel,
  PrototypeInvoicesPanel,
  PrototypePaymentPanel,
} from '../../Solicitacao/prototype/PrototypeFinancePanels';
import { CodeLink, ProcessStepsBar } from '../../Solicitacao/prototype/PurchaseOrderProcessBar';
import { orderSteps } from '../../Solicitacao/prototype/purchaseOrderSteps';
import { quotationEntityPath } from '../../Cotacoes/prototype/quotationEntity';
import { RequestTabEmpty, RequestTabHeader } from '../../Solicitacao/RequestTabParts';
import { ApprovalRoundPanel } from '../parametrizacoes/ApprovalRoundPanel';
import type { PersonRef } from '../parametrizacoes/purchaseParameters';
import { bandLabel } from '../parametrizacoes/purchaseParametersService';

import { costInPurchase } from './costApportionment';
import { CostApportionmentDialog, CostApportionmentSection, CostModeNote } from './CostApportionmentPanel';
import { apportionmentPayload, saveApportionment } from './costApportionmentService';
import { GenerateFinancialDialog } from './GenerateFinancialDialog';
import { LinkInvoiceDialog } from './LinkInvoiceDialog';
import { CancelBalanceDialog, EditDeliveryDialog, EditInstallmentsDialog, LinkCteDialog } from './OrderActionDialogs';
import { LineGroupTag, LinkedCtesSection, OrderGroupBalance, OrderHistoryPanel, OrderPaymentStatus } from './OrderDetailParts';
import { freightBalanceOf } from './orderGroups';
import { OrderMoreActions } from './OrderMoreActions';
import { OrderTaxesSection } from './OrderTaxes';
import { PhysicalConferenceDialog, PhysicalConferencesSection } from './PhysicalConferenceDialog';
import {
  decidePurchaseOrderApproval,
  fetchPurchaseOrder,
  PURCHASE_ORDER_ENTITY_PATH,
  type PurchaseOrderEntity,
  purchaseOrderCostLines,
  purchaseOrderEntityPath,
  purchaseOrderEntityQueryKey,
  purchaseOrderHasBalance,
  purchaseOrderItemBalance,
  purchaseOrderItemCancelled,
  purchaseOrderStatusColor,
} from './purchaseOrderEntity';
import { lineIsFinancial, nonFinancialTotal, orderReceivedExtras } from './purchaseOrderLines';
import { STANDALONE_ORDER_STATUS } from './standaloneOrder';

const qty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 4 });

const ORDER_TABS = ['items', 'delivery', 'payment', 'invoices', 'origin', 'history'] as const;
type OrderTab = (typeof ORDER_TABS)[number];
type OrderDialogKey = 'invoice' | 'conference' | 'cancelBalance' | 'financial' | 'delivery' | 'installments' | 'cte';

export default function PurchaseOrderEntityDetail() {
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const statusBar = languageGB.requestPurchases.requestPurchase.form.statusBar;
  const text = proto.purchaseOrder;
  const flow = proto.orderFlow;
  const detail = flow.orderDetail;
  const bandTemplates = { ...proto.parameters, any: proto.parameters.anyValue };
  const { uuid = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // 29/12/2026: os links antigos de Recebimentos chegam com `?tab=` e `?acao=financeiro` (`LegacyRedirects`).
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<OrderTab>(() => ORDER_TABS.find((key) => key === searchParams.get('tab')) ?? 'items');
  const [dialog, setDialog] = useState<OrderDialogKey | null>(() => (searchParams.get('acao') === 'financeiro' ? 'financial' : null));
  // Leva 2 (02/12/2026): o ordenador de despesas na vez que está ajustando o rateio.
  const [adjustingAs, setAdjustingAs] = useState<PersonRef | null>(null);
  const { can } = usePermissions();
  // F7b: sem a flag, as ações seguem como antes (sem checagem de permissão nesta tela).
  const canEdit = !FISCAL_PROTOTYPE || can('request-purchases_edit');
  const canLinkInvoice = !FISCAL_PROTOTYPE || can('request-purchases_edit') || can('invoices_create');
  const canFinancial = FISCAL_PROTOTYPE && can('request-purchases_financial');

  const { data, isLoading } = useQuery({
    queryKey: purchaseOrderEntityQueryKey.detail(uuid),
    queryFn: () => fetchPurchaseOrder(uuid),
    enabled: !!uuid,
  });

  // A lista e o detalhe compartilham o prefixo da chave: um invalidate atualiza os dois.
  const refresh = () => queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list });
  const closeDialog = () => setDialog(null);

  // 02/12/2026: depois de uma decisão na alçada — completa, a Ordem fica ativa (aguardando a compra). Leva 2:
  // na divergência de preço da nota, completa = a nota vinculada (o saldo baixa).
  async function afterDecision(result: PurchaseOrderEntity, invoiceNumber?: string) {
    await refresh();
    if (result.status === STANDALONE_ORDER_STATUS.awaitingApproval) {
      toaster.success({ title: proto.approvalRound.approvedToast });
    } else if (invoiceNumber) {
      // Recusa da divergência: o aviso é o do diálogo de justificativa; aprovação: a nota foi vinculada.
      if (result.invoices.some((nf) => nf.number === invoiceNumber)) {
        toaster.success({ title: proto.invoiceLink.approvalDone.replace('{number}', invoiceNumber).replace('{code}', result.code) });
        setTab('invoices');
      }
    } else if (result.status === STANDALONE_ORDER_STATUS.active) {
      toaster.success({ title: text.approvalDone.replace('{code}', result.code) });
    }
    // Recusa: o aviso é o do próprio diálogo de justificativa.
  }

  if (isLoading || !data) {
    return (
      <Flex justify="center" py={16}>
        <Spinner />
      </Flex>
    );
  }

  const canReceive = purchaseOrderHasBalance(data);
  // 29/12/2026: quando cada ação vale (a mesma regra do simulador).
  const receiving = [6, 7].includes(data.status);
  const canEditDelivery = canEdit && receiving;
  const canEditInstallments = canEdit && data.status === STANDALONE_ORDER_STATUS.active && (data.order_total ?? data.total) > 0;
  const canLinkCte = canEdit && receiving && freightBalanceOf(data.items) > 0;
  const canRecalculate = canEdit && [STANDALONE_ORDER_STATUS.awaitingApproval, STANDALONE_ORDER_STATUS.active].some((s) => s === data.status);

  // F7b: o financeiro da ordem sem nota (o recebido, as parcelas e o rateio herdados) e o título que já existe.
  const payables = FISCAL_PROTOTYPE ? (data.payables ?? []) : [];
  const orderPayable = payables.find((item) => item.origin === 'order') ?? null;
  const taxOf = (itemUuid: string) => data.taxes?.lines.find((line) => line.item_uuid === itemUuid)?.total ?? null;
  const payableBase = FISCAL_PROTOTYPE
    ? orderPayableBase(
        {
          items: data.items,
          installments: data.payment?.installments ?? [],
          extras: orderReceivedExtras(
            data.items.map((item) => ({ ...item, tax_value: taxOf(item.uuid) })),
            data.payment?.expenses
          ),
        },
        defaultPayableDue(todayYmd())
      )
    : null;
  const financialAction = payableBase
    ? orderFinancialAction({
        status: data.status,
        invoices: data.invoices.length,
        value: payableBase.value,
        payable: orderPayable ?? payables[0] ?? null,
      })
    : null;

  // Leva 2 (02/12/2026): linhas com o rateio (só item sem armazém e serviço têm divisões).
  const costLines = purchaseOrderCostLines(data);
  const hasCostLines = costLines.some((line) => costInPurchase(line.cost_mode));
  const invoiceRound = data.approval?.reason === 'invoice';
  const pending = data.pending_invoice ?? null;
  const log = data.approval_log ?? [];
  const payableTotal = data.order_total ?? data.total;
  const canceledTotal = data.canceled_total ?? 0;
  const payableTaxes = data.payable_taxes ?? 0;
  const bonusTotal = nonFinancialTotal(data.items);

  const columns: SimpleTableColumn[] = [
    { key: 'index', header: detail.lines.number },
    { key: 'product', header: detail.lines.item },
    // Onda 5: a Operação é da linha (padrão = a da Ordem). 29/12/2026: só leitura.
    { key: 'operation', header: detail.lines.operation },
    { key: 'quantity', header: detail.lines.quantity, align: 'right' },
    { key: 'unit', header: detail.lines.unitPrice, align: 'right' },
    { key: 'total', header: detail.lines.total, align: 'right' },
    // 29/12/2026: só com a estimativa calculada.
    ...(data.taxes ? [{ key: 'withTaxes', header: detail.lines.itemValue, align: 'right' as const }] : []),
    { key: 'received', header: detail.lines.received, align: 'right' },
    { key: 'canceled', header: detail.lines.canceled, align: 'right' },
    { key: 'balance', header: detail.lines.balance, align: 'right' },
  ];
  const rows: SimpleTableRow[] = data.items.map((item, index) => {
    const balance = purchaseOrderItemBalance(item);
    const canceled = purchaseOrderItemCancelled(item);
    const bonus = !lineIsFinancial(item);
    const tax = taxOf(item.uuid);
    return {
      key: item.uuid,
      cells: {
        index: <Text color="fg.muted">{index + 1}</Text>,
        product: (
          <Box minW="220px">
            <Text fontWeight="medium">{item.product ?? item.description}</Text>
            {item.product && (
              <Text fontSize="sm" color="fg.muted">
                {item.description}
              </Text>
            )}
            {/* Leva 2 (02/12/2026): onde nasce o custo — armazém (na saída do estoque) ou na compra. */}
            <CostModeNote mode={item.cost_mode} />
            {/* 29/12/2026: serviço (NFS-e) e frete (CT-e). */}
            <LineGroupTag group={item.group} />
          </Box>
        ),
        operation: (
          <Flex direction="column" align="flex-start" gap={1} minW="160px">
            <Text fontSize="sm">{item.operation?.name ?? data.operation?.name ?? '—'}</Text>
            {/* Onda 6 (ajuste da Onda 5): variante própria do kit, não a cor da situação 7. */}
            {bonus && <Badge label={detail.lines.bonus} variant="info" />}
          </Flex>
        ),
        quantity: qty(item.quantity),
        unit: <Text color={bonus ? 'fg.muted' : undefined}>{formatCurrencyBRL(item.unit_price)}</Text>,
        // Bonificação: valor só informativo (fora do total financeiro).
        total: bonus ? (
          <Text color="fg.muted">{formatCurrencyBRL(item.total)}</Text>
        ) : (
          <Text fontWeight="semibold">{formatCurrencyBRL(item.total)}</Text>
        ),
        withTaxes: (
          <Text color={bonus ? 'fg.muted' : undefined}>{tax === null ? '—' : formatCurrencyBRL(item.total + tax)}</Text>
        ),
        received: qty(item.received_quantity),
        canceled: canceled > 0 ? qty(canceled) : '—',
        balance: (
          <Text fontWeight="semibold" color={balance > 0 ? 'orange.600' : 'green.700'}>
            {qty(balance)}
          </Text>
        ),
      },
    };
  });
  rows.push({
    key: 'total',
    kind: 'total',
    cells: { product: detail.fields.financialTotal, total: formatCurrencyBRL(data.total) },
  });
  if (bonusTotal > 0) {
    rows.push({
      key: 'bonus',
      cells: {
        product: <Text color="fg.muted">{detail.fields.bonusTotal}</Text>,
        total: <Text color="fg.muted">{formatCurrencyBRL(bonusTotal)}</Text>,
      },
    });
  }

  // Onda 5: "Origem" depois de Notas fiscais. 29/12/2026: "Histórico (n)" é a última, só com decisões.
  const tabs: { key: OrderTab; label: string }[] = [
    { key: 'items', label: detail.tabs.items },
    { key: 'delivery', label: detail.tabs.delivery },
    { key: 'payment', label: detail.tabs.payment },
    { key: 'invoices', label: detail.tabs.invoices },
    { key: 'origin', label: detail.tabs.origin },
    ...(log.length > 0 ? [{ key: 'history' as const, label: `${flow.common.historyTab} (${log.length})` }] : []),
  ];

  const forecast = data.delivery_forecast ? formatDate(data.delivery_forecast) : text.forecastPending;
  const changedForecast = !!data.original_forecast && data.original_forecast !== data.delivery_forecast;

  return (
    <FormContainer
      title={fillTemplate(detail.title, { code: data.code })}
      subtitle={detail.subtitle}
      headerActions={<StatusTag label={data.status_label} color={purchaseOrderStatusColor(data.status)} />}
      footer={
        // Padrão único de rodapé (decisão do dono, 08/12/2026): todos juntos à direita, em ordem de importância.
        // 29/12/2026: Mais ações · Cancelar saldo · Voltar · Conferência física · Vincular CT-e · financeiro · Vincular nota.
        <>
          <OrderMoreActions order={data} canEdit={canEdit} onDone={refresh} />
          {canReceive && canEdit && (
            <Button
              title={detail.actions.cancelBalance}
              action="cancel-balance"
              variant="outline_danger"
              type="button"
              onClick={() => setDialog('cancelBalance')}
            />
          )}
          <Button title={text.back} action="back" variant="secondary" type="button" onClick={() => navigate(PURCHASE_ORDER_ENTITY_PATH)} />
          {canReceive && canEdit && (
            <Button
              title={detail.actions.physicalCheck}
              action="physical-check"
              variant="outline"
              type="button"
              onClick={() => setDialog('conference')}
            />
          )}
          {canLinkCte && (
            <Button
              title={flow.serviceInPurchase.cte.action}
              iconName="truck"
              variant="outline"
              type="button"
              onClick={() => setDialog('cte')}
            />
          )}
          {/* Onda F7b (03/12/2026): "Gerar financeiro" na ordem recebida sem nota; gerado, "Ver título". */}
          {financialAction === 'view' && orderPayable && (
            <Button
              title={detail.actions.viewPayable}
              action="view"
              variant="outline"
              type="button"
              onClick={() => navigate(payablePath(orderPayable.uuid))}
            />
          )}
          {financialAction === 'generate' && canFinancial && (
            <Button
              title={detail.actions.generateFinancial}
              action="generate-financial"
              type="button"
              onClick={() => setDialog('financial')}
            />
          )}
          {/* Onda F7a (03/12/2026; protótipo fiscal): com `FISCAL_PROTOTYPE`, "Vincular nota" abre a nota de entrada
              por conferência já com esta ordem (um motor só; D-26: só a nota casada baixa o saldo) e a divergência
              de preço é decidida lá. Sem a flag, o diálogo de antes. */}
          {canReceive && canLinkInvoice && (
            <Button
              title={detail.actions.linkInvoice}
              action="link-invoice"
              type="button"
              onClick={() => (FISCAL_PROTOTYPE ? navigate(entryInvoicePath({ order: data.uuid })) : setDialog('invoice'))}
            />
          )}
        </>
      }
    >
      {/* Onda 4: etapas do perfil também na Ordem (a última, "Ordem de compra", é a dela). A avulsa
          não passou por pedido nem cotação: sem a faixa. 02/12/2026: o filho por fornecedor tem a do pai. */}
      {(data.quotation || (data.parent && data.sibling_orders?.born !== 'ordem')) && (
        <ProcessStepsBar steps={orderSteps(data.status, data.flow_profile ?? 'padrao')} ariaLabel={statusBar.stepsAriaLabel} />
      )}
      {/* 08/12/2026: o mesmo pedido gerou mais de uma Ordem — aviso com o link de cada uma. */}
      {data.sibling_orders && (
        <Flex
          mb={6}
          px={5}
          py={4}
          gap={3}
          align="baseline"
          wrap="wrap"
          borderWidth="1px"
          borderColor="semanticNeutral.200"
          borderRadius="xl"
          bg="cardBG"
          role="status"
        >
          <Text fontWeight="semibold" color="strongText">
            {data.sibling_orders.born === 'cotacao'
              ? proto.quotationEntity.generatedOrders.fromQuotation.replace('{count}', String(data.sibling_orders.orders.length))
              : fillTemplate(detail.fields.siblingOrders, { n: String(data.sibling_orders.orders.length) })}
          </Text>
          {data.sibling_orders.orders.map((order) =>
            order.uuid === data.uuid ? (
              <Text key={order.uuid} color="fg.muted">
                {`${order.code} · ${order.provider} (${detail.fields.siblingOrdersCurrent})`}
              </Text>
            ) : (
              <Flex key={order.uuid} gap={1} align="baseline">
                <CodeLink to={purchaseOrderEntityPath(order.uuid)}>{order.code}</CodeLink>
                <Text color="fg.muted">· {order.provider}</Text>
              </Flex>
            )
          )}
        </Flex>
      )}

      <RequestTabHeader title={detail.sections.data} />
      <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6}>
        <InputReadOnly label={detail.fields.supplier} value={data.provider.name} />
        <InputReadOnly label={detail.fields.phone} value={data.provider_contact.phone || flow.common.noSupplierContact} />
        <InputReadOnly label={detail.fields.farm} value={data.farm.description} />
        <InputReadOnly label={detail.fields.date} value={formatDate(data.date)} />
        {/* 29/12/2026: muda em "Editar entrega"; a primeira previsão continua à vista. */}
        <InputReadOnly
          label={detail.fields.forecast}
          value={forecast}
          tooltip={text.forecastHint}
          helperText={changedForecast ? `${detail.fields.originalForecast}: ${formatDate(data.original_forecast as string)}` : undefined}
        />
        {/* 01/12/2026 (Onda 2): a Operação no lugar da categoria. */}
        <InputReadOnly label={detail.fields.operation} value={data.operation?.name ?? '—'} />
        <InputReadOnly label={flow.harvest.label} value={data.harvest?.description ?? '—'} />
        <InputReadOnly
          label={detail.fields.financialTotal}
          value={formatCurrencyBRL(data.total)}
          tooltip={detail.fields.financialTotalHint}
        />
        {canceledTotal > 0 && (
          <InputReadOnly
            label={detail.fields.canceledTotal}
            value={`− ${formatCurrencyBRL(canceledTotal)}`}
            tooltip={detail.fields.canceledTotalHint}
          />
        )}
        {payableTaxes > 0 && (
          <InputReadOnly
            label={detail.fields.payableTaxes}
            value={`+ ${formatCurrencyBRL(payableTaxes)}`}
            tooltip={detail.fields.payableTaxesHint}
          />
        )}
        <InputReadOnly label={detail.fields.orderTotal} value={formatCurrencyBRL(payableTotal)} tooltip={detail.fields.orderTotalHint} />
        {bonusTotal > 0 && <InputReadOnly label={detail.fields.bonusTotal} value={formatCurrencyBRL(bonusTotal)} />}
        {/* 02/12/2026: avulsa recusada na alçada — o motivo. */}
        {data.status === STANDALONE_ORDER_STATUS.rejected && data.rejection_note && (
          <InputReadOnly label={detail.fields.rejection} value={data.rejection_note} />
        )}
      </SimpleGrid>

      {/* Decisão do dono (02/12/2026): avulsa acima da aprovação automática — a rodada da alçada (painel comum
          com a Cotação). 29/12/2026: o histórico das decisões foi para a aba "Histórico (n)". */}
      <ApprovalRoundPanel
        round={data.status === STANDALONE_ORDER_STATUS.awaitingApproval ? data.approval ?? null : null}
        summary={
          data.approval
            ? // Leva 2 (02/12/2026): a rodada da divergência de preço da nota tem resumo próprio.
              (invoiceRound && pending
                ? proto.invoiceLink.approvalSummary
                    .replace('{number}', pending.number)
                    .replace(
                      '{lines}',
                      pending.divergences
                        .map(
                          (d) =>
                            `${d.name}: ${formatCurrencyBRL(d.order_price)} → ${formatCurrencyBRL(d.invoice_price)}, +${d.diff_percent.toLocaleString('pt-BR')}%`
                        )
                        .join('; ')
                    )
                : text.approvalWaiting.replace('{approved}', String(data.approval.approved)).replace('{required}', String(data.approval.required))
              )
                .replace('{type}', data.approval.operation_type?.name ?? '—')
                .replace('{band}', bandLabel(data.approval.band, bandTemplates, formatCurrencyBRL))
                .replace('{value}', formatCurrencyBRL(data.approval.value))
            : undefined
        }
        log={[]}
        logTitle={flow.common.historyTitle}
        farm={data.farm}
        rejectTitle={invoiceRound ? proto.invoiceLink.rejectTitle : text.rejectTitle}
        rejectDescription={invoiceRound ? proto.invoiceLink.rejectDescription : text.rejectDescription}
        onApprove={async (approverUuid) =>
          afterDecision(await decidePurchaseOrderApproval(uuid, 'approve', approverUuid), pending?.number)
        }
        onReject={async (approverUuid, note) =>
          afterDecision(await decidePurchaseOrderApproval(uuid, 'reject', approverUuid, note), pending?.number)
        }
        // Leva 2 (02/12/2026): o ordenador de despesas na vez ajusta o rateio antes de aprovar.
        apportionment={hasCostLines ? { onAdjust: setAdjustingAs } : undefined}
      />

      <Box mt={8}>
        {/* @ts-ignore - custom variant (mesmo uso da Solicitação) */}
        <Tabs.Root value={tab} onValueChange={(details: { value: string }) => setTab(details.value as OrderTab)} variant="outline">
          {/* @ts-ignore */}
          <Tabs.List>
            {tabs.map((t) => (
              // @ts-ignore
              <Tabs.Trigger key={t.key} value={t.key}>
                {t.label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {/* @ts-ignore */}
          <Tabs.Content value="items">
            <Box pt={4}>
              <SimpleTable columns={columns} rows={rows} ariaLabel={detail.tabs.items} />
              <OrderGroupBalance items={data.items} />
              <Box mt={5}>
                <OrderTaxesSection order={data} canRecalculate={canRecalculate} onDone={refresh} />
              </Box>
              {/* Leva 2 (02/12/2026): rateio do custo (só item sem armazém e serviço), em leitura. */}
              <CostApportionmentSection lines={costLines} />
            </Box>
          </Tabs.Content>
          {/* @ts-ignore */}
          <Tabs.Content value="delivery">
            <PrototypeDeliveryPanel delivery={data.delivery} onEdit={canEditDelivery ? () => setDialog('delivery') : undefined} />
            {/* Leva 2 (02/12/2026): a chegada física (não mexe no saldo). */}
            <PhysicalConferencesSection conferences={data.conferences} />
          </Tabs.Content>
          {/* @ts-ignore */}
          <Tabs.Content value="payment">
            <PrototypePaymentPanel
              payment={data.payment}
              payableTotal={payableTotal}
              adjustedToCanceled={canceledTotal}
              onEditInstallments={canEditInstallments ? () => setDialog('installments') : undefined}
            />
            {/* F7b: os títulos a pagar da ordem (um só por documento). 29/12/2026: com a situação de cada parcela. */}
            <OrderPaymentStatus payables={payables} />
          </Tabs.Content>
          {/* @ts-ignore */}
          <Tabs.Content value="invoices">
            <PrototypeInvoicesPanel invoices={data.invoices} itemsTotal={data.total} />
            <LinkedCtesSection ctes={data.ctes} />
          </Tabs.Content>
          {/* @ts-ignore */}
          <Tabs.Content value="origin">
            {/* Onda 5 (reunião de 01/12/2026): a Cotação de origem (link, código, data e comprador) ou
                "Avulsa". A Ordem mostra só o passo anterior (a Cotação), não a Solicitação. 02/12/2026
                (objeto único): a Cotação é a etapa anterior do MESMO pedido (mesmo código); o filho por
                fornecedor mostra o pai. */}
            <Box pt={4}>
              <RequestTabHeader title={text.originTitle} />
              {data.parent ? (
                <>
                  <Flex gap={2} align="baseline" wrap="wrap" mb={5}>
                    <Text>{detail.fields.parent}</Text>
                    <CodeLink to={purchaseOrderEntityPath(data.parent.uuid)}>{data.parent.code}</CodeLink>
                  </Flex>
                  <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6}>
                    <InputReadOnly label={detail.fields.parent} value={data.parent.code} />
                    <InputReadOnly label={detail.fields.date} value={formatDate(data.date)} />
                  </SimpleGrid>
                </>
              ) : data.quotation ? (
                <>
                  <Flex gap={2} align="baseline" wrap="wrap" mb={5}>
                    <Text>{text.originFrom}</Text>
                    <CodeLink to={quotationEntityPath(data.quotation.uuid)}>{data.quotation.code}</CodeLink>
                  </Flex>
                  <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6}>
                    <InputReadOnly label={text.originQuotation} value={data.quotation.code} />
                    <InputReadOnly
                      label={text.originQuotationDate}
                      value={data.quotation.date ? formatDate(data.quotation.date) : '—'}
                    />
                    <InputReadOnly label={text.originBuyer} value={data.quotation.buyer?.name ?? '—'} />
                  </SimpleGrid>
                </>
              ) : (
                <RequestTabEmpty>{text.originStandalone}</RequestTabEmpty>
              )}
            </Box>
          </Tabs.Content>
          {log.length > 0 && (
            // @ts-ignore
            <Tabs.Content value="history">
              <OrderHistoryPanel log={log} />
            </Tabs.Content>
          )}
        </Tabs.Root>
      </Box>

      {/* Leva 2 (02/12/2026): ~~`PrototypeReceiptDialog` ("Registrar recebimento")~~. */}
      <LinkInvoiceDialog
        isOpen={dialog === 'invoice'}
        onClose={closeDialog}
        order={data}
        onDone={async (result) => {
          await refresh();
          // Vinculada: a nota aparece em Notas fiscais. Com divergência, a Ordem fica na alçada (topo).
          if (result.status !== STANDALONE_ORDER_STATUS.awaitingApproval) setTab('invoices');
        }}
      />
      <PhysicalConferenceDialog
        isOpen={dialog === 'conference'}
        onClose={closeDialog}
        order={data}
        onDone={async () => {
          await refresh();
          setTab('delivery');
        }}
      />
      <CancelBalanceDialog isOpen={dialog === 'cancelBalance'} onClose={closeDialog} order={data} onDone={refresh} />
      <EditDeliveryDialog isOpen={dialog === 'delivery'} onClose={closeDialog} order={data} onDone={refresh} />
      <EditInstallmentsDialog isOpen={dialog === 'installments'} onClose={closeDialog} order={data} onDone={refresh} />
      <LinkCteDialog
        isOpen={dialog === 'cte'}
        onClose={closeDialog}
        order={data}
        onDone={async () => {
          await refresh();
          setTab('invoices');
        }}
      />
      <CostApportionmentDialog
        isOpen={!!adjustingAs}
        onClose={() => setAdjustingAs(null)}
        lines={costLines}
        farmUuid={data.farm.uuid}
        editorName={adjustingAs?.name ?? ''}
        onSave={async (lines) => {
          if (!adjustingAs) return;
          await saveApportionment('purchase-orders', uuid, adjustingAs.uuid, apportionmentPayload(lines));
          await refresh();
          toaster.success({ title: proto.costApportionment.saved });
          setTab('items');
        }}
      />
      {payableBase && financialAction === 'generate' && canFinancial && (
        <GenerateFinancialDialog
          isOpen={dialog === 'financial'}
          onClose={closeDialog}
          order={data}
          base={payableBase}
          onDone={async () => {
            await refresh();
            setTab('payment');
          }}
        />
      )}
    </FormContainer>
  );
}
