// src/pages/CadastrosBase/OperacoesFiscais/TiposOperacaoList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (01/12/2026, não portar) — lista de TIPOS DE OPERAÇÃO (Cadastros › Fiscais).
// Rota: /cadastros-base/tipos-de-operacao. Só com `PURCHASE_ORDER_PROTOTYPE`; permissões `natop_*`
// (as da natureza de operação, que esta tela vai suceder).
//
// Colunas: Nome, Direção, Produto ou serviço, Finalidade, Gera (etiquetas) e Status. Tipo em uso por
// alguma Operação não pode ser excluído (aviso em vez de excluir).
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box, Flex, Icon, Text, useDisclosure } from '@chakra-ui/react';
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
import { toaster } from '@/components/ui/toaster';

import { TableProvider } from '@/contexts/TableContext';

import { useCustomGridQuery } from '@/hooks/useCustomGridQuery';
import { useLanguage } from '@/hooks/useLanguage';
import { useListSearch } from '@/hooks/useListSearch';
import { userPaginatedQuery } from '@/hooks/usePaginatedQueryStorage';
import { usePermissions } from '@/hooks/usePermissions';
import { useRequest } from '@/hooks/useRequest';

import { checkLoadingStatus } from '@/utils/checkLoadingStatus';
import { styleColumTable } from '@/utils/style-colum-table';

import { EffectBadges } from './EffectBadges';
import { HeaderTable } from './HeaderTable';
import {
  deleteOperationType,
  listOperationTypes,
  OPERATION_TYPES_ROUTE,
  operationTypeQueryKey,
  type OperationTypeItem,
  type SearchFilter,
} from './operationService';

export default function TiposOperacaoList() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const { can } = usePermissions();
  const text = languageGB.fiscalOperations.operationType;
  const options = languageGB.fiscalOperations.options;

  const canEdit = can('natop_edit');
  const canDelete = can('natop_delete');
  const canCreate = can('natop_create');

  const defaultQueryOptions = useMemo(
    () => ({ pageSize: 10, storageKey: 'CadastrosBaseTiposOperacao' + operationTypeQueryKey.list }),
    []
  );
  const { paginatedQuery, handlePaginatedQuery, handleFilterChange } =
    userPaginatedQuery<SearchFilter>(defaultQueryOptions);
  const listSearch = useListSearch(paginatedQuery.filter, handleFilterChange);
  const searching = !!paginatedQuery.filter?.search;

  const [toDelete, setToDelete] = useState<OperationTypeItem | null>(null);
  const { open: isOpenDelete, onOpen: onOpenDelete, onClose: onCloseDelete } = useDisclosure();

  const typesList = useCustomGridQuery<OperationTypeItem, SearchFilter>({
    asyncFunction: listOperationTypes,
    queryKey: operationTypeQueryKey.list,
    paginatedQuery,
    setPaginatedQuery: handlePaginatedQuery,
    filterQuery: [],
    filter: paginatedQuery.filter ?? undefined,
  });

  const deleteMutation = useRequest({
    asyncFunction: async ({ uuid }: { uuid: string }) => deleteOperationType(uuid),
    queryKey: operationTypeQueryKey.list,
    queryKey2: operationTypeQueryKey.options,
    typesRequest: 'update',
    entityName: text.singularLabel,
    personalizedMessage: text.list.deletedToast,
    actionSuccess: () => {
      onCloseDelete();
      setToDelete(null);
    },
  });
  const isDeleting = deleteMutation.isPending;

  function askDelete(item: OperationTypeItem) {
    if ((item.operations_count ?? 0) > 0) {
      toaster.error({ title: text.inUseError });
      return;
    }
    setToDelete(item);
    onOpenDelete();
  }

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
        meta: { style: { width: 260, maxWidth: 260 } },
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
      columnHelper.accessor('purpose', {
        header: text.list.table.purpose,
        cell: ({ row }) => <Text>{options.purpose[row.original.purpose]}</Text>,
      }),
      columnHelper.display({
        id: 'effects',
        header: text.list.table.effects,
        cell: ({ row }) => <EffectBadges effects={row.original} emptyLabel={text.list.table.noEffects} singleLine />,
        // as 4 etiquetas cabem numa linha (a tabela limita a 190px sem largura própria)
        meta: { style: { width: 340, maxWidth: 340 } },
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
        meta: styleColumTable.md,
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
                  onClick={() => navigate(`${OPERATION_TYPES_ROUTE}/${row.original.uuid}`)}
                >
                  {text.list.actions.edit}
                </Actions.Item>
              )}
              {canDelete && (
                <Actions.Item
                  icon={<Icon as={FiTrash2} />}
                  onClick={() => askDelete(row.original)}
                  color="red.400"
                  disabled={isDeleting}
                >
                  {text.list.actions.delete}
                </Actions.Item>
              )}
            </Actions>
          </Flex>
        ),
        meta: styleColumTable.sm,
      }),
    ],
    [navigate, isDeleting, text, options, canEdit, canDelete]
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
        <HeaderGrid header={<HeaderTable languageGB={languageGB} route={OPERATION_TYPES_ROUTE} />}>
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
            canCreate={!searching && canCreate}
            createLabel={text.list.emptyState.cta}
            onCreate={() => navigate(`${OPERATION_TYPES_ROUTE}/novo`)}
          />
        </Box>
      </TableProvider>

      <DeleteConfirmDialog
        isOpen={isOpenDelete}
        onClose={() => {
          onCloseDelete();
          setToDelete(null);
        }}
        onConfirm={() => toDelete && deleteMutation.mutate({ uuid: toDelete.uuid })}
        isLoading={isDeleting}
        itemName={toDelete?.name}
      />
    </ContainerGrid>
  );
}
