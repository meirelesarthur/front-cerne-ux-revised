// src/pages/CadastrosBase/Categorias/prototype/CategoriasList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F2, 02/12/2026; não portar enquanto a API não existir) — lista de CATEGORIAS
// FINANCEIRAS como eixo da classificação (T-28, ESP-31). Rota: /cadastros-base/categorias (Cadastros Base ›
// Financeiros), só com `FISCAL_PROTOTYPE`; sem a flag, a lista de produção (`../index.tsx`).
//
// Árvore plana por código (o mesmo formato da lista de produção), com código, descrição, linha da DRE (ou
// "Fora do resultado"), linha do Custo de Produção, "Custeio / Investimento", situação e a etiqueta "Padrão
// Cerne" (ESP-31, regras 3, 4 e 6). Categoria de lançamento sem linha da DRE e sem a marca é destacada e tem
// filtro próprio (T-28, estados). A linha abre o detalhe em leitura (critério geral 5); `?aba=rateio` (vindo do
// item "Rateios / Categorias") faz o detalhe abrir na aba "Rateio padrão".
// -----------------------------------------------------------------------------

import { useEffect, useMemo } from 'react';

import { Box, Flex, Icon, Text } from '@chakra-ui/react';
import { useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { FiEye, FiGitBranch, FiPower, FiTag, FiTrash2 } from 'react-icons/fi';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Actions } from '@/components/Action';
import { ContainerGrid } from '@/components/ContainerGrid';
import { HeaderGrid } from '@/components/HeaderGrid';
import { Table } from '@/components/Table';
import { Badge } from '@/components/ui/Badge';
import { GlossaryLink } from '@/components/ui/GlossaryLink';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StatusTag } from '@/components/ui/StatusTag';
import { Tooltip } from '@/components/TooLtip';

import { TableProvider } from '@/contexts/TableContext';

import { useTable } from '@/hooks/useTable';

import { useCustomGridQuery } from '@/hooks/useCustomGridQuery';
import { useLanguage } from '@/hooks/useLanguage';
import { useListSearch } from '@/hooks/useListSearch';
import { userPaginatedQuery } from '@/hooks/usePaginatedQueryStorage';
import { usePermissions } from '@/hooks/usePermissions';

import { checkLoadingStatus } from '@/utils/checkLoadingStatus';
import { styleColumTable } from '@/utils/style-colum-table';

import {
  CATEGORIES_ROUTE,
  type CategoryFilter,
  type CategoryRow,
  DEFAULT_SPLIT_TAB,
  deleteCategory,
  listCategories,
  managementQueryKey,
  setCategoryActive,
} from '@/pages/Fiscal/prototype/managementStructureService';
import { RemovalDialog, useRecordRemoval } from '@/pages/Fiscal/prototype/RecordRemoval';

/** Abre o detalhe da linha clicada (mesmo padrão das listas do protótipo). */
function RowOpener({ tab }: { tab: string | null }) {
  const navigate = useNavigate();
  const { table } = useTable();
  const selected = table?.getSelectedRowModel()?.rows[0]?.original as CategoryRow | undefined;
  useEffect(() => {
    if (selected?.uuid) navigate(`${CATEGORIES_ROUTE}/${selected.uuid}${tab ? `?aba=${tab}` : ''}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.uuid]);
  return null;
}

export default function CategoriasList() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const { can } = usePermissions();
  const text = languageGB.managementStructure.categories;
  const common = languageGB.managementStructure.common;
  const kinds = text.fields.classifications;

  const canEdit = can('financialcategories_edit');
  const canCreate = can('financialcategories_create');
  const canDelete = can('financialcategories_delete');
  // "Rateios / Categorias" (cad-est-rat) chega com `?aba=rateio`: a linha abre na aba "Rateio padrão".
  const openTab = searchParams.get('aba') === DEFAULT_SPLIT_TAB ? DEFAULT_SPLIT_TAB : null;

  const defaultQueryOptions = useMemo(() => ({ pageSize: 25, storageKey: 'PrototypeFinancialCategories' }), []);
  const { paginatedQuery, handlePaginatedQuery, handleFilterChange } = userPaginatedQuery<CategoryFilter>(defaultQueryOptions);
  const listSearch = useListSearch(paginatedQuery.filter, handleFilterChange);
  const filter = (paginatedQuery.filter ?? {}) as CategoryFilter;
  const filtered = !!filter.search || !!filter.attention;
  // Vindo de "Rateios / Categorias", a lista abre inteira (o filtro guardado de "Sem linha da DRE" sai).
  useEffect(() => {
    if (openTab && filter.attention) handleFilterChange({ ...filter, attention: undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openTab]);

  const list = useCustomGridQuery<CategoryRow, CategoryFilter>({
    asyncFunction: listCategories,
    queryKey: managementQueryKey.categories,
    paginatedQuery,
    setPaginatedQuery: handlePaginatedQuery,
    filterQuery: [],
    filter,
  });

  const removal = useRecordRemoval({ setActive: setCategoryActive, remove: deleteCategory }, () =>
    queryClient.invalidateQueries({ queryKey: [managementQueryKey.categories] })
  );

  const columnHelper = createColumnHelper<CategoryRow>();
  const columns = useMemo(
    () => [
      columnHelper.accessor('code', {
        header: text.list.table.code,
        cell: ({ row }) => (
          <Text pl={row.original.depth * 4} fontWeight={row.original.analytic ? 'normal' : 'semibold'} whiteSpace="nowrap">
            {row.original.code}
          </Text>
        ),
        meta: styleColumTable.sm,
      }),
      columnHelper.accessor('name', {
        header: text.list.table.name,
        cell: ({ row }) => (
          <Flex align="center" gap={2} wrap="nowrap" minW={0}>
            <Text fontWeight={row.original.analytic ? 'medium' : 'semibold'} lineClamp="1" minW={0}>
              {row.original.name}
            </Text>
            <Box flexShrink={0}>
              <Badge label={row.original.catalog ? common.catalogBadge : common.customBadge} variant={row.original.catalog ? 'neutral' : 'info'} />
            </Box>
          </Flex>
        ),
        meta: { style: { width: 360, minWidth: 320 } },
      }),
      columnHelper.display({
        id: 'dre',
        header: text.list.table.dre,
        cell: ({ row }) => {
          const { dre, attention } = row.original;
          if (attention) return <Badge label={text.list.missingDre} variant="warning" />;
          if (dre.status === 'missing') return <Text color="fg.muted">—</Text>;
          const label = dre.status === 'out_of_result' ? text.list.outOfResult : (dre.line?.name ?? '—');
          const node = (
            <Text color={dre.inherited_from ? 'fg.muted' : undefined} lineClamp="1">
              {label}
            </Text>
          );
          return dre.inherited_from ? (
            <Tooltip label={text.list.inheritedHint.replace('{name}', dre.inherited_from.name)}>{node}</Tooltip>
          ) : (
            node
          );
        },
      }),
      columnHelper.display({
        id: 'cost_line',
        header: text.list.table.costLine,
        cell: ({ row }) => {
          const { line, inherited_from } = row.original.cost_line;
          return (
            <Text color={!line || inherited_from ? 'fg.muted' : undefined} lineClamp="1">
              {line?.name ?? '—'}
            </Text>
          );
        },
      }),
      columnHelper.display({
        id: 'classification',
        header: text.list.table.classification,
        cell: ({ row }) => (
          <Text color={row.original.classification ? undefined : 'fg.muted'}>
            {row.original.classification ? kinds[row.original.classification] : '—'}
          </Text>
        ),
        meta: styleColumTable.md,
      }),
      columnHelper.accessor('active', {
        header: text.list.table.status,
        cell: ({ row }) => (
          <StatusTag
            size="sm"
            label={row.original.active ? text.list.active : text.list.inactive}
            color={row.original.active ? 'green.600' : 'semanticNeutral.400'}
          />
        ),
        meta: styleColumTable.md,
      }),
      columnHelper.display({
        id: 'acoes',
        header: '',
        cell: ({ row }) => {
          const item = row.original;
          const canNewChild = canCreate && !item.analytic;
          const canToggle = canEdit && item.analytic;
          const canRemove = canDelete && !item.catalog && item.usage_count === 0 && item.children_count === 0;
          return (
            <Flex justify="flex-end" onClick={(event) => event.stopPropagation()}>
              <Actions size="sm">
                <Actions.Item icon={<Icon as={FiEye} />} onClick={() => navigate(`${CATEGORIES_ROUTE}/${item.uuid}`)}>
                  {common.view}
                </Actions.Item>
                {canNewChild && (
                  <Actions.Item icon={<Icon as={FiGitBranch} />} onClick={() => navigate(`${CATEGORIES_ROUTE}/novo?parentUuid=${item.uuid}`)}>
                    {common.newChild}
                  </Actions.Item>
                )}
                {canToggle && (
                  <Actions.Item icon={<Icon as={FiPower} />} onClick={() => removal.ask(item, item.active ? 'deactivate' : 'activate')}>
                    {item.active ? common.deactivate : common.activate}
                  </Actions.Item>
                )}
                {canRemove && (
                  <Actions.Item icon={<Icon as={FiTrash2} />} color="red.400" onClick={() => removal.ask(item, 'delete')}>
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
  const items = list.data?.data?.items;
  const isEmpty = !isLoading && (items?.length ?? 0) === 0;

  return (
    <ContainerGrid>
      <TableProvider data={items} columns={columns} pagination={paginatedQuery} setPagination={handlePaginatedQuery} enableMultiRowSelection={false}>
        <RowOpener tab={openTab} />
        <HeaderGrid header={<GlossaryLink />}>
          <PageHeader title={text.pageTitle} description={text.pageSubtitle} />
        </HeaderGrid>

        <ListToolbar
          search={listSearch.value}
          onSearch={listSearch.onChange}
          searchPlaceholder={languageGB.defaltStrings.searchList}
          actions={
            <SegmentedControl<'all' | 'attention'>
              ariaLabel={text.list.onlyAttention}
              options={[
                { key: 'all', label: text.list.all },
                { key: 'attention', label: text.list.onlyAttention },
              ]}
              value={filter.attention ? 'attention' : 'all'}
              onChange={(key) => handleFilterChange({ ...filter, attention: key === 'attention' || undefined })}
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
            emptyIcon={FiTag}
            emptyTitle={filtered ? text.list.emptyFilteredTitle : text.list.emptyTitle}
            emptyDescription={filtered ? text.list.emptyFilteredDescription : text.list.emptyDescription}
            canCreate={false}
          />
        </Box>
      </TableProvider>

      <RemovalDialog state={removal.state} busy={removal.busy} onClose={removal.reset} onConfirm={() => void removal.confirm()} />
    </ContainerGrid>
  );
}
