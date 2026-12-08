// src/pages/Fiscal/NfeEmitidas/prototype/NfeList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F6, 03/12/2026; não portar enquanto a API não existir) — lista das NFe Emitidas (T-10,
// ESP-15; T-11, ESP-17). Rota /fiscal/nfe-emitidas, só com `FISCAL_PROTOTYPE`; sem a flag, a lista de produção
// (`../index.tsx`). Filtros por situação (Todas, Em digitação, Autorizadas, Rejeitadas, Canceladas); a linha
// abre a nota (em digitação e rejeitada, para editar; as demais, em leitura). Ações: abrir, duplicar (ESP-15,
// regra 11), DANFE e XML a um clique (ESP-17, regra 5). "Inutilizar numeração" (ESP-17, regra 4) fica no
// cabeçalho e no emissor; só o responsável fiscal (`issue_edit`, premissa PF6-1) inutiliza. Cancelar e carta de
// correção ficam na nota, para quem emite (`nfe_edit`; decisão do dono, 04/12/2026, presunção 14).
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Icon, Stack, Text } from '@chakra-ui/react';
import { useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { FiCopy, FiDownload, FiEye, FiFileText } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

import { Actions } from '@/components/Action';
import { Button } from '@/components/Button';
import { ButtonAdd } from '@/components/ButtonAdd';
import { ContainerGrid } from '@/components/ContainerGrid';
import { HeaderGrid } from '@/components/HeaderGrid';
import { Table } from '@/components/Table';
import { Badge } from '@/components/ui/Badge';
import { GuidedEmptyState } from '@/components/ui/GuidedEmptyState';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { toaster } from '@/components/ui/toaster';

import { TableProvider } from '@/contexts/TableContext';

import { useCustomGridQuery } from '@/hooks/useCustomGridQuery';
import { useLanguage } from '@/hooks/useLanguage';
import { useListSearch } from '@/hooks/useListSearch';
import { userPaginatedQuery } from '@/hooks/usePaginatedQueryStorage';
import { usePermissions } from '@/hooks/usePermissions';
import { useTable } from '@/hooks/useTable';

import { checkLoadingStatus } from '@/utils/checkLoadingStatus';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { styleColumTable } from '@/utils/style-colum-table';

import {
  duplicateNfe,
  getNfe,
  listNfeRows,
  NFE_ROUTE,
  type NfeListFilter,
  nfeQueryKey,
  type NfeRow,
} from '@/pages/Fiscal/prototype/nfeService';

import { downloadDanfe, downloadXml } from './nfeFiles';
import { dateBr, money, NfeStatusTag, numberLabel, useNfeAuthor } from './nfeView';
import { VoidNumberingDialog } from './VoidNumberingDialog';

interface NfeGridFilter {
  search?: string;
  status?: Exclude<NfeListFilter, 'all'>;
}

/** Caminho da linha: a devolução a partir do documento (onda F8) abre na tela da devolução da nota de origem. */
const rowPath = (row: NfeRow) => row.return_path ?? `${NFE_ROUTE}/${row.uuid}`;

/** Abre a nota da linha clicada (mesmo padrão das listas do protótipo). */
function RowOpener() {
  const navigate = useNavigate();
  const { table } = useTable();
  const selected = table?.getSelectedRowModel()?.rows[0]?.original as NfeRow | undefined;
  useEffect(() => {
    if (selected?.uuid) navigate(rowPath(selected));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.uuid]);
  return null;
}

const FILTERS: NfeListFilter[] = ['all', 'draft', 'authorized', 'rejected', 'cancelled'];

export default function NfeList() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const author = useNfeAuthor();
  const text = languageGB.nfeEmission;
  const list = text.list;

  const canCreate = can('nfe_create');
  const canEvents = can('issue_edit');
  const [voidOpen, setVoidOpen] = useState(false);

  const defaultQueryOptions = useMemo(() => ({ pageSize: 50, storageKey: 'PrototypeNfes' }), []);
  const { paginatedQuery, handlePaginatedQuery, handleFilterChange } =
    userPaginatedQuery<NfeGridFilter>(defaultQueryOptions);
  const listSearch = useListSearch(paginatedQuery.filter, handleFilterChange);
  const filter = (paginatedQuery.filter ?? {}) as NfeGridFilter;
  const filtered = !!filter.search || !!filter.status;

  const rows = useCustomGridQuery<NfeRow, NfeGridFilter>({
    asyncFunction: listNfeRows,
    queryKey: nfeQueryKey.list,
    paginatedQuery,
    setPaginatedQuery: handlePaginatedQuery,
    filterQuery: [],
    filter,
  });
  const items = rows.data?.data?.items;

  const fileLabels = {
    taxField: languageGB.operationFiscal.taxFields as Record<string, string>,
    homologation: languageGB.fiscalKit.environment.homologation,
  };

  const duplicate = async (row: NfeRow) => {
    try {
      const created = await duplicateNfe(row.uuid, author);
      await queryClient.invalidateQueries({ queryKey: [nfeQueryKey.list] });
      toaster.success({ title: text.emission.duplicatedToast });
      navigate(`${NFE_ROUTE}/${created.uuid}`);
    } catch (error) {
      toaster.error({ title: list.actions.duplicate, description: extractApiErrorMessage(error) });
    }
  };

  const download = async (row: NfeRow, kind: 'danfe' | 'xml') => {
    try {
      const detail = await getNfe(row.uuid);
      if (kind === 'danfe') downloadDanfe(detail, text, fileLabels);
      else downloadXml(detail);
    } catch (error) {
      toaster.error({
        title: kind === 'danfe' ? list.actions.danfe : list.actions.xml,
        description: extractApiErrorMessage(error),
      });
    }
  };

  const columnHelper = createColumnHelper<NfeRow>();
  const columns = useMemo(
    () => [
      columnHelper.accessor('number', {
        header: list.table.note,
        cell: ({ row }) => (
          <Flex gap={2} align="center" wrap="wrap">
            <Text whiteSpace="nowrap" fontWeight="medium">
              {numberLabel(row.original.number, row.original.series, text)}
            </Text>
            {row.original.environment === 'homologacao' && (
              <Badge label={text.environment.homologacao} variant="warning" />
            )}
          </Flex>
        ),
        meta: { style: { width: 170, minWidth: 150 } },
      }),
      columnHelper.accessor('recipient', {
        header: list.table.recipient,
        cell: ({ row }) => (
          <Stack gap={0} minW={0}>
            <Text fontWeight="medium" lineClamp="1">
              {row.original.recipient ?? '—'}
            </Text>
            <Text fontSize="sm" color="fg.muted" lineClamp="1">
              {row.original.operation ?? '—'}
            </Text>
          </Stack>
        ),
        meta: { style: { width: 300, minWidth: 220 } },
      }),
      columnHelper.accessor('issuer', {
        header: list.table.issuer,
        cell: ({ row }) => <Text lineClamp="1">{row.original.issuer ?? '—'}</Text>,
        meta: styleColumTable.md,
      }),
      columnHelper.accessor('total', {
        header: list.table.total,
        cell: ({ row }) => (
          <Text whiteSpace="nowrap" textAlign="right" css={{ fontVariantNumeric: 'tabular-nums' }}>
            {money(row.original.total)}
          </Text>
        ),
        meta: styleColumTable.md,
      }),
      columnHelper.accessor('date', {
        header: list.table.date,
        cell: ({ row }) => <Text whiteSpace="nowrap">{dateBr(row.original.date)}</Text>,
        meta: styleColumTable.sm,
      }),
      columnHelper.accessor('status', {
        header: list.table.status,
        cell: ({ row }) => <NfeStatusTag status={row.original.status} text={text} />,
        meta: styleColumTable.sm,
      }),
      columnHelper.display({
        id: 'acoes',
        header: '',
        cell: ({ row }) => {
          // A devolução a partir do documento abre na própria tela (sem duplicar nem baixar daqui).
          const isReturn = !!row.original.return_path;
          const hasFiles =
            !isReturn &&
            (row.original.status === 'authorized' || row.original.status === 'cancelled');
          return (
            <Flex justify="flex-end" onClick={(event) => event.stopPropagation()}>
              <Actions size="sm">
                <Actions.Item
                  icon={<Icon as={FiEye} />}
                  onClick={() => navigate(rowPath(row.original))}
                >
                  {list.actions.open}
                </Actions.Item>
                {canCreate && !isReturn && (
                  <Actions.Item
                    icon={<Icon as={FiCopy} />}
                    onClick={() => void duplicate(row.original)}
                  >
                    {list.actions.duplicate}
                  </Actions.Item>
                )}
                {hasFiles && (
                  <Actions.Item
                    icon={<Icon as={FiDownload} />}
                    onClick={() => void download(row.original, 'danfe')}
                  >
                    {list.actions.danfe}
                  </Actions.Item>
                )}
                {hasFiles && (
                  <Actions.Item
                    icon={<Icon as={FiDownload} />}
                    onClick={() => void download(row.original, 'xml')}
                  >
                    {list.actions.xml}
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
    [text, canCreate]
  );

  const isLoading = checkLoadingStatus([rows]);
  const isEmpty = !isLoading && (items?.length ?? 0) === 0;
  const statusValue: NfeListFilter = filter.status ?? 'all';

  const headerActions =
    canCreate || canEvents ? (
      <Flex gap={3} align="center" wrap="wrap" justify="flex-end">
        {canEvents && (
          <Button
            title={list.voidNumbering}
            action="cancel-balance"
            variant="secondary"
            type="button"
            onClick={() => setVoidOpen(true)}
          />
        )}
        {canCreate && (
          <ButtonAdd onClick={() => navigate(`${NFE_ROUTE}/novo`)} languageGB={languageGB} />
        )}
      </Flex>
    ) : null;

  return (
    <ContainerGrid>
      <TableProvider
        data={items}
        columns={columns}
        pagination={paginatedQuery}
        setPagination={handlePaginatedQuery}
        enableMultiRowSelection={false}
      >
        <RowOpener />
        <HeaderGrid header={headerActions}>
          <PageHeader title={text.pageTitle} description={list.pageSubtitle} />
        </HeaderGrid>

        <ListToolbar
          search={listSearch.value}
          onSearch={listSearch.onChange}
          searchPlaceholder={languageGB.defaltStrings.searchList}
          actions={
            <SegmentedControl<NfeListFilter>
              ariaLabel={list.filterLabel}
              options={FILTERS.map((key) => ({ key, label: list.filters[key] }))}
              value={statusValue}
              onChange={(key) =>
                handleFilterChange({ ...filter, status: key === 'all' ? undefined : key })
              }
            />
          }
        />

        <Box>
          {/* 07/12/2026: lista vazia sem filtro = estado vazio guiado, com a próxima ação (C-08). */}
          {isEmpty && !filtered && !rows.isError ? (
            <GuidedEmptyState
              icon="document"
              title={list.emptyTitle}
              description={list.emptyDescription}
              action={{ label: list.emptyAction, onClick: () => navigate(`${NFE_ROUTE}/novo`) }}
              disabledReason={canCreate ? undefined : list.emptyNoPermission}
            />
          ) : (
            <Table
              isLoading={isLoading}
              isError={rows.isError}
              error={rows.error}
              isEmpty={isEmpty}
              onRetry={() => rows.refetch()}
              isRetrying={rows.isFetching}
              emptyIcon={FiFileText}
              emptyTitle={list.emptyFilteredTitle}
              emptyDescription={list.emptyFilteredDescription}
            />
          )}
        </Box>
      </TableProvider>

      <VoidNumberingDialog isOpen={voidOpen} onClose={() => setVoidOpen(false)} />
    </ContainerGrid>
  );
}
