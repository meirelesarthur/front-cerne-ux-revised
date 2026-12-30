// src/pages/Administrativo/OrdensCompra/prototype/PurchaseOrderEntityList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (26/11/2026) — lista das ORDENS DE COMPRA (entidade própria, uma
// por fornecedor). Visões Abertas / Em aprovação (02/12/2026: a avulsa acima da
// aprovação automática) / Recebidas / Todas, origem (da Cotação ou avulsa; Onda
// 4, 01/12/2026) e busca. O código abre o detalhe. Rota
// `/administrativo/ordens-de-compra/ordens` (menu `adm-sup-oc`).
// Decisão do dono (02/12/2026): FILTRO POR ETAPA do objeto único — só os pedidos
// na etapa Ordem, com o código deles (o mesmo da Solicitação e da Cotação; o
// filho por fornecedor é "0022-2"). A coluna "Origem" diz de onde veio: "Da
// cotação", "Divisão de 0022" (link para o pai) ou "Avulsa". ~~Coluna "Cotação"
// com o código COT-xxxx~~.
// 29/12/2026 (front oficial): filtro lateral (`FilterSidePurchaseOrders`), dez
// ordens por página e "Total" = o total a pagar (~~só os itens~~: com frete,
// despesas e IBS/CBS, sem o saldo cancelado).
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { ContainerGrid } from '@/components/ContainerGrid';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { ViewSelect } from '@/components/ui/ViewSelect';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';

import { fillTemplate } from '@/pages/CadastrosBase/OperacoesFiscais/productFilterText';

import { CodeLink } from '../../Solicitacao/prototype/PurchaseOrderProcessBar';

import { FilterSidePurchaseOrders } from './FilterSidePurchaseOrders';
import {
  countPurchaseOrderFilters,
  countPurchaseOrderViews,
  fetchPurchaseOrders,
  filterPurchaseOrders,
  paginateOrders,
  PURCHASE_ORDER_NEW_PATH,
  purchaseOrderEntityPath,
  purchaseOrderEntityQueryKey,
  type PurchaseOrderEntityView,
  type PurchaseOrderListFilter,
  type PurchaseOrderOrigin,
  purchaseOrderOriginOf,
  purchaseOrderStatusColor,
} from './purchaseOrderEntity';
import { STANDALONE_ORDER_STATUS } from './standaloneOrder';

/** Avulsa aguardando a alçada ou recusada (02/12/2026): ainda não espera entrega. */
const AWAITING_OR_REJECTED: number[] = [STANDALONE_ORDER_STATUS.awaitingApproval, STANDALONE_ORDER_STATUS.rejected];

export default function PurchaseOrderEntityList() {
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const text = proto.purchaseOrder;
  const flow = proto.orderFlow;
  const list = flow.orderList;
  // 29/12/2026: os links antigos chegam com `?visao=` e `?search=` (`LegacyRedirects`).
  const [searchParams] = useSearchParams();
  const [view, setView] = useState<PurchaseOrderEntityView>(
    () => (['abertas', 'aprovacao', 'recebidas', 'todas'] as const).find((key) => key === searchParams.get('visao')) ?? 'abertas'
  );
  const [origin, setOrigin] = useState<PurchaseOrderOrigin>('todas');
  const [search, setSearch] = useState(() => searchParams.get('search') ?? '');
  const [filter, setFilter] = useState<PurchaseOrderListFilter>({});
  const [isFilterOpen, setFilterOpen] = useState(false);
  const [page, setPage] = useState(1);
  const navigate = useNavigate();

  const { data = [], isLoading } = useQuery({
    queryKey: purchaseOrderEntityQueryKey.list,
    queryFn: fetchPurchaseOrders,
  });

  // A contagem de cada visão já considera a origem, a busca e o filtro.
  const matching = useMemo(
    () => filterPurchaseOrders(data, { view: 'todas', origin, search, filter }),
    [data, origin, search, filter]
  );
  const counts = countPurchaseOrderViews(matching);
  const visible = useMemo(() => filterPurchaseOrders(matching, { view, origin: 'todas', search: '' }), [matching, view]);
  const current = paginateOrders(visible, page);
  const filtersApplied = countPurchaseOrderFilters(filter);
  const viewLabels: Record<PurchaseOrderEntityView, string> = {
    abertas: list.views.abertas,
    aprovacao: list.views.em_aprovacao,
    recebidas: list.views.recebidas,
    todas: list.views.todas,
  };

  /** Mudou o recorte: volta à primeira página. */
  const fromFirstPage =
    <T,>(change: (value: T) => void) =>
    (value: T) => {
      change(value);
      setPage(1);
    };

  const columns: SimpleTableColumn[] = [
    { key: 'status', header: list.columns.situation },
    { key: 'code', header: list.columns.code },
    { key: 'provider', header: list.columns.supplier },
    // 01/12/2026 (Onda 2): a Operação no lugar da categoria.
    { key: 'operation', header: list.columns.operation },
    // Onda 4 (01/12/2026): a origem é a Cotação (ou "Avulsa"), não mais a Solicitação. 02/12/2026: "Origem"
    // (o código da Cotação é o mesmo da Ordem); o filho por fornecedor mostra o pai.
    { key: 'origin', header: list.columns.origin },
    { key: 'farm', header: list.columns.farm },
    { key: 'forecast', header: list.columns.forecast },
    // Onda 5 (02/12/2026): quantas linhas ainda têm saldo (o relatório de Ordens com saldo é backend).
    { key: 'balance', header: list.columns.balance },
    { key: 'total', header: list.columns.total, align: 'right' },
  ];

  const originCell = (order: (typeof visible)[number]) => {
    const kind = purchaseOrderOriginOf(order);
    if (kind === 'divisao' && order.parent) {
      const [before, after = ''] = text.originSplitShort.split('{code}');
      return (
        <Text as="span" whiteSpace="nowrap">
          {before}
          <CodeLink to={purchaseOrderEntityPath(order.parent.uuid)}>{order.parent.code}</CodeLink>
          {after}
        </Text>
      );
    }
    return (
      <Text as="span" color={kind === 'avulsa' ? 'fg.muted' : undefined} whiteSpace="nowrap">
        {kind === 'avulsa' ? text.standalone : list.origins.cotacao}
      </Text>
    );
  };

  const rows: SimpleTableRow[] = current.rows.map((order) => ({
    key: order.uuid,
    cells: {
      status: <StatusTag size="sm" label={order.status_label} color={purchaseOrderStatusColor(order.status)} />,
      code: (
        <Box whiteSpace="nowrap">
          <CodeLink to={purchaseOrderEntityPath(order.uuid)}>{order.code}</CodeLink>
        </Box>
      ),
      provider: order.provider.name,
      operation: order.operation?.name ?? '—',
      origin: originCell(order),
      farm: order.farm.description,
      forecast: order.delivery_forecast ? formatDate(order.delivery_forecast) : text.forecastPending,
      // 02/12/2026: em aprovação ou recusada, a Ordem ainda não espera entrega (sem saldo para mostrar).
      // Limpeza de 02/12 (menos etiquetas): "Com saldo (n)" é texto, não etiqueta — não é situação.
      balance: AWAITING_OR_REJECTED.includes(order.status) ? (
        <Text as="span" color="fg.muted">
          —
        </Text>
      ) : order.pending_lines ? (
        <Text as="span" fontWeight="medium" color="orange.600">
          {fillTemplate(list.withBalance, { n: String(order.pending_lines) })}
        </Text>
      ) : (
        <Text as="span" color="fg.muted">
          {list.noBalance}
        </Text>
      ),
      total: <Text fontWeight="semibold">{formatCurrencyBRL(order.order_total ?? order.total)}</Text>,
    },
  }));

  return (
    <ContainerGrid>
      <Flex mb={2} justify="space-between" align="flex-start" gap={4} wrap="wrap">
        <PageHeader title={list.title} description={list.subtitle} count={visible.length} />
        {/* 26/11: Ordem avulsa, que começa sozinha (sem Solicitação). */}
        <Button title={list.newOrder} type="button" onClick={() => navigate(PURCHASE_ORDER_NEW_PATH)} />
      </Flex>
      <ListToolbar
        search={search}
        onSearch={fromFirstPage(setSearch)}
        searchPlaceholder={text.searchPlaceholder}
        onOpenFilter={() => setFilterOpen(true)}
        filtersApplied={filtersApplied}
        quickFilters={
          <>
            <ViewSelect
              options={(['abertas', 'aprovacao', 'recebidas', 'todas'] as PurchaseOrderEntityView[]).map((key) => ({
                key,
                label: viewLabels[key],
                count: counts[key],
              }))}
              value={view}
              onChange={fromFirstPage(setView)}
              ariaLabel={list.viewsAriaLabel}
            />
            <ViewSelect
              options={(['todas', 'cotacao', 'avulsa'] as PurchaseOrderOrigin[]).map((key) => ({
                key,
                label: list.origins[key],
              }))}
              value={origin}
              onChange={fromFirstPage(setOrigin)}
              ariaLabel={list.originAriaLabel}
            />
          </>
        }
      />
      <Box mt={3}>
        {isLoading ? (
          <Flex justify="center" py={10}>
            <Spinner />
          </Flex>
        ) : rows.length ? (
          <>
            <SimpleTable
              columns={columns}
              rows={rows}
              ariaLabel={list.title}
              onRowClick={(uuid) => navigate(purchaseOrderEntityPath(uuid))}
            />
            {current.pages > 1 && (
              <Flex mt={4} gap={3} justify="flex-end" align="center">
                <Text fontSize="sm" color="fg.muted" aria-live="polite">
                  {fillTemplate(flow.common.pageOf, { page: String(current.page), total: String(current.pages) })}
                </Text>
                <Button
                  title={flow.common.previousPage}
                  action="previous"
                  variant="outline"
                  size="sm"
                  type="button"
                  disabled={current.page === 1}
                  onClick={() => setPage(current.page - 1)}
                />
                <Button
                  title={flow.common.nextPage}
                  action="next"
                  variant="outline"
                  size="sm"
                  type="button"
                  disabled={current.page === current.pages}
                  onClick={() => setPage(current.page + 1)}
                />
              </Flex>
            )}
          </>
        ) : (
          <Text color="fg.muted" py={6} textAlign="center">
            {filtersApplied || search.trim() || origin !== 'todas' ? list.emptyFiltered : list.empty}
          </Text>
        )}
      </Box>
      <FilterSidePurchaseOrders
        isOpen={isFilterOpen}
        onClose={() => setFilterOpen(false)}
        orders={data}
        filter={filter}
        onApply={fromFirstPage(setFilter)}
      />
    </ContainerGrid>
  );
}
