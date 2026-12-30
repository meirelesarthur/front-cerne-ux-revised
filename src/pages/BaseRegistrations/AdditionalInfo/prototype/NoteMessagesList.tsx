// src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessagesList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — lista das MENSAGENS DA NOTA (T-08,
// ESP-09). Rota /cadastros-base/mensagens-da-nota (Cadastros Base › Fiscais, no lugar e no item de "Informações
// Complementares"; a rota antiga redireciona), só com `FISCAL_PROTOTYPE`.
//   - por linha (29/12/2026, colunas do front oficial): título e trecho do texto, Operações, "Enviar para" (Contribuinte
//     ou Fisco), produtos e situação, com o selo do texto agendado; ações Ver, Editar e Excluir;
//   - filtro de situação e busca por título ou texto; aviso fixo do texto com fundamento legal;
//   - sem nenhuma mensagem, o estado vazio guiado (C-08) com "Usar modelos" (ESP-13, regra 6); "Usar modelos" também
//     fica no cabeçalho; "Nova" abre a criação a partir de um modelo (ESP-09, regra 1);
//   - quem só consulta (Contador, Faturista) vê tudo em leitura: sem criar, sem editar.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Icon, Stack, Text } from '@chakra-ui/react';
import { useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { FiEdit, FiEye, FiMessageSquare, FiTrash2 } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

import { Actions } from '@/components/Action';
import { Button } from '@/components/Button';
import { ButtonAdd } from '@/components/ButtonAdd';
import { ContainerGrid } from '@/components/ContainerGrid';
import { HeaderGrid } from '@/components/HeaderGrid';
import { Table } from '@/components/Table';
import { Badge } from '@/components/ui/Badge';
import { GlossaryLink } from '@/components/ui/GlossaryLink';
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
  listNoteMessageRows,
  type NoteMessageFilter,
  noteMessageQueryKey,
  type NoteMessageRow,
  NOTE_MESSAGES_ROUTE,
} from '@/pages/Fiscal/prototype/noteMessageService';

import { NoteMessageDeleteDialog } from './NoteMessageDeleteDialog';
import { NoteMessageTemplatesDialog } from './NoteMessageTemplatesDialog';
import { NoteMessagesLegalNotice, productsLabel, ymdToBr } from './noteMessageView';

/** Abre o detalhe da linha clicada (mesmo padrão das listas do protótipo). */
function RowOpener() {
  const navigate = useNavigate();
  const { table } = useTable();
  const selected = table?.getSelectedRowModel()?.rows[0]?.original as NoteMessageRow | undefined;
  useEffect(() => {
    if (selected?.uuid) navigate(`${NOTE_MESSAGES_ROUTE}/${selected.uuid}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.uuid]);
  return null;
}

type StatusFilter = 'all' | 'active' | 'inactive';

export default function NoteMessagesList() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const text = languageGB.noteMessages;
  const list = text.list;

  const canCreate = can('additional-info_create');
  const canEdit = can('additional-info_edit');
  const canDelete = can('additional-info_delete');
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [removing, setRemoving] = useState<NoteMessageRow | null>(null);

  const defaultQueryOptions = useMemo(() => ({ pageSize: 25, storageKey: 'PrototypeNoteMessages' }), []);
  const { paginatedQuery, handlePaginatedQuery, handleFilterChange } = userPaginatedQuery<NoteMessageFilter>(defaultQueryOptions);
  const listSearch = useListSearch(paginatedQuery.filter, handleFilterChange);
  const filter = (paginatedQuery.filter ?? {}) as NoteMessageFilter;
  const filtered = !!filter.search || !!filter.status;

  const rows = useCustomGridQuery<NoteMessageRow, NoteMessageFilter>({
    asyncFunction: listNoteMessageRows,
    queryKey: noteMessageQueryKey.list,
    paginatedQuery,
    setPaginatedQuery: handlePaginatedQuery,
    filterQuery: [],
    filter,
  });
  const items = rows.data?.data?.items;

  const columnHelper = createColumnHelper<NoteMessageRow>();
  const columns = useMemo(
    () => [
      columnHelper.accessor('title', {
        header: list.table.title,
        cell: ({ row }) => (
          <Stack gap={0} minW={0}>
            <Text fontWeight="medium" lineClamp="1">
              {row.original.title}
            </Text>
            <Text fontSize="sm" color="fg.muted" lineClamp="1">
              {row.original.excerpt}
            </Text>
          </Stack>
        ),
        meta: { style: { width: 340, minWidth: 280 } },
      }),
      columnHelper.display({
        id: 'operations',
        header: list.table.operations,
        cell: ({ row }) => {
          const ops = row.original.operations;
          const label = ops.length === 0 ? list.noOperations : ops.length <= 2 ? ops.map((o) => o.name).join(', ') : list.operationsMany.replace('{count}', String(ops.length));
          return (
            <Text color={ops.length ? undefined : 'fg.muted'} lineClamp="2" title={ops.map((o) => o.name).join(', ')}>
              {label}
            </Text>
          );
        },
        meta: { style: { width: 240, minWidth: 200 } },
      }),
      columnHelper.display({
        id: 'xml_target',
        header: list.table.xmlTarget,
        cell: ({ row }) => <Text>{text.xmlTarget[row.original.xml_target]}</Text>,
        meta: styleColumTable.md,
      }),
      columnHelper.display({
        id: 'products',
        header: list.table.products,
        cell: ({ row }) => (
          <Text
            color={row.original.products.length ? undefined : 'fg.muted'}
            lineClamp="1"
            title={row.original.products.map((p) => p.name).join(', ')}
          >
            {productsLabel(text, row.original.products)}
          </Text>
        ),
        meta: styleColumTable.md,
      }),
      columnHelper.accessor('is_enabled', {
        header: list.table.status,
        cell: ({ row }) => (
          <Stack gap={1} align="flex-start">
            <StatusTag
              size="sm"
              label={row.original.is_enabled ? text.status.active : text.status.inactive}
              color={row.original.is_enabled ? 'green.600' : 'semanticNeutral.400'}
            />
            {row.original.scheduled_from && <Badge label={list.scheduledBadge.replace('{date}', ymdToBr(row.original.scheduled_from))} variant="info" />}
          </Stack>
        ),
        meta: styleColumTable.md,
      }),
      columnHelper.display({
        id: 'acoes',
        header: '',
        cell: ({ row }) => (
          <Flex justify="flex-end" onClick={(event) => event.stopPropagation()}>
            <Actions size="sm">
              <Actions.Item icon={<Icon as={FiEye} />} onClick={() => navigate(`${NOTE_MESSAGES_ROUTE}/${row.original.uuid}`)}>
                {list.view}
              </Actions.Item>
              {canEdit && (
                <Actions.Item icon={<Icon as={FiEdit} />} onClick={() => navigate(`${NOTE_MESSAGES_ROUTE}/${row.original.uuid}?editar=1`)}>
                  {list.edit}
                </Actions.Item>
              )}
              {canDelete && (
                <Actions.Item icon={<Icon as={FiTrash2} />} onClick={() => setRemoving(row.original)}>
                  {list.remove}
                </Actions.Item>
              )}
            </Actions>
          </Flex>
        ),
        meta: styleColumTable.sm,
      }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [text, canEdit, canDelete]
  );

  const isLoading = checkLoadingStatus([rows]);
  const isEmpty = !isLoading && (items?.length ?? 0) === 0;
  const statusValue: StatusFilter = filter.status ?? 'all';

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: [noteMessageQueryKey.list] });
    void queryClient.invalidateQueries({ queryKey: [noteMessageQueryKey.templates] });
  };

  return (
    <ContainerGrid>
      <TableProvider data={items} columns={columns} pagination={paginatedQuery} setPagination={handlePaginatedQuery} enableMultiRowSelection={false}>
        <RowOpener />
        <HeaderGrid
          header={
            <Flex align="center" gap={3}>
              <GlossaryLink />
              {canCreate && <Button title={text.templates.button} variant="secondary" type="button" onClick={() => setTemplatesOpen(true)} />}
              {canCreate && <ButtonAdd onClick={() => navigate(`${NOTE_MESSAGES_ROUTE}/novo`)} languageGB={languageGB} />}
            </Flex>
          }
        >
          <PageHeader title={text.pageTitle} description={list.pageSubtitle} />
        </HeaderGrid>

        <NoteMessagesLegalNotice />

        <ListToolbar
          search={listSearch.value}
          onSearch={listSearch.onChange}
          searchPlaceholder={list.searchPlaceholder}
          actions={
            <SegmentedControl<StatusFilter>
              ariaLabel={list.filterLabel}
              options={[
                { key: 'all', label: list.filters.all },
                { key: 'active', label: list.filters.active },
                { key: 'inactive', label: list.filters.inactive },
              ]}
              value={statusValue}
              onChange={(key) => handleFilterChange({ ...filter, status: key === 'all' ? undefined : key })}
            />
          }
        />

        {isEmpty && !filtered && !rows.isError ? (
          <GuidedEmptyState
            title={list.emptyTitle}
            description={list.emptyDescription}
            action={{ label: text.templates.button, onClick: () => setTemplatesOpen(true) }}
            disabledReason={canCreate ? undefined : list.readOnlyHint}
            icon="message"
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
              emptyIcon={FiMessageSquare}
              emptyTitle={list.emptyFilteredTitle}
              emptyDescription={list.emptyFilteredDescription}
              canCreate={false}
            />
          </Box>
        )}
      </TableProvider>

      <NoteMessageTemplatesDialog isOpen={templatesOpen} onClose={() => setTemplatesOpen(false)} onCreated={refresh} />
      <NoteMessageDeleteDialog message={removing} onClose={() => setRemoving(null)} />
    </ContainerGrid>
  );
}
