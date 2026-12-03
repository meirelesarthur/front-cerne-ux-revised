// src/pages/CadastrosBase/CentroCusto/prototype/CentrosCustoList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F2, 02/12/2026; não portar enquanto a API não existir) — lista de CENTROS DE CUSTO
// (T-29, ESP-33). Rota: /cadastros-base/centros-custo (Cadastros Base › Estrutura), só com `FISCAL_PROTOTYPE`;
// sem a flag, a lista de produção (`../index.tsx`).
//
// Árvore plana por código com código, descrição, tipo, fazendas, situação e a etiqueta "Padrão Cerne" nos
// níveis do catálogo (regra 3). Filtro por fazenda; a fazenda sem centro mostra o estado vazio guiado (C-08)
// com "Usar modelo por atividade" (regra 4, aceite 2), que também fica no cabeçalho. A linha abre o detalhe em
// leitura (critério geral 5). Sai "Condição" (Q-21).
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Icon, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { FiEye, FiGitBranch, FiLayers, FiPower, FiTrash2 } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

import { Actions } from '@/components/Action';
import { Button } from '@/components/Button';
import { ContainerGrid } from '@/components/ContainerGrid';
import { Select } from '@/components/Form/Select';
import { HeaderGrid } from '@/components/HeaderGrid';
import { Table } from '@/components/Table';
import { Badge } from '@/components/ui/Badge';
import { GlossaryLink } from '@/components/ui/GlossaryLink';
import { GuidedEmptyState } from '@/components/ui/GuidedEmptyState';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusTag } from '@/components/ui/StatusTag';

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
  COST_CENTERS_ROUTE,
  type CenterFilter,
  type CenterRow,
  deleteCenter,
  farmCenterCount,
  listCenters,
  managementQueryKey,
  setCenterActive,
  useManagementReference,
} from '@/pages/Fiscal/prototype/managementStructureService';
import { RemovalDialog, useRecordRemoval } from '@/pages/Fiscal/prototype/RecordRemoval';

import { ActivityModelDialog } from './ActivityModelDialog';

function RowOpener() {
  const navigate = useNavigate();
  const { table } = useTable();
  const selected = table?.getSelectedRowModel()?.rows[0]?.original as CenterRow | undefined;
  useEffect(() => {
    if (selected?.uuid) navigate(`${COST_CENTERS_ROUTE}/${selected.uuid}/detalhe`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.uuid]);
  return null;
}

export default function CentrosCustoList() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const text = languageGB.managementStructure.costCenters;
  const common = languageGB.managementStructure.common;

  const canEdit = can('costcenters_edit');
  const canCreate = can('costcenters_create');
  const canDelete = can('costcenters_delete');

  const reference = useManagementReference();
  const [modelOpen, setModelOpen] = useState(false);

  const defaultQueryOptions = useMemo(() => ({ pageSize: 25, storageKey: 'PrototypeCostCenters' }), []);
  const { paginatedQuery, handlePaginatedQuery, handleFilterChange } = userPaginatedQuery<CenterFilter>(defaultQueryOptions);
  const listSearch = useListSearch(paginatedQuery.filter, handleFilterChange);
  const filter = (paginatedQuery.filter ?? {}) as CenterFilter;

  const list = useCustomGridQuery<CenterRow, CenterFilter>({
    asyncFunction: listCenters,
    queryKey: managementQueryKey.centers,
    paginatedQuery,
    setPaginatedQuery: handlePaginatedQuery,
    filterQuery: [],
    filter,
  });
  const farmCount = useQuery({
    queryKey: [managementQueryKey.centers, 'farm-count', filter.farm_uuid],
    queryFn: () => farmCenterCount(filter.farm_uuid as string),
    enabled: !!filter.farm_uuid,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: [managementQueryKey.centers] });
    void queryClient.invalidateQueries({ queryKey: [managementQueryKey.reference] });
  };
  const removal = useRecordRemoval({ setActive: setCenterActive, remove: deleteCenter }, refresh);

  const columnHelper = createColumnHelper<CenterRow>();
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
            {row.original.catalog && (
              <Box flexShrink={0}>
                <Badge label={common.catalogBadge} variant="neutral" />
              </Box>
            )}
            {row.original.farm_default_of.length > 0 && (
              <Box flexShrink={0}>
                <Badge label={text.farmDefault} variant="info" />
              </Box>
            )}
          </Flex>
        ),
        meta: { style: { width: 380, minWidth: 340 } },
      }),
      columnHelper.display({
        id: 'kind',
        header: text.list.table.kind,
        cell: ({ row }) => <Text color={row.original.analytic ? undefined : 'fg.muted'}>{row.original.analytic ? text.fields.kinds[row.original.kind] : '—'}</Text>,
        meta: styleColumTable.md,
      }),
      columnHelper.display({
        id: 'farms',
        header: text.list.table.farms,
        cell: ({ row }) => (
          <Text color={row.original.farms.length ? undefined : 'fg.muted'} lineClamp="1">
            {row.original.farms.map((f) => f.name).join(', ') || '—'}
          </Text>
        ),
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
          const canToggle = canEdit && !item.catalog;
          const canRemove = canDelete && !item.catalog && item.usage_count === 0 && item.children_count === 0;
          return (
            <Flex justify="flex-end" onClick={(event) => event.stopPropagation()}>
              <Actions size="sm">
                <Actions.Item icon={<Icon as={FiEye} />} onClick={() => navigate(`${COST_CENTERS_ROUTE}/${item.uuid}/detalhe`)}>
                  {common.view}
                </Actions.Item>
                {canCreate && !item.analytic && (
                  <Actions.Item icon={<Icon as={FiGitBranch} />} onClick={() => navigate(`${COST_CENTERS_ROUTE}/novo/${item.uuid}`)}>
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
  const farmWithoutCenters = !!filter.farm_uuid && farmCount.data === 0 && !filter.search;
  const farmOptions = [
    { label: common.allFarms, value: '' },
    ...(reference.data?.farms ?? []).map((f) => ({ label: f.name, value: f.uuid })),
  ];

  return (
    <ContainerGrid>
      <TableProvider data={items} columns={columns} pagination={paginatedQuery} setPagination={handlePaginatedQuery} enableMultiRowSelection={false}>
        <RowOpener />
        <HeaderGrid
          header={
            <Flex align="center" gap={3}>
              <GlossaryLink />
              {canCreate && <Button title={text.model.button} variant="secondary" type="button" onClick={() => setModelOpen(true)} />}
            </Flex>
          }
        >
          <PageHeader title={text.pageTitle} description={text.pageSubtitle} />
        </HeaderGrid>

        <ListToolbar
          search={listSearch.value}
          onSearch={listSearch.onChange}
          searchPlaceholder={languageGB.defaltStrings.searchList}
          actions={
            <Box minW="220px">
              <Select
                name="farm_filter"
                options={farmOptions}
                value={farmOptions.find((o) => o.value === (filter.farm_uuid ?? '')) ?? farmOptions[0]}
                onChange={(o) => handleFilterChange({ ...filter, farm_uuid: o?.value || undefined })}
                noClearable
              />
            </Box>
          }
        />

        {farmWithoutCenters ? (
          <GuidedEmptyState
            title={text.list.emptyFarmTitle}
            description={text.list.emptyFarmDescription}
            action={{ label: text.model.button, onClick: () => setModelOpen(true) }}
            disabledReason={canCreate ? undefined : common.readOnlyHint}
            icon="layers"
          />
        ) : (
          <Box>
            <Table
              isLoading={isLoading}
              isError={list.isError}
              error={list.error}
              isEmpty={isEmpty}
              onRetry={() => list.refetch()}
              isRetrying={list.isFetching}
              emptyIcon={FiLayers}
              emptyTitle={text.list.emptyFilteredTitle}
              emptyDescription={text.list.emptyFilteredDescription}
              canCreate={false}
            />
          </Box>
        )}
      </TableProvider>

      <ActivityModelDialog
        isOpen={modelOpen}
        onClose={() => setModelOpen(false)}
        reference={reference.data}
        initialFarm={filter.farm_uuid ?? null}
        onCreated={(farmUuid) => {
          refresh();
          handleFilterChange({ ...filter, farm_uuid: farmUuid });
        }}
      />
      <RemovalDialog state={removal.state} busy={removal.busy} onClose={removal.reset} onConfirm={() => void removal.confirm()} />
    </ContainerGrid>
  );
}
