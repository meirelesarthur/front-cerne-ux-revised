// src/pages/Administrativo/Cotacoes/prototype/QuotationEntityList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 4) — lista das
// COTAÇÕES. Decisão do dono (02/12/2026): é um FILTRO POR ETAPA do objeto único
// de compra — só os pedidos na etapa Cotação, com o código deles (o mesmo da
// Solicitação); ao finalizar, o pedido anda para a Ordem e sai daqui. Visões Em
// andamento / Canceladas / Todas (~~Finalizadas~~), origem (da Solicitação ou
// direta) e busca. Colunas: situação, código (abre o detalhe), descrição,
// origem ("Da solicitação" ou "Direta", em texto), operação, convidados,
// respondidas, menor valor e prazo de resposta. Botão "Nova cotação" (sem
// Solicitação, fluxo 2 da reunião). Rota `/administrativo/ordens-de-compra/cotacoes`
// (menu `adm-sup-cota`). Mesmo desenho da lista das Ordens.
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

import { fetchQuotations, QUOTATION_NEW_PATH, quotationEntityPath, quotationEntityQueryKey } from './quotationEntity';
import {
  countQuotationViews,
  filterQuotations,
  QUOTATION_LIST_VIEWS,
  type QuotationListOrigin,
  type QuotationListView,
  quotationStatusColor,
} from './quotationEntityRules';

export default function QuotationEntityList() {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.quotationEntity;
  const [view, setView] = useState<QuotationListView>('andamento');
  const [origin, setOrigin] = useState<QuotationListOrigin>('todas');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const { data = [], isLoading } = useQuery({
    queryKey: quotationEntityQueryKey.list,
    queryFn: fetchQuotations,
  });

  const counts = countQuotationViews(data);
  const visible = useMemo(() => filterQuotations(data, { view, origin, search }), [data, view, origin, search]);

  const columns: SimpleTableColumn[] = [
    { key: 'status', header: text.columns.status },
    { key: 'code', header: text.columns.code },
    { key: 'description', header: text.columns.description },
    { key: 'origin', header: text.columns.origin },
    { key: 'operation', header: text.columns.operation },
    { key: 'invited', header: text.columns.invited, align: 'right' },
    { key: 'answered', header: text.columns.answered, align: 'right' },
    { key: 'lowest', header: text.columns.lowest, align: 'right' },
    { key: 'deadline', header: text.columns.deadline },
  ];

  const rows: SimpleTableRow[] = visible.map((quotation) => ({
    key: quotation.uuid,
    cells: {
      status: (
        <StatusTag size="sm" label={text.statuses[quotation.status]} color={quotationStatusColor(quotation.status)} />
      ),
      // o código não quebra de linha (o do pedido: o mesmo da Solicitação e, depois, da Ordem)
      code: (
        <Box whiteSpace="nowrap">
          <CodeLink to={quotationEntityPath(quotation.uuid)}>{quotation.code}</CodeLink>
        </Box>
      ),
      description: (
        <Box minW="200px">
          <Text lineClamp="1" title={quotation.description}>
            {quotation.description}
          </Text>
          <Text fontSize="sm" color="fg.muted" lineClamp="1">
            {quotation.farm.description}
          </Text>
        </Box>
      ),
      // 02/12/2026: o código é o mesmo da Solicitação — a origem é texto (o detalhe tem o link).
      origin: (
        <Text as="span" color={quotation.origin ? undefined : 'fg.muted'} whiteSpace="nowrap">
          {quotation.origin ? text.origins.solicitacao : text.direct}
        </Text>
      ),
      operation: (
        <Text minW="180px" lineClamp="2" title={quotation.operation?.name}>
          {quotation.operation?.name ?? '—'}
        </Text>
      ),
      invited: quotation.invited,
      answered: text.answeredOf
        .replace('{answered}', String(quotation.answered))
        .replace('{invited}', String(quotation.invited)),
      lowest: quotation.lowest ? (
        <Box>
          <Text fontWeight="semibold" fontVariantNumeric="tabular-nums">
            {formatCurrencyBRL(quotation.lowest.value)}
          </Text>
          <Text fontSize="sm" color="fg.muted" lineClamp="1">
            {quotation.lowest.provider}
          </Text>
        </Box>
      ) : (
        <Text as="span" color="fg.muted">
          —
        </Text>
      ),
      deadline: quotation.deadline ? formatDate(quotation.deadline) : text.noDeadline,
    },
  }));

  return (
    <ContainerGrid>
      <Flex mb={2} justify="space-between" align="flex-start" gap={4} wrap="wrap">
        <PageHeader title={text.listTitle} description={text.listSubtitle} count={visible.length} />
        {/* Fluxo 2 da reunião: Cotação direta, sem Solicitação. */}
        <Button title={text.newButton} type="button" onClick={() => navigate(QUOTATION_NEW_PATH)} />
      </Flex>
      <ListToolbar
        search={search}
        onSearch={setSearch}
        searchPlaceholder={text.searchPlaceholder}
        quickFilters={
          <>
            <ViewSelect
              options={QUOTATION_LIST_VIEWS.map((key) => ({
                key,
                label: text.views[key],
                count: counts[key],
              }))}
              value={view}
              onChange={setView}
              ariaLabel={text.viewsAriaLabel}
            />
            <ViewSelect
              options={(['todas', 'solicitacao', 'direta'] as QuotationListOrigin[]).map((key) => ({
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
            onRowClick={(uuid) => navigate(quotationEntityPath(uuid))}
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
