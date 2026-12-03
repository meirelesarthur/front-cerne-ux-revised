// src/pages/BaseRegistrations/TaxRules/prototype/TaxExceptionsList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — lista das REGRAS FISCAIS como
// camada de exceção (T-07 alternativa A, ESP-10; recomendação D-03 aplicada). Rota /cadastros-base/regras-fiscais,
// só com `FISCAL_PROTOTYPE`; sem a flag, a lista de produção (`../index.tsx`). Mesmo lugar e mesmo nome no menu até
// a decisão D-03; a descrição deixa de prometer "regras aplicadas nas notas" (ESP-10, regra 1 e aceite 1).
//
// Por exceção: a quem se aplica, tributação (código com descrição), vigência e situação (ativa, agendada, encerrada,
// desativada). Busca e filtro por situação. Sem exceção nenhuma, o estado vazio guiado (C-08) com a frase da T-07.
// A linha abre o detalhe em leitura; quem só consulta (Contador, Faturista) não vê "Nova exceção".
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { ButtonAdd } from '@/components/ButtonAdd';
import { ContainerGrid } from '@/components/ContainerGrid';
import { HeaderGrid } from '@/components/HeaderGrid';
import { QueryErrorState } from '@/components/QueryErrorState';
import { GuidedEmptyState } from '@/components/ui/GuidedEmptyState';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SimpleTable } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { todayYmd } from '@/utils/fiscalCodeRules';

import { useFiscalCatalogs } from '@/pages/Fiscal/prototype/productFiscalService';
import {
  getTaxExceptionOptions,
  listTaxExceptions,
  TAX_RULES_ROUTE,
  taxExceptionQueryKey,
  type TaxExceptionStatus,
} from '@/pages/Fiscal/prototype/taxExceptionService';

import { ExceptionStatusTag, scopeSummary, TaxValuesLines, validityText } from './taxExceptionView';

type StatusFilter = 'all' | TaxExceptionStatus;

const CODE_KINDS = ['cst_icms', 'csosn', 'cst_pis_cofins', 'cst_ipi'] as const;

export default function TaxExceptionsList() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const { can } = usePermissions();
  const text = languageGB.taxExceptions;
  const list = text.list;
  const typeLabels = languageGB.fiscalOperations.options.productType;
  const canCreate = can('tax-rules_create');
  const today = todayYmd();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');

  const rowsQuery = useQuery({
    queryKey: [taxExceptionQueryKey.list, search, status],
    queryFn: () => listTaxExceptions({ search, status: status === 'all' ? null : status }),
    refetchOnWindowFocus: false,
  });
  const optionsQuery = useQuery({
    queryKey: [taxExceptionQueryKey.options],
    queryFn: getTaxExceptionOptions,
    refetchOnWindowFocus: false,
  });
  const catalogs = useFiscalCatalogs(CODE_KINDS);

  const rows = rowsQuery.data ?? [];
  const filtered = !!search.trim() || status !== 'all';
  const isEmpty = !rowsQuery.isLoading && !rowsQuery.isError && rows.length === 0;

  const tableRows = useMemo(
    () =>
      rows.map((row) => ({
        key: row.uuid,
        cells: {
          name: (
            <Text fontWeight="medium" lineClamp="2">
              {row.name}
            </Text>
          ),
          appliesTo: (
            <Text fontSize="sm" lineClamp="2">
              {scopeSummary(row.scope, optionsQuery.data, text, typeLabels)}
            </Text>
          ),
          taxation: <TaxValuesLines values={row.values} entries={catalogs.entries} text={text} />,
          validity: (
            <Text fontSize="sm" whiteSpace="nowrap">
              {validityText(row.valid_from, row.valid_until, today, text)}
            </Text>
          ),
          status: <ExceptionStatusTag status={row.status} label={text.status[row.status]} />,
        },
      })),
    [rows, optionsQuery.data, catalogs.entries, text, typeLabels, today]
  );

  const goNew = () => navigate(`${TAX_RULES_ROUTE}/novo`);

  return (
    <ContainerGrid>
      <HeaderGrid header={canCreate ? <ButtonAdd onClick={goNew} languageGB={languageGB} /> : null}>
        <PageHeader title={text.pageTitle} description={list.pageSubtitle} count={rowsQuery.isLoading ? undefined : rows.length} />
      </HeaderGrid>

      <ListToolbar
        search={search}
        onSearch={setSearch}
        searchPlaceholder={languageGB.defaltStrings.searchList}
        actions={
          <SegmentedControl<StatusFilter>
            ariaLabel={list.filterLabel}
            options={[
              { key: 'all', label: list.filters.all },
              { key: 'active', label: list.filters.active },
              { key: 'scheduled', label: list.filters.scheduled },
              { key: 'ended', label: list.filters.ended },
              { key: 'inactive', label: list.filters.inactive },
            ]}
            value={status}
            onChange={setStatus}
          />
        }
      />

      <Box>
        {rowsQuery.isError ? (
          <QueryErrorState error={rowsQuery.error} onRetry={() => rowsQuery.refetch()} isRetrying={rowsQuery.isFetching} />
        ) : rowsQuery.isLoading ? (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        ) : isEmpty && !filtered ? (
          <GuidedEmptyState
            title={list.emptyTitle}
            description={list.emptyDescription}
            action={{ label: list.newException, onClick: goNew }}
            disabledReason={canCreate ? undefined : list.readOnlyHint}
            icon="scale"
          />
        ) : isEmpty ? (
          <Stack gap={1} py={10} align="center" textAlign="center">
            <Text fontWeight="medium">{list.emptyFilteredTitle}</Text>
            <Text fontSize="sm" color="fg.muted">
              {list.emptyFilteredDescription}
            </Text>
          </Stack>
        ) : (
          <SimpleTable
            ariaLabel={text.pageTitle}
            columns={[
              { key: 'name', header: list.table.name, minWidth: '240px' },
              { key: 'appliesTo', header: list.table.appliesTo, minWidth: '220px' },
              { key: 'taxation', header: list.table.taxation, minWidth: '220px' },
              { key: 'validity', header: list.table.validity },
              { key: 'status', header: list.table.status },
            ]}
            rows={tableRows}
            onRowClick={(uuid) => navigate(`${TAX_RULES_ROUTE}/${uuid}`)}
          />
        )}
      </Box>
    </ContainerGrid>
  );
}
