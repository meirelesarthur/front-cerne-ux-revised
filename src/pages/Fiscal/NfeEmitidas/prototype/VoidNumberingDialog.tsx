// src/pages/Fiscal/NfeEmitidas/prototype/VoidNumberingDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F6, 03/12/2026; não portar enquanto a API não existir) — inutilizar faixa de numeração
// (T-11, ESP-17 regra 4 e aceite 4): cinco campos (emissor, série, número inicial, número final, justificativa),
// conferidos enquanto a pessoa digita pela regra pura `voidNumberingRange` (a mesma do simulador, com a mesma
// frase): faixa com número já usado é recusada dizendo quais números e em que situação. Depois, a confirmação
// reforçada (C-05) com o resumo. Abre na lista das notas e no emissor (com o emissor já escolhido).
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import {
  VOID_JUSTIFICATION_MAX,
  type VoidRangeInput,
  voidRangeErrors,
  voidRangeProblems,
  type VoidRangeTexts,
} from '@/utils/voidNumberingRange';

import type { Option } from '@/@types/option';

import { issuerQueryKey } from '@/pages/Fiscal/prototype/issuerService';
import { getNfeVoidContext, nfeQueryKey, voidNfeRange } from '@/pages/Fiscal/prototype/nfeService';

import { downloadVoidReceipt } from './nfeFiles';
import { fill, useNfeAuthor } from './nfeView';

export interface VoidNumberingDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Emissor já escolhido (aberto no emissor). */
  issuerUuid?: string | null;
}

/** "" → `null`; o campo já só aceita dígitos. */
const digitsToNumber = (value: string): number | null => (value === '' ? null : Number(value));

const EMPTY: VoidRangeInput = {
  issuer_uuid: null,
  series: null,
  start: null,
  end: null,
  justification: '',
};

export function VoidNumberingDialog({ isOpen, onClose, issuerUuid }: VoidNumberingDialogProps) {
  const { languageGB } = useLanguage();
  const queryClient = useQueryClient();
  const author = useNfeAuthor();
  const text = languageGB.nfeEmission;
  const V = text.void;

  const [input, setInput] = useState<VoidRangeInput>(EMPTY);
  const [attempted, setAttempted] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const contextQuery = useQuery({
    queryKey: [nfeQueryKey.voids],
    queryFn: getNfeVoidContext,
    enabled: isOpen,
    refetchOnWindowFocus: false,
  });
  const context = contextQuery.data;
  const issuers = useMemo(() => context?.issuers ?? [], [context]);
  const issuer = issuers.find((i) => i.uuid === input.issuer_uuid) ?? null;

  // Cada abertura começa limpa, com o emissor (do emissor aberto ou o único) e a série padrão dele.
  useEffect(() => {
    if (!isOpen) return;
    setAttempted(false);
    setConfirmOpen(false);
    setInput({ ...EMPTY, issuer_uuid: issuerUuid ?? null });
  }, [isOpen, issuerUuid]);
  useEffect(() => {
    if (!isOpen || !issuers.length) return;
    setInput((current) => {
      const chosen =
        issuers.find((i) => i.uuid === current.issuer_uuid) ??
        (issuers.length === 1 ? issuers[0] : null);
      if (!chosen) return current;
      const series =
        current.series ?? chosen.series.find((s) => s.is_default && s.is_active)?.number ?? null;
      return { ...current, issuer_uuid: chosen.uuid, series };
    });
  }, [isOpen, issuers]);

  const texts = V.errors as VoidRangeTexts;
  const used =
    issuer && input.series !== null ? (context?.used[issuer.uuid]?.[input.series] ?? []) : [];
  const problems = voidRangeProblems(input, { series: issuer?.series ?? [], used });
  // Antes de "Continuar", só o que já dá para dizer enquanto digita (faixa invertida, número usado, limite).
  const visible = attempted
    ? problems
    : problems.filter((p) => p.code !== 'required' && p.code !== 'justification_min');
  const errors = voidRangeErrors(visible, texts);

  const issuerOptions: Option[] = issuers.map((i) => ({
    value: i.uuid,
    label: `${i.name} · ${i.uf ?? ''}`,
  }));
  const seriesOptions: Option[] = (issuer?.series ?? []).map((s) => ({
    value: String(s.number),
    label: fill(V.seriesOption, { number: s.number }),
  }));
  const series = issuer?.series.find((s) => s.number === input.series) ?? null;

  const patch = (next: Partial<VoidRangeInput>) => setInput((current) => ({ ...current, ...next }));

  const next = () => {
    setAttempted(true);
    if (problems.length === 0) setConfirmOpen(true);
  };

  const confirm = async () => {
    if (!issuer || input.series === null || input.start === null || input.end === null) return;
    setSending(true);
    try {
      const range = await voidNfeRange(
        {
          issuer_uuid: issuer.uuid,
          series: input.series,
          start: input.start,
          end: input.end,
          justification: (input.justification ?? '').trim(),
        },
        author
      );
      await queryClient.invalidateQueries({ queryKey: [nfeQueryKey.voids] });
      await queryClient.invalidateQueries({ queryKey: [issuerQueryKey.detail] });
      await queryClient.invalidateQueries({ queryKey: [issuerQueryKey.list] });
      toaster.success({
        title: V.done,
        description: fill(V.range, { start: range.start, end: range.end }),
        action: { label: text.actions.receipt, onClick: () => downloadVoidReceipt(range, text) },
      });
      setConfirmOpen(false);
      onClose();
    } catch (error) {
      setConfirmOpen(false);
      toaster.error({ title: V.title, description: extractApiErrorMessage(error) });
    } finally {
      setSending(false);
    }
  };

  const justificationLength = (input.justification ?? '').trim().length;

  return (
    <>
      <CustomDialog
        isOpen={isOpen && !confirmOpen}
        onClose={onClose}
        title={V.title}
        size="md"
        footer={
          <>
            <Button
              title={text.actions.cancel}
              variant="secondary"
              type="button"
              onClick={onClose}
            />
            <Button title={V.next} type="button" onClick={next} disabled={contextQuery.isLoading} />
          </>
        }
      >
        <Stack gap={4}>
          <Text fontSize="md" color="strongText">
            {V.description}
          </Text>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} alignItems="start">
            <Select
              name="void.issuer"
              label={V.fields.issuer}
              isRequired
              options={issuerOptions}
              loading={contextQuery.isLoading}
              isDisabled={!!issuerUuid}
              disablePortal
              noClearable
              value={issuerOptions.find((o) => o.value === input.issuer_uuid) ?? null}
              onChange={(selected) => {
                const chosen =
                  issuers.find((i) => i.uuid === (selected as Option | null)?.value) ?? null;
                patch({
                  issuer_uuid: chosen?.uuid ?? null,
                  series: chosen?.series.find((s) => s.is_default && s.is_active)?.number ?? null,
                });
              }}
              error={errors.issuer}
            />
            <Select
              name="void.series"
              label={V.fields.series}
              isRequired
              options={seriesOptions}
              disablePortal
              noClearable
              value={seriesOptions.find((o) => o.value === String(input.series)) ?? null}
              onChange={(selected) =>
                patch({
                  series: (selected as Option | null) ? Number((selected as Option).value) : null,
                })
              }
              helperText={series ? fill(V.lastNumber, { number: series.last_number }) : undefined}
              error={errors.series}
            />
            {/* Número da nota: só dígitos, sem separador de milhar. */}
            <MaskedInput
              kind="digits"
              name="void.start"
              label={V.fields.start}
              isRequired
              value={input.start === null ? '' : String(input.start)}
              onChange={(event) => patch({ start: digitsToNumber(event.target.value) })}
              error={errors.start}
            />
            <MaskedInput
              kind="digits"
              name="void.end"
              label={V.fields.end}
              isRequired
              value={input.end === null ? '' : String(input.end)}
              onChange={(event) => patch({ end: digitsToNumber(event.target.value) })}
              error={errors.end}
            />
          </SimpleGrid>
          <Textarea
            name="void.justification"
            label={V.fields.justification}
            isRequired
            placeholder={V.placeholders.justification}
            maxLength={VOID_JUSTIFICATION_MAX}
            value={input.justification ?? ''}
            onChange={(event) => patch({ justification: event.target.value })}
            helperText={fill(text.events.counter, {
              count: justificationLength,
              max: VOID_JUSTIFICATION_MAX,
            })}
            error={errors.justification}
          />
        </Stack>
      </CustomDialog>

      <ProportionalConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={confirm}
        action="void_numbering"
        title={V.confirmTitle}
        summary={[
          fill(V.summaryRange, {
            issuer: issuer?.name ?? '',
            series: input.series ?? '',
            start: input.start ?? '',
            end: input.end ?? '',
          }),
          V.summaryNotice,
          V.summaryIrreversible,
        ]}
        confirmLabel={V.confirm}
        destructive
        loading={sending}
      />
    </>
  );
}

export default VoidNumberingDialog;
