// src/pages/CadastrosBase/TiposOcorrencia/index.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (28/12/2026; não portar enquanto a API não tiver o cadastro) — lista de TIPOS DE OCORRÊNCIA.
// Rota: /cadastros-base/tipos-de-ocorrencia. Mesmo padrão da lista de Tipos de serviço.
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box, Flex, Icon, Text } from '@chakra-ui/react';
import { createColumnHelper } from '@tanstack/react-table';
import { FiEdit, FiFileText, FiTrash2 } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

import { Actions } from '@/components/Action';
import { ContainerGrid } from '@/components/ContainerGrid';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { HeaderGrid } from '@/components/HeaderGrid';
import { Table } from '@/components/Table';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusTag } from '@/components/ui/StatusTag';

import { TableProvider } from '@/contexts/TableContext';

import { useCustomGridQuery } from '@/hooks/useCustomGridQuery';
import { useLanguage } from '@/hooks/useLanguage';
import { useListSearch } from '@/hooks/useListSearch';
import { userPaginatedQuery } from '@/hooks/usePaginatedQueryStorage';
import { usePermissions } from '@/hooks/usePermissions';
import { useRequest } from '@/hooks/useRequest';

import { checkLoadingStatus } from '@/utils/checkLoadingStatus';
import { styleColumTable } from '@/utils/style-colum-table';

import { HeaderTable } from './HeaderTable';
import { OCCURRENCE_TYPES_ROUTE } from './occurrenceTypeRoutes';
import {
  deleteOccurrenceType,
  listOccurrenceTypes,
  type OccurrenceType,
  type OccurrenceTypeFilter,
  occurrenceTypeQueryKey,
} from './occurrenceTypeService';

const NARROW_COLUMN = { style: { width: 150 } } as const;

export default function TiposOcorrenciaList() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const { can } = usePermissions();
  const text = languageGB.occurrenceTypes;

  const canEdit = can('occurrence-types_edit');
  const canDelete = can('occurrence-types_delete');
  const canCreate = can('occurrence-types_create');

  const defaultQueryOptions = useMemo(
    () => ({ pageSize: 10, storageKey: 'CadastrosBaseTiposOcorrencia' + occurrenceTypeQueryKey.list }),
    []
  );
  const { paginatedQuery, handlePaginatedQuery, handleFilterChange } =
    userPaginatedQuery<OccurrenceTypeFilter>(defaultQueryOptions);
  const listSearch = useListSearch(paginatedQuery.filter, handleFilterChange);
  const [toDelete, setToDelete] = useState<OccurrenceType | null>(null);

  const typesList = useCustomGridQuery<OccurrenceType, OccurrenceTypeFilter>({
    asyncFunction: listOccurrenceTypes,
    queryKey: occurrenceTypeQueryKey.list,
    paginatedQuery,
    setPaginatedQuery: handlePaginatedQuery,
    filterQuery: [],
    filter: paginatedQuery.filter ?? undefined,
  });

  const deleteMutation = useRequest({
    asyncFunction: async ({ uuid }: { uuid: string }) => deleteOccurrenceType(uuid),
    queryKey: occurrenceTypeQueryKey.list,
    queryKey2: occurrenceTypeQueryKey.options,
    typesRequest: 'update',
    entityName: text.singularLabel,
    personalizedMessage: text.list.deletedToast,
    actionSuccess: () => setToDelete(null),
  });

  const columnHelper = createColumnHelper<OccurrenceType>();
  const columns = useMemo(() => {
    const yesNo = (value: boolean) => <Text>{value ? text.list.table.yes : text.list.table.no}</Text>;
    return [
      columnHelper.accessor('name', {
        header: text.list.table.name,
        cell: ({ row }) => (
          <Text fontWeight="medium" lineClamp="2">
            {row.original.name}
          </Text>
        ),
      }),
      columnHelper.accessor('interrupts_execution', {
        header: text.list.table.interrupts,
        cell: ({ row }) => yesNo(row.original.interrupts_execution),
        meta: NARROW_COLUMN,
      }),
      columnHelper.accessor('asks_items', {
        header: text.list.table.asksItems,
        cell: ({ row }) => yesNo(row.original.asks_items),
        meta: NARROW_COLUMN,
      }),
      columnHelper.accessor('allows_purchase_request', {
        header: text.list.table.allowsPurchase,
        cell: ({ row }) => yesNo(row.original.allows_purchase_request),
        meta: NARROW_COLUMN,
      }),
      columnHelper.accessor('is_enabled', {
        header: text.list.table.status,
        cell: ({ row }) => (
          <StatusTag
            size="sm"
            label={row.original.is_enabled ? text.list.table.active : text.list.table.inactive}
            color={row.original.is_enabled ? 'green.600' : 'semanticNeutral.400'}
          />
        ),
        meta: NARROW_COLUMN,
      }),
      columnHelper.display({
        id: 'acoes',
        header: '',
        cell: ({ row }) => (
          <Flex justify="flex-end">
            <Actions size="sm">
              {canEdit && (
                <Actions.Item
                  icon={<Icon as={FiEdit} />}
                  onClick={() => navigate(`${OCCURRENCE_TYPES_ROUTE}/${row.original.uuid}`)}
                >
                  {text.list.actions.edit}
                </Actions.Item>
              )}
              {canDelete && (
                <Actions.Item icon={<Icon as={FiTrash2} />} onClick={() => setToDelete(row.original)} color="red.400">
                  {text.list.actions.delete}
                </Actions.Item>
              )}
            </Actions>
          </Flex>
        ),
        meta: styleColumTable.sm,
      }),
    ];
  }, [navigate, text, canEdit, canDelete]);

  const isLoading = checkLoadingStatus([typesList]);
  const items = typesList.data?.data?.items;
  const searching = !!paginatedQuery.filter?.search;

  return (
    <ContainerGrid>
      <TableProvider
        data={items}
        columns={columns}
        pagination={paginatedQuery}
        setPagination={handlePaginatedQuery}
        enableMultiRowSelection={false}
      >
        <HeaderGrid header={<HeaderTable languageGB={languageGB} />}>
          <PageHeader title={text.list.pageTitle} description={text.list.pageSubtitle} />
        </HeaderGrid>

        <ListToolbar search={listSearch.value} onSearch={listSearch.onChange} />

        <Box>
          <Table
            isLoading={isLoading}
            isError={typesList.isError}
            error={typesList.error}
            isEmpty={!isLoading && (items?.length ?? 0) === 0}
            onRetry={() => typesList.refetch()}
            isRetrying={typesList.isFetching}
            emptyIcon={FiFileText}
            emptyTitle={searching ? text.list.emptyState.titleFiltered : text.list.emptyState.titleEmpty}
            emptyDescription={
              searching ? text.list.emptyState.descriptionFiltered : text.list.emptyState.descriptionEmpty
            }
            canCreate={!searching && canCreate}
            createLabel={text.list.emptyState.cta}
            onCreate={() => navigate(`${OCCURRENCE_TYPES_ROUTE}/novo`)}
          />
        </Box>
      </TableProvider>

      <DeleteConfirmDialog
        isOpen={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => toDelete && deleteMutation.mutate({ uuid: toDelete.uuid })}
        isLoading={deleteMutation.isPending}
        itemName={toDelete?.name}
      />
    </ContainerGrid>
  );
}
