// src/pages/CadastrosBase/OperacoesFiscais/TiposOperacaoList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (01/12/2026, revisto em 02/12/2026; não portar) — lista de TIPOS DE OPERAÇÃO (Cadastros ›
// Fiscais). Rota: /cadastros-base/tipos-de-operacao. Só com `PURCHASE_ORDER_PROTOTYPE`; permissão
// `natop_view` (as da natureza de operação, até a frente fiscal definir as próprias).
//
// Decisão do dono de 02/12/2026 (ESP-03, T-26): LISTA FIXA da plataforma, só consulta — sem Novo, Editar
// nem Excluir. Clicar na linha abre a ficha só leitura. Colunas: Nome (e descrição), Direção, Produto ou
// serviço, Uso da compra, Gera (financeiro, estoque), Tipos de produto aceitos e Operações (quantas usam).
// Tudo em texto (sem etiquetas).
// Onda F1 da fila fiscal (02/12/2026, com `FISCAL_PROTOTYPE`): "Exportar" para o contador (T-26; ESP-03, aceite
// 5), arquivo CSV gerado no navegador com a lista inteira (`operationTypesExport.ts`), e o glossário "O que
// significa?" (ESP-07, aceite 4).
// Decisão do dono de 04/12/2026 (com `FISCAL_PROTOTYPE`; substitui a "lista fixa" de 02/12): coluna "Origem" com a
// etiqueta "Padrão Cerne", "Personalizado" ou "Próprio" (e "Modelo atualizado" quando o Padrão Cerne publicou versão
// nova de um modelo personalizado), filtro rápido pela origem, aviso dos modelos atualizados (C-16, uma linha por
// tipo, "Ver o que mudou" abre a ficha) e "Novo tipo" (em branco ou a partir de um modelo; `natop_create`).
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { FiFileText } from 'react-icons/fi';

import { Button } from '@/components/Button';
import { ContainerGrid } from '@/components/ContainerGrid';
import { HeaderGrid } from '@/components/HeaderGrid';
import { Table } from '@/components/Table';
import { Badge } from '@/components/ui/Badge';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { GlossaryLink } from '@/components/ui/GlossaryLink';
import { HintIcon } from '@/components/ui/HintIcon';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { toaster } from '@/components/ui/toaster';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';

import { TableProvider } from '@/contexts/TableContext';

import { useCustomGridQuery } from '@/hooks/useCustomGridQuery';
import { useLanguage } from '@/hooks/useLanguage';
import { useListSearch } from '@/hooks/useListSearch';
import { userPaginatedQuery } from '@/hooks/usePaginatedQueryStorage';
import { usePermissions } from '@/hooks/usePermissions';

import { checkLoadingStatus } from '@/utils/checkLoadingStatus';
import { downloadBlob } from '@/utils/downloadBlob';
import type { OperationTypeOrigin } from '@/utils/operationTypeModels';
import { styleColumTable } from '@/utils/style-colum-table';

import { HeaderTable } from './HeaderTable';
import { effectsText, productTypesText, purchaseUseText } from './OperationTypeFacts';
import {
  listOperationTypes,
  listOperationTypesFiltered,
  OPERATION_TYPES_ROUTE,
  type OperationTypeFilter,
  operationTypeQueryKey,
  type OperationTypeItem,
} from './operationService';
import { operationTypesCsv } from './operationTypesExport';
import { ymdToBr } from './prototype/OperationDetailView';
import { OperationTypeCreateDialog } from './prototype/OperationTypeCreateDialog';

type OriginFilter = OperationTypeOrigin | 'all';

const ORIGIN_VARIANT: Record<OperationTypeOrigin, 'neutral' | 'purple' | 'info'> = {
  standard: 'neutral',
  customized: 'purple',
  own: 'info',
};

/** Os tipos com modelo atualizado cabem numa página do aviso. */
const UPDATES_PAGE_SIZE = 100;

/** A lista fixa inteira cabe numa página (16 tipos). */
const EXPORT_PAGE_SIZE = 100;

export default function TiposOperacaoList() {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalOperations.operationType;
  const options = languageGB.fiscalOperations.options;

  // A lista fixa tem 16 tipos: 20 por página mostra todos de uma vez.
  const defaultQueryOptions = useMemo(
    () => ({ pageSize: 20, storageKey: 'CadastrosBaseTiposOperacaoFixos' + operationTypeQueryKey.list }),
    []
  );
  const { paginatedQuery, handlePaginatedQuery, handleFilterChange } =
    userPaginatedQuery<OperationTypeFilter>(defaultQueryOptions);
  const listSearch = useListSearch(paginatedQuery.filter, handleFilterChange);
  const filter = (paginatedQuery.filter ?? {}) as OperationTypeFilter;
  const searching = !!filter.search || (FISCAL_PROTOTYPE && !!filter.origin);
  const originValue: OriginFilter = filter.origin ?? 'all';
  const { can } = usePermissions();
  const [createOpen, setCreateOpen] = useState(false);

  const typesList = useCustomGridQuery<OperationTypeItem, OperationTypeFilter>({
    asyncFunction: FISCAL_PROTOTYPE ? listOperationTypesFiltered : listOperationTypes,
    queryKey: operationTypeQueryKey.list,
    paginatedQuery,
    setPaginatedQuery: handlePaginatedQuery,
    filterQuery: [],
    filter: paginatedQuery.filter ?? undefined,
  });

  // Aviso dos modelos atualizados (04/12/2026): os personalizados cujo modelo tem versão nova, fora da busca.
  const updatesQuery = useQuery({
    queryKey: [operationTypeQueryKey.list, 'updates'],
    queryFn: async () => (await listOperationTypesFiltered({ page: 1, per_page: UPDATES_PAGE_SIZE, updates: '1' })).data?.items ?? [],
    enabled: FISCAL_PROTOTYPE,
    refetchOnWindowFocus: false,
  });
  const updates = updatesQuery.data ?? [];

  const columnHelper = createColumnHelper<OperationTypeItem>();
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
      ...(FISCAL_PROTOTYPE
        ? [
            columnHelper.display({
              id: 'origin',
              header: text.list.table.origin,
              cell: ({ row }) => {
                const origin = row.original.origin ?? 'standard';
                return (
                  <Flex direction="column" align="flex-start" gap="4px">
                    <Flex align="center" gap="4px">
                      <Badge label={text.origin[origin]} variant={ORIGIN_VARIANT[origin]} />
                      <HintIcon label={text.originHint[origin]} />
                    </Flex>
                    {row.original.model_update_pending && <Badge label={text.modelUpdated} variant="warning" />}
                  </Flex>
                );
              },
              meta: { style: { width: 170, maxWidth: 170 } },
            }),
          ]
        : []),
      columnHelper.accessor('direction', {
        header: text.list.table.direction,
        cell: ({ row }) => <Text>{options.direction[row.original.direction]}</Text>,
        meta: styleColumTable.md,
      }),
      columnHelper.accessor('item_kind', {
        header: text.list.table.itemKind,
        cell: ({ row }) => <Text>{options.itemKind[row.original.item_kind]}</Text>,
      }),
      columnHelper.accessor('purchase_use', {
        header: text.list.table.purchaseUse,
        cell: ({ row }) => <Text color={row.original.purchase_use ? undefined : 'fg.muted'}>{purchaseUseText(row.original, options) || '—'}</Text>,
      }),
      columnHelper.display({
        id: 'effects',
        header: text.list.table.effects,
        cell: ({ row }) => <Text>{effectsText(row.original, options)}</Text>,
      }),
      columnHelper.display({
        id: 'product_types',
        header: text.list.table.productTypes,
        cell: ({ row }) => <Text lineClamp="2">{productTypesText(row.original, options)}</Text>,
        meta: { style: { width: 260, maxWidth: 260 } },
      }),
      columnHelper.accessor('operations_count', {
        header: text.list.table.operations,
        cell: ({ row }) => <Text>{row.original.operations_count ?? 0}</Text>,
        meta: styleColumTable.sm,
      }),
    ],
    [text, options]
  );

  const isLoading = checkLoadingStatus([typesList]);
  const items = typesList.data?.data?.items;
  const isEmpty = !isLoading && (items?.length ?? 0) === 0;

  // Exportar (F1): a lista inteira, sem a busca da tela (o contador recebe todos os tipos).
  const [exporting, setExporting] = useState(false);
  async function exportTypes() {
    const exportText = text.list.export;
    setExporting(true);
    try {
      const all = (await listOperationTypes({ page: 1, per_page: EXPORT_PAGE_SIZE })).data?.items ?? [];
      const csv = operationTypesCsv(all, {
        header: {
          name: exportText.header.name,
          description: exportText.header.description,
          direction: text.list.table.direction,
          itemKind: text.list.table.itemKind,
          purchaseUse: text.list.table.purchaseUse,
          effects: text.list.table.effects,
          productTypes: text.list.table.productTypes,
          links: exportText.header.links,
          operations: exportText.header.operations,
        },
        direction: (t) => options.direction[t.direction],
        itemKind: (t) => options.itemKind[t.item_kind],
        purchaseUse: (t) => purchaseUseText(t, options),
        effects: (t) => effectsText(t, options),
        productTypes: (t) => productTypesText(t, options),
        linkKind: (kind) => options.linkKind[kind],
        inactive: languageGB.fiscalOperations.operationType.detail.inactive,
      });
      downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${exportText.fileName}.csv`);
    } catch {
      toaster.error({ title: exportText.error });
    } finally {
      setExporting(false);
    }
  }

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
              <HeaderTable languageGB={languageGB} route={OPERATION_TYPES_ROUTE} readOnly />
              {FISCAL_PROTOTYPE && (
                <>
                  <GlossaryLink />
                  <Button
                    title={text.list.export.button}
                    tooltip={text.list.export.hint}
                    variant="secondary"
                    type="button"
                    onClick={exportTypes}
                    loading={exporting}
                    disabled={exporting || isLoading}
                  />
                  {can('natop_create') && <Button title={text.list.create} type="button" onClick={() => setCreateOpen(true)} />}
                </>
              )}
            </>
          }
        >
          <PageHeader title={text.list.pageTitle} description={text.list.pageSubtitle} />
        </HeaderGrid>

        {FISCAL_PROTOTYPE && updates.length > 0 && (
          <Stack gap={3} mb={4}>
            <BlockNotice
              mt={0}
              reason={
                updates.length === 1
                  ? text.list.updates.one
                  : text.list.updates.many.replace('{count}', String(updates.length))
              }
              items={updates.map((item) => ({
                key: item.uuid,
                text: text.list.updates.item
                  .replace('{name}', item.name)
                  .replace('{version}', String(item.template?.version ?? ''))
                  .replace('{date}', item.template ? ymdToBr(item.template.published_at) : ''),
                action: { label: text.list.updates.open, to: `${OPERATION_TYPES_ROUTE}/${item.uuid}` },
              }))}
            />
          </Stack>
        )}

        <ListToolbar
          search={listSearch.value}
          onSearch={listSearch.onChange}
          searchPlaceholder={languageGB.defaltStrings.searchList}
          actions={
            FISCAL_PROTOTYPE ? (
              <SegmentedControl<OriginFilter>
                ariaLabel={text.list.filterLabel}
                options={[
                  { key: 'all', label: text.list.filters.all },
                  { key: 'standard', label: text.list.filters.standard },
                  { key: 'customized', label: text.list.filters.customized },
                  { key: 'own', label: text.list.filters.own },
                ]}
                value={originValue}
                onChange={(key) => handleFilterChange({ ...filter, origin: key === 'all' ? undefined : key })}
              />
            ) : undefined
          }
        />

        {FISCAL_PROTOTYPE && <OperationTypeCreateDialog isOpen={createOpen} onClose={() => setCreateOpen(false)} />}

        <Box>
          <Table
            isLoading={isLoading}
            isError={typesList.isError}
            error={typesList.error}
            isEmpty={isEmpty}
            onRetry={() => typesList.refetch()}
            isRetrying={typesList.isFetching}
            emptyIcon={FiFileText}
            emptyTitle={searching ? text.list.emptyState.titleFiltered : text.list.emptyState.titleEmpty}
            emptyDescription={
              searching ? text.list.emptyState.descriptionFiltered : text.list.emptyState.descriptionEmpty
            }
            canCreate={false}
          />
        </Box>
      </TableProvider>
    </ContainerGrid>
  );
}
