// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperacoesIntentList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — lista de OPERAÇÕES POR INTENÇÃO
// (T-05; ESP-08, aceites 8 e 10, regra 10; ESP-13, aceites 3 e 4). Rota /cadastros-base/operacoes, só com
// `FISCAL_PROTOTYPE`; sem a flag, a lista de antes (`../index.tsx`).
//
//   - cabeçalho "Operações" com a contagem; "Usar modelos" e "Nova operação" só com `natop_create` (Contador e
//     Faturista consultam);
//   - busca, filtro rápido (Todas / Incompletas / Sem uso) e painel de filtros (direção, grupo, situação);
//   - tabela agrupada pelos 9 grupos de intenção: nome de exibição com o modelo de origem e a etiqueta Modelo /
//     Cópia renomeada / Própria, direção, CFOP do cenário principal, uso em 90 dias, situação e completude (C-10,
//     o que falta na dica); selo "Indisponível" quando o Cerne não emite o cenário. A linha abre o detalhe;
//   - Operações parecidas (C-16, sobre a lista toda, sem filtro): um aviso por grupo com "Desativar cópias"
//     (`natop_edit`);
//   - estados: carregando, erro com "Tentar novamente", vazio guiado (C-08, "Usar modelos") e nada encontrado.
// Premissa PF5-9: a tela filtra sobre UMA consulta sem filtro (a mesma alimenta as parecidas).
// -----------------------------------------------------------------------------

import { type FormEvent, useMemo, useState } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { ContainerGrid } from '@/components/ContainerGrid';
import { FilterSide } from '@/components/FilterSide';
import { Form } from '@/components/Form';
import { Select } from '@/components/Form/Select';
import { HeaderGrid } from '@/components/HeaderGrid';
import { QueryErrorState } from '@/components/QueryErrorState';
import { Badge } from '@/components/ui/Badge';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { CompletenessIndicator } from '@/components/ui/CompletenessIndicator';
import { GuidedEmptyState } from '@/components/ui/GuidedEmptyState';
import { HintIcon } from '@/components/ui/HintIcon';
import { LastChange } from '@/components/ui/LastChange';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SimpleTable, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { describeFiscalCode } from '@/utils/fiscalCodeRules';

import type { Option } from '@/@types/option';

import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  listOperationsByIntent,
  operationFiscalQueryKey,
  type OperationIntentRow,
} from '@/pages/Fiscal/prototype/operationFiscalService';
import { useFiscalCatalogs } from '@/pages/Fiscal/prototype/productFiscalService';

import { INTENT_GROUPS, type IntentGroup, type OperationOriginKind } from '../operationFiscalRules';
import type { OperationDirection } from '../operationRules';
import { operationQueryKey, OPERATIONS_ROUTE, operationTypeQueryKey } from '../operationService';
import { similarOperationGroups } from '../similarOperations';

import { OperationCopiesDialog } from './OperationCopiesDialog';
import {
  countPanelFilters,
  EMPTY_PANEL_FILTER,
  filterOperationRows,
  groupOperationRows,
  hasListFilter,
  joinNames,
  missingLabels,
  type OperationPanelFilter,
  type OperationQuickFilter,
  similarCandidateOf,
} from './OperationListRules';
import { OperationPackageDialog } from './OperationPackageDialog';

const CFOP_KIND = ['cfop'] as const;

const ORIGIN_VARIANT: Record<OperationOriginKind, 'info' | 'purple' | 'neutral'> = {
  template: 'info',
  renamed: 'purple',
  own: 'neutral',
};

export default function OperacoesIntentList() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const shared = languageGB.operationFiscal;
  const text = languageGB.operationFiscalList;
  const canCreate = can('natop_create');
  const canEdit = can('natop_edit');

  const [search, setSearch] = useState('');
  const [quick, setQuick] = useState<OperationQuickFilter>('all');
  const [panel, setPanel] = useState<OperationPanelFilter>(EMPTY_PANEL_FILTER);
  const [draftPanel, setDraftPanel] = useState<OperationPanelFilter>(EMPTY_PANEL_FILTER);
  const [filterOpen, setFilterOpen] = useState(false);
  const [packageOpen, setPackageOpen] = useState(false);
  const [copiesGroup, setCopiesGroup] = useState<OperationIntentRow[] | null>(null);

  // Uma consulta sem filtro: a tela filtra, agrupa e confere as parecidas sobre ela (premissa PF5-9).
  const rowsQuery = useQuery({
    queryKey: [operationFiscalQueryKey.intentList],
    queryFn: () => listOperationsByIntent({}),
    refetchOnWindowFocus: false,
  });
  const catalogs = useFiscalCatalogs(CFOP_KIND);

  const allRows = useMemo(() => rowsQuery.data ?? [], [rowsQuery.data]);
  const filter = useMemo(() => ({ search, quick, ...panel }), [search, quick, panel]);
  const rows = useMemo(() => filterOperationRows(allRows, filter), [allRows, filter]);
  const grouped = useMemo(() => groupOperationRows(rows), [rows]);
  const similarGroups = useMemo(() => similarOperationGroups(allRows.map(similarCandidateOf)), [allRows]);

  const filtered = hasListFilter(filter);
  const isEmpty = !rowsQuery.isLoading && !rowsQuery.isError && rows.length === 0;

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: [operationFiscalQueryKey.intentList] });
    void queryClient.invalidateQueries({ queryKey: [operationFiscalQueryKey.package] });
    void queryClient.invalidateQueries({ queryKey: [operationFiscalQueryKey.detail] });
    void queryClient.invalidateQueries({ queryKey: [operationFiscalQueryKey.impact] });
    void queryClient.invalidateQueries({ queryKey: [operationQueryKey.list] });
    void queryClient.invalidateQueries({ queryKey: [operationQueryKey.options] });
    void queryClient.invalidateQueries({ queryKey: [operationTypeQueryKey.list] });
    void queryClient.invalidateQueries({ queryKey: ['prototype-change-log'] });
  };

  const goNew = () => navigate(`${OPERATIONS_ROUTE}/novo`);
  const openPackage = () => setPackageOpen(true);

  const tableRows = useMemo<SimpleTableRow[]>(() => {
    const cfopCell = (code: string | null) => {
      if (!code) return <Text color="fg.muted">—</Text>;
      const description = describeFiscalCode(catalogs.entries, 'cfop', code)?.entry.description;
      return (
        <Stack gap={0}>
          <Text fontSize="sm" fontWeight="medium" fontVariantNumeric="tabular-nums">
            {code}
          </Text>
          {description && (
            <Text fontSize="sm" color="fg.muted" lineClamp="1" title={description}>
              {description}
            </Text>
          )}
        </Stack>
      );
    };

    return grouped.flatMap(({ group, rows: groupRows }) => [
      {
        key: `group-${group}`,
        kind: 'group' as const,
        label: text.groupRow.replace('{group}', shared.intentGroups[group]).replace('{count}', String(groupRows.length)),
      },
      ...groupRows.map((row) => ({
        key: row.uuid,
        cells: {
          operation: (
            <Stack gap={1}>
              <Flex align="center" gap={2} wrap="wrap">
                <Text fontWeight="medium" lineClamp="2">
                  {row.name}
                </Text>
                {row.unsupported && (
                  <Flex align="center" gap={1}>
                    <Badge label={shared.unsupported.badge} variant="warning" />
                    <HintIcon label={shared.unsupported.reasons[row.unsupported]} />
                  </Flex>
                )}
              </Flex>
              <Flex align="center" gap={2} wrap="wrap">
                <Flex align="center" gap={1}>
                  <Badge label={shared.originKind[row.origin_kind]} variant={ORIGIN_VARIANT[row.origin_kind]} />
                  <HintIcon label={text.originHints[row.origin_kind]} />
                </Flex>
                {row.template_name && row.origin_kind !== 'template' && (
                  <Text fontSize="sm" color="fg.muted" lineClamp="1">
                    {text.templateOf.replace('{name}', row.template_name)}
                  </Text>
                )}
              </Flex>
            </Stack>
          ),
          direction: (
            <Text fontSize="sm" whiteSpace="nowrap">
              {row.direction ? shared.directions[row.direction] : '—'}
            </Text>
          ),
          cfop: cfopCell(row.cfop),
          usage: (
            <Text fontSize="sm" whiteSpace="nowrap" color={row.usage_90d === 0 ? 'fg.muted' : undefined}>
              {row.usage_90d === 0 ? shared.usage.none : countLabel(row.usage_90d, shared.usage.one, shared.usage.many)}
            </Text>
          ),
          status: (
            <StatusTag
              label={row.is_enabled ? shared.status.active : shared.status.inactive}
              color={row.is_enabled ? 'green.600' : 'semanticNeutral.400'}
              size="sm"
            />
          ),
          // Na Operação a completude é indicativa ("Recomendado"; 07/12/2026): não barra a nota.
          completeness: <CompletenessIndicator level="recommended" missing={missingLabels(row.missing, shared)} />,
          // 07/12/2026 (pedido do dono): data e quem alterou por último.
          updated: <LastChange at={row.updated_at} by={row.updated_by} />,
        },
      })),
    ]);
  }, [grouped, catalogs.entries, shared, text]);

  const directionOptions: Option<OperationDirection | ''>[] = [
    { value: '', label: text.filter.directionAll },
    { value: 'saida', label: shared.directions.saida },
    { value: 'entrada', label: shared.directions.entrada },
  ];
  const groupOptions: Option<IntentGroup | ''>[] = [
    { value: '', label: text.filter.groupAll },
    ...INTENT_GROUPS.map((group) => ({ value: group, label: shared.intentGroups[group] })),
  ];
  const statusOptions: Option<'active' | 'inactive' | ''>[] = [
    { value: '', label: text.filter.statusAll },
    { value: 'active', label: shared.status.active },
    { value: 'inactive', label: shared.status.inactive },
  ];

  const openFilter = () => {
    setDraftPanel(panel);
    setFilterOpen(true);
  };

  return (
    <ContainerGrid>
      <HeaderGrid
        header={
          canCreate ? (
            <Flex align="center" gap={3}>
              <Button title={text.actions.useTemplates} variant="secondary" type="button" onClick={openPackage} />
              <Button title={text.actions.newOperation} type="button" onClick={goNew} />
            </Flex>
          ) : null
        }
      >
        <PageHeader title={shared.pageTitle} description={text.pageSubtitle} count={rowsQuery.isLoading ? undefined : allRows.length} />
      </HeaderGrid>

      <ListToolbar
        search={search}
        onSearch={setSearch}
        searchPlaceholder={languageGB.defaltStrings.searchList}
        onOpenFilter={openFilter}
        filtersApplied={countPanelFilters(panel)}
        actions={
          <SegmentedControl<OperationQuickFilter>
            ariaLabel={text.quick.ariaLabel}
            options={[
              { key: 'all', label: text.quick.all },
              { key: 'incomplete', label: text.quick.incomplete },
              { key: 'unused', label: text.quick.unused },
            ]}
            value={quick}
            onChange={setQuick}
          />
        }
      />

      {/* Um grupo: a frase com os nomes e a ação. Vários grupos: um aviso só, uma linha por grupo (C-16 com
          `items`), para a lista não começar com avisos empilhados. */}
      {similarGroups.length === 1 && (
        <BlockNotice
          reason={text.similar.reason
            .replace('{count}', String(similarGroups[0].operations.length))
            .replace('{names}', joinNames(similarGroups[0].operations.map((op) => op.name)))}
          nextStep={text.similar.nextStep}
          action={
            canEdit
              ? { label: text.similar.action, onClick: () => setCopiesGroup(similarGroups[0].operations.map((op) => op.row)) }
              : undefined
          }
          mt={0}
        />
      )}
      {similarGroups.length > 1 && (
        <BlockNotice
          reason={text.similar.groupsReason.replace('{count}', String(similarGroups.length))}
          items={similarGroups.map((similar) => ({
            key: similar.key,
            text: joinNames(similar.operations.map((op) => op.name)),
            action: canEdit
              ? { label: text.similar.action, onClick: () => setCopiesGroup(similar.operations.map((op) => op.row)) }
              : undefined,
          }))}
          nextStep={text.similar.nextStep}
          mt={0}
        />
      )}

      <Box mt={similarGroups.length ? 4 : 0}>
        {rowsQuery.isError ? (
          <QueryErrorState
            error={rowsQuery.error}
            onRetry={() => rowsQuery.refetch()}
            isRetrying={rowsQuery.isFetching}
            retryLabel={text.actions.retry}
          />
        ) : rowsQuery.isLoading ? (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        ) : isEmpty && !filtered ? (
          <GuidedEmptyState
            title={text.empty.title}
            description={text.empty.description}
            action={{ label: text.actions.useTemplates, onClick: openPackage }}
            secondaryAction={{ label: text.actions.newOperation, onClick: goNew }}
            disabledReason={canCreate ? undefined : text.empty.readOnlyHint}
          />
        ) : isEmpty ? (
          <Stack gap={1} py={10} align="center" textAlign="center">
            <Text fontWeight="medium">{text.empty.filteredTitle}</Text>
            <Text fontSize="sm" color="fg.muted">
              {text.empty.filteredDescription}
            </Text>
          </Stack>
        ) : (
          <SimpleTable
            ariaLabel={shared.pageTitle}
            columns={[
              // 22/12/2026 (refino R1): em 1280px as 7 colunas não cabem; o nome fica fixo ao rolar na horizontal.
              // 22/12/2026 (R3): tabela compacta e larguras menores (nome em até 2 linhas, CFOP com a descrição em 1
              // linha) — cabe em 1280px com o menu secundário aberto; o nome segue fixo se ainda rolar.
              { key: 'operation', header: text.table.operation, minWidth: '144px', sticky: true },
              { key: 'direction', header: text.table.direction },
              { key: 'cfop', header: text.table.cfop, minWidth: '88px' },
              {
                key: 'usage',
                // Largura mínima para o rótulo "Uso em 90 dias" ficar em 2 linhas (sem ela, 4 linhas de uma palavra).
                minWidth: '80px',
                header: (
                  <Flex as="span" align="center" gap={1}>
                    {text.table.usage}
                    <HintIcon label={text.table.usageHint} />
                  </Flex>
                ),
              },
              { key: 'status', header: text.table.status },
              { key: 'completeness', header: text.table.completeness },
              { key: 'updated', header: text.table.updated, minWidth: '90px' },
            ]}
            density="compact"
            rows={tableRows}
            onRowClick={(uuid) => navigate(`${OPERATIONS_ROUTE}/${uuid}`)}
          />
        )}
      </Box>

      <FilterSide isOpen={filterOpen} onClose={() => setFilterOpen(false)} languageGB={languageGB} filtersApplied={countPanelFilters(panel)}>
        <Form
          noPadding
          formFilter
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            setPanel(draftPanel);
            setFilterOpen(false);
          }}
        >
          <Form.BodyFilter>
            <Text fontWeight="bold" color="brandColorText">
              {text.filter.title}
            </Text>
            <Select
              name="direction_filter"
              label={text.filter.direction}
              options={directionOptions}
              value={directionOptions.find((o) => o.value === (draftPanel.direction ?? '')) ?? directionOptions[0]}
              onChange={(o: Option<OperationDirection | ''> | null) => setDraftPanel((d) => ({ ...d, direction: o?.value || null }))}
              noClearable
            />
            <Select
              name="group_filter"
              label={text.filter.group}
              options={groupOptions}
              value={groupOptions.find((o) => o.value === (draftPanel.group ?? '')) ?? groupOptions[0]}
              onChange={(o: Option<IntentGroup | ''> | null) => setDraftPanel((d) => ({ ...d, group: o?.value || null }))}
              noClearable
            />
            <Select
              name="status_filter"
              label={text.filter.status}
              options={statusOptions}
              value={statusOptions.find((o) => o.value === (draftPanel.status ?? '')) ?? statusOptions[0]}
              onChange={(o: Option<'active' | 'inactive' | ''> | null) => setDraftPanel((d) => ({ ...d, status: o?.value || null }))}
              noClearable
            />
          </Form.BodyFilter>
          <Form.FooterFilter>
            <Button
              title={languageGB.defaltStrings.clearAllFilters}
              variant="ghost"
              p="0"
              color="semanticNeutral.900"
              height="4"
              marginTop="4"
              type="button"
              onClick={() => {
                setDraftPanel(EMPTY_PANEL_FILTER);
                setPanel(EMPTY_PANEL_FILTER);
              }}
            />
            <Button title={languageGB.defaltStrings.cancel} variant="secondary" type="button" onClick={() => setFilterOpen(false)} />
            <Button title={languageGB.defaltStrings.applyFilters} type="submit" />
          </Form.FooterFilter>
        </Form>
      </FilterSide>

      <OperationPackageDialog isOpen={packageOpen} onClose={() => setPackageOpen(false)} onApplied={refresh} />
      <OperationCopiesDialog group={copiesGroup} onClose={() => setCopiesGroup(null)} onDone={refresh} />
    </ContainerGrid>
  );
}
