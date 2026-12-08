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
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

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

import { CodeLink } from '../../Solicitacao/prototype/PurchaseOrderProcessBar';

import {
  countPurchaseOrderViews,
  fetchPurchaseOrders,
  filterPurchaseOrders,
  PURCHASE_ORDER_NEW_PATH,
  purchaseOrderEntityPath,
  purchaseOrderEntityQueryKey,
  type PurchaseOrderEntityView,
  type PurchaseOrderOrigin,
  purchaseOrderOriginOf,
  purchaseOrderStatusColor,
} from './purchaseOrderEntity';
import { STANDALONE_ORDER_STATUS } from './standaloneOrder';

/** Avulsa aguardando a alçada ou recusada (02/12/2026): ainda não espera entrega. */
const AWAITING_OR_REJECTED: number[] = [STANDALONE_ORDER_STATUS.awaitingApproval, STANDALONE_ORDER_STATUS.rejected];

export default function PurchaseOrderEntityList() {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.purchaseOrder;
  const [view, setView] = useState<PurchaseOrderEntityView>('abertas');
  const [origin, setOrigin] = useState<PurchaseOrderOrigin>('todas');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const { data = [], isLoading } = useQuery({
    queryKey: purchaseOrderEntityQueryKey.list,
    queryFn: fetchPurchaseOrders,
  });

  const counts = countPurchaseOrderViews(data);
  const visible = useMemo(() => filterPurchaseOrders(data, { view, origin, search }), [data, view, origin, search]);

  const columns: SimpleTableColumn[] = [
    { key: 'status', header: text.status },
    { key: 'code', header: text.code },
    { key: 'provider', header: text.provider },
    // 01/12/2026 (Onda 2): a Operação no lugar da categoria.
    { key: 'operation', header: text.operation },
    // Onda 4 (01/12/2026): a origem é a Cotação (ou "Avulsa"), não mais a Solicitação. 02/12/2026: "Origem"
    // (o código da Cotação é o mesmo da Ordem); o filho por fornecedor mostra o pai.
    { key: 'origin', header: text.originTab },
    { key: 'farm', header: text.farm },
    { key: 'forecast', header: text.forecast },
    // Onda 5 (02/12/2026): quantas linhas ainda têm saldo (o relatório de Ordens com saldo é backend).
    { key: 'balance', header: text.balanceColumn },
    { key: 'total', header: text.total, align: 'right' },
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
        {kind === 'avulsa' ? text.standalone : text.origins.cotacao}
      </Text>
    );
  };

  const rows: SimpleTableRow[] = visible.map((order) => ({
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
          {text.withBalance.replace('{count}', String(order.pending_lines))}
        </Text>
      ) : (
        <Text as="span" color="fg.muted">
          {text.noBalance}
        </Text>
      ),
      total: <Text fontWeight="semibold">{formatCurrencyBRL(order.total)}</Text>,
    },
  }));

  return (
    <ContainerGrid>
      <Flex mb={2} justify="space-between" align="flex-start" gap={4} wrap="wrap">
        <PageHeader title={text.listTitle} description={text.listSubtitle} count={visible.length} />
        {/* 26/11: Ordem avulsa, que começa sozinha (sem Solicitação). */}
        <Button title={text.newButton} type="button" onClick={() => navigate(PURCHASE_ORDER_NEW_PATH)} />
      </Flex>
      <ListToolbar
        search={search}
        onSearch={setSearch}
        searchPlaceholder={text.searchPlaceholder}
        quickFilters={
          <>
            <ViewSelect
              options={(['abertas', 'aprovacao', 'recebidas', 'todas'] as PurchaseOrderEntityView[]).map((key) => ({
                key,
                label: text.views[key],
                count: counts[key],
              }))}
              value={view}
              onChange={setView}
              ariaLabel={text.viewsAriaLabel}
            />
            <ViewSelect
              options={(['todas', 'cotacao', 'avulsa'] as PurchaseOrderOrigin[]).map((key) => ({
                key,
                label: text.origins[key],
              }))}
              value={origin}
              onChange={setOrigin}
              ariaLabel={text.originAriaLabel}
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
          <SimpleTable
            columns={columns}
            rows={rows}
            ariaLabel={text.listTitle}
            onRowClick={(uuid) => navigate(purchaseOrderEntityPath(uuid))}
          />
        ) : (
          <Text color="fg.muted" py={6} textAlign="center">
            {text.empty}
          </Text>
        )}
      </Box>
    </ContainerGrid>
  );
}
