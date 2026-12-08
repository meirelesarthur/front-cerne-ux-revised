// src/pages/CadastrosBase/Fornecedores/prototype/FornecedoresList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (08/12/2026; não portar enquanto a API não existir) — lista de FORNECEDORES sobre o cadastro único do
// simulador. Rota /cadastros-base/fornecedores, só com `FISCAL_PROTOTYPE`; sem a flag, a lista de produção
// (`../index.tsx`). Colunas: fornecedor (razão social e fantasia), documento, cidade/UF, o que fornece, nº de
// produtos vinculados (ficha do produto, D-50) e situação. Filtros: situação (padrão: ativos), o que fornece e tipo
// de pessoa; busca por nome, código, cidade ou documento. A linha abre a ficha (detalhe).
// Só compõe o kit: `PageHeader`, `ViewSelect`, `ListToolbar`, `SimpleTable`, `StatusTag`, `GuidedEmptyState`.
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { ContainerGrid } from '@/components/ContainerGrid';
import { QueryErrorState } from '@/components/QueryErrorState';
import { GuidedEmptyState } from '@/components/ui/GuidedEmptyState';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { ViewSelect } from '@/components/ui/ViewSelect';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { SUPPLIER_CATEGORIES, type SupplierCategory, type SupplierPerson } from '@/utils/supplierRecordRules';

import {
  listSupplierRows,
  type SupplierStatusFilter,
  supplierRecordQueryKey,
  SUPPLIERS_ROUTE,
} from './supplierRecordService';

type CategoryFilter = SupplierCategory | 'all';
type PersonFilter = SupplierPerson | 'all';

export default function FornecedoresList() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const { can } = usePermissions();
  const text = languageGB.supplierRecord;
  const list = text.list;
  const canCreate = can('providers_create');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<SupplierStatusFilter>('active');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [person, setPerson] = useState<PersonFilter>('all');

  // A lista inteira vem de uma vez (são poucos registros); os filtros e as contagens são da tela.
  const query = useQuery({
    queryKey: [supplierRecordQueryKey.list],
    queryFn: () => listSupplierRows({ status: 'all' }),
    refetchOnWindowFocus: false,
  });
  const all = useMemo(() => query.data ?? [], [query.data]);

  const visible = useMemo(() => {
    const norm = (value: string) =>
      value
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase();
    const wanted = norm(search.trim());
    const digits = search.replace(/\D/g, '');
    return all.filter((row) => {
      if (status === 'active' && !row.is_enabled) return false;
      if (status === 'inactive' && row.is_enabled) return false;
      if (category !== 'all' && !row.categories.includes(category)) return false;
      if (person !== 'all' && row.person !== person) return false;
      if (!wanted) return true;
      return (
        norm(`${row.code ?? ''} ${row.name} ${row.nickname ?? ''} ${row.city ?? ''}`).includes(wanted) ||
        (digits.length >= 3 && (row.document ?? '').replace(/\D/g, '').includes(digits))
      );
    });
  }, [all, search, status, category, person]);

  const filtered = !!search.trim() || status !== 'active' || category !== 'all' || person !== 'all';
  const clearFilters = () => {
    setSearch('');
    setStatus('active');
    setCategory('all');
    setPerson('all');
  };

  const columns: SimpleTableColumn[] = [
    { key: 'name', header: list.table.name, minWidth: '280px' },
    { key: 'document', header: list.table.document, minWidth: '170px' },
    { key: 'city', header: list.table.city, minWidth: '170px' },
    { key: 'categories', header: list.table.categories, minWidth: '220px' },
    { key: 'products', header: list.table.products, align: 'right', minWidth: '100px' },
    { key: 'status', header: list.table.status, minWidth: '100px' },
  ];
  const rows: SimpleTableRow[] = visible.map((row) => ({
    key: row.uuid,
    cells: {
      name: (
        <Stack gap={0}>
          <Text fontWeight="medium" lineClamp="1">
            {row.name}
          </Text>
          {row.nickname && row.nickname !== row.name && (
            <Text fontSize="xs" color="fg.muted" lineClamp="1">
              {row.nickname}
            </Text>
          )}
        </Stack>
      ),
      document: (
        <Text whiteSpace="nowrap" fontVariantNumeric="tabular-nums">
          {row.document ?? '—'}
        </Text>
      ),
      city: row.city ?? '—',
      categories: row.categories.map((c) => text.categories[c]).join(', ') || '—',
      products: <Text fontVariantNumeric="tabular-nums">{row.products_count}</Text>,
      status: (
        <StatusTag
          size="sm"
          label={row.is_enabled ? text.status.active : text.status.inactive}
          color={row.is_enabled ? 'green.600' : 'semanticNeutral.400'}
        />
      ),
    },
  }));

  const count = (wanted: SupplierStatusFilter) =>
    all.filter((row) => wanted === 'all' || row.is_enabled === (wanted === 'active')).length;

  return (
    <ContainerGrid>
      <Flex mb={2} justify="space-between" align="flex-start" gap={4} wrap="wrap">
        <PageHeader title={list.pageTitle} description={list.pageSubtitle} count={visible.length} />
        {canCreate && <Button title={list.newSupplier} type="button" onClick={() => navigate(`${SUPPLIERS_ROUTE}/novo`)} />}
      </Flex>
      <Flex gap={3} wrap="wrap" align="center" mb={3}>
        <ViewSelect<SupplierStatusFilter>
          options={(['active', 'inactive', 'all'] as SupplierStatusFilter[]).map((key) => ({
            key,
            label: list.filters[key],
            count: count(key),
          }))}
          value={status}
          onChange={setStatus}
          ariaLabel={list.filters.status}
        />
        <ViewSelect<CategoryFilter>
          options={[
            { key: 'all' as CategoryFilter, label: `${list.filters.category}: ${list.filters.all}` },
            ...SUPPLIER_CATEGORIES.map((key) => ({ key: key as CategoryFilter, label: text.categories[key] })),
          ]}
          value={category}
          onChange={setCategory}
          ariaLabel={list.filters.category}
        />
        <ViewSelect<PersonFilter>
          options={[
            { key: 'all' as PersonFilter, label: `${list.filters.person}: ${list.filters.all}` },
            { key: 'PJ' as PersonFilter, label: text.persons.PJ },
            { key: 'PF' as PersonFilter, label: text.persons.PF },
          ]}
          value={person}
          onChange={setPerson}
          ariaLabel={list.filters.person}
        />
      </Flex>
      <ListToolbar search={search} onSearch={setSearch} />
      <Box mt={3} data-testid="supplier-list">
        {query.isError ? (
          <QueryErrorState error={query.error} onRetry={() => query.refetch()} isRetrying={query.isFetching} />
        ) : query.isLoading ? (
          <Flex justify="center" py={10}>
            <Spinner />
          </Flex>
        ) : rows.length ? (
          <SimpleTable
            columns={columns}
            rows={rows}
            ariaLabel={list.pageTitle}
            onRowClick={(uuid) => navigate(`${SUPPLIERS_ROUTE}/${uuid}/detalhe`)}
          />
        ) : filtered ? (
          <GuidedEmptyState
            icon="search"
            title={list.emptyFilteredTitle}
            description={list.emptyFilteredDescription}
            action={{ label: list.clearFilters, onClick: clearFilters }}
          />
        ) : (
          <GuidedEmptyState
            title={list.emptyTitle}
            description={list.emptyDescription}
            action={{ label: list.newSupplier, onClick: () => navigate(`${SUPPLIERS_ROUTE}/novo`) }}
            disabledReason={canCreate ? undefined : list.emptyNoPermission}
          />
        )}
      </Box>
    </ContainerGrid>
  );
}
