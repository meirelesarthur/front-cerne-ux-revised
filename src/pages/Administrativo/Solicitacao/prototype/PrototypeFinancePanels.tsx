// src/pages/Administrativo/Solicitacao/prototype/PrototypeFinancePanels.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (lote 4 — F4) — abas da ORDEM de compra (fornecedor único, 26/11):
// "Entrega", "Pagamento" (forma, despesas, parcelas e a conferência parcelas ×
// total a pagar) e "Notas fiscais" (NFs de entrada ligadas à ordem, com os itens
// vinculados de cada uma e a soma ao lado do total dos itens). ~~O "Registrar
// recebimento" acrescenta NFs~~ — desde as decisões do dono de 02/12/2026, o
// "Vincular nota" da Ordem.
// 29/12/2026 (front oficial): "Editar entrega" e "Editar parcelas" no cabeçalho
// de cada parte (com ou sem dados); a forma de pagamento é do cadastro e cada
// parcela tem a sua; as parcelas conferem com o TOTAL A PAGAR (~~itens +
// despesas~~); "Outras despesas" negativa aparece como "Desconto"; a situação de
// pagamento sai da tabela de parcelas (é do título: `OrderPaymentStatus`).
// -----------------------------------------------------------------------------

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { Badge } from '@/components/ui/Badge';
import { HintIcon } from '@/components/ui/HintIcon';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';

import { columnsForm } from '@/constants/coluns-form';
import { requestQuotationPaymentMethodOptions } from '@/constants/RequestQuotations/options/request-quotation-payment-method-options';

import { installmentsDiff, sumInstallments } from '../../OrdensCompra/prototype/orderInstallments';
import { RequestTabEmpty, RequestTabHeader } from '../RequestTabParts';

import type { PurchaseOrderDelivery, PurchaseOrderInvoice, PurchaseOrderPayment } from './prototypeFields';

function usePanelTexts() {
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  return { languageGB, proto, flow: proto.orderFlow };
}

export function PrototypeDeliveryPanel({
  delivery,
  onEdit,
}: {
  delivery: (Omit<PurchaseOrderDelivery, 'freight_type'> & { freight_type: 'CIF' | 'FOB' | null }) | null | undefined;
  /** "Editar entrega"; ausente = a pessoa ou a situação da Ordem não permite. */
  onEdit?: () => void;
}) {
  const { proto, flow } = usePanelTexts();
  const text = flow.standalone.delivery;
  // Só com algum dado combinado; senão, o quadro vazio no lugar dos campos com "—".
  const filled =
    !!delivery && !!(delivery.freight_type || delivery.place || delivery.carrier || delivery.needs_unloading || delivery.note);
  return (
    <Box pt={4}>
      <RequestTabHeader title={text.title}>
        {onEdit && (
          <Button title={flow.orderDetail.actions.editDelivery} action="edit" variant="outline" size="sm" type="button" onClick={onEdit} />
        )}
      </RequestTabHeader>
      {!filled ? (
        <RequestTabEmpty>{flow.orderDetail.tabEmpty.delivery}</RequestTabEmpty>
      ) : (
        <>
          <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6}>
            <InputReadOnly
              label={text.freightType}
              value={delivery.freight_type ? (delivery.freight_type === 'CIF' ? text.cif : text.fob) : '—'}
            />
            <InputReadOnly label={text.carrier} value={delivery.carrier || '—'} />
            <InputReadOnly label={text.unloading} value={delivery.needs_unloading ? proto.delivery.yes : proto.delivery.no} />
          </SimpleGrid>
          <SimpleGrid columns={columnsForm.twoColumns} columnGap={5} rowGap={6} mt={6}>
            <InputReadOnly label={text.place} value={delivery.place || '—'} />
            <InputReadOnly label={text.note} value={delivery.note || '—'} />
          </SimpleGrid>
        </>
      )}
    </Box>
  );
}

export function PrototypePaymentPanel({
  payment,
  payableTotal,
  adjustedToCanceled,
  onEditInstallments,
}: {
  payment: PurchaseOrderPayment | null | undefined;
  /** Total a pagar da Ordem: o que as parcelas somam. */
  payableTotal: number;
  /** Valor do saldo cancelado a que as parcelas foram ajustadas; ausente = nada cancelado. */
  adjustedToCanceled?: number;
  /** "Editar parcelas"; ausente = a pessoa ou a situação da Ordem não permite. */
  onEditInstallments?: () => void;
}) {
  const { languageGB, flow } = usePanelTexts();
  const text = flow.orderDetail;
  const installments = payment?.installments ?? [];
  const other = payment?.expenses.other ?? 0;
  const money = (value: number | undefined) => (value ? formatCurrencyBRL(value) : '—');
  // Ordem antiga guarda a condição em texto; a nova, a forma do cadastro.
  const methodLabel = (value: number | null | undefined) =>
    requestQuotationPaymentMethodOptions.options(languageGB).find((option) => option.value === value)?.label;
  const orderMethod = methodLabel(payment?.payment_method) ?? (payment?.condition || '—');

  const columns: SimpleTableColumn[] = [
    { key: 'number', header: flow.installments.number },
    { key: 'due', header: flow.installments.dueDate },
    { key: 'method', header: flow.installments.paymentMethod },
    { key: 'value', header: flow.installments.value, align: 'right' },
  ];
  const rows: SimpleTableRow[] = installments.map((row) => ({
    key: String(row.seq),
    cells: {
      number: row.seq,
      due: formatDate(row.due_date),
      method: methodLabel(row.payment_method) ?? orderMethod,
      value: <Text fontWeight="semibold">{formatCurrencyBRL(row.value)}</Text>,
    },
  }));
  const gap = installmentsDiff(installments, payableTotal);

  return (
    <Box pt={4}>
      {payment && (
        <SimpleGrid columns={columnsForm.default} columnGap={5} rowGap={6} mb={6}>
          <InputReadOnly label={text.fields.paymentMethod} value={orderMethod} />
          <InputReadOnly label={text.fields.freight} value={money(payment.expenses.freight)} />
          <InputReadOnly label={text.fields.insurance} value={money(payment.expenses.insurance)} />
          <InputReadOnly label={text.fields.other} value={other > 0 ? formatCurrencyBRL(other) : '—'} />
          {other < 0 && <InputReadOnly label={text.fields.discount} value={`− ${formatCurrencyBRL(Math.abs(other))}`} />}
        </SimpleGrid>
      )}
      <RequestTabHeader title={flow.installments.title} count={installments.length}>
        {onEditInstallments && (
          <Button title={text.actions.editInstallments} action="edit" variant="outline" size="sm" type="button" onClick={onEditInstallments} />
        )}
      </RequestTabHeader>
      {rows.length === 0 ? (
        <RequestTabEmpty>{payment ? flow.installments.empty : text.tabEmpty.payment}</RequestTabEmpty>
      ) : (
        <>
          <SimpleTable columns={columns} rows={rows} ariaLabel={flow.installments.title} />
          {!!adjustedToCanceled && (
            <Text fontSize="sm" color="fg.muted" mt={2}>
              {text.fields.installmentsAdjusted.replace('{value}', formatCurrencyBRL(adjustedToCanceled))}
            </Text>
          )}
          <Flex justify="flex-end" mt={4}>
            <Flex
              align="center"
              gap={6}
              wrap="wrap"
              px={4}
              py={3}
              borderWidth="1px"
              borderColor="semanticNeutral.200"
              borderRadius="lg"
              role="status"
              data-testid="order-installments-check"
            >
              <Box>
                <Text fontSize="sm" color="fg.muted">
                  {text.fields.installmentsCheck}
                </Text>
                <Text fontWeight="semibold" color="strongText">
                  {formatCurrencyBRL(sumInstallments(installments))}
                </Text>
              </Box>
              <Box>
                <Flex align="center" gap={1}>
                  <Text fontSize="sm" color="fg.muted">
                    {text.fields.orderTotal}
                  </Text>
                  <HintIcon label={text.fields.orderTotalHint} />
                </Flex>
                <Text fontWeight="semibold" color="strongText">
                  {formatCurrencyBRL(payableTotal)}
                </Text>
              </Box>
              <Badge
                label={gap === 0 ? flow.installments.matches : flow.installments.diff.replace('{value}', formatCurrencyBRL(gap))}
                variant={gap === 0 ? 'success' : 'warning'}
              />
            </Flex>
          </Flex>
        </>
      )}
    </Box>
  );
}

export function PrototypeInvoicesPanel({
  invoices = [],
  itemsTotal,
}: {
  invoices: PurchaseOrderInvoice[] | undefined;
  itemsTotal: number;
}) {
  const { proto, flow } = usePanelTexts();
  const text = proto.invoices;

  // 02/12/2026 ("Vincular nota"): a coluna dos itens vinculados só aparece quando alguma nota os tem.
  const withItems = invoices.some((nf) => nf.items?.length);
  const columns: SimpleTableColumn[] = [
    { key: 'issuer', header: text.issuer },
    { key: 'number', header: text.number },
    { key: 'series', header: text.series },
    { key: 'issued', header: text.issuedAt },
    { key: 'entered', header: text.enteredAt },
    ...(withItems ? [{ key: 'items', header: text.items, minWidth: '220px' }] : []),
    { key: 'value', header: text.value, align: 'right' },
  ];
  const total = invoices.reduce((sum, nf) => sum + nf.value, 0);
  const rows: SimpleTableRow[] = invoices.map((nf) => ({
    key: nf.uuid,
    cells: {
      issuer: <Text fontWeight="medium">{nf.issuer}</Text>,
      number: <Text fontFamily="mono">{nf.number}</Text>,
      series: nf.series,
      issued: formatDate(nf.issued_at),
      entered: formatDate(nf.entered_at),
      items: (
        <Flex direction="column" gap={1}>
          {(nf.items ?? []).map((item) => (
            <Text key={item.item_uuid} fontSize="sm">
              {`${item.name}: ${item.quantity.toLocaleString('pt-BR')} × ${formatCurrencyBRL(item.unit_price)}`}
            </Text>
          ))}
        </Flex>
      ),
      value: <Text fontWeight="semibold">{formatCurrencyBRL(nf.value)}</Text>,
    },
  }));
  if (invoices.length) {
    rows.push({ key: 'total', kind: 'total', cells: { issuer: text.total, value: formatCurrencyBRL(total) } });
    rows.push({
      key: 'order',
      cells: {
        issuer: <Text color="fg.muted">{flow.orderDetail.fields.financialTotal}</Text>,
        value: <Text color="fg.muted">{formatCurrencyBRL(itemsTotal)}</Text>,
      },
    });
  }

  return (
    <Box pt={4}>
      <RequestTabHeader title={flow.orderDetail.tabs.invoices} count={invoices.length} hint={flow.orderDetail.invoicesFiscalHint} />
      {invoices.length ? (
        <SimpleTable columns={columns} rows={rows} ariaLabel={flow.orderDetail.tabs.invoices} />
      ) : (
        <RequestTabEmpty>{flow.orderDetail.invoicesEmpty}</RequestTabEmpty>
      )}
    </Box>
  );
}
