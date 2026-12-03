// src/pages/Fiscal/NfeEmitidas/prototype/NfeEventDialogs.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F6, 03/12/2026; não portar enquanto a API não existir) — eventos da nota autorizada
// (T-11, ESP-17 regras 1 a 3): cancelar com a confirmação REFORÇADA (C-05: resumo do que acontece, inclusive o
// título a receber, e a ciência explícita) e carta de correção com a confirmação simples. Motivo e texto com os
// limites de hoje (`nfe-event-limits.ts`), conferidos na tela e no simulador com a mesma frase. Sem prazo legal
// na tela: quem recusa fora do prazo é a SEFAZ, e a recusa aparece como veio.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Stack, Text } from '@chakra-ui/react';

import { Textarea } from '@/components/Form/Textarea';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { cancelNfe, correctNfe, type NfeDetail } from '@/pages/Fiscal/prototype/nfeService';

import {
  NFE_CANCEL_MOTIVO_MAX,
  NFE_CORRECTION_MOTIVO_MAX,
  NFE_EVENT_MOTIVO_MIN,
} from '../nfe-event-limits';
import { fill, money, useNfeAuthor } from './nfeView';

export type NfeEventKind = 'cancel' | 'correction';

export interface NfeEventDialogProps {
  kind: NfeEventKind | null;
  onClose: () => void;
  detail: NfeDetail;
  onDone: (detail: NfeDetail) => void | Promise<void>;
}

export function NfeEventDialog({ kind, onClose, detail, onDone }: NfeEventDialogProps) {
  const { languageGB } = useLanguage();
  const author = useNfeAuthor();
  const text = languageGB.nfeEmission;
  const E = text.events;

  const [value, setValue] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setValue('');
    setError(undefined);
  }, [kind]);

  const max = kind === 'correction' ? NFE_CORRECTION_MOTIVO_MAX : NFE_CANCEL_MOTIVO_MAX;
  const length = value.trim().length;

  const confirm = async () => {
    if (!kind) return;
    if (length < NFE_EVENT_MOTIVO_MIN) {
      setError(fill(E.errors.reasonMin, { min: NFE_EVENT_MOTIVO_MIN }));
      return;
    }
    if (length > max) {
      setError(fill(E.errors.reasonMax, { max }));
      return;
    }
    setSending(true);
    try {
      const next =
        kind === 'cancel'
          ? await cancelNfe(detail.uuid, value.trim(), author)
          : await correctNfe(detail.uuid, value.trim(), author);
      toaster.success({ title: kind === 'cancel' ? E.cancel.done : E.correction.done });
      await onDone(next);
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err) ?? undefined);
    } finally {
      setSending(false);
    }
  };

  const field = (
    <Textarea
      name={kind === 'correction' ? 'correction.text' : 'cancel.reason'}
      label={kind === 'correction' ? E.correction.textLabel : E.cancel.reasonLabel}
      placeholder={
        kind === 'correction' ? E.correction.textPlaceholder : E.cancel.reasonPlaceholder
      }
      isRequired
      maxLength={max}
      value={value}
      onChange={(event) => {
        setValue(event.target.value);
        if (error) setError(undefined);
      }}
      helperText={fill(E.counter, { count: length, max })}
      error={error}
    />
  );

  const number = detail.authorization?.number ?? detail.number ?? '';
  const recipient = detail.resolved.recipient?.name ?? '';

  return (
    <>
      <ProportionalConfirmDialog
        isOpen={kind === 'cancel'}
        onClose={onClose}
        onConfirm={confirm}
        action="cancel_invoice"
        title={E.cancel.title}
        description={
          <Stack gap={4}>
            <Text>{E.cancel.description}</Text>
            {field}
          </Stack>
        }
        summary={[
          fill(E.cancel.summaryNote, {
            number,
            recipient,
            total: money(detail.resolved.totals.total),
          }),
          detail.receivable ? E.cancel.summaryReceivable : E.cancel.summaryNoReceivable,
          E.cancel.summaryIrreversible,
        ]}
        confirmLabel={E.cancel.confirm}
        destructive
        loading={sending}
      />
      <ProportionalConfirmDialog
        isOpen={kind === 'correction'}
        onClose={onClose}
        onConfirm={confirm}
        action="correction_letter"
        title={E.correction.title}
        size="md"
        description={
          <Stack gap={4}>
            <Text>{E.correction.description}</Text>
            {field}
          </Stack>
        }
        confirmLabel={E.correction.confirm}
        loading={sending}
      />
    </>
  );
}
