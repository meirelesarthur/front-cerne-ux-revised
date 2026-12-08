// src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProdutosList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — lista de PRODUTOS com a
// completude para nota (C-10; ESP-11, regra 5) e o filtro "Incompletos para nota". Rota /cadastros-base/produtos,
// só com `FISCAL_PROTOTYPE`; sem a flag, a lista de produção (`../index.tsx`).
// Colunas: código, descrição, grupo, tipo de produto, unidade de estoque (07/12/2026), nota fiscal ("Pronto para
// nota", "Faltam N informações" com o que falta, ou "Não sai com nota") e situação. A linha abre a ficha (detalhe);
// "Editar" só com `products_edit`.
// -----------------------------------------------------------------------------

import { useEffect, useMemo } from 'react';

import { Box, Flex, Icon, Text } from '@chakra-ui/react';
import { createColumnHelper } from '@tanstack/react-table';
import { FiBox, FiEdit, FiEye } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

import { Actions } from '@/components/Action';
import { ButtonAdd } from '@/components/ButtonAdd';
import { ContainerGrid } from '@/components/ContainerGrid';
import { HeaderGrid } from '@/components/HeaderGrid';
import { Table } from '@/components/Table';
import { CompletenessIndicator } from '@/components/ui/CompletenessIndicator';
import { GuidedEmptyState } from '@/components/ui/GuidedEmptyState';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StatusTag } from '@/components/ui/StatusTag';

import { TableProvider } from '@/contexts/TableContext';

import { useCustomGridQuery } from '@/hooks/useCustomGridQuery';
import { useLanguage } from '@/hooks/useLanguage';
import { useListSearch } from '@/hooks/useListSearch';
import { userPaginatedQuery } from '@/hooks/usePaginatedQueryStorage';
import { usePermissions } from '@/hooks/usePermissions';
import { useTable } from '@/hooks/useTable';

import { checkLoadingStatus } from '@/utils/checkLoadingStatus';
import { styleColumTable } from '@/utils/style-colum-table';

import {
  listProductRows,
  type ProductFilter,
  type ProductRow,
  PRODUCTS_ROUTE,
  productFiscalQueryKey,
} from '@/pages/Fiscal/prototype/productFiscalService';

import { useProductFiscalLabels } from './productFiscalView';

/** Abre o detalhe da linha clicada (mesmo padrão das listas do protótipo). */
function RowOpener() {
  const navigate = useNavigate();
  const { table } = useTable();
  const selected = table?.getSelectedRowModel()?.rows[0]?.original as ProductRow | undefined;
  useEffect(() => {
    if (selected?.uuid) navigate(`${PRODUCTS_ROUTE}/${selected.uuid}/detalhe`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.uuid]);
  return null;
}

type InvoiceFilter = 'all' | 'incomplete';

export default function ProdutosList() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const { can } = usePermissions();
  const { text, types, fieldLabel } = useProductFiscalLabels();
  const list = text.list;

  const canCreate = can('products_create');
  const canEdit = can('products_edit');

  const defaultQueryOptions = useMemo(() => ({ pageSize: 50, storageKey: 'PrototypeProducts' }), []);
  const { paginatedQuery, handlePaginatedQuery, handleFilterChange } = userPaginatedQuery<ProductFilter>(defaultQueryOptions);
  const listSearch = useListSearch(paginatedQuery.filter, handleFilterChange);
  const filter = (paginatedQuery.filter ?? {}) as ProductFilter;
  const filtered = !!filter.search || !!filter.incomplete;

  const rows = useCustomGridQuery<ProductRow, ProductFilter>({
    asyncFunction: listProductRows,
    queryKey: productFiscalQueryKey.list,
    paginatedQuery,
    setPaginatedQuery: handlePaginatedQuery,
    filterQuery: [],
    filter,
  });
  const items = rows.data?.data?.items;

  const columnHelper = createColumnHelper<ProductRow>();
  const columns = useMemo(
    () => [
      columnHelper.accessor('code', {
        header: list.table.code,
        cell: ({ row }) => <Text whiteSpace="nowrap">{row.original.code}</Text>,
        meta: styleColumTable.sm,
      }),
      columnHelper.accessor('description', {
        header: list.table.description,
        cell: ({ row }) => (
          <Text fontWeight="medium" lineClamp="1">
            {row.original.description}
          </Text>
        ),
        meta: { style: { width: 300, minWidth: 240 } },
      }),
      columnHelper.accessor('group', {
        header: list.table.group,
        cell: ({ row }) => <Text lineClamp="1">{row.original.group ?? '—'}</Text>,
        meta: styleColumTable.md,
      }),
      columnHelper.accessor('product_type', {
        header: list.table.productType,
        cell: ({ row }) =>
          row.original.product_type ? <Text whiteSpace="nowrap">{types[row.original.product_type]}</Text> : <Text color="fg.muted">—</Text>,
        meta: styleColumTable.md,
      }),
      columnHelper.accessor('stock_unit', {
        header: languageGB.productRecord.header.stockUnit,
        cell: ({ row }) => <Text whiteSpace="nowrap">{row.original.stock_unit ?? '—'}</Text>,
        meta: styleColumTable.sm,
      }),
      columnHelper.display({
        id: 'invoice',
        header: list.table.invoice,
        cell: ({ row }) => (
          <CompletenessIndicator
            missing={row.original.missing.map(fieldLabel)}
            notApplicableLabel={row.original.status === 'not_applicable' ? list.notIssuing : undefined}
          />
        ),
        meta: styleColumTable.md,
      }),
      columnHelper.accessor('is_enabled', {
        header: list.table.status,
        cell: ({ row }) => (
          <StatusTag
            size="sm"
            label={row.original.is_enabled ? list.active : list.inactive}
            color={row.original.is_enabled ? 'green.600' : 'semanticNeutral.400'}
          />
        ),
        meta: styleColumTable.sm,
      }),
      columnHelper.display({
        id: 'acoes',
        header: '',
        cell: ({ row }) => (
          <Flex justify="flex-end" onClick={(event) => event.stopPropagation()}>
            <Actions size="sm">
              <Actions.Item icon={<Icon as={FiEye} />} onClick={() => navigate(`${PRODUCTS_ROUTE}/${row.original.uuid}/detalhe`)}>
                {list.view}
              </Actions.Item>
              {canEdit && (
                <Actions.Item icon={<Icon as={FiEdit} />} onClick={() => navigate(`${PRODUCTS_ROUTE}/${row.original.uuid}`)}>
                  {list.edit}
                </Actions.Item>
              )}
            </Actions>
          </Flex>
        ),
        meta: styleColumTable.sm,
      }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [text, types, canEdit]
  );

  const isLoading = checkLoadingStatus([rows]);
  const isEmpty = !isLoading && (items?.length ?? 0) === 0;
  const invoiceValue: InvoiceFilter = filter.incomplete ? 'incomplete' : 'all';

  return (
    <ContainerGrid>
      <TableProvider data={items} columns={columns} pagination={paginatedQuery} setPagination={handlePaginatedQuery} enableMultiRowSelection={false}>
        <RowOpener />
        <HeaderGrid header={canCreate ? <ButtonAdd onClick={() => navigate(`${PRODUCTS_ROUTE}/novo`)} languageGB={languageGB} /> : null}>
          <PageHeader title={list.pageTitle} description={list.pageSubtitle} />
        </HeaderGrid>

        <ListToolbar
          search={listSearch.value}
          onSearch={listSearch.onChange}
          searchPlaceholder={languageGB.defaltStrings.searchList}
          actions={
            <SegmentedControl<InvoiceFilter>
              ariaLabel={list.filterLabel}
              options={[
                { key: 'all', label: list.filters.all },
                { key: 'incomplete', label: list.filters.incomplete },
              ]}
              value={invoiceValue}
              onChange={(key) => handleFilterChange({ ...filter, incomplete: key === 'incomplete' ? true : undefined })}
            />
          }
        />

        {/* 07/12/2026: lista vazia sem filtro = estado vazio guiado, com a próxima ação (C-08). */}
        {isEmpty && !filtered && !rows.isError ? (
          <GuidedEmptyState
            title={list.emptyTitle}
            description={list.emptyDescription}
            action={{ label: list.newProduct, onClick: () => navigate(`${PRODUCTS_ROUTE}/novo`) }}
            disabledReason={canCreate ? undefined : list.emptyNoPermission}
          />
        ) : (
        <Box>
          <Table
            isLoading={isLoading}
            isError={rows.isError}
            error={rows.error}
            isEmpty={isEmpty}
            onRetry={() => rows.refetch()}
            isRetrying={rows.isFetching}
            emptyIcon={FiBox}
            emptyTitle={filtered ? list.emptyFilteredTitle : list.emptyTitle}
            emptyDescription={filtered ? list.emptyFilteredDescription : list.emptyDescription}
            canCreate={!filtered && canCreate}
            createLabel={list.newProduct}
            onCreate={() => navigate(`${PRODUCTS_ROUTE}/novo`)}
          />
        </Box>
        )}
      </TableProvider>
    </ContainerGrid>
  );
}
