// src/pages/CadastrosBase/PlanAccount/prototype/PlanoContasList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F3, 02/12/2026; não portar enquanto a API não existir) — lista do PLANO DE CONTAS do
// contratante (T-30, ESP-32). Rota: /cadastros-base/plano-de-contas, só com `FISCAL_PROTOTYPE`; sem a flag, a
// lista de produção (`../index.tsx`).
//
// Árvore plana por código (cinco níveis, recuo por nível), com a etiqueta de origem ("Padrão Cerne" ou
// "Personalizada"), classe, natureza, categorias financeiras ligadas (a mesma fonte da estrutura gerencial) e
// situação. Filtro Todas / Padrão Cerne / Personalizadas. A linha abre o detalhe em leitura (regra 17). Avisos
// do catálogo (conta nova que não coube: código ocupado ou grupo excluído; regra 7) aparecem no topo, com
// "Criar à mão" e "Dispensar". Ações: ver, nova conta debaixo (só grupo), "Voltar ao padrão" (só
// Personalizada vinda do catálogo; regra 9), desativar ou ativar e excluir (só sem uso e sem contas debaixo;
// conta em uso só desativa, regra 4). "Importar" abre a prévia (regra 18). O Contador só consulta.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Icon, Stack, Text } from '@chakra-ui/react';
import { useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { FiBookOpen, FiEye, FiGitBranch, FiPower, FiRotateCcw, FiTrash2 } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

import { Actions } from '@/components/Action';
import { Button } from '@/components/Button';
import { ContainerGrid } from '@/components/ContainerGrid';
import { HeaderGrid } from '@/components/HeaderGrid';
import { Table } from '@/components/Table';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { GlossaryLink } from '@/components/ui/GlossaryLink';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';

import { TableProvider } from '@/contexts/TableContext';

import { useTable } from '@/hooks/useTable';

import { useCustomGridQuery } from '@/hooks/useCustomGridQuery';
import { useLanguage } from '@/hooks/useLanguage';
import { useListSearch } from '@/hooks/useListSearch';
import { userPaginatedQuery } from '@/hooks/usePaginatedQueryStorage';
import { usePermissions } from '@/hooks/usePermissions';

import { checkLoadingStatus } from '@/utils/checkLoadingStatus';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { styleColumTable } from '@/utils/style-colum-table';

import {
  type AccountDetail,
  type AccountFilter,
  type AccountNoticeView,
  type AccountRow,
  chartQueryKey,
  deleteAccount,
  dismissAccountNotice,
  getAccount,
  listAccounts,
  PLAN_ACCOUNTS_ROUTE,
  setAccountActive,
  useAccountNotices,
} from '@/pages/Fiscal/prototype/chartOfAccountsService';
import { RemovalDialog, useRecordRemoval } from '@/pages/Fiscal/prototype/RecordRemoval';

import { AccountImportDialog } from './AccountImportDialog';
import { OriginBadge, RevertAccountDialog } from './accountView';

/** Abre o detalhe da linha clicada (mesmo padrão das listas do protótipo). */
function RowOpener() {
  const navigate = useNavigate();
  const { table } = useTable();
  const selected = table?.getSelectedRowModel()?.rows[0]?.original as AccountRow | undefined;
  useEffect(() => {
    if (selected?.uuid) navigate(`${PLAN_ACCOUNTS_ROUTE}/${selected.uuid}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.uuid]);
  return null;
}

type OriginFilter = 'all' | 'catalog' | 'custom';

export default function PlanoContasList() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const text = languageGB.chartOfAccounts.plan;
  const common = languageGB.chartOfAccounts.common;

  const canEdit = can('plan-accounts_edit');
  const canCreate = can('plan-accounts_create');
  const canDelete = can('plan-accounts_delete');
  // A importação edita e exclui em massa: as duas permissões (como na tela de produção).
  const canImport = canEdit && canDelete;

  const defaultQueryOptions = useMemo(() => ({ pageSize: 50, storageKey: 'PrototypeChartOfAccounts' }), []);
  const { paginatedQuery, handlePaginatedQuery, handleFilterChange } = userPaginatedQuery<AccountFilter>(defaultQueryOptions);
  const listSearch = useListSearch(paginatedQuery.filter, handleFilterChange);
  const filter = (paginatedQuery.filter ?? {}) as AccountFilter;
  const filtered = !!filter.search || !!filter.origin;

  const list = useCustomGridQuery<AccountRow, AccountFilter>({
    asyncFunction: listAccounts,
    queryKey: chartQueryKey.accounts,
    paginatedQuery,
    setPaginatedQuery: handlePaginatedQuery,
    filterQuery: [],
    filter,
  });
  const notices = useAccountNotices();

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: [chartQueryKey.accounts] });
    void queryClient.invalidateQueries({ queryKey: [chartQueryKey.account] });
    void queryClient.invalidateQueries({ queryKey: [chartQueryKey.notices] });
  };

  const removal = useRecordRemoval({ setActive: setAccountActive, remove: deleteAccount }, refresh);
  const [importOpen, setImportOpen] = useState(false);
  const [reverting, setReverting] = useState<AccountDetail | null>(null);

  const items = list.data?.data?.items;

  // "Voltar ao padrão": confere antes se a conta pode voltar (o catálogo pode ter retirado a conta, ou o código
  // dela pode estar ocupado) e só então abre a confirmação, com a diferença.
  async function askRevert(row: AccountRow) {
    try {
      const detail = await queryClient.fetchQuery({
        queryKey: [chartQueryKey.account, row.uuid],
        queryFn: () => getAccount(row.uuid),
        staleTime: 0,
      });
      if (detail.revert_problem) toaster.error({ title: text.errors.revert[detail.revert_problem] });
      else setReverting(detail);
    } catch (err) {
      toaster.error({ title: extractApiErrorMessage(err) ?? text.revert.action });
    }
  }

  async function dismiss(notice: AccountNoticeView) {
    try {
      await dismissAccountNotice(notice.uuid);
      toaster.success({ title: text.notices.dismissedToast });
      void queryClient.invalidateQueries({ queryKey: [chartQueryKey.notices] });
    } catch (err) {
      toaster.error({ title: extractApiErrorMessage(err) ?? text.notices.dismiss });
    }
  }

  // Frase a mais no diálogo de remoção: a conta do catálogo deixa de receber as atualizações (desativar) ou não
  // volta (excluir).
  const removalRow = removal.state ? items?.find((r) => r.uuid === removal.state?.target.uuid) : undefined;
  const removalNote = !removalRow
    ? null
    : removal.state?.action === 'delete'
      ? removalRow.origin !== 'own'
        ? text.removal.notBack
        : null
      : removalRow.origin === 'catalog'
        ? text.removal.leavesCatalog
        : null;

  const columnHelper = createColumnHelper<AccountRow>();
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
            <OriginBadge origin={row.original.origin} />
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
        id: 'categories',
        header: text.list.table.categories,
        cell: ({ row }) => {
          const categories = row.original.categories;
          return categories.length ? (
            <Text lineClamp="1">{categories.map((c) => c.name).join(', ')}</Text>
          ) : (
            <Text color="fg.muted">—</Text>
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
          const synthetic = item.class === 'synthetic';
          const canNewChild = canCreate && synthetic;
          const canRevert = canEdit && item.origin === 'customized';
          const canToggle = canEdit && !synthetic;
          const canRemove = canDelete && item.usage_count === 0 && item.children_count === 0;
          const target = { uuid: item.uuid, name: `${item.code} · ${item.name}`, usage_count: item.usage_count };
          return (
            <Flex justify="flex-end" onClick={(event) => event.stopPropagation()}>
              <Actions size="sm">
                <Actions.Item icon={<Icon as={FiEye} />} onClick={() => navigate(`${PLAN_ACCOUNTS_ROUTE}/${item.uuid}`)}>
                  {common.view}
                </Actions.Item>
                {canNewChild && (
                  <Actions.Item icon={<Icon as={FiGitBranch} />} onClick={() => navigate(`${PLAN_ACCOUNTS_ROUTE}/novo/${item.uuid}`)}>
                    {common.newChild}
                  </Actions.Item>
                )}
                {canRevert && (
                  <Actions.Item icon={<Icon as={FiRotateCcw} />} onClick={() => void askRevert(item)}>
                    {text.revert.action}
                  </Actions.Item>
                )}
                {canToggle && (
                  <Actions.Item icon={<Icon as={FiPower} />} onClick={() => removal.ask(target, item.active ? 'deactivate' : 'activate')}>
                    {item.active ? common.deactivate : common.activate}
                  </Actions.Item>
                )}
                {canRemove && (
                  <Actions.Item icon={<Icon as={FiTrash2} />} color="red.400" onClick={() => removal.ask(target, 'delete')}>
                    {common.delete}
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
    [text, common, canEdit, canCreate, canDelete]
  );

  const isLoading = checkLoadingStatus([list]);
  const isEmpty = !isLoading && (items?.length ?? 0) === 0;
  const originValue: OriginFilter = filter.origin ?? 'all';

  return (
    <ContainerGrid>
      <TableProvider data={items} columns={columns} pagination={paginatedQuery} setPagination={handlePaginatedQuery} enableMultiRowSelection={false}>
        <RowOpener />
        <HeaderGrid
          header={
            <>
              <GlossaryLink />
              {canImport && <Button title={text.import} variant="secondary" type="button" onClick={() => setImportOpen(true)} />}
            </>
          }
        >
          <PageHeader title={text.pageTitle} description={text.pageSubtitle} />
        </HeaderGrid>

        {(notices.data?.length ?? 0) > 0 && (
          <Stack gap={3} mb={4}>
            {notices.data?.map((notice) => {
              const message = (notice.reason === 'code_taken' ? text.notices.codeTaken : text.notices.missingGroup)
                .replace('{code}', notice.code)
                .replace('{name}', notice.name)
                .replace('{occupant}', notice.occupant ? `${notice.occupant.code} · ${notice.occupant.name}` : '');
              const createTo =
                canCreate && notice.create_parent_uuid ? `${PLAN_ACCOUNTS_ROUTE}/novo/${notice.create_parent_uuid}?aviso=${notice.uuid}` : undefined;
              return (
                <BlockNotice
                  key={notice.uuid}
                  mt={0}
                  reason={message}
                  nextStep={createTo ? text.notices.nextStep : undefined}
                  action={createTo ? { label: text.notices.create, to: createTo } : undefined}
                  secondaryAction={canEdit ? { label: text.notices.dismiss, onClick: () => void dismiss(notice) } : undefined}
                />
              );
            })}
          </Stack>
        )}

        <ListToolbar
          search={listSearch.value}
          onSearch={listSearch.onChange}
          searchPlaceholder={languageGB.defaltStrings.searchList}
          actions={
            <SegmentedControl<OriginFilter>
              ariaLabel={text.list.filterLabel}
              options={[
                { key: 'all', label: text.list.filters.all },
                { key: 'catalog', label: text.list.filters.catalog },
                { key: 'custom', label: text.list.filters.custom },
              ]}
              value={originValue}
              onChange={(key) => handleFilterChange({ ...filter, origin: key === 'all' ? undefined : key })}
            />
          }
        />

        <Box>
          <Table
            isLoading={isLoading}
            isError={list.isError}
            error={list.error}
            isEmpty={isEmpty}
            onRetry={() => list.refetch()}
            isRetrying={list.isFetching}
            emptyIcon={FiBookOpen}
            emptyTitle={filtered ? text.list.emptyFilteredTitle : text.list.emptyTitle}
            emptyDescription={filtered ? text.list.emptyFilteredDescription : text.list.emptyDescription}
            canCreate={false}
          />
        </Box>
      </TableProvider>

      <RemovalDialog state={removal.state} busy={removal.busy} onClose={removal.reset} onConfirm={() => void removal.confirm()} note={removalNote} />
      <RevertAccountDialog
        account={reverting}
        onClose={() => setReverting(null)}
        onDone={() => {
          setReverting(null);
          refresh();
        }}
      />
      <AccountImportDialog
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        onDone={() => {
          setImportOpen(false);
          refresh();
        }}
      />
    </ContainerGrid>
  );
}
