// src/pages/Administrativo/OrdensCompra/prototype/OrderActionDialogs.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, novidades do front oficial) — os diálogos das ações da Ordem:
//   - `CancelBalanceDialog`: quantidade a cancelar por linha com saldo e a
//     justificativa (~~o saldo inteiro da Ordem de uma vez~~);
//   - `EditDeliveryDialog`: previsão, destino, transportadora, descarga e
//     observação; o tipo de frete é só leitura (foi negociado na proposta);
//   - `EditInstallmentsDialog`: vencimento, forma e valor, com a soma fechando com
//     o total a pagar;
//   - `LinkCteDialog`: o CT-e recebido que baixa as linhas de frete, por valor;
//     acima do saldo, exige aceitar e fechar o frete.
// A recusa do servidor aparece no próprio diálogo.
// -----------------------------------------------------------------------------

import { type ReactNode, useEffect, useState } from 'react';

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { DateInput } from '@/components/DateInput';
import { Input } from '@/components/Form/Input';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Textarea } from '@/components/Form/Textarea';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { Checkbox } from '@/components/ui/checkbox';
import { HintIcon } from '@/components/ui/HintIcon';
import { Radio, RadioGroup } from '@/components/ui/radio';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { todayYmd } from '@/utils/fiscalCodeRules';
import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';

import { fillTemplate } from '@/pages/CadastrosBase/OperacoesFiscais/productFilterText';

import { RequestTabEmpty } from '../../Solicitacao/RequestTabParts';

import { cteAboveBalance, freightBalanceOf } from './orderGroups';
import {
  incompleteInstallmentErrors,
  type InstallmentRow,
  installmentsProblem,
  installmentsProblemText,
  visibleInstallmentErrors,
  withDefaultInstallment,
  withPercents,
} from './orderInstallments';
import { OrderInstallmentsEditor } from './OrderInstallmentsEditor';
import {
  cancelPurchaseOrderBalance,
  fetchOrderCtes,
  linkPurchaseOrderCte,
  type PurchaseOrderEntity,
  purchaseOrderEntityQueryKey,
  updatePurchaseOrderDelivery,
  updatePurchaseOrderInstallments,
} from './purchaseOrderEntity';
import { cancelBalanceProblem, lineBalance } from './purchaseOrderLines';

const qty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 4 });

export interface OrderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  order: PurchaseOrderEntity;
  onDone: (result: PurchaseOrderEntity) => Promise<unknown> | void;
}

function useOrderFlow() {
  const { languageGB } = useLanguage();
  return languageGB.requestPurchases.requestPurchase.form.prototype.orderFlow;
}

/** Envio de um diálogo: trava os botões, mostra a recusa e, no sucesso, avisa, recarrega e fecha. */
function useOrderSubmit({ onClose, onDone }: Pick<OrderDialogProps, 'onClose' | 'onDone'>, title: string, success: string) {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const submit = async (send: () => Promise<PurchaseOrderEntity>) => {
    setBusy(true);
    setFailure(null);
    try {
      const result = await send();
      await onDone(result);
      toaster.success({ title, description: success });
      onClose();
    } catch (error) {
      setFailure(extractApiErrorMessage(error) ?? title);
    } finally {
      setBusy(false);
    }
  };
  return { busy, failure, clearFailure: () => setFailure(null), submit };
}

/** Casca comum: Cancelar e a ação principal no rodapé; a recusa no fim do corpo. */
function OrderDialog({
  isOpen,
  onClose,
  title,
  subtitle,
  confirm,
  onConfirm,
  canConfirm,
  busy,
  failure,
  danger = false,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: string;
  confirm: string;
  onConfirm: () => void;
  canConfirm: boolean;
  busy: boolean;
  failure: string | null;
  danger?: boolean;
  children: ReactNode;
}) {
  const flow = useOrderFlow();
  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      size="form"
      scrollableBody
      footer={
        <Flex gap={3} justify="flex-end" w="full">
          <Button title={flow.common.cancel} variant="secondary" type="button" onClick={onClose} disabled={busy} />
          <Button
            title={confirm}
            variant={danger ? 'solid_danger' : undefined}
            type="button"
            onClick={onConfirm}
            loading={busy}
            disabled={busy || !canConfirm}
          />
        </Flex>
      }
    >
      {children}
      {failure && <BlockNotice reason={failure} />}
    </CustomDialog>
  );
}

// ---- Cancelar saldo -------------------------------------------------------------------------------------------

export function CancelBalanceDialog({ isOpen, onClose, order, onDone }: OrderDialogProps) {
  const flow = useOrderFlow();
  const text = flow.cancelBalance;
  const [quantities, setQuantities] = useState<Record<string, number | null>>({});
  const [justification, setJustification] = useState('');
  const { busy, failure, clearFailure, submit } = useOrderSubmit({ onClose, onDone }, text.title, text.success);

  useEffect(() => {
    if (!isOpen) return;
    setQuantities({});
    setJustification('');
    clearFailure();
  }, [isOpen]);

  const items = order.items.filter((item) => lineBalance(item) > 0);
  const lines = items.map((item) => ({ item_uuid: item.uuid, quantity: quantities[item.uuid] ?? 0 })).filter((line) => line.quantity > 0);
  const problem = cancelBalanceProblem(order.items, { lines, justification });

  const columns: SimpleTableColumn[] = [
    { key: 'line', header: text.line },
    { key: 'available', header: text.available, align: 'right' },
    { key: 'quantity', header: text.quantity, minWidth: '160px' },
  ];
  const rows: SimpleTableRow[] = items.map((item) => {
    const name = item.product ?? item.description;
    const above = (quantities[item.uuid] ?? 0) - lineBalance(item) > 0.00005;
    return {
      key: item.uuid,
      cells: {
        line: name,
        available: qty(lineBalance(item)),
        quantity: (
          <MaskedInput
            kind="quantity"
            decimalPlaces={4}
            min={0}
            name={`cancel_${item.uuid}`}
            aria-label={`${text.quantity} — ${name}`}
            value={quantities[item.uuid] ?? null}
            onValueChange={(value) => setQuantities((current) => ({ ...current, [item.uuid]: value }))}
            error={above ? flow.refusals.cancelAboveBalance : undefined}
          />
        ),
      },
    };
  });

  return (
    <OrderDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.title}
      subtitle={text.description}
      confirm={text.confirm}
      onConfirm={() => submit(() => cancelPurchaseOrderBalance(order.uuid, { lines, justification: justification.trim() }))}
      canConfirm={problem === null}
      busy={busy}
      failure={failure}
      danger
    >
      <Stack gap={4}>
        <SimpleTable columns={columns} rows={rows} ariaLabel={text.title} />
        {problem === 'nothing' && (
          <Text fontSize="sm" color="fg.muted">
            {text.nothingSelected}
          </Text>
        )}
        <Textarea
          name="justification"
          label={text.justification}
          value={justification}
          maxLength={600}
          rows={3}
          onChange={(event) => setJustification(event.target.value)}
          isRequired
        />
      </Stack>
    </OrderDialog>
  );
}

// ---- Editar entrega -------------------------------------------------------------------------------------------

export function EditDeliveryDialog({ isOpen, onClose, order, onDone }: OrderDialogProps) {
  const flow = useOrderFlow();
  const text = flow.orderDetail.deliveryDialog;
  const fields = flow.standalone.delivery;
  const toDraft = () => ({
    forecast: order.delivery_forecast?.slice(0, 10) ?? null,
    place: order.delivery?.place ?? '',
    carrier: order.delivery?.carrier ?? '',
    needs_unloading: order.delivery?.needs_unloading ?? false,
    note: order.delivery?.note ?? '',
  });
  const [draft, setDraft] = useState(toDraft);
  const { busy, failure, clearFailure, submit } = useOrderSubmit({ onClose, onDone }, text.title, text.success);
  const patch = (next: Partial<typeof draft>) => setDraft((current) => ({ ...current, ...next }));

  useEffect(() => {
    if (!isOpen) return;
    setDraft(toDraft());
    clearFailure();
  }, [isOpen]);

  const freight = order.delivery?.freight_type ? fields[order.delivery.freight_type === 'CIF' ? 'cif' : 'fob'] : '—';

  return (
    <OrderDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.title}
      confirm={text.save}
      onConfirm={() =>
        submit(() =>
          updatePurchaseOrderDelivery(order.uuid, {
            delivery_forecast: draft.forecast,
            place: draft.place.trim(),
            carrier: draft.carrier.trim() || null,
            needs_unloading: draft.needs_unloading,
            note: draft.note.trim() || null,
          })
        )
      }
      canConfirm
      busy={busy}
      failure={failure}
    >
      <Stack gap={5}>
        <SimpleGrid columns={{ base: 1, md: 2 }} columnGap={5} rowGap={5} alignItems="start">
          <Box>
            <DateInput
              label={flow.orderDetail.fields.forecast}
              value={draft.forecast}
              onChange={(forecast) => patch({ forecast })}
              disabled={busy}
              disablePortal
            />
            {/* Data passada só avisa, como na criação da avulsa. */}
            {draft.forecast && draft.forecast < todayYmd() && (
              <Text fontSize="sm" color="orange.600" mt={1}>
                {flow.standalone.forecastPast}
              </Text>
            )}
          </Box>
          <InputReadOnly label={fields.freightType} value={freight} tooltip={text.freightLocked} />
          <Input
            name="delivery_place"
            label={fields.place}
            value={draft.place}
            maxLength={255}
            onChange={(event) => patch({ place: event.target.value })}
          />
          <Input
            name="delivery_carrier"
            label={fields.carrier}
            value={draft.carrier}
            maxLength={255}
            onChange={(event) => patch({ carrier: event.target.value })}
          />
        </SimpleGrid>
        <Input
          name="delivery_note"
          label={fields.note}
          value={draft.note}
          maxLength={2000}
          onChange={(event) => patch({ note: event.target.value })}
        />
        <ToggleRow label={fields.unloading} checked={draft.needs_unloading} onChange={(needs_unloading) => patch({ needs_unloading })} />
      </Stack>
    </OrderDialog>
  );
}

// ---- Editar parcelas ------------------------------------------------------------------------------------------

export function EditInstallmentsDialog({ isOpen, onClose, order, onDone }: OrderDialogProps) {
  const flow = useOrderFlow();
  const text = flow.installments;
  const total = order.order_total ?? order.total;
  const topMethod = order.payment?.payment_method ?? null;
  const [rows, setRows] = useState<InstallmentRow[]>([]);
  const { busy, failure, clearFailure, submit } = useOrderSubmit({ onClose, onDone }, text.title, text.success);

  useEffect(() => {
    if (!isOpen) return;
    setRows(
      withDefaultInstallment(
        withPercents(
          (order.payment?.installments ?? []).map((row) => ({
            due_date: row.due_date.slice(0, 10),
            value: row.value,
            payment_method: row.payment_method ?? topMethod,
          })),
          total
        )
      )
    );
    clearFailure();
  }, [isOpen]);

  const problem = installmentsProblem(rows, total, order.date);
  const incomplete = Object.keys(incompleteInstallmentErrors(rows, text)).length > 0;
  // Incompleta ou soma diferente já aparece no editor; vencimento antes da Ordem precisa da frase.
  const reason = problem?.kind === 'beforeOrder' ? installmentsProblemText(problem, flow.refusals, formatCurrencyBRL) : null;

  return (
    <OrderDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.title}
      confirm={text.save}
      onConfirm={() =>
        submit(() =>
          updatePurchaseOrderInstallments(
            order.uuid,
            rows.map((row) => ({ due_date: row.due_date, value: row.value, payment_method: row.payment_method ?? topMethod }))
          )
        )
      }
      canConfirm={!problem && !incomplete}
      busy={busy}
      failure={failure ?? reason}
    >
      <OrderInstallmentsEditor
        rows={rows}
        onChange={setRows}
        expectedTotal={total}
        disabled={busy}
        defaultPaymentMethod={topMethod}
        errors={visibleInstallmentErrors(rows, text)}
        insideDialog
      />
    </OrderDialog>
  );
}

// ---- Vincular CT-e --------------------------------------------------------------------------------------------

export function LinkCteDialog({ isOpen, onClose, order, onDone }: OrderDialogProps) {
  const flow = useOrderFlow();
  const text = flow.serviceInPurchase.cte;
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [accept, setAccept] = useState(false);
  const { busy, failure, clearFailure, submit } = useOrderSubmit({ onClose, onDone }, text.title, text.success);

  useEffect(() => {
    if (!isOpen) return;
    setSearch('');
    setSelected(null);
    setAccept(false);
    clearFailure();
  }, [isOpen]);

  const { data: options = [], isError, isPending } = useQuery({
    queryKey: [...purchaseOrderEntityQueryKey.detail(order.uuid), 'ctes', search.trim()],
    queryFn: () => fetchOrderCtes(order.uuid, search.trim()),
    enabled: isOpen,
  });

  const freightBalance = freightBalanceOf(order.items);
  const chosen = options.find((cte) => cte.uuid === selected) ?? null;
  const above = !!chosen && cteAboveBalance(chosen.value, freightBalance);

  const columns: SimpleTableColumn[] = [
    { key: 'number', header: text.columns.number },
    { key: 'carrier', header: text.columns.carrier, minWidth: '180px' },
    { key: 'issued', header: text.columns.issued },
    { key: 'value', header: text.columns.value, align: 'right' },
  ];
  const rows: SimpleTableRow[] = options.map((cte) => ({
    key: cte.uuid,
    cells: {
      number: (
        <Radio value={cte.uuid} disabled={busy}>
          {fillTemplate(text.label, { number: cte.number, series: cte.series })}
        </Radio>
      ),
      carrier: cte.carrier,
      issued: formatDate(cte.issued_at),
      value: formatCurrencyBRL(cte.value),
    },
  }));

  return (
    <OrderDialog
      isOpen={isOpen}
      onClose={onClose}
      title={
        <Flex as="span" align="center" gap="6px">
          {text.title}
          <HintIcon label={text.description} size={14} />
        </Flex>
      }
      confirm={text.confirm}
      onConfirm={() => chosen && submit(() => linkPurchaseOrderCte(order.uuid, chosen.uuid, above && accept))}
      canConfirm={!!chosen && (!above || accept)}
      busy={busy}
      failure={failure}
    >
      <Stack gap={4}>
        <Text fontWeight="semibold">{fillTemplate(text.freightBalance, { value: formatCurrencyBRL(freightBalance) })}</Text>
        <Input
          name="cte_search"
          placeholder={text.search}
          aria-label={text.search}
          value={search}
          maxLength={100}
          onChange={(event) => setSearch(event.target.value)}
        />
        {isError ? (
          <BlockNotice mt={0} reason={text.loadError} />
        ) : rows.length > 0 ? (
          <RadioGroup
            value={selected}
            onValueChange={(details: { value: string | null }) => {
              setSelected(details.value);
              setAccept(false);
            }}
          >
            <SimpleTable columns={columns} rows={rows} ariaLabel={text.title} />
          </RadioGroup>
        ) : (
          !isPending && <RequestTabEmpty>{text.empty}</RequestTabEmpty>
        )}
        {chosen && above && (
          <Box>
            <BlockNotice
              mt={0}
              reason={fillTemplate(text.aboveBalance, {
                cte: formatCurrencyBRL(chosen.value),
                balance: formatCurrencyBRL(freightBalance),
              })}
            />
            <Box mt={3}>
              <Checkbox
                checked={accept}
                onCheckedChange={(details: { checked: boolean | 'indeterminate' }) => setAccept(details.checked === true)}
                disabled={busy}
              >
                {text.accept}
              </Checkbox>
            </Box>
          </Box>
        )}
      </Stack>
    </OrderDialog>
  );
}
