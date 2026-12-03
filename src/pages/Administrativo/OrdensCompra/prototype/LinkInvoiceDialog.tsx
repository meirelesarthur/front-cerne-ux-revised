// src/pages/Administrativo/OrdensCompra/prototype/LinkInvoiceDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (decisões do dono de 02/12/2026; não portar enquanto a API não existir)
// — "VINCULAR NOTA", no lugar do antigo "Registrar recebimento": o SALDO da Ordem
// só baixa pela nota vinculada. A pessoa informa a nota (número, série, emissão e
// fornecedor) e os itens dela — no protótipo, os itens vêm preenchidos com as
// linhas que têm saldo, como se o XML tivesse sido lido, e dá para mudar a
// quantidade e o preço, tirar um item ou incluir outro (produto + operação). A
// tela casa item a item com as linhas da Ordem (produto + operação; compra e
// bonificação separadas) e mostra nota × ordem × saldo × recebido (C-12, C-17):
//   - fornecedor diferente, nota repetida, item sem linha ou acima do saldo:
//     bloqueia, com o motivo;
//   - preço acima da tolerância (premissa: 2%): a linha fica marcada e, ao
//     vincular, a Ordem vai para a aprovação da alçada (painel comum); o saldo só
//     baixa depois de aprovada;
//   - tudo confere: vincula, baixa o saldo e a nota entra na aba Notas fiscais.
// Regra pura em `purchaseOrderReceiving.ts` (`matchInvoice`, com teste); o
// servidor simulado confere de novo.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Input } from '@/components/Form/Input';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { NumberInput } from '@/components/Form/NumberInput';
import { Select } from '@/components/Form/Select';
import { Badge } from '@/components/ui/Badge';
import { HintIcon } from '@/components/ui/HintIcon';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { listOperationOptions, operationQueryKey } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';

import { ParameterNotice } from '../parametrizacoes/ApprovalRoundPanel';

import {
  fetchStandaloneOrderOptions,
  linkPurchaseOrderInvoice,
  type PurchaseOrderEntity,
  purchaseOrderEntityQueryKey,
  purchaseOrderReceivingLines,
} from './purchaseOrderEntity';
import { lineBalance } from './purchaseOrderLines';
import {
  type InvoiceItemInput,
  type InvoiceItemStatus,
  matchInvoice,
  PRICE_TOLERANCE_PERCENT,
} from './purchaseOrderReceiving';
import { STANDALONE_ORDER_STATUS } from './standaloneOrder';

const qty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/** Cor do texto da conferência por situação do item (tokens do tema). */
const STATUS_COLOR: Record<InvoiceItemStatus, string> = {
  ok: 'green.700',
  empty: 'fg.muted',
  unmatched: 'feedBack.errorMain',
  overBalance: 'feedBack.errorMain',
  priceAbove: 'feedBack.warnMain',
  priceBelow: 'fg.muted',
};

let itemSeq = 0;
const nextKey = () => {
  itemSeq += 1;
  return `nf-item-${itemSeq}`;
};

export interface LinkInvoiceDialogProps {
  isOpen: boolean;
  onClose: () => void;
  order: PurchaseOrderEntity;
  /** Depois de vincular (ou mandar para a alçada): recarregar e abrir a aba certa. */
  onDone: (result: PurchaseOrderEntity) => Promise<void> | void;
}

export function LinkInvoiceDialog({ isOpen, onClose, order, onDone }: LinkInvoiceDialogProps) {
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const text = proto.invoiceLink;
  const lines = useMemo(() => purchaseOrderReceivingLines(order), [order]);

  const [number, setNumber] = useState('');
  const [series, setSeries] = useState('1');
  const [issuedAt, setIssuedAt] = useState('');
  const [providerUuid, setProviderUuid] = useState<string | null>(null);
  const [items, setItems] = useState<InvoiceItemInput[]>([]);
  const [newProduct, setNewProduct] = useState<string | null>(null);
  const [newOperation, setNewOperation] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  const { data: options } = useQuery({
    queryKey: [...purchaseOrderEntityQueryKey.list, 'options'],
    queryFn: fetchStandaloneOrderOptions,
    enabled: isOpen,
  });
  const { data: operations } = useQuery({
    queryKey: [operationQueryKey.options, 'entrada'],
    queryFn: () => listOperationOptions('entrada'),
    enabled: isOpen,
  });
  const providerOptions = (options?.providers ?? []).map((p) => ({ label: p.name, value: p.uuid }));
  const operationOptions = (operations ?? []).map((o) => ({ label: o.name, value: o.uuid }));
  const operationName = (uuid: string | null) =>
    (operations ?? []).find((o) => o.uuid === uuid)?.name ??
    order.items.find((item) => (item.operation?.uuid ?? order.operation?.uuid) === uuid)?.operation?.name ??
    (order.operation?.uuid === uuid ? order.operation?.name : null) ??
    '—';
  const isBonus = (uuid: string | null) => (operations ?? []).find((o) => o.uuid === uuid)?.generates_financial === false;
  // Produtos da Ordem (para incluir um item que não veio preenchido).
  const productOptions = [...new Set(lines.map((line) => line.product))].map((name) => ({ label: name, value: name }));

  // Ao abrir: a nota "lida" com as linhas que têm saldo (quantidade = saldo, preço = o da ordem).
  useEffect(() => {
    if (!isOpen) return;
    setNumber('');
    setSeries('1');
    setIssuedAt(format(new Date(), 'yyyy-MM-dd'));
    setProviderUuid(order.provider.uuid);
    setItems(
      lines
        .filter((line) => lineBalance(line) > 0)
        .map((line) => ({
          key: nextKey(),
          product: line.product,
          operation_uuid: line.operation_uuid,
          quantity: lineBalance(line),
          unit_price: line.unit_price,
        }))
    );
    setNewProduct(null);
    setNewOperation(null);
    setTried(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const match = matchInvoice({
    order_provider_uuid: order.provider.uuid,
    invoice_provider_uuid: providerUuid,
    invoice_number: number,
    invoice_series: series,
    existing: order.invoices.map((nf) => ({ number: nf.number, series: nf.series })),
    items,
    lines,
  });

  const setItem = (key: string, patch: Partial<InvoiceItemInput>) =>
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));

  const providerName = (uuid: string | null) => providerOptions.find((o) => o.value === uuid)?.label ?? '—';
  const blockText = match.block_reason
    ? text.blocked[match.block_reason]
        .replace('{invoice}', providerName(providerUuid))
        .replace('{order}', order.provider.name)
        .replace('{number}', number.trim())
        .replace('{series}', series.trim() || '1')
    : null;
  const aboveCount = match.rows.filter((row) => row.status === 'priceAbove').length;

  async function confirm() {
    setTried(true);
    if (!number.trim() || match.blocked || !providerUuid) return;
    setBusy(true);
    try {
      const result = await linkPurchaseOrderInvoice(order.uuid, {
        invoice: { number: number.trim(), series: series.trim() || '1', issued_at: issuedAt, provider_uuid: providerUuid },
        items: items.map((item) => ({
          product: item.product,
          operation_uuid: item.operation_uuid,
          quantity: Number(item.quantity) || 0,
          unit_price: Number(item.unit_price) || 0,
        })),
      });
      toaster.success({
        title: (result.status === STANDALONE_ORDER_STATUS.awaitingApproval ? text.approvalToast : text.linkedToast).replace(
          '{number}',
          number.trim()
        ),
      });
      await onDone(result);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  const checkText = (status: InvoiceItemStatus, diff: number | null) =>
    text.checks[status].replace('{diff}', Math.abs(diff ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 }));

  const columns: SimpleTableColumn[] = [
    { key: 'item', header: text.noteItem, sticky: true, minWidth: '220px' },
    { key: 'line', header: text.orderLine },
    { key: 'ordered', header: text.ordered, align: 'right' },
    { key: 'received', header: text.received, align: 'right' },
    { key: 'balance', header: text.balance, align: 'right' },
    { key: 'quantity', header: text.noteQuantity, minWidth: '120px' },
    { key: 'orderPrice', header: text.orderPrice, align: 'right' },
    { key: 'price', header: text.notePrice, minWidth: '150px' },
    { key: 'check', header: text.check, minWidth: '190px' },
    { key: 'actions', header: '', align: 'right' },
  ];
  const rows: SimpleTableRow[] = items.map((item, index) => {
    const row = match.rows[index];
    const lineIndex = row.line ? lines.findIndex((line) => line.uuid === row.line?.uuid) : -1;
    return {
      key: item.key,
      cells: {
        item: (
          <Box>
            <Flex gap={2} align="center" wrap="wrap">
              <Text fontWeight="medium">{item.product}</Text>
              {isBonus(item.operation_uuid) && <Badge label={proto.purchaseOrder.bonusTag} variant="info" />}
            </Flex>
            <Text fontSize="sm" color="fg.muted">
              {operationName(item.operation_uuid)}
            </Text>
          </Box>
        ),
        line: lineIndex >= 0 ? text.lineRef.replace('{n}', String(lineIndex + 1)) : '—',
        ordered: row.line ? qty(row.line.quantity) : '—',
        received: row.line ? qty(row.line.received_quantity) : '—',
        balance: row.line ? qty(row.balance) : '—',
        quantity: (
          <NumberInput
            name={`nf_qty_${item.key}`}
            aria-label={`${text.noteQuantity} — ${item.product}`}
            value={item.quantity}
            onValueChange={(value) => setItem(item.key, { quantity: value })}
            min={0}
          />
        ),
        orderPrice: row.line ? formatCurrencyBRL(row.line.unit_price) : '—',
        price: (
          <MaskedInput
            kind="currency"
            name={`nf_price_${item.key}`}
            aria-label={`${text.notePrice} — ${item.product}`}
            value={item.unit_price}
            onValueChange={(value) => setItem(item.key, { unit_price: value })}
            min={0}
          />
        ),
        check: (
          <Text fontSize="sm" fontWeight={row.status === 'ok' || row.status === 'empty' ? undefined : 'semibold'} color={STATUS_COLOR[row.status]}>
            {checkText(row.status, row.price_diff_percent)}
          </Text>
        ),
        actions: (
          <Button
            title={text.removeItem}
            variant="ghost"
            size="sm"
            type="button"
            onClick={() => setItems((current) => current.filter((i) => i.key !== item.key))}
          />
        ),
      },
    };
  });

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      // Alta fidelidade (onda F1 da fila fiscal, 02/12/2026): ~~parágrafo de explicação no corpo~~ → hint.
      title={
        <Flex as="span" align="center" gap="6px">
          {text.dialogTitle}
          <HintIcon label={text.description} size={14} />
        </Flex>
      }
      subtitle={`${proto.purchaseOrder.detailTitle} ${order.code} · ${order.provider.name}`}
      size="form"
      scrollableBody
      footer={
        <Flex gap={3} align="center" w="full" justify="flex-end" wrap="wrap">
          {tried && !number.trim() && (
            <Text fontSize="sm" color="fg.error" mr="auto">
              {text.numberRequired}
            </Text>
          )}
          <Button title={text.cancel} variant="secondary" type="button" onClick={onClose} />
          <Button
            title={match.needs_approval ? text.confirmForApproval : text.confirm}
            type="button"
            onClick={confirm}
            loading={busy}
            disabled={busy || match.blocked}
          />
        </Flex>
      }
    >
      <SimpleGrid columns={{ base: 1, md: 4 }} gap={4} mb={5}>
        <Input
          name="nf_number"
          label={text.number}
          value={number}
          onChange={(event) => setNumber(event.target.value)}
          error={tried && !number.trim() ? text.numberRequired : undefined}
          isRequired
        />
        <Input name="nf_series" label={text.series} value={series} onChange={(event) => setSeries(event.target.value)} />
        <Input
          name="nf_issued"
          label={text.issuedAt}
          type="date"
          value={issuedAt}
          onChange={(event) => setIssuedAt(event.target.value)}
        />
        <Select
          name="nf_provider"
          label={text.provider}
          options={providerOptions}
          value={providerOptions.find((o) => o.value === providerUuid) ?? null}
          onChange={(option) => setProviderUuid(option?.value ?? null)}
          noClearable
          isRequired
        />
      </SimpleGrid>

      <Text fontSize="md" fontWeight="semibold" color="strongText" mb={3}>
        {text.itemsTitle}
      </Text>
      <SimpleTable columns={columns} rows={rows} ariaLabel={text.itemsTitle} />

      {/* Item da nota que não veio preenchido: produto da ordem + operação (compra ou bonificação). */}
      <Flex gap={4} align="flex-end" mt={4} wrap="wrap">
        <Box minW="240px" flex="1">
          <Select
            name="nf_new_product"
            label={text.newItemProduct}
            options={productOptions}
            value={productOptions.find((o) => o.value === newProduct) ?? null}
            onChange={(option) => setNewProduct(option?.value ?? null)}
          />
        </Box>
        <Box minW="240px" flex="1">
          <Select
            name="nf_new_operation"
            label={text.newItemOperation}
            options={operationOptions}
            value={operationOptions.find((o) => o.value === newOperation) ?? null}
            onChange={(option) => setNewOperation(option?.value ?? null)}
          />
        </Box>
        <Button
          title={text.newItemAdd}
          variant="outline"
          type="button"
          disabled={!newProduct || !newOperation}
          onClick={() => {
            if (!newProduct || !newOperation) return;
            setItems((current) => [
              ...current,
              { key: nextKey(), product: newProduct, operation_uuid: newOperation, quantity: null, unit_price: null },
            ]);
            setNewProduct(null);
            setNewOperation(null);
          }}
        />
      </Flex>

      {blockText ? (
        <ParameterNotice>{blockText}</ParameterNotice>
      ) : match.needs_approval ? (
        <ParameterNotice>
          {text.approvalNotice
            .replace('{tolerance}', String(PRICE_TOLERANCE_PERCENT))
            .replace('{count}', String(aboveCount))}
        </ParameterNotice>
      ) : (
        <ParameterNotice tone="ok">{text.okNotice}</ParameterNotice>
      )}
      <Text fontSize="sm" color="fg.muted" mt={3}>
        {text.value.replace('{value}', formatCurrencyBRL(match.value))}
      </Text>
    </CustomDialog>
  );
}
