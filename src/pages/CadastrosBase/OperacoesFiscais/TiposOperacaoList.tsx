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
// Onda F1 da fila fiscal (02/12/2026, com `FISCAL_PROTOTYPE`): o glossário "O que significa?" (ESP-07, aceite 4).
// ~~"Exportar" (CSV para o contador)~~ saiu: decisão do dono, 04/12/2026 (presunção 22, PF1-1).
// Decisão do dono de 04/12/2026 (com `FISCAL_PROTOTYPE`; substitui a "lista fixa" de 02/12): coluna "Origem" com a
// etiqueta "Padrão Cerne", "Personalizado" ou "Próprio" (e "Modelo atualizado" quando o Padrão Cerne publicou versão
// nova de um modelo personalizado), filtro rápido pela origem, aviso dos modelos atualizados (C-16, uma linha por
// tipo, "Ver o que mudou" abre a ficha) e "Novo tipo" (em branco ou a partir de um modelo; `natop_create`).
// Ajustes fiscais de 18–21/12/2026 (como o front oficial): saíram as colunas Direção, Produto ou serviço, Gera
// (efeitos) e Tipos de produto aceitos; ficam Nome, Origem, Uso da compra e Características. As características
// marcadas aparecem como etiquetas neutras compactas, na ordem do ERP (as três primeiras e "+N"; todas na dica).
// "Operações" e "Última alteração" continuam (refinos do dono de 02/12 e 07/12/2026).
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
import { LastChange } from '@/components/ui/LastChange';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';

import { TableProvider } from '@/contexts/TableContext';

import { useCustomGridQuery } from '@/hooks/useCustomGridQuery';
import { useLanguage } from '@/hooks/useLanguage';
import { useListSearch } from '@/hooks/useListSearch';
import { userPaginatedQuery } from '@/hooks/usePaginatedQueryStorage';
import { usePermissions } from '@/hooks/usePermissions';

import { checkLoadingStatus } from '@/utils/checkLoadingStatus';
import { activeCharacteristics, type OperationTypeOrigin, standardUpdateDate } from '@/utils/operationTypeModels';
import { styleColumTable } from '@/utils/style-colum-table';

import { HeaderTable } from './HeaderTable';
import { purchaseUseText } from './OperationTypeFacts';
import {
  listOperationTypes,
  listOperationTypesFiltered,
  OPERATION_TYPES_ROUTE,
  type OperationTypeFilter,
  operationTypeQueryKey,
  type OperationTypeItem,
} from './operationService';
import { ymdToBr } from './prototype/OperationDetailView';
import { OperationTypeCreateDialog } from './prototype/OperationTypeCreateDialog';

type OriginFilter = OperationTypeOrigin | 'all';

const ORIGIN_VARIANT: Record<OperationTypeOrigin, 'neutral' | 'purple' | 'info'> = {
  standard: 'neutral',
  customized: 'purple',
  own: 'info',
};

/** Características visíveis na linha; as demais viram "+N" (a dica lista todas). */
const CHARACTERISTICS_SHOWN = 3;

/** Os tipos com modelo atualizado cabem numa página do aviso. */
const UPDATES_PAGE_SIZE = 100;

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
            {/* R3 (22/12/2026): o nome quebra em até 2 linhas em vez de cortar ("Bonificação de sementes"). */}
            <Text fontWeight="medium" lineClamp="2" whiteSpace="normal">
              {row.original.name}
            </Text>
            {row.original.description && (
              <Text fontSize="sm" color="fg.muted" lineClamp="1">
                {row.original.description}
              </Text>
            )}
          </Box>
        ),
        // 22/12/2026 (refino R1): larguras revistas (somavam ~990px): cabem em 1440px.
        // 22/12/2026 (R3): `Table` compacto (12px nas laterais, cabeçalho em até 2 linhas) e larguras menores — cabe em
        // 1280px com o menu secundário aberto; o Nome fica preso à esquerda (`fixed-start`) se ainda rolar.
        meta: { style: { width: 158, maxWidth: 158 }, gridOrder: 'fixed-start' },
      }),
      ...(FISCAL_PROTOTYPE
        ? [
            columnHelper.display({
              id: 'origin',
              header: text.list.table.origin,
              cell: ({ row }) => {
                const origin = row.original.origin ?? 'standard';
                // 07/12/2026: o tipo Padrão Cerne segue a versão nova sozinho; a lista avisa quando foi.
                const updatedOn = standardUpdateDate(origin, row.original.template);
                return (
                  <Flex direction="column" align="flex-start" gap="4px">
                    <Flex align="center" gap="4px">
                      <Badge label={text.origin[origin]} variant={ORIGIN_VARIANT[origin]} />
                      <HintIcon label={text.originHint[origin]} />
                    </Flex>
                    {row.original.model_update_pending && <Badge label={text.modelUpdated} variant="warning" />}
                    {updatedOn && (
                      <Badge label={text.standardUpdated.replace('{date}', updatedOn.split('-').reverse().join('/'))} variant="info" />
                    )}
                  </Flex>
                );
              },
              meta: { style: { width: 134, maxWidth: 134 } },
            }),
          ]
        : []),
      columnHelper.accessor('purchase_use', {
        header: text.list.table.purchaseUse,
        cell: ({ row }) => <Text color={row.original.purchase_use ? undefined : 'fg.muted'}>{purchaseUseText(row.original, options) || '—'}</Text>,
        meta: { style: { width: 104, maxWidth: 104 } },
      }),
      columnHelper.display({
        id: 'characteristics',
        header: text.list.table.characteristics,
        cell: ({ row }) => {
          const labels = activeCharacteristics(row.original).map((key) => text.detail.characteristicLabels[key]);
          if (!labels.length) return <Text color="fg.muted">—</Text>;
          const shown = labels.slice(0, CHARACTERISTICS_SHOWN);
          const rest = labels.length - shown.length;
          return (
            <Flex align="center" gap="4px" wrap="wrap">
              {shown.map((label) => (
                <Badge key={label} label={label} variant="neutral" />
              ))}
              {rest > 0 && (
                <Flex align="center" gap="2px">
                  <Badge label={`+${rest}`} variant="neutral" />
                  <HintIcon label={labels.join(', ')} />
                </Flex>
              )}
            </Flex>
          );
        },
        meta: { style: { width: 130, maxWidth: 130 } },
      }),
      columnHelper.accessor('operations_count', {
        header: text.list.table.operations,
        cell: ({ row }) => <Text>{row.original.operations_count ?? 0}</Text>,
        meta: styleColumTable.sm,
      }),
      // 07/12/2026 (pedido do dono): data e quem alterou por último.
      columnHelper.display({
        id: 'updated_at',
        header: text.list.table.updated,
        cell: ({ row }) => <LastChange at={row.original.updated_at} by={row.original.updated_by} />,
        meta: { style: { width: 104, maxWidth: 104 } },
      }),
    ],
    [text, options]
  );

  const isLoading = checkLoadingStatus([typesList]);
  const items = typesList.data?.data?.items;
  const isEmpty = !isLoading && (items?.length ?? 0) === 0;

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
            density="compact"
          />
        </Box>
      </TableProvider>
    </ContainerGrid>
  );
}
