// src/pages/Invoices/prototype/EntryManualItems.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026, front oficial; não portar) — os itens da nota DIGITADA na conferência, até confirmar:
// corrigir os campos do item (vai com o rascunho ou com a confirmação), remover (com confirmação; a nota fica com ao
// menos um item) e incluir item novo (grava na hora). Item de XML não tem nada disto.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { Input } from '@/components/Form/Input';
import { MoneyInput } from '@/components/Form/MoneyInput';
import { NumberInput } from '@/components/Form/NumberInput';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import type { ModuleReceivedDocuments } from '@/@types/language/module-received-documents';

import {
  MANUAL_DESCRIPTION_MAX,
  MANUAL_UNIT_MAX,
  type ManualNoteItemInput,
  type ManualNoteItemProblem,
  manualNoteItemProblems,
} from '@/pages/Fiscal/prototype/manualEntryRules';

const EMPTY_ITEM: ManualNoteItemInput = { description: '', unit: '', quantity: null, unit_price: null, discount: null };

/** A frase de cada campo inválido (a mesma da recusa do simulador). */
export const manualItemProblemText = (problem: ManualNoteItemProblem, text: ModuleReceivedDocuments): string => {
  const M = text.entry.manualItems;
  return {
    description: M.invalidDescription,
    unit: M.invalidUnit,
    quantity: M.invalidQuantity,
    unit_price: M.invalidPrice,
    discount: M.invalidDiscount,
  }[problem];
};

function ManualFields({
  name,
  value,
  onChange,
  showErrors,
  text,
}: {
  name: string;
  value: ManualNoteItemInput;
  onChange: (next: ManualNoteItemInput) => void;
  showErrors: boolean;
  text: ModuleReceivedDocuments;
}) {
  const M = text.entry.manualItems;
  const problems = showErrors ? manualNoteItemProblems(value) : [];
  const errorOf = (problem: ManualNoteItemProblem) =>
    problems.includes(problem) ? manualItemProblemText(problem, text) : undefined;
  const patch = (changes: Partial<ManualNoteItemInput>) => onChange({ ...value, ...changes });
  return (
    <SimpleGrid columns={{ base: 1, md: 7 }} gap={4} alignItems="start">
      <Box gridColumn={{ md: 'span 3' }}>
        <Input
          name={`${name}.description`}
          label={M.description}
          isRequired
          maxLength={MANUAL_DESCRIPTION_MAX}
          value={value.description}
          onChange={(event) => patch({ description: event.target.value })}
          error={errorOf('description')}
        />
      </Box>
      <Input
        name={`${name}.unit`}
        label={M.unit}
        isRequired
        maxLength={MANUAL_UNIT_MAX}
        value={value.unit}
        onChange={(event) => patch({ unit: event.target.value })}
        error={errorOf('unit')}
      />
      <NumberInput
        name={`${name}.quantity`}
        label={M.quantity}
        isRequired
        decimalPlaces={3}
        value={value.quantity}
        onValueChange={(next) => patch({ quantity: next })}
        error={errorOf('quantity')}
      />
      <MoneyInput
        name={`${name}.unit_price`}
        label={M.unitPrice}
        isRequired
        value={value.unit_price}
        onValueChange={(next) => patch({ unit_price: next })}
        error={errorOf('unit_price')}
      />
      <MoneyInput
        name={`${name}.discount`}
        label={M.discount}
        value={value.discount}
        onValueChange={(next) => patch({ discount: next })}
        error={errorOf('discount')}
      />
    </SimpleGrid>
  );
}

/** Os campos do item digitado e "Remover item". */
export function EntryManualItemFields({
  itemKey,
  value,
  onChange,
  isLastItem,
  busy,
  onRemove,
  text,
}: {
  itemKey: string;
  value: ManualNoteItemInput;
  onChange: (next: ManualNoteItemInput) => void;
  /** Só um item na nota: não dá para remover. */
  isLastItem: boolean;
  busy: boolean;
  onRemove: () => void;
  text: ModuleReceivedDocuments;
}) {
  const M = text.entry.manualItems;
  const hintId = `entry-item-${itemKey}-remove-hint`;
  return (
    <Stack gap={3} data-testid={`entry-manual-item-${itemKey}`}>
      <Text fontSize="sm" fontWeight="semibold">
        {M.editTitle}
      </Text>
      <ManualFields name={`items.${itemKey}.manual`} value={value} onChange={onChange} showErrors text={text} />
      <Flex justify="flex-end" align="center" gap={3} wrap="wrap">
        {isLastItem && (
          <Text fontSize="xs" color="fg.muted" id={hintId}>
            {M.removeLastHint}
          </Text>
        )}
        <Button
          title={M.remove}
          variant="outline_danger"
          size="sm"
          type="button"
          onClick={onRemove}
          disabled={isLastItem || busy}
          aria-describedby={isLastItem ? hintId : undefined}
        />
      </Flex>
    </Stack>
  );
}

/** "Incluir item": abre a linha nova; "Incluir" grava na hora. A recusa aparece ali mesmo. */
export function EntryManualItemAdd({
  busy,
  onAdd,
  text,
}: {
  busy: boolean;
  onAdd: (item: ManualNoteItemInput) => Promise<void>;
  text: ModuleReceivedDocuments;
}) {
  const M = text.entry.manualItems;
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<ManualNoteItemInput>(EMPTY_ITEM);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const close = () => {
    setOpen(false);
    setValue(EMPTY_ITEM);
    setTried(false);
    setError(null);
  };
  const submit = async () => {
    setTried(true);
    if (manualNoteItemProblems(value).length > 0) return;
    setSaving(true);
    setError(null);
    try {
      await onAdd(value);
      close();
    } catch (failure) {
      setError(extractApiErrorMessage(failure) || M.failed);
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <Flex>
        <Button title={M.add} action="add" variant="secondary" size="sm" type="button" onClick={() => setOpen(true)} disabled={busy} />
      </Flex>
    );
  }
  return (
    <Stack
      gap={3}
      p={4}
      borderWidth="1px"
      borderColor="semanticNeutral.200"
      borderRadius="lg"
      bg="cardBG"
      role="group"
      aria-label={M.addTitle}
    >
      <Text fontSize="sm" fontWeight="semibold">
        {M.addTitle}
      </Text>
      <ManualFields name="items.new" value={value} onChange={setValue} showErrors={tried} text={text} />
      {error && (
        <Text fontSize="sm" color="feedBack.errorMain" role="alert">
          {error}
        </Text>
      )}
      <Flex justify="flex-end" gap={2}>
        <Button title={M.cancel} variant="secondary" size="sm" type="button" onClick={close} disabled={saving} />
        <Button
          title={M.addConfirm}
          size="sm"
          type="button"
          onClick={() => void submit()}
          loading={saving}
          disabled={saving || busy}
        />
      </Flex>
    </Stack>
  );
}
