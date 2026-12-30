// src/pages/Administrativo/OrdensCompra/prototype/PhysicalConferenceDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (decisões do dono de 02/12/2026; não portar enquanto a API não existir)
// — "CONFERÊNCIA FÍSICA", o antigo recebimento: registra a CHEGADA (observação e
// as quantidades conferidas) SEM mexer no saldo — quem baixa o saldo é a nota
// vinculada. É opcional. Exceção: SERVIÇO sem nota ("Dar baixa sem nota").
//   - `PhysicalConferenceDialog`: o registro;
//   - `PhysicalConferencesSection`: a lista das conferências (aba Entrega).
// 29/12/2026 (front oficial): quem conferiu e a hora são do SISTEMA (~~"Conferido
// por" e a data informados~~); cada linha é um bloco com pedido, recebido,
// cancelado e saldo, a regra de como o saldo dela baixa e o que já foi conferido;
// ligar a baixa preenche a quantidade com o saldo; a diferença para o saldo só
// avisa (a baixa acima dele não passa).
// Regras em `purchaseOrderReceiving.ts` (com teste).
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';
import { format } from 'date-fns';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Textarea } from '@/components/Form/Textarea';
import { Badge } from '@/components/ui/Badge';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { HintIcon } from '@/components/ui/HintIcon';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { fillTemplate } from '@/pages/CadastrosBase/OperacoesFiscais/productFilterText';

import { RequestTabEmpty, RequestTabHeader } from '../../Solicitacao/RequestTabParts';

import {
  type PurchaseOrderConference,
  type PurchaseOrderEntity,
  purchaseOrderReceivingLines,
  registerPurchaseOrderConference,
} from './purchaseOrderEntity';
import { cancelledQuantity, lineBalance, lineIsFinancial } from './purchaseOrderLines';
import {
  canConcludeLine,
  concludeIssue,
  conferenceDifference,
  conferenceLines,
  validateConference,
} from './purchaseOrderReceiving';

const qty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 4 });
const dateTime = (iso: string) => format(new Date(iso), 'dd/MM/yyyy HH:mm');

function useConferenceTexts() {
  const { languageGB } = useLanguage();
  return languageGB.requestPurchases.requestPurchase.form.prototype.orderFlow;
}

type ConferenceTexts = ReturnType<typeof useConferenceTexts>['physicalConference'];

/** "2 abaixo do saldo de 6." — a mesma frase no diálogo e na aba Entrega. */
const differenceText = (text: ConferenceTexts, difference: number, balance: number) =>
  fillTemplate(difference < 0 ? text.differenceBelow : text.differenceAbove, {
    difference: qty(Math.abs(difference)),
    balance: qty(balance),
  });

type CheckLine = ReturnType<typeof purchaseOrderReceivingLines>[number] & {
  cost_mode: NonNullable<PurchaseOrderEntity['items'][number]['cost_mode']>;
  operation: string | null;
};

function CheckLineCard({
  line,
  previous,
  quantity,
  concludes,
  disabled,
  onQuantity,
  onConcludes,
}: {
  line: CheckLine;
  previous: { key: string; quantity: number; at: string; name: string; concluded: boolean }[];
  quantity: number | null;
  concludes: boolean;
  disabled: boolean;
  onQuantity: (value: number | null) => void;
  onConcludes: (value: boolean) => void;
}) {
  const flow = useConferenceTexts();
  const text = flow.physicalConference;
  const balance = lineBalance(line);
  const canConclude = canConcludeLine(line);
  const done = balance <= 0;
  const issue = concludeIssue(line, concludes, quantity);
  const difference = conferenceDifference(quantity, balance);

  const rule = done
    ? text.doneRule
    : canConclude
      ? text.serviceRule
      : line.operation
        ? fillTemplate(text.productRule, { operation: line.operation })
        : text.productRuleNoOperation;
  const issueText =
    issue === 'empty' ? text.concludeEmpty : issue === 'exceeds' ? fillTemplate(text.concludeExceeds, { balance: qty(balance) }) : undefined;

  // O efeito aparece antes de registrar: o que baixa (serviço) ou a diferença, que só avisa.
  const concluding = canConclude && concludes;
  const effect =
    difference === null || issue
      ? null
      : concluding
        ? fillTemplate(difference < 0 ? text.concludePartial : text.concludeFull, {
            quantity: qty(quantity ?? 0),
            remaining: qty(Math.abs(difference)),
          })
        : difference !== 0
          ? `${differenceText(text, difference, balance)} ${text.registerOnly}`
          : null;

  const figures = [
    { label: text.ordered, value: line.quantity },
    { label: text.received, value: line.received_quantity },
    ...(cancelledQuantity(line) > 0 ? [{ label: text.canceled, value: cancelledQuantity(line) }] : []),
    { label: text.balance, value: balance },
  ];

  return (
    <Box as="li" borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="lg" p={4} data-testid={`check-line-${line.uuid}`}>
      <Flex justify="space-between" align="flex-start" gap={3} wrap="wrap">
        <Flex gap={2} align="center" minW={0} wrap="wrap">
          <Text fontWeight="semibold">{line.product}</Text>
          {!lineIsFinancial(line) && <Badge label={flow.orderDetail.lines.bonus} variant="info" />}
        </Flex>
        {done && <Badge label={text.done} variant="success" />}
      </Flex>
      <Flex gap={6} mt={2} wrap="wrap">
        {figures.map((figure) => (
          <Box key={figure.label}>
            <Text fontSize="sm" color="fg.muted">
              {figure.label}
            </Text>
            <Text fontWeight="medium">{qty(figure.value)}</Text>
          </Box>
        ))}
      </Flex>
      <Text fontSize="sm" color="fg.muted" mt={2}>
        {rule}
      </Text>
      {previous.length > 0 && (
        <Box mt={2}>
          <Text fontSize="sm" color="fg.muted">
            {text.previous}
          </Text>
          {previous.map((check) => (
            <Text key={check.key} fontSize="sm">
              {`${fillTemplate(text.previousLine, { quantity: qty(check.quantity), date: dateTime(check.at), name: check.name })} (${
                check.concluded ? text.concluded : text.recorded
              })`}
            </Text>
          ))}
        </Box>
      )}
      <Flex mt={3} gap={4} direction={{ base: 'column', md: 'row' }} align={{ base: 'stretch', md: 'flex-end' }}>
        <Box w={{ base: 'full', md: '220px' }} flexShrink={0}>
          <MaskedInput
            kind="quantity"
            decimalPlaces={4}
            min={0}
            name={`conference_${line.uuid}`}
            label={text.quantity}
            aria-label={`${text.quantity} — ${line.product}`}
            value={quantity}
            onValueChange={onQuantity}
            error={issueText}
            disabled={disabled}
          />
        </Box>
        {canConclude && (
          <Box flex="1">
            <ToggleRow label={text.concludes} hint={text.concludesHint} checked={concludes} onChange={onConcludes} disabled={disabled} />
          </Box>
        )}
      </Flex>
      {effect && <BlockNotice tone={concluding ? 'info' : 'warn'} mt={3} reason={effect} />}
    </Box>
  );
}

export interface PhysicalConferenceDialogProps {
  isOpen: boolean;
  onClose: () => void;
  order: PurchaseOrderEntity;
  onDone: (result: PurchaseOrderEntity) => Promise<unknown> | void;
}

export function PhysicalConferenceDialog({ isOpen, onClose, order, onDone }: PhysicalConferenceDialogProps) {
  const flow = useConferenceTexts();
  const text = flow.physicalConference;
  const [note, setNote] = useState('');
  const [quantities, setQuantities] = useState<Record<string, number | null>>({});
  const [concludes, setConcludes] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setNote('');
    setQuantities({});
    setConcludes({});
    setFailure(null);
  }, [isOpen]);

  // Todas as linhas que não foram canceladas por inteiro (a concluída ainda aceita um registro).
  const lines: CheckLine[] = conferenceLines(
    purchaseOrderReceivingLines(order).map((line, index) => ({
      ...line,
      cost_mode: order.items[index].cost_mode ?? 'purchase',
      operation: order.items[index].operation?.name ?? order.operation?.name ?? null,
    }))
  );
  const items = lines.map((line) => ({
    item_uuid: line.uuid,
    quantity: quantities[line.uuid] ?? null,
    concludes: !!concludes[line.uuid] && canConcludeLine(line),
  }));
  const error = validateConference({ items }, lines);

  const setQuantity = (uuid: string, value: number | null) => setQuantities((current) => ({ ...current, [uuid]: value }));

  // Ligar preenche o "Conferido" vazio com o saldo; desligar só limpa se o valor ainda for o saldo.
  const toggleConclude = (line: CheckLine, checked: boolean) => {
    const current = quantities[line.uuid] ?? null;
    setConcludes((state) => ({ ...state, [line.uuid]: checked }));
    if (checked && !current) setQuantity(line.uuid, lineBalance(line));
    else if (!checked && current === lineBalance(line)) setQuantity(line.uuid, null);
  };

  const previousOf = (uuid: string) =>
    (order.conferences ?? []).flatMap((conference) =>
      conference.items
        .filter((item) => item.item_uuid === uuid)
        .map((item) => ({
          key: conference.uuid,
          quantity: item.quantity,
          at: conference.checked_at,
          name: conference.checked_by.name,
          concluded: item.concluded,
        }))
    );

  async function confirm() {
    if (error) return;
    setBusy(true);
    setFailure(null);
    try {
      const result = await registerPurchaseOrderConference(order.uuid, {
        note: note.trim() || null,
        items: items
          .filter((item) => (item.quantity ?? 0) > 0)
          .map((item) => ({ item_uuid: item.item_uuid, quantity: item.quantity as number, concludes: item.concludes })),
      });
      toaster.success({ title: text.title, description: text.success });
      await onDone(result);
      onClose();
    } catch (reason) {
      setFailure(extractApiErrorMessage(reason) ?? text.title);
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={
        <Flex as="span" align="center" gap="6px">
          {text.title}
          <HintIcon label={text.description} size={14} />
        </Flex>
      }
      subtitle={`${fillTemplate(flow.orderDetail.title, { code: order.code })} · ${order.provider.name}`}
      size="form"
      scrollableBody
      footer={
        <Flex gap={3} w="full" justify="flex-end">
          <Button title={flow.common.cancel} variant="secondary" type="button" onClick={onClose} disabled={busy} />
          <Button title={text.confirm} action="physical-check" type="button" onClick={confirm} loading={busy} disabled={busy || !!error} />
        </Flex>
      }
    >
      <Stack gap={4}>
        <Text fontWeight="semibold">{text.items}</Text>
        <Stack as="ul" gap={3} listStyleType="none" aria-label={text.items}>
          {lines.map((line) => (
            <CheckLineCard
              key={line.uuid}
              line={line}
              previous={previousOf(line.uuid)}
              quantity={quantities[line.uuid] ?? null}
              concludes={!!concludes[line.uuid]}
              disabled={busy}
              onQuantity={(value) => setQuantity(line.uuid, value)}
              onConcludes={(checked) => toggleConclude(line, checked)}
            />
          ))}
        </Stack>
        {error === 'items' && (
          <Text fontSize="sm" color="fg.muted">
            {text.nothingSelected}
          </Text>
        )}
        <Textarea
          name="conference_note"
          label={text.note}
          placeholder={text.notePlaceholder}
          value={note}
          maxLength={1000}
          rows={2}
          onChange={(event) => setNote(event.target.value)}
        />
        {failure && <BlockNotice mt={0} reason={failure} />}
      </Stack>
    </CustomDialog>
  );
}

/** Conferências físicas da Ordem (aba Entrega): quando, quem, o que chegou e a observação. */
export function PhysicalConferencesSection({ conferences = [] }: { conferences: PurchaseOrderConference[] | undefined }) {
  const text = useConferenceTexts().physicalConference;
  const columns: SimpleTableColumn[] = [
    { key: 'when', header: text.when },
    { key: 'who', header: text.who },
    { key: 'what', header: text.what, minWidth: '240px' },
    { key: 'note', header: text.note },
  ];
  const rows: SimpleTableRow[] = conferences.map((conference) => ({
    key: conference.uuid,
    cells: {
      when: dateTime(conference.checked_at),
      who: conference.checked_by.name,
      what: (
        <Flex direction="column" gap={1}>
          {conference.items.map((item) => {
            const balance = item.balance_before ?? 0;
            const difference = conferenceDifference(item.quantity, balance);
            return (
              <Box key={item.item_uuid}>
                <Text fontSize="sm">
                  {`${fillTemplate(text.itemLine, { item: item.name, quantity: qty(item.quantity) })}${item.concluded ? ` (${text.concluded})` : ''}`}
                </Text>
                {!!difference && (
                  <Text fontSize="sm" color="fg.muted">
                    {differenceText(text, difference, balance)}
                  </Text>
                )}
              </Box>
            );
          })}
        </Flex>
      ),
      note: <Text color="fg.muted">{conference.note || '—'}</Text>,
    },
  }));
  return (
    <Box mt={8}>
      <RequestTabHeader title={text.listTitle} count={conferences.length} />
      {rows.length ? (
        <SimpleTable columns={columns} rows={rows} ariaLabel={text.listTitle} />
      ) : (
        <RequestTabEmpty>{text.listEmpty}</RequestTabEmpty>
      )}
    </Box>
  );
}
