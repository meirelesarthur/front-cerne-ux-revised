// src/pages/Administrativo/HistoricoAlteracoes/prototype/ChangeHistoryPage.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F10, 03/12/2026; não portar enquanto a API não existir) — HISTÓRICO DE ALTERAÇÕES geral
// (T-21, ESP-04). Rota /administrativo/historico-de-alteracoes, item "Histórico de alterações" em Administrativo ›
// Sistema, só com `FISCAL_PROTOTYPE` (permissão `recent-activities_view`):
//   - filtros por área, registro, pessoa e período; tabela mais nova primeiro; exportar em CSV (o que está filtrado);
//   - o painel da alteração: o que mudou, comparar com outra versão do registro e restaurar a versão escolhida (grava
//     uma versão nova, regra 6 e aceite 5; só quem pode alterar o registro e só nas áreas que se restauram por aqui;
//     as outras abrem o registro);
//   - "Exigir segunda checagem" (regra 7; D-08, alternativa a: opcional, desligada por padrão; premissa PF10-3:
//     `config_edit`). Com alteração esperando, a fila "Aguardando aprovação" fica no topo; quem alterou não aprova a
//     própria mudança (`reviewProblem`, a mesma regra do simulador);
//   - `?alteracao=<uuid>` abre a alteração (aviso do sino da segunda checagem).
// Dados: `mocks/dev-api/handlers/changeLogDemo.ts`.
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box, Flex, SimpleGrid, Spinner, Stack, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { ContainerGrid } from '@/components/ContainerGrid';
import { CustomDialog } from '@/components/CustomDialog';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { QueryErrorState } from '@/components/QueryErrorState';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { SidePanel } from '@/components/ui/SidePanel';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { toaster } from '@/components/ui/toaster';
import { Tooltip } from '@/components/ui/tooltip';

import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import {
  canEditArea,
  type ChangeArea,
  type ChangeLogEntry,
  compareVersions,
  filterChangeLog,
  recordVersions,
  reviewProblem,
  secondCheckApplies,
  toCsv,
} from '@/utils/changeLogRules';
import { downloadBlob } from '@/utils/downloadBlob';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { todayYmd } from '@/utils/fiscalCodeRules';

import type { Option } from '@/@types/option';

import {
  listOperationTypeOptions,
  operationTypeQueryKey,
} from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import { dateBr, fill } from '@/pages/Fiscal/NfeEmitidas/prototype/nfeView';
import {
  changeLogF10QueryKey,
  changeLogQueryKey,
  changeRecordPath,
  getChangeLogSettings,
  listChangeLog,
  listPendingChanges,
  restoreVersion,
  reviewPendingChange,
  saveChangeLogSettings,
} from '@/pages/Fiscal/prototype/changeLogService';

import { useChangeFieldLabels } from './changeFieldLabels';

const PARAM = 'alteracao';
const dateTime = (iso: string) => format(new Date(iso), 'dd/MM/yyyy HH:mm');

export default function ChangeHistoryPage() {
  const { languageGB } = useLanguage();
  const G = languageGB.governance;
  const H = G.history;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can, permissions } = usePermissions();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const today = todayYmd();

  // ---- dados ----
  // O histórico e a fila mudam em outras telas (salvar uma Operação, um perfil, as parametrizações): ao abrir esta
  // tela, sempre busca de novo.
  const listQuery = useQuery({
    queryKey: [changeLogQueryKey.list, 'all'],
    queryFn: () => listChangeLog(),
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
  });
  const settingsQuery = useQuery({
    queryKey: [changeLogF10QueryKey.settings],
    queryFn: getChangeLogSettings,
  });
  const pendingQuery = useQuery({
    queryKey: [changeLogF10QueryKey.pending],
    queryFn: listPendingChanges,
    refetchOnMount: 'always',
  });
  const typesQuery = useQuery({
    queryKey: [operationTypeQueryKey.options],
    queryFn: listOperationTypeOptions,
  });

  const entries = useMemo(() => listQuery.data ?? [], [listQuery.data]);
  const pending = pendingQuery.data ?? [];
  const settings = settingsQuery.data;
  const typeName = (uuid: string) => typesQuery.data?.find((t) => t.uuid === uuid)?.name ?? null;
  const { fieldLabel, formatValue } = useChangeFieldLabels(typeName);
  const areaLabel = (area: ChangeArea) => (G.areas as Record<string, string>)[area] ?? area;

  // ---- filtros ----
  const [search, setSearch] = useState('');
  const [area, setArea] = useState<ChangeArea | null>(null);
  const [author, setAuthor] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const filtered = !!(search.trim() || area || author.trim() || from || to);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return filterChangeLog(entries, { area, author, from: from || null, to: to || null }).filter(
      (entry) => !term || entry.record_label.toLowerCase().includes(term)
    );
  }, [entries, search, area, author, from, to]);

  const areaOptions: Option[] = Object.keys(G.areas).map((key) => ({
    value: key,
    label: areaLabel(key as ChangeArea),
  }));

  const clearFilters = () => {
    setSearch('');
    setArea(null);
    setAuthor('');
    setFrom('');
    setTo('');
  };

  const changesText = (entry: ChangeLogEntry) => {
    const first = entry.changes[0];
    if (!first) return '—';
    const label = fieldLabel(entry.area, first.field);
    return entry.changes.length > 1
      ? fill(H.changesMore, { field: label, count: entry.changes.length - 1 })
      : label;
  };
  const effectiveText = (entry: ChangeLogEntry) =>
    entry.effective_from > today
      ? fill(H.scheduled, { date: dateBr(entry.effective_from) })
      : dateBr(entry.effective_from);

  // ---- exportar ----
  const exportCsv = () => {
    const C = H.exportColumns;
    const rows = visible.flatMap((entry) =>
      entry.changes.map((change) => [
        dateTime(entry.at),
        areaLabel(entry.area),
        entry.record_label,
        fieldLabel(entry.area, change.field),
        formatValue(change.before),
        formatValue(change.after),
        entry.author.name,
        dateBr(entry.effective_from),
        entry.reason ?? '',
        entry.approved_by?.name ?? '',
      ])
    );
    const csv = toCsv([
      [
        C.at,
        C.area,
        C.record,
        C.field,
        C.before,
        C.after,
        C.author,
        C.effectiveFrom,
        C.reason,
        C.approvedBy,
      ],
      ...rows,
    ]);
    downloadBlob(
      new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' }),
      `${H.exportFileName}-${today}.csv`
    );
  };

  // ---- segunda checagem ----
  const [savingSettings, setSavingSettings] = useState(false);
  const toggleSecondCheck = async (value: boolean) => {
    setSavingSettings(true);
    try {
      await saveChangeLogSettings({ second_check: value });
      await queryClient.invalidateQueries({ queryKey: [changeLogF10QueryKey.settings] });
      toaster.success({ title: value ? H.settings.savedOn : H.settings.savedOff });
    } catch (error) {
      toaster.error({ title: extractApiErrorMessage(error) ?? H.settings.errors.permission });
    } finally {
      setSavingSettings(false);
    }
  };

  // ---- aprovar e recusar ----
  const [rejecting, setRejecting] = useState<ChangeLogEntry | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const refreshAll = () => queryClient.invalidateQueries();

  const review = async (entry: ChangeLogEntry, decision: 'approve' | 'reject') => {
    const problem = reviewProblem(entry, { uuid: user?.uuid, permissions });
    if (problem) {
      toaster.error({ title: H.pending.errors[problem] });
      return false;
    }
    setReviewing(true);
    try {
      await reviewPendingChange(entry.uuid, decision);
      toaster.success({
        title: decision === 'approve' ? H.pending.approvedToast : H.pending.rejectedToast,
      });
      await refreshAll();
      return true;
    } catch (error) {
      toaster.error({ title: extractApiErrorMessage(error) ?? H.pending.errors.missing });
      return false;
    } finally {
      setReviewing(false);
    }
  };

  // ---- a alteração aberta ----
  const openUuid = searchParams.get(PARAM);
  const openPending = pending.find((entry) => entry.uuid === openUuid) ?? null;
  const openEntry = openPending ?? entries.find((entry) => entry.uuid === openUuid) ?? null;
  const openChange = (uuid: string) =>
    setSearchParams((params) => {
      params.set(PARAM, uuid);
      return params;
    });
  const closeChange = () =>
    setSearchParams((params) => {
      params.delete(PARAM);
      return params;
    });

  const versions = useMemo(
    () =>
      openEntry && !openPending
        ? recordVersions(
            entries.filter(
              (e) => e.area === openEntry.area && e.record_uuid === openEntry.record_uuid
            )
          )
        : [],
    [entries, openEntry, openPending]
  );
  const ownVersion = versions.find((v) => v.entry?.uuid === openEntry?.uuid) ?? null;
  const currentNumber = versions.length - 1;
  const [compareWith, setCompareWith] = useState<number | null>(null);
  const chosenNumber = compareWith ?? (ownVersion ? Math.max(ownVersion.number - 1, 0) : 0);
  const chosen = versions.find((v) => v.number === chosenNumber) ?? null;
  const differences = chosen && ownVersion ? compareVersions(chosen, ownVersion) : [];

  const versionLabel = (number: number) => {
    const version = versions.find((v) => v.number === number);
    const label = !version?.entry
      ? H.detail.versionOriginal
      : fill(H.detail.versionLabel, {
          number,
          date: dateTime(version.entry.at),
          author: version.entry.author.name,
        });
    return number === currentNumber ? fill(H.detail.current, { label }) : label;
  };
  const versionOptions: Option[] = versions
    .filter((v) => v.number !== ownVersion?.number)
    .map((v) => ({ value: String(v.number), label: versionLabel(v.number) }));

  const restorable = !!openEntry && (settings?.restorable_areas ?? []).includes(openEntry.area);
  const restoreBlocked = !openEntry
    ? null
    : !restorable
      ? H.detail.restoreBlocked.area
      : !canEditArea(permissions, openEntry.area)
        ? H.detail.restoreBlocked.permission
        : chosenNumber === currentNumber
          ? H.detail.restoreBlocked.current
          : null;
  const [restoring, setRestoring] = useState(false);

  const confirmRestore = async (input: { reason: string | null; effective_from: string }) => {
    if (!openEntry) return null;
    try {
      const restored = await restoreVersion({
        area: openEntry.area,
        record_uuid: openEntry.record_uuid,
        version: chosenNumber,
        reason: input.reason,
        effective_from: input.effective_from,
      });
      toaster.success(
        restored.pending
          ? { title: G.operationSave.pendingToast, description: G.operationSave.pendingDescription }
          : { title: H.detail.restoredToast }
      );
      setRestoring(false);
      setCompareWith(null);
      closeChange();
      await refreshAll();
      return null;
    } catch (error) {
      return extractApiErrorMessage(error) ?? H.errors.restoreMissing;
    }
  };

  // ---- partes ----
  const tableColumns = [
    { key: 'at', header: H.columns.at, minWidth: '140px' },
    { key: 'area', header: H.columns.area, minWidth: '160px' },
    { key: 'record', header: H.columns.record, minWidth: '200px' },
    { key: 'changes', header: H.columns.changes, minWidth: '220px' },
    { key: 'author', header: H.columns.author, minWidth: '160px' },
    { key: 'effective', header: H.columns.effectiveFrom, minWidth: '140px' },
  ];
  const rowOf = (entry: ChangeLogEntry) => ({
    key: entry.uuid,
    cells: {
      at: dateTime(entry.at),
      area: areaLabel(entry.area),
      record: <Text fontWeight="medium">{entry.record_label}</Text>,
      changes: changesText(entry),
      author: entry.author.name,
      effective: effectiveText(entry),
    },
  });

  // Rodada final fiscal (03/12/2026): a fila "Aguardando aprovação" usa larguras mínimas menores, para "Aprovar" e
  // "Recusar" aparecerem sem rolar a tabela numa tela de 1366 px com o submenu aberto (antes a fila pedia 1080 px).
  const pendingColumns = [
    { key: 'at', header: H.columns.at, minWidth: '120px' },
    { key: 'area', header: H.columns.area, minWidth: '110px' },
    { key: 'record', header: H.columns.record, minWidth: '140px' },
    { key: 'changes', header: H.columns.changes, minWidth: '140px' },
    { key: 'author', header: H.columns.author, minWidth: '110px' },
    { key: 'actions', header: '', minWidth: '184px' },
  ];

  const pendingSection = pending.length > 0 && (
    <FormSection title={H.pending.title} columns={1}>
      <SimpleTable
        ariaLabel={H.pending.title}
        columns={pendingColumns}
        rows={pending.map((entry) => {
          const row = rowOf(entry);
          return {
            ...row,
            cells: {
              ...row.cells,
              actions: (
                <Flex gap={2} justify="flex-end" onClick={(event) => event.stopPropagation()}>
                  <Button
                    title={H.pending.approve}
                    size="sm"
                    type="button"
                    disabled={reviewing}
                    onClick={() => review(entry, 'approve')}
                  />
                  <Button
                    title={H.pending.reject}
                    size="sm"
                    variant="secondary"
                    type="button"
                    disabled={reviewing}
                    onClick={() => setRejecting(entry)}
                  />
                </Flex>
              ),
            },
          };
        })}
        onRowClick={openChange}
      />
    </FormSection>
  );

  const settingsSection = (
    <FormSection title={H.settings.title} columns={1}>
      <Box maxW="640px">
        <ToggleRow
          label={H.settings.secondCheck}
          hint={H.settings.secondCheckHint}
          checked={!!settings?.second_check}
          disabled={!settings || savingSettings || !can('config_edit')}
          onChange={toggleSecondCheck}
        />
      </Box>
    </FormSection>
  );

  const filters = (
    <SimpleGrid columns={{ base: 1, md: 4 }} gap={4}>
      <Select
        name="area"
        label={H.filters.area}
        placeholder={H.filters.areaAll}
        options={areaOptions}
        value={areaOptions.find((option) => option.value === area) ?? null}
        onChange={(selected) =>
          setArea(((selected as Option | null)?.value as ChangeArea | undefined) ?? null)
        }
      />
      <Input
        name="author"
        label={H.filters.author}
        placeholder={H.filters.authorPlaceholder}
        value={author}
        onChange={(event) => setAuthor(event.target.value)}
      />
      <Input
        name="from"
        type="date"
        label={H.filters.from}
        value={from}
        max={to || undefined}
        onChange={(event) => setFrom(event.target.value)}
      />
      <Input
        name="to"
        type="date"
        label={H.filters.to}
        value={to}
        min={from || undefined}
        onChange={(event) => setTo(event.target.value)}
      />
    </SimpleGrid>
  );

  const changesTable = (entry: ChangeLogEntry) => (
    <SimpleTable
      ariaLabel={H.detail.changesTitle}
      columns={[
        { key: 'field', header: H.exportColumns.field, minWidth: '180px' },
        { key: 'before', header: H.exportColumns.before, minWidth: '140px' },
        { key: 'after', header: H.exportColumns.after, minWidth: '140px' },
      ]}
      rows={entry.changes.map((change) => ({
        key: change.field,
        cells: {
          field: fieldLabel(entry.area, change.field),
          before: <Text color="fg.muted">{formatValue(change.before)}</Text>,
          after: <Text fontWeight="medium">{formatValue(change.after)}</Text>,
        },
      }))}
    />
  );

  const restoreButton = (
    <Button
      title={H.detail.restore}
      variant="secondary"
      size="sm"
      type="button"
      disabled={!!restoreBlocked}
      onClick={() => setRestoring(true)}
    />
  );

  const detailPanel = openEntry && (
    <SidePanel
      isOpen
      size="lg"
      onClose={() => {
        setCompareWith(null);
        closeChange();
      }}
      title={fill(H.detail.title, { record: openEntry.record_label })}
      subtitle={areaLabel(openEntry.area)}
      footer={
        <Flex gap={3} justify="flex-end" wrap="wrap" w="full">
          <Button title={H.detail.close} variant="secondary" type="button" onClick={closeChange} />
          {openPending ? (
            <>
              <Button
                title={H.pending.reject}
                variant="secondary"
                type="button"
                disabled={reviewing}
                onClick={() => setRejecting(openPending)}
              />
              <Button
                title={H.pending.approve}
                type="button"
                disabled={reviewing}
                onClick={async () => {
                  if (await review(openPending, 'approve')) closeChange();
                }}
              />
            </>
          ) : (
            <Button
              title={H.detail.openRecord}
              type="button"
              onClick={() => navigate(changeRecordPath(openEntry.area, openEntry.record_uuid))}
            />
          )}
        </Flex>
      }
    >
      <Stack gap={6}>
        <DetailGrid
          columns={{ base: 1, md: 2 }}
          items={[
            { itemKey: 'author', label: H.detail.author, value: openEntry.author.name },
            { itemKey: 'at', label: H.detail.at, value: dateTime(openEntry.at) },
            {
              itemKey: 'effective',
              label: H.detail.effectiveFrom,
              value: effectiveText(openEntry),
            },
            ...(openEntry.approved_by
              ? [
                  {
                    itemKey: 'approved',
                    label: H.detail.approvedBy,
                    value: openEntry.approved_by.name,
                  },
                ]
              : []),
            {
              itemKey: 'reason',
              label: H.detail.reason,
              value:
                openEntry.restored_version !== undefined && openEntry.restored_version !== null
                  ? [
                      fill(H.restoredVersion, { number: openEntry.restored_version }),
                      openEntry.reason,
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : (openEntry.reason ?? H.detail.noReason),
            },
          ]}
        />
        <Stack gap={2}>
          <Text fontWeight="semibold">{H.detail.changesTitle}</Text>
          {changesTable(openEntry)}
        </Stack>
        {!openPending && versions.length > 1 && (
          <Stack gap={3}>
            <Text fontWeight="semibold">{H.detail.compareTitle}</Text>
            <Box maxW="420px">
              <Select
                name="compare_with"
                label={H.detail.compareWith}
                options={versionOptions}
                value={
                  versionOptions.find((option) => option.value === String(chosenNumber)) ?? null
                }
                onChange={(selected) =>
                  setCompareWith(Number((selected as Option | null)?.value ?? 0))
                }
                noClearable
              />
            </Box>
            {differences.length === 0 ? (
              <Text color="fg.muted">{H.detail.noDifference}</Text>
            ) : (
              <SimpleTable
                ariaLabel={H.detail.compareTitle}
                columns={[
                  { key: 'field', header: H.detail.columns.field, minWidth: '180px' },
                  { key: 'from', header: H.detail.columns.from, minWidth: '140px' },
                  { key: 'to', header: H.detail.columns.to, minWidth: '140px' },
                ]}
                rows={differences.map((change) => ({
                  key: change.field,
                  cells: {
                    field: fieldLabel(openEntry.area, change.field),
                    from: formatValue(change.before),
                    to: formatValue(change.after),
                  },
                }))}
              />
            )}
            <Flex>
              {restoreBlocked ? (
                <Tooltip content={restoreBlocked} showArrow>
                  <Box as="span" display="inline-flex">
                    {restoreButton}
                  </Box>
                </Tooltip>
              ) : (
                restoreButton
              )}
            </Flex>
          </Stack>
        )}
      </Stack>
    </SidePanel>
  );

  const loading = listQuery.isLoading || pendingQuery.isLoading;

  return (
    <ContainerGrid>
      <Box mb={1}>
        <PageHeader
          title={H.pageTitle}
          description={H.pageSubtitle}
          count={listQuery.data ? visible.length : undefined}
        />
      </Box>

      <Box overflowY="auto" mt={2}>
        <Stack gap={4}>
          {pendingSection}
          {settingsSection}
          <ListToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder={H.searchPlaceholder}
            actions={
              <Flex gap={2}>
                {filtered && (
                  <Button
                    title={H.filters.clear}
                    variant="secondary"
                    size="sm"
                    type="button"
                    onClick={clearFilters}
                  />
                )}
                <Button
                  title={H.export}
                  variant="secondary"
                  size="sm"
                  type="button"
                  disabled={visible.length === 0}
                  onClick={exportCsv}
                />
              </Flex>
            }
          />
          {filters}
          {listQuery.isError ? (
            <QueryErrorState
              error={listQuery.error}
              onRetry={() => listQuery.refetch()}
              isRetrying={listQuery.isFetching}
            />
          ) : loading ? (
            <Flex justify="center" py={10}>
              <Spinner />
            </Flex>
          ) : visible.length === 0 ? (
            <Stack align="center" gap={1} py={10} textAlign="center">
              <Text fontWeight="semibold">{H.empty}</Text>
              <Text color="fg.muted">{H.emptyDescription}</Text>
            </Stack>
          ) : (
            <SimpleTable
              ariaLabel={H.pageTitle}
              columns={tableColumns}
              rows={visible.map(rowOf)}
              onRowClick={openChange}
            />
          )}
        </Stack>
      </Box>

      {detailPanel}

      {openEntry && !openPending && (
        <ChangeSaveDialog
          isOpen={restoring}
          onClose={() => setRestoring(false)}
          area={openEntry.area}
          title={fill(H.detail.restoreTitle, {
            number: chosenNumber,
            record: openEntry.record_label,
          })}
          confirmLabel={H.detail.restoreConfirm}
          cancelLabel={H.detail.close}
          impact={[]}
          effectiveDate={openEntry.area !== 'profile'}
          warning={
            settings && secondCheckApplies(settings, openEntry.area)
              ? G.operationSave.pendingWarning
              : undefined
          }
          onConfirm={confirmRestore}
        />
      )}

      <CustomDialog
        isOpen={!!rejecting}
        onClose={() => setRejecting(null)}
        title={H.pending.rejectTitle}
        size="sm"
        footer={
          <Flex gap={3}>
            <Button
              title={H.detail.close}
              variant="secondary"
              type="button"
              onClick={() => setRejecting(null)}
              disabled={reviewing}
            />
            <Button
              title={H.pending.rejectConfirm}
              type="button"
              loading={reviewing}
              disabled={reviewing}
              onClick={async () => {
                if (!rejecting) return;
                const target = rejecting;
                if (await review(target, 'reject')) {
                  setRejecting(null);
                  if (openUuid === target.uuid) closeChange();
                } else {
                  setRejecting(null);
                }
              }}
            />
          </Flex>
        }
      >
        <Text>
          {rejecting
            ? fill(H.pending.rejectDescription, {
                author: rejecting.author.name,
                record: rejecting.record_label,
              })
            : null}
        </Text>
      </CustomDialog>
    </ContainerGrid>
  );
}
