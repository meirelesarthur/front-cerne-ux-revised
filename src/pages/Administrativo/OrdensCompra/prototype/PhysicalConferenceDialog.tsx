// src/pages/Administrativo/OrdensCompra/prototype/PhysicalConferenceDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (decisões do dono de 02/12/2026; não portar enquanto a API não existir)
// — "CONFERÊNCIA FÍSICA", o antigo recebimento: registra a CHEGADA (quem
// conferiu, quando, observação e as quantidades conferidas) SEM mexer no saldo —
// quem baixa o saldo é a nota vinculada. É opcional. Premissa: para SERVIÇO sem
// nota, é o único jeito de concluir a linha — marcado "concluir", a quantidade
// conferida baixa o saldo da linha de serviço.
//   - `PhysicalConferenceDialog`: o registro;
//   - `PhysicalConferencesSection`: a lista das conferências (aba Entrega).
// Regras em `purchaseOrderReceiving.ts` (`validateConference`,
// `conferenceReceipt`, `conferenceCanConclude`; com teste).
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Input } from '@/components/Form/Input';
import { NumberInput } from '@/components/Form/NumberInput';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { Badge } from '@/components/ui/Badge';
import { HintIcon } from '@/components/ui/HintIcon';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';

import formatDate from '@/utils/formatDate';

import { RequestTabEmpty, RequestTabHeader } from '../../Solicitacao/RequestTabParts';

import {
  fetchStandaloneOrderOptions,
  type PurchaseOrderConference,
  type PurchaseOrderEntity,
  purchaseOrderEntityQueryKey,
  purchaseOrderReceivingLines,
  registerPurchaseOrderConference,
} from './purchaseOrderEntity';
import { lineBalance, lineIsFinancial } from './purchaseOrderLines';
import { conferenceCanConclude, validateConference } from './purchaseOrderReceiving';

const qty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

function useConferenceTexts() {
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  return { text: proto.conference, proto };
}

export interface PhysicalConferenceDialogProps {
  isOpen: boolean;
  onClose: () => void;
  order: PurchaseOrderEntity;
  onDone: (result: PurchaseOrderEntity) => Promise<void> | void;
}

export function PhysicalConferenceDialog({ isOpen, onClose, order, onDone }: PhysicalConferenceDialogProps) {
  const { text, proto } = useConferenceTexts();
  const [checkedBy, setCheckedBy] = useState<string | null>(null);
  const [checkedAt, setCheckedAt] = useState('');
  const [note, setNote] = useState('');
  const [quantities, setQuantities] = useState<Record<string, number | null>>({});
  const [concludes, setConcludes] = useState<Record<string, boolean>>({});
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  const { data: options } = useQuery({
    queryKey: [...purchaseOrderEntityQueryKey.list, 'options'],
    queryFn: fetchStandaloneOrderOptions,
    enabled: isOpen,
  });
  const peopleOptions = (options?.people ?? []).map((p) => ({ label: p.name, value: p.uuid }));

  // Linhas que ainda esperam chegada (não canceladas), com onde nasce o custo (serviço conclui).
  const lines = purchaseOrderReceivingLines(order)
    .map((line, index) => ({ ...line, cost_mode: order.items[index].cost_mode ?? 'purchase', item: order.items[index] }))
    .filter((line) => !line.cancelled && lineBalance(line) > 0);

  useEffect(() => {
    if (!isOpen) return;
    setCheckedBy(null);
    setCheckedAt(format(new Date(), 'yyyy-MM-dd'));
    setNote('');
    setQuantities({});
    setConcludes({});
    setTried(false);
  }, [isOpen]);

  const items = lines.map((line) => ({
    item_uuid: line.uuid,
    quantity: quantities[line.uuid] ?? null,
    concludes: !!concludes[line.uuid] && conferenceCanConclude(line.cost_mode),
  }));
  const error = validateConference({ checked_by_uuid: checkedBy, checked_at: checkedAt, items }, lines);

  async function confirm() {
    setTried(true);
    if (error || !checkedBy) return;
    setBusy(true);
    try {
      const result = await registerPurchaseOrderConference(order.uuid, {
        checked_by_uuid: checkedBy,
        checked_at: checkedAt,
        note: note.trim() || null,
        items: items
          .filter((item) => (Number(item.quantity) || 0) > 0)
          .map((item) => ({ item_uuid: item.item_uuid, quantity: Number(item.quantity) || 0, concludes: item.concludes })),
      });
      toaster.success({ title: text.toast });
      await onDone(result);
      onClose();
    } finally {
      setBusy(false);
    }
  }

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
      size="lg"
      scrollableBody
      footer={
        <Flex gap={3} align="center" w="full" justify="flex-end" wrap="wrap">
          {tried && error && (
            <Text fontSize="sm" color="fg.error" mr="auto">
              {text.errors[error]}
            </Text>
          )}
          <Button title={text.cancel} variant="secondary" type="button" onClick={onClose} />
          <Button title={text.confirm} type="button" onClick={confirm} loading={busy} disabled={busy} />
        </Flex>
      }
    >
      <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} mb={4}>
        <Select
          name="conference_by"
          label={text.checkedBy}
          options={peopleOptions}
          value={peopleOptions.find((o) => o.value === checkedBy) ?? null}
          onChange={(option) => setCheckedBy(option?.value ?? null)}
          error={tried && error === 'person' ? text.errors.person : undefined}
          isRequired
        />
        <Input
          name="conference_at"
          label={text.checkedAt}
          type="date"
          value={checkedAt}
          onChange={(event) => setCheckedAt(event.target.value)}
          error={tried && error === 'date' ? text.errors.date : undefined}
          isRequired
        />
      </SimpleGrid>
      <Textarea
        name="conference_note"
        label={text.note}
        placeholder={text.notePlaceholder}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        rows={2}
      />
      <Text fontSize="sm" fontWeight="semibold" mt={5} mb={2}>
        {text.items}
      </Text>
      <Flex direction="column" gap={2}>
        {lines.map((line) => {
          const canConclude = conferenceCanConclude(line.cost_mode);
          return (
            <Box key={line.uuid} px={3} py={2} borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="lg">
              <Flex align="center" gap={3}>
                <Box flex="1" minW={0}>
                  <Flex gap={2} align="center" minW={0}>
                    <Text fontWeight="medium" lineClamp="1">
                      {line.product}
                    </Text>
                    {!lineIsFinancial(line) && <Badge label={proto.purchaseOrder.bonusTag} variant="info" />}
                  </Flex>
                  <Text fontSize="sm" color="fg.muted">
                    {[line.item.operation?.name ?? order.operation?.name, `${text.balance}: ${qty(lineBalance(line))}`]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </Box>
                <Box w="140px">
                  <NumberInput
                    name={`conference_${line.uuid}`}
                    aria-label={`${text.items} — ${line.product}`}
                    value={quantities[line.uuid] ?? null}
                    onValueChange={(value) => setQuantities((current) => ({ ...current, [line.uuid]: value }))}
                    min={0}
                  />
                </Box>
              </Flex>
              {/* Premissa (02/12/2026): só o serviço sem nota conclui a linha pela conferência. */}
              {canConclude && (
                <Box mt={2}>
                  <ToggleRow
                    label={text.concludes}
                    hint={text.concludesHint}
                    checked={!!concludes[line.uuid]}
                    onChange={(value) => setConcludes((current) => ({ ...current, [line.uuid]: value }))}
                  />
                </Box>
              )}
            </Box>
          );
        })}
      </Flex>
    </CustomDialog>
  );
}

/** Conferências físicas da Ordem (aba Entrega): quando, quem, o que e a observação. */
export function PhysicalConferencesSection({ conferences = [] }: { conferences: PurchaseOrderConference[] | undefined }) {
  const { text } = useConferenceTexts();
  const columns: SimpleTableColumn[] = [
    { key: 'when', header: text.when },
    { key: 'who', header: text.who },
    { key: 'what', header: text.what, minWidth: '240px' },
    { key: 'note', header: text.note },
  ];
  const rows: SimpleTableRow[] = conferences.map((c) => ({
    key: c.uuid,
    cells: {
      when: formatDate(c.checked_at),
      who: c.checked_by.name,
      what: (
        <Flex direction="column" gap={1}>
          {c.items.map((item) => (
            <Text key={item.item_uuid} fontSize="sm">
              {`${item.name}: ${qty(item.quantity)}${item.concluded ? ` (${text.concluded})` : ''}`}
            </Text>
          ))}
        </Flex>
      ),
      note: <Text color="fg.muted">{c.note || '—'}</Text>,
    },
  }));
  return (
    <Box mt={8}>
      <RequestTabHeader title={text.title} count={conferences.length} />
      {rows.length ? <SimpleTable columns={columns} rows={rows} ariaLabel={text.title} /> : <RequestTabEmpty>{text.empty}</RequestTabEmpty>}
    </Box>
  );
}
