// src/pages/CadastrosBase/Emissores/prototype/EmissoresList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — lista dos EMISSORES NFe (T-04,
// ESP-12). Rota /cadastros-base/emissores, só com `FISCAL_PROTOTYPE`; sem a flag, a lista de produção
// (`../index.tsx`). Mostra, sem abrir o registro, ambiente, certificado e validade (vencido ou perto de vencer em
// destaque, com a data), série padrão e situação (regra 1; aceite 1). Filtros: Todos, Em homologação e
// Certificado a vencer. A linha abre o detalhe.
// Onda F9 (03/12/2026): "Novo" e o estado vazio abrem o assistente de implantação fiscal (`implantacao/`, com
// `?novo=1`) no lugar do cadastro de produção; "Ver checklist" abre o checklist da configuração fiscal (T-02, T-03).
// -----------------------------------------------------------------------------

import { useEffect, useMemo } from 'react';

import { Box, Flex, Icon, Stack, Text } from '@chakra-ui/react';
import { createColumnHelper } from '@tanstack/react-table';
import { FiEdit, FiEye, FiFileText } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

import { Actions } from '@/components/Action';
import { Button } from '@/components/Button';
import { ButtonAdd } from '@/components/ButtonAdd';
import { ContainerGrid } from '@/components/ContainerGrid';
import { HeaderGrid } from '@/components/HeaderGrid';
import { Table } from '@/components/Table';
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

import { FISCAL_CHECKLIST_ROUTE, FISCAL_SETUP_ROUTE } from '@/pages/Fiscal/prototype/fiscalSetupService';
import {
  type IssuerFilter,
  issuerQueryKey,
  type IssuerRow,
  type IssuerView,
  ISSUERS_ROUTE,
  listIssuerRows,
} from '@/pages/Fiscal/prototype/issuerService';

import { CertificateBadge, EnvironmentBadge } from './issuerView';

/** Abre o detalhe da linha clicada (mesmo padrão das listas do protótipo). */
function RowOpener() {
  const navigate = useNavigate();
  const { table } = useTable();
  const selected = table?.getSelectedRowModel()?.rows[0]?.original as IssuerRow | undefined;
  useEffect(() => {
    if (selected?.uuid) navigate(`${ISSUERS_ROUTE}/${selected.uuid}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.uuid]);
  return null;
}

type ViewFilter = 'all' | IssuerView;

export default function EmissoresList() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const { can } = usePermissions();
  const text = languageGB.fiscalIssuers;
  const list = text.list;

  const canCreate = can('issue_create');
  const canEdit = can('issue_edit');

  const defaultQueryOptions = useMemo(() => ({ pageSize: 50, storageKey: 'PrototypeIssuers' }), []);
  const { paginatedQuery, handlePaginatedQuery, handleFilterChange } = userPaginatedQuery<IssuerFilter>(defaultQueryOptions);
  const listSearch = useListSearch(paginatedQuery.filter, handleFilterChange);
  const filter = (paginatedQuery.filter ?? {}) as IssuerFilter;
  const filtered = !!filter.search || !!filter.view;

  const rows = useCustomGridQuery<IssuerRow, IssuerFilter>({
    asyncFunction: listIssuerRows,
    queryKey: issuerQueryKey.list,
    paginatedQuery,
    setPaginatedQuery: handlePaginatedQuery,
    filterQuery: [],
    filter,
  });
  const items = rows.data?.data?.items;

  const columnHelper = createColumnHelper<IssuerRow>();
  const columns = useMemo(
    () => [
      columnHelper.accessor('name', {
        header: list.table.issuer,
        cell: ({ row }) => (
          <Stack gap={0} minW={0}>
            <Text fontWeight="medium" lineClamp="1">
              {row.original.trade_name || row.original.name}
            </Text>
            <Text fontSize="sm" color="fg.muted" lineClamp="1">
              {row.original.trade_name ? `${row.original.name} · ${row.original.document}` : row.original.document}
            </Text>
          </Stack>
        ),
        // 22/12/2026 (R3, 1280px com o menu secundário aberto): `Table` compacto; Emissor mais estreito e preso à esquerda
        // (`fixed-start`), ações presas à direita (`fixed-end`) — se ainda rolar, nome e menu da linha ficam à vista.
        meta: { style: { width: 220, minWidth: 200 }, gridOrder: 'fixed-start' },
      }),
      columnHelper.accessor('uf', {
        header: list.table.uf,
        cell: ({ row }) => <Text>{row.original.uf ?? '—'}</Text>,
        meta: styleColumTable.sm,
      }),
      columnHelper.accessor('regime', {
        header: list.table.regime,
        cell: ({ row }) => <Text whiteSpace="normal">{row.original.regime ? text.regime[row.original.regime] : '—'}</Text>,
        meta: { style: { width: 110 } },
      }),
      columnHelper.accessor('environment', {
        header: list.table.environment,
        cell: ({ row }) => (row.original.issues_invoice ? <EnvironmentBadge environment={row.original.environment} /> : <Text color="fg.muted">—</Text>),
        meta: styleColumTable.sm,
      }),
      columnHelper.accessor('certificate_valid_until', {
        header: list.table.certificate,
        cell: ({ row }) =>
          row.original.issues_invoice ? <CertificateBadge validUntil={row.original.certificate_valid_until} /> : <Text color="fg.muted">—</Text>,
        meta: styleColumTable.md,
      }),
      columnHelper.accessor('default_series', {
        header: list.table.series,
        cell: ({ row }) => (
          <Text whiteSpace="nowrap">
            {row.original.issues_invoice && row.original.default_series !== null ? list.series.replace('{number}', String(row.original.default_series)) : '—'}
          </Text>
        ),
        meta: styleColumTable.sm,
      }),
      columnHelper.accessor('is_enabled', {
        header: list.table.status,
        cell: ({ row }) => {
          const { is_enabled, issues_invoice } = row.original;
          const label = !is_enabled ? text.status.inactive : issues_invoice ? text.status.active : text.status.notIssuing;
          const color = !is_enabled ? 'semanticNeutral.400' : issues_invoice ? 'green.600' : 'semanticNeutral.500';
          return <StatusTag size="sm" label={label} color={color} />;
        },
        meta: styleColumTable.sm,
      }),
      columnHelper.display({
        id: 'acoes',
        header: '',
        cell: ({ row }) => (
          <Flex justify="flex-end" onClick={(event) => event.stopPropagation()}>
            <Actions size="sm">
              <Actions.Item icon={<Icon as={FiEye} />} onClick={() => navigate(`${ISSUERS_ROUTE}/${row.original.uuid}`)}>
                {list.view}
              </Actions.Item>
              {canEdit && (
                <Actions.Item icon={<Icon as={FiEdit} />} onClick={() => navigate(`${ISSUERS_ROUTE}/${row.original.uuid}?editar=1`)}>
                  {list.edit}
                </Actions.Item>
              )}
            </Actions>
          </Flex>
        ),
        meta: { style: { width: 48 }, gridOrder: 'fixed-end' },
      }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [text, canEdit]
  );

  const isLoading = checkLoadingStatus([rows]);
  const isEmpty = !isLoading && (items?.length ?? 0) === 0;
  const viewValue: ViewFilter = filter.view ?? 'all';
  const openSetup = () => navigate(`${FISCAL_SETUP_ROUTE}?novo=1`);

  return (
    <ContainerGrid>
      <TableProvider data={items} columns={columns} pagination={paginatedQuery} setPagination={handlePaginatedQuery} enableMultiRowSelection={false}>
        <RowOpener />
        <HeaderGrid
          header={
            <Flex gap={3} align="center">
              <Box data-tour="fiscal-checklist-link">
                <Button title={languageGB.fiscalSetup.actions.checklist} variant="secondary" type="button" onClick={() => navigate(FISCAL_CHECKLIST_ROUTE)} />
              </Box>
              {canCreate && <ButtonAdd onClick={openSetup} languageGB={languageGB} />}
            </Flex>
          }
        >
          <PageHeader title={list.pageTitle} description={list.pageSubtitle} />
        </HeaderGrid>

        <ListToolbar
          search={listSearch.value}
          onSearch={listSearch.onChange}
          searchPlaceholder={languageGB.defaltStrings.searchList}
          actions={
            <SegmentedControl<ViewFilter>
              ariaLabel={list.filterLabel}
              options={[
                { key: 'all', label: list.filters.all },
                { key: 'homologation', label: list.filters.homologation },
                { key: 'attention', label: list.filters.attention },
              ]}
              value={viewValue}
              onChange={(key) => handleFilterChange({ ...filter, view: key === 'all' ? undefined : key })}
            />
          }
        />

        {/* 07/12/2026: lista vazia sem filtro = estado vazio guiado, com a próxima ação (C-08). */}
        {isEmpty && !filtered && !rows.isError ? (
          <GuidedEmptyState
            title={list.emptyTitle}
            description={list.emptyDescription}
            action={{ label: list.emptyAction, onClick: openSetup }}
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
            emptyIcon={FiFileText}
            emptyTitle={filtered ? list.emptyFilteredTitle : list.emptyTitle}
            emptyDescription={filtered ? list.emptyFilteredDescription : list.emptyDescription}
            canCreate={!filtered && canCreate}
            createLabel={list.newIssuer}
            onCreate={openSetup}
            density="compact"
          />
        </Box>
        )}
      </TableProvider>
    </ContainerGrid>
  );
}
