// src/pages/BaseRegistrations/TaxReform/shared/TaxReformDialogs.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma (porte do front oficial, ajustes fiscais 18-21/12/2026) — os diálogos das ações sobre uma linha:
//   - `TaxReformReasonDialog`: a casca comum (o que acontece + Motivo obrigatório + recusa do servidor), sobre o
//     `CustomDialog` e o `Textarea` do kit. Usada também pelo "Desligar" CST da classe;
//   - `TaxReformStatusDialog`: ativar ou inativar, com motivo;
//   - `TaxReformDiffDialog`: compara a cópia da empresa com o padrão da GB, campo a campo;
//   - `TaxReformAdoptDialog`: "Adotar o padrão" numa linha ou em todas as avisadas, com o antes e o depois e o motivo;
//   - `TaxReformRestoreDialog`: restaura uma alteração do histórico, com motivo.
// No oficial eles passam pelo `ChangeSaveDialog`; aqui a casca é própria porque o painel de impacto do kit fala de
// notas e cadastros afetados (frase padrão do fiscal), e estas ações não têm contagem.
// -----------------------------------------------------------------------------

import { type ReactNode, useEffect, useState } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Textarea } from '@/components/Form/Textarea';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import type { TaxReformHistoryEntry, TaxReformRow, TaxReformStatus } from '@/@types/v2/TaxReform';

import { readTaxReformError } from './taxReformErrors';
import type { TaxReformResourceConfig } from './taxReformFields';
import { describeHistoryChange, formatFieldValue } from './taxReformFormat';
import { useTaxReformDiff, useTaxReformMutations } from './useTaxReform';
import { useTaxReformContext } from './useTaxReformContext';

/** Recusa devolvida ao diálogo: no motivo ou no rodapé. */
export interface TaxReformDialogProblem {
  reason?: string;
  server?: string;
}

export interface TaxReformReasonDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** O que acontece (linhas curtas). */
  lines?: string[];
  linesLoading?: boolean;
  /** Aviso antes do motivo (ex.: a nota do "Desligar"). */
  notice?: string;
  /** Conteúdo depois do motivo (ex.: "Em uso em:"). */
  after?: ReactNode;
  confirmLabel: string;
  /** Desliga o botão de confirmar (ex.: cópia da empresa ainda não pronta). */
  confirmDisabled?: boolean;
  onConfirm: (reason: string) => Promise<TaxReformDialogProblem | null>;
  testId?: string;
}

export function TaxReformReasonDialog({
  isOpen,
  onClose,
  title,
  subtitle,
  lines = [],
  linesLoading,
  notice,
  after,
  confirmLabel,
  confirmDisabled,
  onConfirm,
  testId = 'tax-reform-reason-dialog',
}: TaxReformReasonDialogProps) {
  const { text, kit } = useTaxReformContext();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | undefined>();

  useEffect(() => {
    if (!isOpen) return;
    setReason('');
    setReasonError(undefined);
    setServerError(undefined);
  }, [isOpen]);

  async function confirm() {
    if (!reason.trim()) {
      setReasonError(kit.changeLog.errors.reason);
      return;
    }
    setReasonError(undefined);
    setServerError(undefined);
    setBusy(true);
    try {
      const problem = await onConfirm(reason.trim());
      if (!problem) return;
      setReasonError(problem.reason);
      setServerError(problem.server);
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      size="md"
      preventCloseOnOutside
      footer={
        <Flex gap={3}>
          <Button title={text.actions.cancel} variant="secondary" type="button" onClick={onClose} disabled={busy} />
          <Button
            title={confirmLabel}
            type="button"
            onClick={confirm}
            loading={busy}
            disabled={busy || confirmDisabled}
            data-testid={`${testId}-confirm`}
          />
        </Flex>
      }
    >
      <Stack gap={4} data-testid={testId}>
        {notice && <BlockNotice reason={notice} mt={0} />}
        {linesLoading ? (
          <Flex justify="center" py={4}>
            <Spinner size="sm" />
          </Flex>
        ) : (
          lines.length > 0 && (
            <Stack as="ul" gap={1} pl={5} fontSize="md" color="strongText">
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </Stack>
          )
        )}
        <Textarea
          name={`${testId}-reason`}
          label={kit.changeLog.reasonLabel}
          placeholder={kit.changeLog.reasonPlaceholder}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          isRequired
          error={reasonError}
          rows={3}
          maxLength={500}
          data-testid={`${testId}-reason`}
        />
        {serverError && (
          <Text color="fg.error" fontSize="sm" role="alert" data-testid={`${testId}-server-error`}>
            {serverError}
          </Text>
        )}
        {after}
      </Stack>
    </CustomDialog>
  );
}

// Converte a recusa do servidor no que o diálogo mostra (motivo no campo, o resto no rodapé).
function useProblemOf(config: TaxReformResourceConfig) {
  const { text, kit } = useTaxReformContext();
  return (error: unknown): TaxReformDialogProblem => {
    const problem = readTaxReformError(error, config.fields, text.errors);
    return problem.reason ? { reason: kit.changeLog.errors.reason } : { server: problem.message };
  };
}

interface BaseProps {
  isOpen: boolean;
  onClose: () => void;
  config: TaxReformResourceConfig;
}

// ---------------------------------------------------------------- situação
export function TaxReformStatusDialog({
  isOpen,
  onClose,
  config,
  row,
  target,
}: BaseProps & { row: TaxReformRow | null; target: TaxReformStatus }) {
  const { text } = useTaxReformContext();
  const mutations = useTaxReformMutations(config.resource);
  const problemOf = useProblemOf(config);
  if (!row) return null;
  const statusText = text.status as Record<TaxReformStatus, string>;
  const lines = [
    text.statusChange.impact
      .replace('{row}', config.rowLabel(row))
      .replace('{from}', statusText[row.status] ?? row.status)
      .replace('{to}', statusText[target]),
    target === 'active' ? text.statusChange.activateNote : text.statusChange.deactivateNote,
  ];

  async function confirm(reason: string) {
    try {
      await mutations.setStatus.mutateAsync({ uuid: (row as TaxReformRow).uuid, status: target, reason });
      toaster.success({ title: config.tableName, description: text.toasts.statusChanged });
      onClose();
      return null;
    } catch (error) {
      return problemOf(error);
    }
  }

  return (
    <TaxReformReasonDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.statusChange.title}
      subtitle={config.rowLabel(row)}
      lines={lines}
      confirmLabel={target === 'active' ? text.actions.activate : text.actions.deactivate}
      onConfirm={confirm}
      testId="tax-reform-status"
    />
  );
}

// ---------------------------------------------------------------- comparação
export function TaxReformDiffDialog({
  isOpen,
  onClose,
  config,
  row,
  canAdopt,
  onAdopt,
}: BaseProps & {
  row: TaxReformRow | null;
  /** Mostra o botão "Adotar o padrão" (quem pode gravar e a linha tem padrão). */
  canAdopt: boolean;
  onAdopt: (row: TaxReformRow) => void;
}) {
  const { text, format } = useTaxReformContext();
  const created = row?.row_state === 'created';
  const diff = useTaxReformDiff(config.resource, isOpen && row && !created ? row.uuid : null);
  const fieldOf = (name: string) => config.fields.find((field) => field.name === name) ?? null;
  const items = (diff.data?.fields ?? []).filter((field) => field.field !== 'status' || field.changed);
  const hasDifferences = items.some((field) => field.changed);

  let body: ReactNode;
  if (created) {
    body = (
      <Text fontSize="md" color="fg.muted" data-testid="tax-reform-diff-created">
        {text.diff.createdNote}
      </Text>
    );
  } else if (diff.isLoading) {
    body = (
      <Flex justify="center" py={6}>
        <Spinner />
      </Flex>
    );
  } else if (diff.isError) {
    body = (
      <Text fontSize="md" color="fg.error" role="alert">
        {text.diff.loadError}
      </Text>
    );
  } else {
    body = (
      <Stack gap={3}>
        {!hasDifferences && (
          <Text fontSize="md" color="fg.muted">
            {text.diff.noDifferences}
          </Text>
        )}
        <SimpleTable
          ariaLabel={text.diff.title}
          columns={[
            { key: 'field', header: text.diff.field },
            { key: 'standard', header: text.diff.standard },
            { key: 'mine', header: text.diff.mine },
            { key: 'state', header: '' },
          ]}
          rows={items.map((item) => {
            const field = fieldOf(item.field);
            return {
              key: item.field,
              cells: {
                field: (
                  <Text fontWeight="medium" data-testid={`diff-row-${item.field}`}>
                    {field?.label ?? item.field}
                  </Text>
                ),
                standard: formatFieldValue(field, item.standard, format),
                mine: formatFieldValue(field, item.mine, format),
                state: (
                  <Text color={item.changed ? 'feedBack.warnText' : 'fg.muted'} fontWeight={item.changed ? 'semibold' : undefined}>
                    {item.changed ? text.diff.changed : text.diff.same}
                  </Text>
                ),
              },
            };
          })}
        />
      </Stack>
    );
  }

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.diff.title}
      subtitle={row ? config.rowLabel(row) : undefined}
      size="lg"
      footer={
        <Flex gap={3}>
          <Button title={text.actions.close} variant="secondary" type="button" onClick={onClose} />
          {canAdopt && row && !created && hasDifferences && (
            <Button title={text.actions.adopt} type="button" onClick={() => onAdopt(row)} data-testid="tax-reform-diff-adopt" />
          )}
        </Flex>
      }
    >
      <Stack gap={3} data-testid="tax-reform-diff">
        {row?.row_state === 'default_changed' && <BlockNotice reason={text.diff.changedBanner} mt={0} />}
        <Box>{body}</Box>
      </Stack>
    </CustomDialog>
  );
}

// ---------------------------------------------------------------- adotar o padrão
export function TaxReformAdoptDialog({
  isOpen,
  onClose,
  config,
  row,
  count,
}: BaseProps & {
  /** Uma linha; `null` = todas as avisadas ("O padrão mudou") da tabela. */
  row: TaxReformRow | null;
  /** Quantas linhas avisadas a tabela tem (só no "todas"). */
  count: number;
}) {
  const { text, format } = useTaxReformContext();
  const mutations = useTaxReformMutations(config.resource);
  const problemOf = useProblemOf(config);
  const diff = useTaxReformDiff(config.resource, isOpen && row ? row.uuid : null);
  const fieldOf = (name: string) => config.fields.find((field) => field.name === name) ?? null;
  const diffLines = (diff.data?.fields ?? [])
    .filter((item) => item.changed)
    .map((item) => {
      const field = fieldOf(item.field);
      return text.adopt.fieldLine
        .replace('{field}', field?.label ?? item.field)
        .replace('{before}', formatFieldValue(field, item.mine, format))
        .replace('{after}', formatFieldValue(field, item.standard, format));
    });
  const lines = row
    ? [text.adopt.rowImpact.replace('{row}', config.rowLabel(row)), ...diffLines, text.adopt.replaces]
    : [text.adopt.allImpact.replace('{count}', String(count)), text.adopt.replaces];

  async function confirm(reason: string) {
    try {
      if (row) {
        await mutations.adoptOne.mutateAsync({ uuid: row.uuid, reason });
        toaster.success({ title: config.tableName, description: text.toasts.adopted });
      } else {
        const result = await mutations.adoptAll.mutateAsync({ reason });
        toaster.success({
          title: config.tableName,
          description: text.toasts.adoptedAll.replace('{count}', String(result.adopted ?? count)),
        });
      }
      onClose();
      return null;
    } catch (error) {
      return problemOf(error);
    }
  }

  return (
    <TaxReformReasonDialog
      isOpen={isOpen}
      onClose={onClose}
      title={row ? text.adopt.rowTitle : text.adopt.allTitle}
      subtitle={row ? config.rowLabel(row) : config.tableName}
      lines={lines}
      linesLoading={!!row && diff.isLoading}
      confirmLabel={text.actions.adopt}
      onConfirm={confirm}
      testId="tax-reform-adopt"
    />
  );
}

// ---------------------------------------------------------------- restaurar
export function TaxReformRestoreDialog({ isOpen, onClose, config, entry }: BaseProps & { entry: TaxReformHistoryEntry | null }) {
  const { text, format } = useTaxReformContext();
  const mutations = useTaxReformMutations(config.resource);
  const problemOf = useProblemOf(config);
  if (!entry?.uuid) return null;
  const changeUuid = entry.uuid;
  // Restaurar devolve o valor de ANTES da alteração: "campo: valor da alteração → valor restaurado".
  const lines = [
    text.history.restoreImpact,
    ...entry.changes.map((change) => {
      const shown = describeHistoryChange(config.fields, change, { statusLabel: text.columns.status, status: text.status }, format);
      return text.confirm.change
        .replace('{field}', shown.label)
        .replace('{before}', shown.after)
        .replace('{after}', shown.before);
    }),
  ];

  async function confirm(reason: string) {
    try {
      await mutations.restore.mutateAsync({ changeUuid, reason });
      toaster.success({ title: config.tableName, description: text.toasts.restored });
      onClose();
      return null;
    } catch (error) {
      return problemOf(error);
    }
  }

  return (
    <TaxReformReasonDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.history.restoreTitle}
      subtitle={config.tableName}
      lines={lines}
      confirmLabel={text.history.restore}
      onConfirm={confirm}
      testId="tax-reform-restore"
    />
  );
}
