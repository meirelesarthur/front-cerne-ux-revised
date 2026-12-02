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
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Spinner, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { FormContainer } from '@/components/Layout/FormContainer';
import { Badge } from '@/components/ui/Badge';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';

import { columnsForm } from '@/constants/coluns-form';

import {
  PrototypeDeliveryPanel,
  PrototypeInvoicesPanel,
  PrototypePaymentPanel,
} from '../../Solicitacao/prototype/PrototypeFinancePanels';
import { PrototypeJustifyDialog, PrototypeReceiptDialog } from '../../Solicitacao/prototype/PrototypeOrderActions';
import { CodeLink, ProcessStepsBar } from '../../Solicitacao/prototype/PurchaseOrderProcessBar';
import { orderSteps } from '../../Solicitacao/prototype/purchaseOrderSteps';
import { quotationEntityPath } from '../../Cotacoes/prototype/quotationEntity';
import { RequestTabEmpty, RequestTabHeader } from '../../Solicitacao/RequestTabParts';
import { ApprovalRoundPanel } from '../parametrizacoes/ApprovalRoundPanel';
import { bandLabel } from '../parametrizacoes/purchaseParametersService';

import {
  cancelPurchaseOrderBalance,
  decidePurchaseOrderApproval,
  fetchPurchaseOrder,
  PURCHASE_ORDER_ENTITY_PATH,
  type PurchaseOrderEntity,
  purchaseOrderEntityPath,
  purchaseOrderEntityQueryKey,
  purchaseOrderHasBalance,
  purchaseOrderItemBalance,
  purchaseOrderStatusColor,
  registerPurchaseOrderReceipt,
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
  const [dialog, setDialog] = useState<'receipt' | 'cancelBalance' | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: purchaseOrderEntityQueryKey.detail(uuid),
    queryFn: () => fetchPurchaseOrder(uuid),
    enabled: !!uuid,
  });

  // A lista e o detalhe compartilham o prefixo da chave: um invalidate atualiza os dois.
  const refresh = () => queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list });

  // 02/12/2026: depois de uma decisão na alçada — completa, a Ordem fica ativa (aguardando a compra).
  async function afterDecision(result: PurchaseOrderEntity) {
    await refresh();
    if (result.status === STANDALONE_ORDER_STATUS.active) {
      toaster.success({ title: text.approvalDone.replace('{code}', result.code) });
    } else if (result.status === STANDALONE_ORDER_STATUS.awaitingApproval) {
      toaster.success({ title: proto.approvalRound.approvedToast });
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
          </Box>
        ),
        operation: (
          <Flex direction="column" align="flex-start" gap={1} minW="160px">
            <Text fontSize="sm">{item.operation?.name ?? data.operation?.name ?? '—'}</Text>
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
        <>
          <Button title={text.back} variant="secondary" type="button" onClick={() => navigate(PURCHASE_ORDER_ENTITY_PATH)} />
          {canReceive && (
            <Button title={proto.actions.cancelBalance} variant="outline" type="button" onClick={() => setDialog('cancelBalance')} />
          )}
          {canReceive && <Button title={proto.receipt.button} type="button" onClick={() => setDialog('receipt')} />}
        </>
      }
    >
      {/* Onda 4: etapas do perfil também na Ordem (a última, "Ordem de compra", é a dela). A avulsa
          não passou por pedido nem cotação: sem a faixa. 02/12/2026: o filho por fornecedor tem a do pai. */}
      {(data.quotation || data.parent) && (
        <ProcessStepsBar steps={orderSteps(data.status, data.flow_profile ?? 'padrao')} ariaLabel={statusBar.stepsAriaLabel} />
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
        />
        <InputReadOnly label={text.financialTotal} value={formatCurrencyBRL(data.total)} />
        {/* 01/12/2026 (Onda 2): a Operação no lugar da categoria. */}
        <InputReadOnly label={text.operation} value={data.operation?.name ?? '—'} />
        {/* 02/12/2026: avulsa recusada na alçada — o motivo. */}
        {data.status === STANDALONE_ORDER_STATUS.rejected && data.rejection_note && (
          <InputReadOnly label={text.rejectionNote} value={data.rejection_note} />
        )}
      </SimpleGrid>
      <Text fontSize="sm" color="fg.muted" mt={2}>
        {text.forecastHint}
      </Text>

      {/* Decisão do dono (02/12/2026): avulsa acima da aprovação automática — a rodada da alçada (painel
          comum com a Cotação) e o histórico de aprovações. */}
      <ApprovalRoundPanel
        round={data.status === STANDALONE_ORDER_STATUS.awaitingApproval ? data.approval ?? null : null}
        summary={
          data.approval
            ? text.approvalWaiting
                .replace('{approved}', String(data.approval.approved))
                .replace('{required}', String(data.approval.required))
                .replace('{type}', data.approval.operation_type?.name ?? '—')
                .replace('{band}', bandLabel(data.approval.band, bandTemplates, formatCurrencyBRL))
                .replace('{value}', formatCurrencyBRL(data.approval.value))
            : undefined
        }
        log={data.approval_log ?? []}
        logTitle={text.approvalLogTitle}
        farm={data.farm}
        rejectTitle={text.rejectTitle}
        rejectDescription={text.rejectDescription}
        onApprove={async (approverUuid) => afterDecision(await decidePurchaseOrderApproval(uuid, 'approve', approverUuid))}
        onReject={async (approverUuid, note) =>
          afterDecision(await decidePurchaseOrderApproval(uuid, 'reject', approverUuid, note))
        }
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
            </Box>
          </Tabs.Content>
          {/* @ts-ignore */}
          <Tabs.Content value="delivery">
            <PrototypeDeliveryPanel delivery={data.delivery} />
          </Tabs.Content>
          {/* @ts-ignore */}
          <Tabs.Content value="payment">
            <PrototypePaymentPanel payment={data.payment} itemsTotal={data.total} />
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

      <PrototypeReceiptDialog
        isOpen={dialog === 'receipt'}
        onClose={() => setDialog(null)}
        // Onda 5: uma linha por item da Ordem (compra e bonificação separadas), cada uma com o seu saldo.
        items={data.items.map((item) => ({
          uuid: item.uuid,
          name: item.product ?? item.description,
          balance: purchaseOrderItemBalance(item),
          detail: item.operation?.name ?? data.operation?.name ?? undefined,
          tag: lineIsFinancial(item) ? undefined : text.bonusTag,
        }))}
        onSubmit={async (payload) => {
          await registerPurchaseOrderReceipt(uuid, payload);
          await refresh();
          setTab('invoices');
        }}
      />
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
