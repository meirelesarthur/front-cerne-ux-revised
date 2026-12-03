// src/pages/Configuracoes/CatalogoPlanoContas/prototype/CatalogoPlanoContas.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F3, 02/12/2026; não portar enquanto a API não existir) — CATÁLOGO DO PLANO DE CONTAS
// da plataforma (T-31; ESP-32, regras 1, 7, 8, 13 e 19; Q-26). Rota: /configuracoes/catalogo-plano-de-contas,
// só com `FISCAL_PROTOTYPE` e só para o papel `Gestor_Plataf` (equipe Cerne; premissa PF3-8).
//
// Abas:
//   - Contas: o catálogo publicado com o rascunho por cima (marcado), e, por conta, em quantas empresas ligadas
//     ela está igual, personalizada ou excluída. Ações: conta nova debaixo de um grupo, editar, retirar (só
//     analítica; quem já tem a conta continua com ela, regra 8) e desfazer a alteração do rascunho;
//   - Rascunho: as alterações (antes e depois) e a prévia do alcance por empresa (quem recebe e quem não recebe,
//     com o motivo: personalizada, excluída, código ocupado, grupo excluído);
//   - Publicações: o histórico, com autor, data, nota, alcance e o que mudou.
// "Publicar" mostra o alcance antes de confirmar (aceite 6); "Descartar rascunho" apaga as alterações.
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box, Flex, Icon, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { format } from 'date-fns';
import { FiBookOpen, FiEdit2, FiGitBranch, FiMinusCircle, FiRotateCcw } from 'react-icons/fi';

import { Actions } from '@/components/Action';
import { Button } from '@/components/Button';
import { ContainerGrid } from '@/components/ContainerGrid';
import { HeaderGrid } from '@/components/HeaderGrid';
import { QueryErrorState } from '@/components/QueryErrorState';
import { Table } from '@/components/Table';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { EventTimeline } from '@/components/ui/EventTimeline';
import { HintIcon } from '@/components/ui/HintIcon';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';

import { TableProvider } from '@/contexts/TableContext';

import { useCustomGridQuery } from '@/hooks/useCustomGridQuery';
import { useLanguage } from '@/hooks/useLanguage';
import { useListSearch } from '@/hooks/useListSearch';
import { userPaginatedQuery } from '@/hooks/usePaginatedQueryStorage';
import { usePermissions } from '@/hooks/usePermissions';

import type { ReachPreview } from '@/utils/chartOfAccountsSync';
import { checkLoadingStatus } from '@/utils/checkLoadingStatus';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { styleColumTable } from '@/utils/style-colum-table';

import {
  type CatalogPublication,
  type CatalogRow,
  chartQueryKey,
  discardDraft,
  type DraftChangeView,
  type DraftKind,
  type DraftValues,
  draftRetireAccount,
  listCatalog,
  listPublications,
  undoDraftChange,
  useCatalogDraft,
} from '@/pages/Fiscal/prototype/chartOfAccountsService';

import { type CatalogAccountTarget, CatalogAccountDialog, PublishDialog } from './CatalogDialogs';

type Tab = 'accounts' | 'draft' | 'publications';

const DRAFT_TAG_VARIANT: Record<DraftKind, BadgeVariant> = { new: 'success', change: 'warning', retire: 'danger' };

export default function CatalogoPlanoContas() {
  const { languageGB } = useLanguage();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const text = languageGB.chartOfAccounts.catalog;
  const common = languageGB.chartOfAccounts.common;
  const canEdit = can('plan-accounts_edit');

  const [tab, setTab] = useState<Tab>('accounts');
  const [accountTarget, setAccountTarget] = useState<CatalogAccountTarget | null>(null);
  const [retiring, setRetiring] = useState<CatalogRow | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const draft = useCatalogDraft();
  const draftCount = draft.data?.changes.length ?? 0;

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: [chartQueryKey.catalog] });
    void queryClient.invalidateQueries({ queryKey: [chartQueryKey.draft] });
    void queryClient.invalidateQueries({ queryKey: [chartQueryKey.publications] });
  };

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    try {
      await action();
      toaster.success({ title: success });
      refresh();
      return true;
    } catch (err) {
      toaster.error({ title: extractApiErrorMessage(err) ?? success });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const undo = (accountId: string) => void run(() => undoDraftChange(accountId), text.draft.undoneToast);

  return (
    <ContainerGrid>
      <HeaderGrid
        header={
          canEdit ? (
            <>
              <Button title={text.discard} variant="secondary" type="button" onClick={() => setDiscardOpen(true)} disabled={draftCount === 0} />
              <Button title={text.publish} type="button" onClick={() => setPublishOpen(true)} disabled={draftCount === 0} />
            </>
          ) : null
        }
      >
        <PageHeader title={text.pageTitle} description={text.pageSubtitle} />
      </HeaderGrid>

      <Tabs.Root value={tab} onValueChange={(details: { value: string }) => setTab(details.value as Tab)} variant="outline">
        <Tabs.List>
          <Tabs.Trigger value="accounts">{text.tabs.accounts}</Tabs.Trigger>
          <Tabs.Trigger value="draft">{draftCount ? `${text.tabs.draft} (${draftCount})` : text.tabs.draft}</Tabs.Trigger>
          <Tabs.Trigger value="publications">{text.tabs.publications}</Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="accounts">
          <Box pt={4}>
            <CatalogAccountsTab
              canEdit={canEdit}
              onNewChild={(parent) => setAccountTarget({ mode: 'new', parent })}
              onEdit={(row) => setAccountTarget({ mode: 'edit', row })}
              onRetire={setRetiring}
              onUndo={(row) => undo(row.id)}
            />
          </Box>
        </Tabs.Content>

        <Tabs.Content value="draft">
          <Box pt={4}>
            {draft.isError ? (
              <QueryErrorState error={draft.error} onRetry={() => draft.refetch()} isRetrying={draft.isFetching} />
            ) : (
              <DraftTab changes={draft.data?.changes ?? []} preview={draft.data?.preview ?? null} canEdit={canEdit} onUndo={undo} busy={busy} />
            )}
          </Box>
        </Tabs.Content>

        <Tabs.Content value="publications">
          <Box pt={4}>
            <PublicationsTab />
          </Box>
        </Tabs.Content>
      </Tabs.Root>

      <CatalogAccountDialog
        target={accountTarget}
        onClose={() => setAccountTarget(null)}
        onDone={() => {
          setAccountTarget(null);
          refresh();
        }}
      />
      <ProportionalConfirmDialog
        isOpen={!!retiring}
        onClose={() => setRetiring(null)}
        onConfirm={async () => {
          if (!retiring) return;
          if (await run(() => draftRetireAccount(retiring.id), text.retireDialog.toast)) setRetiring(null);
        }}
        action="retire_catalog_account"
        title={text.retireDialog.title.replace('{name}', retiring ? `${retiring.code} · ${retiring.name}` : '')}
        description={text.retireDialog.body}
        confirmLabel={text.retireDialog.confirm}
        destructive
        loading={busy}
      />
      <ProportionalConfirmDialog
        isOpen={discardOpen}
        onClose={() => setDiscardOpen(false)}
        onConfirm={async () => {
          if (await run(discardDraft, text.discardDialog.toast)) setDiscardOpen(false);
        }}
        action="discard_catalog_draft"
        title={text.discardDialog.title}
        description={text.discardDialog.body.replace('{count}', String(draftCount))}
        confirmLabel={text.discardDialog.confirm}
        destructive
        loading={busy}
      />
      <PublishDialog
        isOpen={publishOpen}
        onClose={() => setPublishOpen(false)}
        onDone={() => {
          setPublishOpen(false);
          setTab('publications');
          refresh();
        }}
      />
    </ContainerGrid>
  );
}

// ---- Contas ----------------------------------------------------------------------------------------------

function CatalogAccountsTab({
  canEdit,
  onNewChild,
  onEdit,
  onRetire,
  onUndo,
}: {
  canEdit: boolean;
  onNewChild: (row: CatalogRow) => void;
  onEdit: (row: CatalogRow) => void;
  onRetire: (row: CatalogRow) => void;
  onUndo: (row: CatalogRow) => void;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.chartOfAccounts.catalog;
  const common = languageGB.chartOfAccounts.common;

  const defaultQueryOptions = useMemo(() => ({ pageSize: 50, storageKey: 'PrototypeChartOfAccountsCatalog' }), []);
  const { paginatedQuery, handlePaginatedQuery, handleFilterChange } = userPaginatedQuery<{ search?: string }>(defaultQueryOptions);
  const listSearch = useListSearch(paginatedQuery.filter, handleFilterChange);
  const filter = (paginatedQuery.filter ?? {}) as { search?: string };

  const list = useCustomGridQuery<CatalogRow, { search?: string }>({
    asyncFunction: listCatalog,
    queryKey: chartQueryKey.catalog,
    paginatedQuery,
    setPaginatedQuery: handlePaginatedQuery,
    filterQuery: [],
    filter,
  });

  const columnHelper = createColumnHelper<CatalogRow>();
  const columns = useMemo(
    () => [
      columnHelper.accessor('code', {
        header: text.list.table.code,
        cell: ({ row }) => (
          <Text pl={row.original.depth * 4} fontWeight={row.original.class === 'analytic' ? 'normal' : 'semibold'} whiteSpace="nowrap">
            {row.original.code}
          </Text>
        ),
        meta: styleColumTable.md,
      }),
      columnHelper.accessor('name', {
        header: text.list.table.name,
        cell: ({ row }) => (
          <Flex align="center" gap={2} wrap="nowrap" minW={0}>
            <Text fontWeight={row.original.class === 'analytic' ? 'medium' : 'semibold'} lineClamp="1" minW={0}>
              {row.original.name}
            </Text>
            {row.original.draft && (
              <Box flexShrink={0}>
                <Badge label={text.list.draftTags[row.original.draft]} variant={DRAFT_TAG_VARIANT[row.original.draft]} />
              </Box>
            )}
            {row.original.retired && (
              <Box flexShrink={0}>
                <Badge label={text.list.retired} variant="neutral" />
              </Box>
            )}
          </Flex>
        ),
        meta: { style: { width: 380, minWidth: 320 } },
      }),
      columnHelper.accessor('class', {
        header: text.list.table.class,
        cell: ({ row }) => <Text>{row.original.class === 'analytic' ? common.analytic : common.synthetic}</Text>,
        meta: styleColumTable.sm,
      }),
      columnHelper.accessor('nature', {
        header: text.list.table.nature,
        cell: ({ row }) => <Text whiteSpace="nowrap">{common.natures[row.original.nature]}</Text>,
        meta: styleColumTable.sm,
      }),
      columnHelper.display({
        id: 'standing',
        header: () => (
          <Flex align="center" gap="6px">
            {text.list.table.tenants}
            <HintIcon label={text.list.standingHint} size={14} />
          </Flex>
        ),
        cell: ({ row }) => {
          const { same, customized, deleted } = row.original.standing;
          if (row.original.draft === 'new' || same + customized + deleted === 0) return <Text color="fg.muted">—</Text>;
          return (
            <Text whiteSpace="nowrap" fontSize="sm">
              {text.list.standing
                .replace('{same}', String(same))
                .replace('{customized}', String(customized))
                .replace('{deleted}', String(deleted))}
            </Text>
          );
        },
      }),
      columnHelper.accessor('active', {
        header: text.list.table.status,
        cell: ({ row }) => (
          <StatusTag
            size="sm"
            label={row.original.active ? common.active : common.inactive}
            color={row.original.active ? 'green.600' : 'semanticNeutral.400'}
          />
        ),
        meta: styleColumTable.sm,
      }),
      columnHelper.display({
        id: 'acoes',
        header: '',
        cell: ({ row }) => {
          const item = row.original;
          if (!canEdit) return null;
          const open = !item.retired && item.draft !== 'retire';
          return (
            <Flex justify="flex-end" onClick={(event) => event.stopPropagation()}>
              <Actions size="sm">
                {open && item.class === 'synthetic' && (
                  <Actions.Item icon={<Icon as={FiGitBranch} />} onClick={() => onNewChild(item)}>
                    {text.actions.newChild}
                  </Actions.Item>
                )}
                {open && (
                  <Actions.Item icon={<Icon as={FiEdit2} />} onClick={() => onEdit(item)}>
                    {text.actions.edit}
                  </Actions.Item>
                )}
                {open && item.class === 'analytic' && item.draft !== 'new' && (
                  <Actions.Item icon={<Icon as={FiMinusCircle} />} color="red.400" onClick={() => onRetire(item)}>
                    {text.actions.retire}
                  </Actions.Item>
                )}
                {item.draft && (
                  <Actions.Item icon={<Icon as={FiRotateCcw} />} onClick={() => onUndo(item)}>
                    {text.draft.undo}
                  </Actions.Item>
                )}
              </Actions>
            </Flex>
          );
        },
        meta: styleColumTable.sm,
      }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [text, common, canEdit]
  );

  const isLoading = checkLoadingStatus([list]);
  const items = list.data?.data?.items;
  const isEmpty = !isLoading && (items?.length ?? 0) === 0;

  return (
    <TableProvider data={items} columns={columns} pagination={paginatedQuery} setPagination={handlePaginatedQuery} enableMultiRowSelection={false}>
      <ListToolbar search={listSearch.value} onSearch={listSearch.onChange} searchPlaceholder={languageGB.defaltStrings.searchList} />
      <Box>
        <Table
          isLoading={isLoading}
          isError={list.isError}
          error={list.error}
          isEmpty={isEmpty}
          onRetry={() => list.refetch()}
          isRetrying={list.isFetching}
          emptyIcon={FiBookOpen}
          emptyTitle={text.list.emptyFilteredTitle}
          emptyDescription={text.list.emptyFilteredDescription}
          canCreate={false}
        />
      </Box>
    </TableProvider>
  );
}

// ---- Rascunho --------------------------------------------------------------------------------------------

function useValuesText() {
  const { languageGB } = useLanguage();
  const common = languageGB.chartOfAccounts.common;
  return (v: DraftValues | null) => (v ? `${v.name} · ${common.natures[v.nature]} · ${v.active ? common.active : common.inactive}` : '—');
}

function DraftTab({
  changes,
  preview,
  canEdit,
  onUndo,
  busy,
}: {
  changes: DraftChangeView[];
  preview: ReachPreview | null;
  canEdit: boolean;
  onUndo: (accountId: string) => void;
  busy: boolean;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.chartOfAccounts.catalog;
  const valuesText = useValuesText();

  if (changes.length === 0) {
    return (
      <Stack gap={1} py={8} align="center" textAlign="center">
        <Text fontWeight="semibold" color="strongText">
          {text.draft.emptyTitle}
        </Text>
        <Text fontSize="sm" color="fg.muted">
          {text.draft.emptyDescription}
        </Text>
      </Stack>
    );
  }

  const reach = text.reach;
  return (
    <Stack gap={8}>
      <SimpleTable
        ariaLabel={text.tabs.draft}
        columns={[
          { key: 'change', header: text.draft.table.change },
          { key: 'account', header: text.draft.table.account, minWidth: '220px' },
          { key: 'before', header: text.draft.table.before, minWidth: '200px' },
          { key: 'after', header: text.draft.table.after, minWidth: '200px' },
          { key: 'actions', header: '', align: 'right' },
        ]}
        rows={changes.map((c) => ({
          key: c.account_id,
          cells: {
            change: <Badge label={text.draft.kinds[c.kind]} variant={DRAFT_TAG_VARIANT[c.kind]} />,
            account: `${c.code} · ${c.name}`,
            before: valuesText(c.before),
            after: valuesText(c.after),
            actions: canEdit ? (
              <Button title={text.draft.undo} variant="ghost" size="sm" type="button" onClick={() => onUndo(c.account_id)} disabled={busy} />
            ) : null,
          },
        }))}
      />

      {preview && (
        <Stack gap={3}>
          <Flex align="center" gap="6px">
            <Text fontWeight="semibold" color="strongText">
              {reach.title}
            </Text>
            <HintIcon label={reach.hint} size={14} />
          </Flex>
          <Text>
            {reach.summary
              .replace('{tenants}', String(preview.tenants_reached))
              .replace('{linked}', String(preview.tenants_linked))
              .replace('{accounts}', String(preview.accounts_reached))}
          </Text>
          <SimpleTable
            ariaLabel={reach.title}
            columns={[
              { key: 'tenant', header: reach.table.tenant, minWidth: '200px' },
              { key: 'reached', header: reach.table.reached, align: 'right' },
              { key: 'notReached', header: reach.table.notReached, minWidth: '320px' },
            ]}
            rows={preview.by_tenant.map((t) => ({
              key: t.tenant.uuid,
              cells: {
                tenant: t.tenant.name,
                reached: t.own_plan ? reach.none : String(t.reached),
                notReached: t.own_plan ? (
                  <Text color="fg.muted">{reach.ownPlan}</Text>
                ) : t.not_reached.length ? (
                  t.not_reached
                    .map((n) => `${n.code} · ${n.name} (${reach.statuses[n.status as keyof typeof reach.statuses] ?? n.status})`)
                    .join('; ')
                ) : (
                  reach.none
                ),
              },
            }))}
          />
        </Stack>
      )}
    </Stack>
  );
}

// ---- Publicações -----------------------------------------------------------------------------------------

function PublicationsTab() {
  const { languageGB } = useLanguage();
  const text = languageGB.chartOfAccounts.catalog.publications;
  const query = useQuery({ queryKey: [chartQueryKey.publications], queryFn: listPublications, refetchOnWindowFocus: false });

  if (query.isError) return <QueryErrorState error={query.error} onRetry={() => query.refetch()} isRetrying={query.isFetching} />;
  const publications = query.data ?? [];
  if (!query.isLoading && publications.length === 0) {
    return (
      <Stack gap={1} py={8} align="center" textAlign="center">
        <Text fontWeight="semibold" color="strongText">
          {text.emptyTitle}
        </Text>
        <Text fontSize="sm" color="fg.muted">
          {text.emptyDescription}
        </Text>
      </Stack>
    );
  }
  return <EventTimeline ariaLabel={languageGB.chartOfAccounts.catalog.tabs.publications} items={publications.map((p) => publicationItem(p, text))} />;
}

type PublicationTexts = ReturnType<typeof useLanguage>['languageGB']['chartOfAccounts']['catalog']['publications'];

function changeLine(c: DraftChangeView, text: PublicationTexts): string {
  if (c.kind === 'new') return text.changeNew.replace('{code}', c.code).replace('{name}', c.name);
  if (c.kind === 'retire') return text.changeRetire.replace('{code}', c.code).replace('{name}', c.name);
  return text.changeEdit
    .replace('{code}', c.code)
    .replace('{before}', c.before?.name ?? '—')
    .replace('{after}', c.after?.name ?? '—');
}

function publicationItem(p: CatalogPublication, text: PublicationTexts) {
  const meta = [
    p.author.name,
    text.reach.replace('{tenants}', String(p.tenants_reached)).replace('{accounts}', String(p.accounts_reached)),
    ...(p.notices ? [text.notices.replace('{count}', String(p.notices))] : []),
  ].join(' · ');
  return {
    key: String(p.number),
    header: (
      <Text fontWeight="semibold" color="strongText">
        {text.title.replace('{number}', String(p.number))}
      </Text>
    ),
    date: format(new Date(p.at), 'dd/MM/yyyy HH:mm'),
    meta,
    description: (
      <Stack gap={1}>
        {p.note && <Text>{p.note}</Text>}
        <Stack as="ul" gap={0} pl={5} fontSize="sm">
          {p.changes.map((c) => (
            <Box as="li" key={c.account_id}>
              {changeLine(c, text)}
            </Box>
          ))}
        </Stack>
      </Stack>
    ),
  };
}
