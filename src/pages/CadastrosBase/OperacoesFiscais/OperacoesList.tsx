// src/pages/CadastrosBase/OperacoesFiscais/OperacoesList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (01/12/2026, não portar) — lista de OPERAÇÕES (Cadastros › Fiscais).
// Rota: /cadastros-base/operacoes (decisão do dono de 02/12/2026: "Natureza de Operação" passa a se
// chamar "Operações"; ~~/cadastros-base/operacoes-fiscais~~ e /cadastros-base/natureza-operacao
// redirecionam para cá). Só com `PURCHASE_ORDER_PROTOTYPE`; permissões `natop_*`.
//
// A Operação é o nome que aparece na ordem de compra e nas notas (a natureza de operação evoluída; na API,
// a mesma tabela, D-15). Colunas (02/12/2026): Nome, Tipo de operação, Direção e Uso da compra (do tipo, só
// leitura), Categoria padrão e Status.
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
import { GlossaryLink } from '@/components/ui/GlossaryLink';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusTag } from '@/components/ui/StatusTag';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';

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
import { purchaseUseText } from './OperationTypeFacts';
import {
  deleteOperation,
  listOperations,
  type OperationItem,
  operationQueryKey,
  OPERATIONS_ROUTE,
  operationTypeQueryKey,
  type SearchFilter,
} from './operationService';

export default function OperacoesList() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const { can } = usePermissions();
  const text = languageGB.fiscalOperations.operation;
  const options = languageGB.fiscalOperations.options;

  const canEdit = can('natop_edit');
  const canDelete = can('natop_delete');
  const canCreate = can('natop_create');

  const defaultQueryOptions = useMemo(
    () => ({ pageSize: 10, storageKey: 'CadastrosBaseOperacoesFiscais' + operationQueryKey.list }),
    []
  );
  const { paginatedQuery, handlePaginatedQuery, handleFilterChange } =
    userPaginatedQuery<SearchFilter>(defaultQueryOptions);
  const listSearch = useListSearch(paginatedQuery.filter, handleFilterChange);
  const searching = !!paginatedQuery.filter?.search;

  const [toDelete, setToDelete] = useState<OperationItem | null>(null);
  const { open: isOpenDelete, onOpen: onOpenDelete, onClose: onCloseDelete } = useDisclosure();

  const operationsList = useCustomGridQuery<OperationItem, SearchFilter>({
    asyncFunction: listOperations,
    queryKey: operationQueryKey.list,
    paginatedQuery,
    setPaginatedQuery: handlePaginatedQuery,
    filterQuery: [],
    filter: paginatedQuery.filter ?? undefined,
  });

  const deleteMutation = useRequest({
    asyncFunction: async ({ uuid }: { uuid: string }) => deleteOperation(uuid),
    queryKey: operationQueryKey.list,
    // a contagem de uso do tipo muda junto
    queryKey2: operationTypeQueryKey.list,
    typesRequest: 'update',
    entityName: text.singularLabel,
    personalizedMessage: text.list.deletedToast,
    actionSuccess: () => {
      onCloseDelete();
      setToDelete(null);
    },
  });
  const isDeleting = deleteMutation.isPending;

  const columnHelper = createColumnHelper<OperationItem>();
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
      columnHelper.display({
        id: 'operation_type',
        header: text.list.table.operationType,
        cell: ({ row }) => <Text>{row.original.operation_type?.name ?? '—'}</Text>,
      }),
      columnHelper.display({
        id: 'direction',
        header: text.list.table.direction,
        cell: ({ row }) => {
          // 19/12/2026: a direção é da Operação.
          return <Text color="fg.muted">{row.original.direction ? options.direction[row.original.direction] : '—'}</Text>;
        },
        meta: styleColumTable.md,
      }),
      // 02/12/2026: "Uso da compra" (do tipo; só compra) e "Categoria padrão" no lugar de "Produto ou serviço".
      columnHelper.display({
        id: 'purchase_use',
        header: text.list.table.purchaseUse,
        cell: ({ row }) => {
          const type = row.original.operation_type;
          return <Text color="fg.muted">{(type && purchaseUseText(type, options)) || '—'}</Text>;
        },
      }),
      columnHelper.display({
        id: 'financial_category',
        header: text.list.table.financialCategory,
        cell: ({ row }) => (
          <Text lineClamp="1" color={row.original.financial_category ? undefined : 'fg.muted'}>
            {row.original.financial_category?.name ?? '—'}
          </Text>
        ),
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
        // Quem só consulta (ex.: Contador, F1) não vê menu de ações vazio: a linha abre a Operação em leitura.
        cell: ({ row }) =>
          (canEdit || canDelete) && (
          <Flex justify="flex-end">
            <Actions size="sm">
              {canEdit && (
                <Actions.Item
                  icon={<Icon as={FiEdit} />}
                  onClick={() => navigate(`${OPERATIONS_ROUTE}/${row.original.uuid}`)}
                >
                  {text.list.actions.edit}
                </Actions.Item>
              )}
              {canDelete && (
                <Actions.Item
                  icon={<Icon as={FiTrash2} />}
                  onClick={() => {
                    setToDelete(row.original);
                    onOpenDelete();
                  }}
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

  const isLoading = checkLoadingStatus([operationsList]);
  const items = operationsList.data?.data?.items;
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
        <HeaderGrid
          header={
            <>
              {/* Onda F1 da fila fiscal (02/12/2026): glossário "O que significa?" (ESP-07, aceite 4). */}
              {FISCAL_PROTOTYPE && <GlossaryLink />}
              <HeaderTable languageGB={languageGB} route={OPERATIONS_ROUTE} />
            </>
          }
        >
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
            isError={operationsList.isError}
            error={operationsList.error}
            isEmpty={isEmpty}
            onRetry={() => operationsList.refetch()}
            isRetrying={operationsList.isFetching}
            emptyIcon={FiFileText}
            emptyTitle={searching ? text.list.emptyState.titleFiltered : text.list.emptyState.titleEmpty}
            emptyDescription={
              searching ? text.list.emptyState.descriptionFiltered : text.list.emptyState.descriptionEmpty
            }
            canCreate={!searching && canCreate}
            createLabel={text.list.emptyState.cta}
            onCreate={() => navigate(`${OPERATIONS_ROUTE}/novo`)}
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
