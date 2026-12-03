// src/pages/Financeiro/ContasAPagar/prototype/PayablesPrototypeList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7b, 03/12/2026; não portar enquanto a API não existir) — lista de CONTAS A PAGAR por
// título. Rota /financeiro/pagar, só com `FISCAL_PROTOTYPE`; sem a flag, a lista de produção (`../index.tsx`).
//   - os títulos nascidos da nota de entrada (ESP-19, aceite 6) e do "Gerar financeiro" da Ordem sem nota (ESP-25,
//     regra 5), com a origem ligada (nota ou ordem), além dos lançamentos diretos;
//   - situação: Em aberto (padrão), Pagos, Todos; a linha abre o título em leitura (`PayablePrototypeDetail`);
//   - "Novo título" segue para o formulário de produção (`/financeiro/pagar/novo`), só com `expenses_create`
//     (o Contador só consulta).
// -----------------------------------------------------------------------------

import { useEffect, useMemo } from 'react';

import { Box, Stack, Text } from '@chakra-ui/react';
import { createColumnHelper } from '@tanstack/react-table';
import { FiFileText } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

import { ButtonAdd } from '@/components/ButtonAdd';
import { ContainerGrid } from '@/components/ContainerGrid';
import { HeaderGrid } from '@/components/HeaderGrid';
import { Table } from '@/components/Table';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';

import { TableProvider } from '@/contexts/TableContext';

import { useCustomGridQuery } from '@/hooks/useCustomGridQuery';
import { useLanguage } from '@/hooks/useLanguage';
import { useListSearch } from '@/hooks/useListSearch';
import { userPaginatedQuery } from '@/hooks/usePaginatedQueryStorage';
import { usePermissions } from '@/hooks/usePermissions';
import { useTable } from '@/hooks/useTable';

import { checkLoadingStatus } from '@/utils/checkLoadingStatus';
import { styleColumTable } from '@/utils/style-colum-table';

import { dateBr, fill, money } from '@/pages/Fiscal/NfeEmitidas/prototype/nfeView';
import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';

import { listPayableRows, PAYABLES_ROUTE, payablePath, payablesQueryKey, type PayableRow, type PayableView } from './payablesService';
import { PayableOriginLink, PayableStatusTag } from './payablesView';

interface PayableGridFilter {
  search?: string;
  view?: Exclude<PayableView, 'open'>;
}

const VIEWS: PayableView[] = ['open', 'paid', 'all'];

/** Abre o título da linha clicada (mesmo padrão das listas do protótipo). */
function RowOpener() {
  const navigate = useNavigate();
  const { table } = useTable();
  const selected = table?.getSelectedRowModel()?.rows[0]?.original as PayableRow | undefined;
  useEffect(() => {
    if (selected?.uuid) navigate(payablePath(selected.uuid));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.uuid]);
  return null;
}

const numeric = { fontVariantNumeric: 'tabular-nums' } as const;

export default function PayablesPrototypeList() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const { can } = usePermissions();
  const text = languageGB.payables;
  const list = text.list;
  const canCreate = can('expenses_create');

  const defaultQueryOptions = useMemo(() => ({ pageSize: 50, storageKey: 'PrototypePayables' }), []);
  const { paginatedQuery, handlePaginatedQuery, handleFilterChange } = userPaginatedQuery<PayableGridFilter>(defaultQueryOptions);
  const listSearch = useListSearch(paginatedQuery.filter, handleFilterChange);
  const filter = (paginatedQuery.filter ?? {}) as PayableGridFilter;
  const filtered = !!filter.search || !!filter.view;

  const rows = useCustomGridQuery<PayableRow, PayableGridFilter>({
    asyncFunction: listPayableRows,
    queryKey: payablesQueryKey.list,
    paginatedQuery,
    setPaginatedQuery: handlePaginatedQuery,
    filterQuery: [],
    filter,
  });
  const items = rows.data?.data?.items;

  const columnHelper = createColumnHelper<PayableRow>();
  const columns = useMemo(
    () => [
      columnHelper.accessor('code', {
        header: list.columns.code,
        cell: ({ row }) => (
          <Stack gap={1} align="flex-start">
            <Text whiteSpace="nowrap" fontWeight="medium">
              {row.original.code}
            </Text>
            <PayableStatusTag status={row.original.status} text={text} />
          </Stack>
        ),
        meta: { style: { width: 130 } },
      }),
      columnHelper.accessor('provider', {
        header: list.columns.provider,
        cell: ({ row }) => (
          <Stack gap={0} minW={0}>
            <Text fontWeight="medium" lineClamp="1">
              {row.original.provider.name}
            </Text>
            <Text fontSize="sm" color="fg.muted" lineClamp="1">
              {row.original.farm?.name ?? '—'}
            </Text>
          </Stack>
        ),
      }),
      columnHelper.accessor('origin', {
        header: list.columns.origin,
        cell: ({ row }) => (
          <Stack gap={0} minW={0}>
            <Box lineClamp="1">
              <PayableOriginLink row={row.original} text={text} />
            </Box>
            {row.original.origin !== 'manual' && (
              <Text fontSize="sm" color="fg.muted" lineClamp="1">
                {text.originKinds[row.original.origin]}
              </Text>
            )}
          </Stack>
        ),
        meta: { style: { width: 190 } },
      }),
      columnHelper.accessor('next_due', {
        header: list.columns.nextDue,
        cell: ({ row }) => (
          <Stack gap={0}>
            <Text whiteSpace="nowrap">{row.original.next_due ? dateBr(row.original.next_due) : '—'}</Text>
            <Text fontSize="sm" color="fg.muted" whiteSpace="nowrap">
              {countLabel(row.original.installments_count, list.installmentsCountOne, list.installmentsCount)}
            </Text>
          </Stack>
        ),
        meta: styleColumTable.date,
      }),
      columnHelper.accessor('value', {
        header: () => (
          <Text as="span" display="block" textAlign="right" fontSize="inherit" fontWeight="inherit">
            {list.columns.value}
          </Text>
        ),
        cell: ({ row }) => {
          const { value, balance } = row.original;
          const partlyPaid = balance > 0 && balance !== value;
          return (
            <Stack gap={0} align="flex-end">
              <Text whiteSpace="nowrap" css={numeric}>
                {money(value)}
              </Text>
              {partlyPaid && (
                <Text fontSize="sm" color="fg.muted" whiteSpace="nowrap" css={numeric}>
                  {fill(list.columns.balance, { value: money(balance) })}
                </Text>
              )}
            </Stack>
          );
        },
        meta: { style: { width: 150 } },
      }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [text]
  );

  const isLoading = checkLoadingStatus([rows]);
  const isEmpty = !isLoading && (items?.length ?? 0) === 0;
  const viewValue: PayableView = filter.view ?? 'open';
  const create = () => navigate(`${PAYABLES_ROUTE}/novo`);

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
        <HeaderGrid header={canCreate ? <ButtonAdd onClick={create} languageGB={languageGB} /> : null}>
          <PageHeader title={text.pageTitle} description={text.pageSubtitle} />
        </HeaderGrid>

        <ListToolbar
          search={listSearch.value}
          onSearch={listSearch.onChange}
          searchPlaceholder={list.searchPlaceholder}
          actions={
            <SegmentedControl<PayableView>
              ariaLabel={list.viewsLabel}
              options={VIEWS.map((key) => ({ key, label: list.views[key] }))}
              value={viewValue}
              onChange={(key) => handleFilterChange({ ...filter, view: key === 'open' ? undefined : key })}
            />
          }
        />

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
            createLabel={list.newTitle}
            onCreate={create}
          />
        </Box>
      </TableProvider>
    </ContainerGrid>
  );
}
