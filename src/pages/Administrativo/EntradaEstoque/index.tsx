// src/pages/Administrativo/EntradaEstoque/index.tsx
// -----------------------------------------------------------------------------
// Lista única de entradas de estoque (D-13, ESP-21 alt. A, r4, entrega 2 da leva
// fiscal 1, esteira 116, FB-03). Rota `/administrativo/entrada-estoque`
// (declarada pelo Lote A; `anyOf` das 3 `_view`). Os caminhos antigos das listas
// redirecionam para cá com `?tipo=com-nota|sem-nota|devolucao-interna`.
//
// Referência UX: UX-GAP — não existe em GB.Cerne.UX@51e08781; composição pelo
// Briefing v1.11 (ESP-21 alt. A, T-13) com o kit `SegmentedControl`,
// `ListToolbar` e `SimpleTable`.
//
// Dois modos:
//   - COM a DF-03 (`GET /stock-entries`): grade paginada com coluna e filtro de
//     tipo ("Todos" + os tipos visíveis, ligado ao `?tipo=` da URL), busca e
//     período. A linha abre pelo caminho de abrir do tipo (nada é perdido).
//   - SEM a DF-03 (404): fallback — o filtro de tipo NÃO tem "Todos", começa no
//     `?tipo=` ou no primeiro tipo visível, e embaixo entra a lista que já
//     existe do tipo (importada sem edição, como lista embutida). Essas listas só
//     navegam para `/novo` e `/:id`, nunca para o caminho antigo da lista.
// -----------------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useState } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { ContainerGrid } from '@/components/ContainerGrid';
import { DateInput } from '@/components/DateInput';
import { EmbeddedListProvider } from '@/components/EmbeddedList';
import { EmptyState } from '@/components/EmptyState';
import { HeaderGrid } from '@/components/HeaderGrid';
import { QueryErrorState } from '@/components/QueryErrorState';
import { TableSkeleton } from '@/components/TableSkeleton';
import { Badge } from '@/components/ui/Badge';
import type { BadgeVariant } from '@/components/ui/Badge';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SimpleTable } from '@/components/ui/SimpleTable';
import type { SimpleTableColumn, SimpleTableRow } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';

import { queryKey } from '@/constants/query-key';

import { listStockEntries } from '@/services/v2/StockEntries/stock-entries-service';

import type { StockEntryRow, StockEntryType } from '@/@types/v2/StockEntries';

import InvoicesList from '@/pages/Invoices';

import DevolucaoList from '../Devolucao';
import EntradaInsumosList from '../EntradaInsumos';
import {
  creatableTypes,
  openPathForRow,
  paramFromType,
  typeFromParam,
  visibleTypes,
} from './stockEntryTypes';

const PAGE_SIZE = 10;
const ALL_KEY = 'all';
const SEARCH_DEBOUNCE_MS = 300;

const TYPE_BADGE: Record<StockEntryType, BadgeVariant> = {
  with_invoice: 'info',
  without_invoice: 'neutral',
  internal_return: 'warning',
};

// A rota nova pode não existir ainda na API: 404 aciona o fallback por tipo.
function isNotFoundError(error: unknown): boolean {
  return (error as { response?: { status?: number } } | null)?.response?.status === 404;
}

// Número da nota com a série ("123/1"); sem número, o código do lançamento.
function entryNumber(row: StockEntryRow): string {
  if (row.number) return row.series ? `${row.number}/${row.series}` : row.number;
  return row.code || '—';
}

// A API manda `provider` (fornecedor ou quem devolveu).
function entryParty(row: StockEntryRow): string {
  return row.provider || '—';
}

export default function EntradaEstoqueList() {
  const navigate = useNavigate();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const text = languageGB.inputEntries.stockEntry;
  const [searchParams, setSearchParams] = useSearchParams();

  const visible = useMemo(() => visibleTypes(can), [can]);
  const creatable = useMemo(() => creatableTypes(can), [can]);

  // ---- Modo (com ou sem a DF-03) -------------------------------------------
  const [unavailable, setUnavailable] = useState(false);

  // ---- Tipo escolhido (`?tipo=`) -------------------------------------------
  const typeFromUrl = typeFromParam(searchParams.get('tipo'));
  const urlTypeIsVisible = visible.some((def) => def.type === typeFromUrl);
  const selectedType: StockEntryType | null = urlTypeIsVisible
    ? typeFromUrl
    : unavailable
      ? (visible[0]?.type ?? null)
      : null;

  // ---- Busca, período e página ---------------------------------------------
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState<string | null>(null);
  const [dateTo, setDateTo] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const handleTypeChange = useCallback(
    (key: string) => {
      const next = new URLSearchParams(searchParams);
      if (key === ALL_KEY) {
        next.delete('tipo');
      } else {
        next.set('tipo', key);
      }
      setSearchParams(next, { replace: true });
      setPage(1);
    },
    [searchParams, setSearchParams]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const requestedTypes = useMemo<StockEntryType[]>(
    () => (selectedType ? [selectedType] : visible.map((def) => def.type)),
    [selectedType, visible]
  );

  const entriesQuery = useQuery({
    queryKey: [queryKey.stockEntries, requestedTypes, search, dateFrom, dateTo, page, PAGE_SIZE],
    queryFn: () =>
      listStockEntries({
        types: requestedTypes,
        search,
        date_from: dateFrom ?? undefined,
        date_to: dateTo ?? undefined,
        page,
        per_page: PAGE_SIZE,
      }),
    enabled: visible.length > 0 && !unavailable,
    retry: false,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (isNotFoundError(entriesQuery.error)) setUnavailable(true);
  }, [entriesQuery.error]);

  // ---- Filtro de tipo -------------------------------------------------------
  const typeOptions = useMemo(
    () => [
      ...(unavailable ? [] : [{ key: ALL_KEY, label: text.filters.all }]),
      ...visible.map((def) => ({ key: def.param, label: text.types[def.type].label })),
    ],
    [unavailable, visible, text]
  );
  const typeValue = selectedType ? paramFromType(selectedType) : ALL_KEY;

  const typeFilter = (
    <SegmentedControl
      options={typeOptions}
      value={typeValue}
      onChange={handleTypeChange}
      ariaLabel={text.filters.type}
    />
  );

  const newButton =
    creatable.length > 0 ? (
      <Button
        title={text.newAction}
        onClick={() => navigate('/administrativo/entrada-estoque/novo')}
      />
    ) : null;

  // ---- Sem permissão de ver nada -------------------------------------------
  if (visible.length === 0) {
    return (
      <ContainerGrid>
        <HeaderGrid>
          <PageHeader title={text.title} />
        </HeaderGrid>
        <Box mt={6}>
          <BlockNotice tone="warn" reason={text.noViewable} />
        </Box>
      </ContainerGrid>
    );
  }

  // ---- Fallback: lista que já existe do tipo (sem a DF-03) ------------------
  if (unavailable) {
    return (
      <ContainerGrid>
        <HeaderGrid>
          <PageHeader title={text.title} />
        </HeaderGrid>
        <Box>
          <EmbeddedListProvider toolbarStart={typeFilter} toolbarEnd={newButton}>
            {selectedType === 'with_invoice' && <InvoicesList />}
            {selectedType === 'without_invoice' && <EntradaInsumosList />}
            {selectedType === 'internal_return' && <DevolucaoList />}
          </EmbeddedListProvider>
        </Box>
      </ContainerGrid>
    );
  }

  // ---- Lista única (DF-03) --------------------------------------------------
  const items = entriesQuery.data?.data.items ?? [];
  const pagination = entriesQuery.data?.data.pagination;
  const totalPages = pagination?.total_pages ?? 1;
  const filtersApplied = Boolean(search || dateFrom || dateTo || selectedType);

  const columns: SimpleTableColumn[] = [
    { key: 'type', header: text.columns.type },
    { key: 'date', header: text.columns.date },
    { key: 'number', header: text.columns.number },
    { key: 'party', header: text.columns.party },
    { key: 'total', header: text.columns.total, align: 'right' },
  ];

  // Chave da linha = tipo + uuid (uuids de tipos diferentes não colidem).
  const rowKey = (row: StockEntryRow) => `${row.type}:${row.uuid}`;

  const rows: SimpleTableRow[] = items.map((row) => ({
    key: rowKey(row),
    cells: {
      type: (
        <Badge
          label={text.types[row.type]?.label ?? row.type_label ?? row.type}
          variant={TYPE_BADGE[row.type] ?? 'neutral'}
        />
      ),
      date: row.date ? formatDate(row.date, 'dd/MM/yyyy') : '—',
      number: entryNumber(row),
      party: entryParty(row),
      total: row.total === null ? '—' : formatCurrencyBRL(row.total),
    },
  }));

  // `open: {kind, uuid}` da API decide a rota e a chave (ver `openPathForRow`).
  function handleRowClick(key: string) {
    const row = items.find((item) => rowKey(item) === key);
    if (row) navigate(openPathForRow(row));
  }

  return (
    <ContainerGrid>
      <HeaderGrid header={newButton}>
        <PageHeader title={text.title} />
      </HeaderGrid>

      <Box>
        <Box mt={4}>{typeFilter}</Box>

        <ListToolbar
          search={searchInput}
          onSearch={setSearchInput}
          searchPlaceholder={text.searchPlaceholder}
          actions={
            <Flex gap={2.5} align="flex-end" wrap="wrap">
              <Box w="170px">
                <DateInput
                  label={text.filters.dateFrom}
                  value={dateFrom}
                  onChange={(value) => {
                    setDateFrom(value || null);
                    setPage(1);
                  }}
                />
              </Box>
              <Box w="170px">
                <DateInput
                  label={text.filters.dateTo}
                  value={dateTo}
                  onChange={(value) => {
                    setDateTo(value || null);
                    setPage(1);
                  }}
                />
              </Box>
            </Flex>
          }
        />

        {entriesQuery.isLoading && <TableSkeleton rows={6} columns={6} hasPagination={false} />}

        {entriesQuery.isError && !isNotFoundError(entriesQuery.error) && (
          <QueryErrorState
            message={text.loadError}
            error={entriesQuery.error}
            onRetry={() => entriesQuery.refetch()}
            isRetrying={entriesQuery.isFetching}
            retryLabel={text.retry}
          />
        )}

        {entriesQuery.isSuccess && items.length === 0 && (
          <EmptyState
            variant={filtersApplied ? 'search' : 'empty'}
            message={filtersApplied ? text.emptyFiltered : text.empty}
          />
        )}

        {entriesQuery.isSuccess && items.length > 0 && (
          <>
            <SimpleTable
              ariaLabel={text.title}
              columns={columns}
              rows={rows}
              onRowClick={handleRowClick}
            />
            <Flex justify="flex-end" align="center" gap={3} mt={3}>
              <Text fontSize="sm" color="fg.muted" aria-live="polite">
                {text.pagination.page
                  .replace('{page}', String(page))
                  .replace('{total}', String(totalPages))}
              </Text>
              <Button
                title={text.pagination.previous}
                variant="outline"
                disabled={page <= 1 || entriesQuery.isFetching}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              />
              <Button
                title={text.pagination.next}
                variant="outline"
                disabled={page >= totalPages || entriesQuery.isFetching}
                onClick={() => setPage((current) => current + 1)}
              />
            </Flex>
          </>
        )}
      </Box>
    </ContainerGrid>
  );
}
