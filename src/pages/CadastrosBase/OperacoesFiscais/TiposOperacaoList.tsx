// src/pages/CadastrosBase/OperacoesFiscais/TiposOperacaoList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (01/12/2026, revisto em 02/12/2026; não portar) — lista de TIPOS DE OPERAÇÃO (Cadastros ›
// Fiscais). Rota: /cadastros-base/tipos-de-operacao. Só com `PURCHASE_ORDER_PROTOTYPE`; permissão
// `natop_view` (as da natureza de operação, até a frente fiscal definir as próprias).
//
// Decisão do dono de 02/12/2026 (ESP-03, T-26): LISTA FIXA da plataforma, só consulta — sem Novo, Editar
// nem Excluir. Clicar na linha abre a ficha só leitura. Colunas: Nome (e descrição), Direção, Produto ou
// serviço, Uso da compra, Gera (financeiro, estoque), Tipos de produto aceitos e Operações (quantas usam).
// Tudo em texto (sem etiquetas).
// -----------------------------------------------------------------------------

import { useMemo } from 'react';

import { Box, Text } from '@chakra-ui/react';
import { createColumnHelper } from '@tanstack/react-table';
import { FiFileText } from 'react-icons/fi';

import { ContainerGrid } from '@/components/ContainerGrid';
import { HeaderGrid } from '@/components/HeaderGrid';
import { Table } from '@/components/Table';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';

import { TableProvider } from '@/contexts/TableContext';

import { useCustomGridQuery } from '@/hooks/useCustomGridQuery';
import { useLanguage } from '@/hooks/useLanguage';
import { useListSearch } from '@/hooks/useListSearch';
import { userPaginatedQuery } from '@/hooks/usePaginatedQueryStorage';

import { checkLoadingStatus } from '@/utils/checkLoadingStatus';
import { styleColumTable } from '@/utils/style-colum-table';

import { HeaderTable } from './HeaderTable';
import { effectsText, productTypesText, purchaseUseText } from './OperationTypeFacts';
import {
  listOperationTypes,
  OPERATION_TYPES_ROUTE,
  operationTypeQueryKey,
  type OperationTypeItem,
  type SearchFilter,
} from './operationService';

export default function TiposOperacaoList() {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalOperations.operationType;
  const options = languageGB.fiscalOperations.options;

  // A lista fixa tem 16 tipos: 20 por página mostra todos de uma vez.
  const defaultQueryOptions = useMemo(
    () => ({ pageSize: 20, storageKey: 'CadastrosBaseTiposOperacaoFixos' + operationTypeQueryKey.list }),
    []
  );
  const { paginatedQuery, handlePaginatedQuery, handleFilterChange } =
    userPaginatedQuery<SearchFilter>(defaultQueryOptions);
  const listSearch = useListSearch(paginatedQuery.filter, handleFilterChange);
  const searching = !!paginatedQuery.filter?.search;

  const typesList = useCustomGridQuery<OperationTypeItem, SearchFilter>({
    asyncFunction: listOperationTypes,
    queryKey: operationTypeQueryKey.list,
    paginatedQuery,
    setPaginatedQuery: handlePaginatedQuery,
    filterQuery: [],
    filter: paginatedQuery.filter ?? undefined,
  });

  const columnHelper = createColumnHelper<OperationTypeItem>();
  const columns = useMemo(
    () => [
      columnHelper.accessor('name', {
        header: text.list.table.name,
        cell: ({ row }) => (
          <Box>
            <Text fontWeight="medium" lineClamp="1">
              {row.original.name}
            </Text>
            {row.original.description && (
              <Text fontSize="sm" color="fg.muted" lineClamp="1">
                {row.original.description}
              </Text>
            )}
          </Box>
        ),
        meta: { style: { width: 300, maxWidth: 300 } },
      }),
      columnHelper.accessor('direction', {
        header: text.list.table.direction,
        cell: ({ row }) => <Text>{options.direction[row.original.direction]}</Text>,
        meta: styleColumTable.md,
      }),
      columnHelper.accessor('item_kind', {
        header: text.list.table.itemKind,
        cell: ({ row }) => <Text>{options.itemKind[row.original.item_kind]}</Text>,
      }),
      columnHelper.accessor('purchase_use', {
        header: text.list.table.purchaseUse,
        cell: ({ row }) => <Text color={row.original.purchase_use ? undefined : 'fg.muted'}>{purchaseUseText(row.original, options) || '—'}</Text>,
      }),
      columnHelper.display({
        id: 'effects',
        header: text.list.table.effects,
        cell: ({ row }) => <Text>{effectsText(row.original, options)}</Text>,
      }),
      columnHelper.display({
        id: 'product_types',
        header: text.list.table.productTypes,
        cell: ({ row }) => <Text lineClamp="2">{productTypesText(row.original, options)}</Text>,
        meta: { style: { width: 260, maxWidth: 260 } },
      }),
      columnHelper.accessor('operations_count', {
        header: text.list.table.operations,
        cell: ({ row }) => <Text>{row.original.operations_count ?? 0}</Text>,
        meta: styleColumTable.sm,
      }),
    ],
    [text, options]
  );

  const isLoading = checkLoadingStatus([typesList]);
  const items = typesList.data?.data?.items;
  const isEmpty = !isLoading && (items?.length ?? 0) === 0;

  return (
    <ContainerGrid>
      <TableProvider
        data={items}
        columns={columns}
        pagination={paginatedQuery}
        setPagination={handlePaginatedQuery}
        enableMultiRowSelection={false}
      >
        <HeaderGrid header={<HeaderTable languageGB={languageGB} route={OPERATION_TYPES_ROUTE} readOnly />}>
          <PageHeader title={text.list.pageTitle} description={text.list.pageSubtitle} />
        </HeaderGrid>

        <ListToolbar
          search={listSearch.value}
          onSearch={listSearch.onChange}
          searchPlaceholder={languageGB.defaltStrings.searchList}
        />

        <Box>
          <Table
            isLoading={isLoading}
            isError={typesList.isError}
            error={typesList.error}
            isEmpty={isEmpty}
            onRetry={() => typesList.refetch()}
            isRetrying={typesList.isFetching}
            emptyIcon={FiFileText}
            emptyTitle={searching ? text.list.emptyState.titleFiltered : text.list.emptyState.titleEmpty}
            emptyDescription={
              searching ? text.list.emptyState.descriptionFiltered : text.list.emptyState.descriptionEmpty
            }
            canCreate={false}
          />
        </Box>
      </TableProvider>
    </ContainerGrid>
  );
}
