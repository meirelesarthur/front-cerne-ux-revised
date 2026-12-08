// src/pages/Administrativo/OrdensCompra/prototype/PurchaseOrderEntityDetail.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (26/11/2026) — detalhe da ORDEM DE COMPRA: fornecedor único (com
// contato), situação, fazenda, data, PREVISÃO DE ENTREGA da ordem (uma só,
// só leitura), a ORIGEM — desde a Onda 4 (01/12/2026), a Cotação (link) ou
// "Avulsa"; ~~a Solicitação de origem~~ — e as etapas do perfil no topo.
// Abas que são da Ordem (saíram da Solicitação): Itens (com Recebido e Saldo),
// Entrega, Pagamento e Notas fiscais. Ações no rodapé: "Registrar recebimento"
// (NF + quantidades) e "Cancelar saldo". Rota `/administrativo/ordens-de-compra/ordens/:uuid`.
// Onda 5 (reunião de 01/12/2026, feita em 02/12):
//   - a origem saiu do topo e virou a aba "Origem", a última (depois de Notas
//     fiscais): a Cotação (link, código, data e comprador) ou "Avulsa";
//   - cada linha mostra a sua Operação; a de bonificação tem a etiqueta
//     "Bonificação", valor só informativo e fica fora do total financeiro;
//   - o recebimento é por linha (compra e bonificação separadas); com saldo em
//     qualquer linha a Ordem segue "Parcialmente recebida".
// Decisão do dono (02/12/2026): a avulsa acima da aprovação automática nasce
// "Aguardando aprovação" — o painel comum da alçada (`ApprovalRoundPanel`, o mesmo
// da Cotação) com a vez de cada um e o histórico; sem "Registrar recebimento"
// até aprovar. Recusada, mostra o motivo.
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
//   - ~~"Registrar recebimento"~~ vira "VINCULAR NOTA" (`LinkInvoiceDialog`, o
//     único que baixa o saldo; divergência de preço vai para a alçada) e
//     "CONFERÊNCIA FÍSICA" (`PhysicalConferenceDialog`, registra a chegada sem
//     mexer no saldo; a lista fica na aba Entrega).
// Onda F7b da fila fiscal (03/12/2026; protótipo fiscal, só com `FISCAL_PROTOTYPE`):
//   - "Gerar financeiro" na ordem recebida sem nota (ESP-25, regra 5; `GenerateFinancialDialog`); gerado, o botão
//     vira "Ver título"; a aba Pagamento lista os títulos a pagar da ordem (os das notas e o do "Gerar financeiro");
//   - Operação por linha também na Ordem gerada pela Cotação (ESP-23, regra 2; `lineOperation.ts`), como na avulsa;
//   - quem só consulta (Contador) vê a ordem em leitura: as ações pedem `request-purchases_edit` (cancelar saldo,
//     conferência física, Operação da linha), `request-purchases_edit` ou `invoices_create` (Vincular nota; o
//     Faturista opera a nota) e `request-purchases_financial` (Gerar financeiro). Premissa PF7-29.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { Select } from '@/components/Form/Select';
import { FormContainer } from '@/components/Layout/FormContainer';
import { Badge } from '@/components/ui/Badge';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { todayYmd } from '@/utils/fiscalCodeRules';
import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';
import { defaultPayableDue, orderFinancialAction, orderPayableBase } from '@/utils/payableFromPurchase';

import { columnsForm } from '@/constants/coluns-form';

import { listOperationOptions, operationQueryKey } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import { payablePath } from '@/pages/Financeiro/ContasAPagar/prototype/payablesService';
import { entryInvoicePath } from '@/pages/Fiscal/prototype/receivedDocumentsRules';

import {
  PrototypeDeliveryPanel,
  PrototypeInvoicesPanel,
  PrototypePaymentPanel,
} from '../../Solicitacao/prototype/PrototypeFinancePanels';
import { PrototypeJustifyDialog } from '../../Solicitacao/prototype/PrototypeOrderActions';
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
import { lineOperationEditable, lineOperationOptions, lineOperationProblem, lineOperationProblemText } from './lineOperation';
import { LinkInvoiceDialog } from './LinkInvoiceDialog';
import { PhysicalConferenceDialog, PhysicalConferencesSection } from './PhysicalConferenceDialog';
import {
  cancelPurchaseOrderBalance,
  decidePurchaseOrderApproval,
  fetchPurchaseOrder,
  setPurchaseOrderLineOperation,
  PURCHASE_ORDER_ENTITY_PATH,
  type PurchaseOrderEntity,
  purchaseOrderCostLines,
  purchaseOrderEntityPath,
  purchaseOrderEntityQueryKey,
  purchaseOrderHasBalance,
  purchaseOrderItemBalance,
  purchaseOrderStatusColor,
} from './purchaseOrderEntity';
import { lineIsFinancial, nonFinancialTotal } from './purchaseOrderLines';
import { STANDALONE_ORDER_STATUS } from './standaloneOrder';

const qty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

type OrderTab = 'items' | 'delivery' | 'payment' | 'invoices' | 'origin';

export default function PurchaseOrderEntityDetail() {
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const statusBar = languageGB.requestPurchases.requestPurchase.form.statusBar;
  const text = proto.purchaseOrder;
  const bandTemplates = { ...proto.parameters, any: proto.parameters.anyValue };
  const { uuid = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<OrderTab>('items');
  const [dialog, setDialog] = useState<'invoice' | 'conference' | 'cancelBalance' | 'financial' | null>(null);
  // Leva 2 (02/12/2026): o ordenador de despesas na vez que está ajustando o rateio.
  const [adjustingAs, setAdjustingAs] = useState<PersonRef | null>(null);
  const { can } = usePermissions();
  // F7b: sem a flag, as ações seguem como antes (sem checagem de permissão nesta tela).
  const canEdit = !FISCAL_PROTOTYPE || can('request-purchases_edit');
  const canLinkInvoice = !FISCAL_PROTOTYPE || can('request-purchases_edit') || can('invoices_create');
  const canFinancial = FISCAL_PROTOTYPE && can('request-purchases_financial');
  const [savingLine, setSavingLine] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: purchaseOrderEntityQueryKey.detail(uuid),
    queryFn: () => fetchPurchaseOrder(uuid),
    enabled: !!uuid,
  });

  // F7b: Operação por linha na Ordem gerada pela Cotação (a avulsa já escolhe na criação).
  const lineOperationOn =
    FISCAL_PROTOTYPE && canEdit && !!data && (!!data.quotation || !!data.parent) && data.items.some((item) =>
      lineOperationEditable({
        status: data.status,
        line: { received_quantity: item.received_quantity, cancelled: item.cancelled, generates_financial: item.generates_financial ?? true },
      })
    );
  const { data: operations = [] } = useQuery({
    queryKey: [operationQueryKey.options, 'entrada'],
    queryFn: () => listOperationOptions('entrada'),
    enabled: lineOperationOn,
    refetchOnWindowFocus: false,
  });

  // A lista e o detalhe compartilham o prefixo da chave: um invalidate atualiza os dois.
  const refresh = () => queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list });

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

  // F7b: o financeiro da ordem sem nota (o recebido, as parcelas e o rateio herdados) e o título que já existe.
  const payables = FISCAL_PROTOTYPE ? (data.payables ?? []) : [];
  const orderPayable = payables.find((item) => item.origin === 'order') ?? null;
  const payableBase = FISCAL_PROTOTYPE
    ? orderPayableBase({ items: data.items, installments: data.payment?.installments ?? [] }, defaultPayableDue(todayYmd()))
    : null;
  const financialAction = payableBase
    ? orderFinancialAction({
        status: data.status,
        invoices: data.invoices.length,
        value: payableBase.value,
        payable: orderPayable ?? payables[0] ?? null,
      })
    : null;

  async function changeLineOperation(itemUuid: string, operationUuid: string | null) {
    if (!data) return;
    const item = data.items.find((line) => line.uuid === itemUuid);
    if (!item) return;
    const current = item.operation?.uuid ?? data.operation?.uuid ?? null;
    if ((operationUuid ?? data.operation?.uuid ?? null) === current) return;
    const next = operations.find((option) => option.uuid === (operationUuid ?? data.operation?.uuid));
    const problem = lineOperationProblem(
      {
        status: data.status,
        line: { received_quantity: item.received_quantity, cancelled: item.cancelled, generates_financial: item.generates_financial ?? true },
      },
      { generates_financial: next?.generates_financial ?? true }
    );
    if (problem) {
      toaster.error({ title: text.itemOperation, description: lineOperationProblemText(problem, text) });
      return;
    }
    setSavingLine(itemUuid);
    try {
      await setPurchaseOrderLineOperation(data.uuid, itemUuid, operationUuid);
      await refresh();
      toaster.success({ title: text.lineOperationSaved });
    } catch (error) {
      toaster.error({ title: text.itemOperation, description: extractApiErrorMessage(error) });
    } finally {
      setSavingLine(null);
    }
  }
  // Leva 2 (02/12/2026): linhas com o rateio (só item sem armazém e serviço têm divisões).
  const costLines = purchaseOrderCostLines(data);
  const hasCostLines = costLines.some((line) => costInPurchase(line.cost_mode));
  const invoiceRound = data.approval?.reason === 'invoice';
  const pending = data.pending_invoice ?? null;

  const columns: SimpleTableColumn[] = [
    { key: 'index', header: '#' },
    { key: 'product', header: text.item },
    // Onda 5: a Operação é da linha (padrão = a da Ordem).
    { key: 'operation', header: text.itemOperation },
    { key: 'quantity', header: text.quantity, align: 'right' },
    { key: 'unit', header: text.unitPrice, align: 'right' },
    { key: 'total', header: text.total, align: 'right' },
    { key: 'received', header: proto.items.received, align: 'right' },
    { key: 'balance', header: proto.items.balance, align: 'right' },
  ];
  const rows: SimpleTableRow[] = data.items.map((item, index) => {
    const balance = purchaseOrderItemBalance(item);
    const bonus = !lineIsFinancial(item);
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
          </Box>
        ),
        operation: (
          <Flex direction="column" align="flex-start" gap={1} minW="160px">
            {lineOperationOn &&
            lineOperationEditable({
              status: data.status,
              line: { received_quantity: item.received_quantity, cancelled: item.cancelled, generates_financial: !bonus },
            }) ? (
              // F7b: a Operação da linha na Ordem da Cotação (só a mesma classe "gera financeiro", PF7-26).
              <Box w="full" minW={40} role="group" aria-label={text.lineOperationAria.replace('{item}', String(index + 1))}>
                <Select
                  name={`line_operation_${item.uuid}`}
                  placeholder={text.itemOperationSame}
                  options={lineOperationOptions(operations, !bonus).map((option) => ({ label: option.name, value: option.uuid }))}
                  value={
                    item.operation
                      ? { label: item.operation.name, value: item.operation.uuid }
                      : data.operation
                        ? { label: data.operation.name, value: data.operation.uuid }
                        : null
                  }
                  onChange={(option) => void changeLineOperation(item.uuid, option?.value ?? null)}
                  isDisabled={savingLine !== null}
                  loading={savingLine === item.uuid}
                  noClearable
                />
              </Box>
            ) : (
              <Text fontSize="sm">{item.operation?.name ?? data.operation?.name ?? '—'}</Text>
            )}
            {/* Onda 6 (ajuste da Onda 5): variante própria do kit, não a cor da situação 7. */}
            {bonus && <Badge label={text.bonusTag} variant="info" />}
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
        received: qty(item.received_quantity),
        // Limpeza de 02/12 (menos etiquetas): "Cancelado" em texto, no lugar do número do saldo.
        balance: item.cancelled ? (
          <Text color="fg.muted">{proto.actions.cancelled}</Text>
        ) : (
          <Text fontWeight="semibold" color={balance > 0 ? 'orange.600' : 'green.700'}>
            {qty(balance)}
          </Text>
        ),
      },
    };
  });
  const bonusTotal = nonFinancialTotal(data.items);
  rows.push({ key: 'total', kind: 'total', cells: { product: text.financialTotal, total: formatCurrencyBRL(data.total) } });
  if (bonusTotal > 0) {
    rows.push({
      key: 'bonus',
      cells: {
        product: <Text color="fg.muted">{text.bonusTotal}</Text>,
        total: <Text color="fg.muted">{formatCurrencyBRL(bonusTotal)}</Text>,
      },
    });
  }

  // Onda 5: "Origem" é a última aba, depois de Notas fiscais.
  const tabs: { key: OrderTab; label: string }[] = [
    { key: 'items', label: text.itemsTitle },
    { key: 'delivery', label: proto.delivery.tab },
    { key: 'payment', label: proto.payment.tab },
    { key: 'invoices', label: proto.invoices.tab },
    { key: 'origin', label: text.originTab },
  ];

  return (
    <FormContainer
      title={`${text.detailTitle} ${data.code}`}
      subtitle={text.detailSubtitle}
      headerActions={<StatusTag label={data.status_label} color={purchaseOrderStatusColor(data.status)} />}
      footer={
        // Padrão único de rodapé (decisão do dono, 08/12/2026): todos juntos à direita, em ordem de
        // importância — Cancelar saldo (perigo) · Voltar · Conferência física · Vincular nota (principal).
        <>
          {canReceive && canEdit && (
            <Button
              title={proto.actions.cancelBalance}
              action="cancel-balance"
              variant="outline_danger"
              type="button"
              onClick={() => setDialog('cancelBalance')}
            />
          )}
          <Button title={text.back} action="back" variant="secondary" type="button" onClick={() => navigate(PURCHASE_ORDER_ENTITY_PATH)} />
          {/* Leva 2 (02/12/2026): ~~"Registrar recebimento"~~ — a conferência física (chegada, sem mexer no
              saldo) e "Vincular nota" (o único que baixa o saldo). */}
          {canReceive && canEdit && (
            <Button
              title={proto.conference.button}
              action="physical-check"
              variant="outline"
              type="button"
              onClick={() => setDialog('conference')}
            />
          )}
          {/* Onda F7b (03/12/2026): "Gerar financeiro" na ordem recebida sem nota; gerado, "Ver título". */}
          {financialAction === 'view' && orderPayable && (
            <Button
              title={languageGB.payables.generate.viewAction}
              action="view"
              variant="outline"
              type="button"
              onClick={() => navigate(payablePath(orderPayable.uuid))}
            />
          )}
          {financialAction === 'generate' && canFinancial && (
            <Button
              title={languageGB.payables.generate.action}
              action="generate-financial"
              type="button"
              onClick={() => setDialog('financial')}
            />
          )}
          {/* Onda F7a (03/12/2026; protótipo fiscal): com `FISCAL_PROTOTYPE`, "Vincular nota" abre a nota de entrada
              por conferência já com esta ordem (um motor só; D-26: só a nota casada baixa o saldo). Sem a flag, o
              diálogo de antes. */}
          {canReceive && canLinkInvoice && (
            <Button
              title={proto.invoiceLink.button}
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
      {(data.quotation || data.parent) && (
        <ProcessStepsBar steps={orderSteps(data.status, data.flow_profile ?? 'padrao')} ariaLabel={statusBar.stepsAriaLabel} />
      )}
      {/* 08/12/2026: o mesmo pedido gerou mais de uma Ordem (uma por fornecedor) — aviso com o link de cada uma. */}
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
            {(data.sibling_orders.born === 'solicitacao'
              ? proto.quotationEntity.generatedOrders.fromRequest
              : proto.quotationEntity.generatedOrders.fromQuotation
            ).replace('{count}', String(data.sibling_orders.orders.length))}
          </Text>
          {data.sibling_orders.orders.map((order) =>
            order.uuid === data.uuid ? (
              <Text key={order.uuid} color="fg.muted">
                {`${order.code} · ${order.provider} (${proto.quotationEntity.generatedOrders.current})`}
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

      <RequestTabHeader title={text.generalTitle} />
      <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6}>
        <InputReadOnly label={text.provider} value={data.provider.name} />
        <InputReadOnly label={text.contact} value={data.provider_contact.phone} />
        <InputReadOnly label={text.farm} value={data.farm.description} />
        <InputReadOnly label={text.date} value={formatDate(data.date)} />
        {/* 27/11: previsão só para leitura (o dono tirou "Alterar previsão"). */}
        <InputReadOnly
          label={text.forecast}
          value={data.delivery_forecast ? formatDate(data.delivery_forecast) : text.forecastPending}
          tooltip={text.forecastHint}
        />
        <InputReadOnly label={text.financialTotal} value={formatCurrencyBRL(data.total)} />
        {/* 01/12/2026 (Onda 2): a Operação no lugar da categoria. */}
        <InputReadOnly label={text.operation} value={data.operation?.name ?? '—'} />
        {/* 02/12/2026: avulsa recusada na alçada — o motivo. */}
        {data.status === STANDALONE_ORDER_STATUS.rejected && data.rejection_note && (
          <InputReadOnly label={text.rejectionNote} value={data.rejection_note} />
        )}
      </SimpleGrid>

      {/* Decisão do dono (02/12/2026): avulsa acima da aprovação automática — a rodada da alçada (painel
          comum com a Cotação) e o histórico de aprovações. */}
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
        log={data.approval_log ?? []}
        logTitle={text.approvalLogTitle}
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
              <SimpleTable columns={columns} rows={rows} ariaLabel={text.itemsTitle} />
              {/* Leva 2 (02/12/2026): rateio do custo (só item sem armazém e serviço), em leitura. */}
              <CostApportionmentSection lines={costLines} />
            </Box>
          </Tabs.Content>
          {/* @ts-ignore */}
          <Tabs.Content value="delivery">
            <PrototypeDeliveryPanel delivery={data.delivery} />
            {/* Leva 2 (02/12/2026): a chegada física (não mexe no saldo). */}
            <PhysicalConferencesSection conferences={data.conferences} />
          </Tabs.Content>
          {/* @ts-ignore */}
          <Tabs.Content value="payment">
            <PrototypePaymentPanel payment={data.payment} itemsTotal={data.total} />
            {/* F7b: os títulos a pagar da ordem (um só por documento), ligados a Contas a pagar. */}
            {payables.length > 0 && (
              <Box pt={6}>
                <RequestTabHeader
                  title={languageGB.payables.links.orderPayablesTitle}
                  count={payables.length}
                  hint={languageGB.payables.links.orderPayablesHint}
                />
                <Stack gap={2}>
                  {payables.map((item) => (
                    <Flex key={item.uuid} gap={2} align="baseline" wrap="wrap">
                      <CodeLink to={payablePath(item.uuid)}>{item.code}</CodeLink>
                      <Text fontSize="sm" color="fg.muted">
                        {`${languageGB.payables.originKinds[item.origin]} · ${item.label}`}
                      </Text>
                    </Flex>
                  ))}
                </Stack>
              </Box>
            )}
          </Tabs.Content>
          {/* @ts-ignore */}
          <Tabs.Content value="invoices">
            <PrototypeInvoicesPanel invoices={data.invoices} itemsTotal={data.total} />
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
                  <Text mb={5}>
                    {(() => {
                      const [before, after = ''] = text.originSplit.split('{code}');
                      return (
                        <>
                          {before}
                          <CodeLink to={purchaseOrderEntityPath(data.parent.uuid)}>{data.parent.code}</CodeLink>
                          {after}
                        </>
                      );
                    })()}
                  </Text>
                  <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6}>
                    <InputReadOnly label={text.originParent} value={data.parent.code} />
                    <InputReadOnly label={text.date} value={formatDate(data.date)} />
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
        </Tabs.Root>
      </Box>

      {/* Leva 2 (02/12/2026): ~~`PrototypeReceiptDialog` ("Registrar recebimento")~~. */}
      <LinkInvoiceDialog
        isOpen={dialog === 'invoice'}
        onClose={() => setDialog(null)}
        order={data}
        onDone={async (result) => {
          await refresh();
          // Vinculada: a nota aparece em Notas fiscais. Com divergência, a Ordem fica na alçada (topo).
          if (result.status !== STANDALONE_ORDER_STATUS.awaitingApproval) setTab('invoices');
        }}
      />
      <PhysicalConferenceDialog
        isOpen={dialog === 'conference'}
        onClose={() => setDialog(null)}
        order={data}
        onDone={async () => {
          await refresh();
          setTab('delivery');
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
          onClose={() => setDialog(null)}
          order={data}
          base={payableBase}
          onDone={async () => {
            await refresh();
            setTab('payment');
          }}
        />
      )}
      <PrototypeJustifyDialog
        isOpen={dialog === 'cancelBalance'}
        onClose={() => setDialog(null)}
        title={proto.actions.cancelBalanceTitle}
        description={proto.actions.cancelBalanceDescription}
        onConfirm={async (justify) => {
          await cancelPurchaseOrderBalance(uuid, justify);
          await refresh();
        }}
      />
    </FormContainer>
  );
}
