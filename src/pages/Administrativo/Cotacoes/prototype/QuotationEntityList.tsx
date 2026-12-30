// src/pages/Administrativo/Cotacoes/prototype/QuotationEntityList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 4) — lista das
// COTAÇÕES. Decisão do dono (02/12/2026): é um FILTRO POR ETAPA do objeto único
// de compra — só os pedidos na etapa Cotação, com o código deles (o mesmo da
// Solicitação); ao finalizar, o pedido anda para a Ordem e sai daqui. Visões Em
// andamento / Canceladas / Todas (~~Finalizadas~~), origem (da Solicitação ou
// direta) e busca. Botão "Nova cotação" (sem Solicitação, fluxo 2 da reunião).
// Rota `/administrativo/ordens-de-compra/cotacoes` (menu `adm-sup-cota`). Mesmo
// desenho da lista das Ordens.
// 29/12/2026 (front oficial): visão "Para eu aprovar"; coluna Comprador no lugar
// de ~~Convidados~~ ("Respondidas" já diz "X de Y"); "cobre X de Y itens" na menor
// proposta; aviso de item pendente e de proposta em aprovação na Situação; filtro
// lateral e ações na linha. O pedido que já é Ordem aparece enquanto tiver item
// pendente.
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Actions } from '@/components/Action';
import { Button } from '@/components/Button';
import { ContainerGrid } from '@/components/ContainerGrid';
import { Icon } from '@/components/ui/Icon';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { ViewSelect } from '@/components/ui/ViewSelect';

import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';

import { PrototypeJustifyDialog } from '../../Solicitacao/prototype/PrototypeOrderActions';
import { CodeLink } from '../../Solicitacao/prototype/PurchaseOrderProcessBar';

import { ClosePendingItemsDialog } from './ClosePendingItemsDialog';
import { FilterSideQuotations } from './FilterSideQuotations';
import {
  cancelQuotation,
  fetchQuotation,
  fetchQuotations,
  QUOTATION_NEW_PATH,
  quotationEntityPath,
  quotationEntityQueryKey,
  type QuotationEntitySummary,
} from './quotationEntity';
import {
  countQuotationFilters,
  countQuotationViews,
  filterQuotations,
  QUOTATION_LIST_VIEWS,
  type QuotationListFilters,
  type QuotationListOrigin,
  type QuotationListView,
  type QuotationRowAction,
  quotationRowActions,
  quotationStatusColor,
} from './quotationEntityRules';

/** Avisos do pedido que já é Ordem: itens sem fornecedor e propostas deles em aprovação. */
function PendingNotices({ quotation }: { quotation: QuotationEntitySummary }) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.quotationFlow.list;
  if (quotation.status !== 'finalizada') return null;
  const pending = quotation.uncovered_items_count ?? 0;
  const awaiting = quotation.open_approval_rounds_count ?? 0;
  return (
    <>
      {pending > 0 && (
        <Text fontSize="sm" color="fg.muted" whiteSpace="nowrap" title={text.pendingTitle}>
          {pending === 1 ? text.pendingOne : text.pendingMany.replace('{count}', String(pending))}
        </Text>
      )}
      {awaiting > 0 && (
        <Text fontSize="sm" color="fg.muted" whiteSpace="nowrap" title={text.awaitingTitle}>
          {awaiting === 1 ? text.awaitingOne : text.awaitingMany.replace('{count}', String(awaiting))}
        </Text>
      )}
    </>
  );
}

/** "Encerrar pendentes" pela linha: o diálogo precisa dos itens, que só o detalhe traz. */
function ClosePendingFromList({ uuid, onClose }: { uuid: string; onClose: () => void }) {
  const { data } = useQuery({
    queryKey: quotationEntityQueryKey.detail(uuid),
    queryFn: () => fetchQuotation(uuid),
  });
  return data ? <ClosePendingItemsDialog isOpen onClose={onClose} quotation={data} /> : null;
}

export default function QuotationEntityList() {
  const { languageGB } = useLanguage();
  const { user } = useAuth();
  const prototype = languageGB.requestPurchases.requestPurchase.form.prototype;
  const text = prototype.quotationEntity;
  const flow = prototype.quotationFlow;
  const [view, setView] = useState<QuotationListView>('andamento');
  const [origin, setOrigin] = useState<QuotationListOrigin>('todas');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<QuotationListFilters>({});
  const [filterOpen, setFilterOpen] = useState(false);
  const [closing, setClosing] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data = [], isLoading } = useQuery({
    queryKey: quotationEntityQueryKey.list,
    queryFn: fetchQuotations,
  });

  const userUuid = user?.uuid;
  const counts = countQuotationViews(data, userUuid);
  const visible = useMemo(
    () => filterQuotations(data, { view, origin, search, userUuid, filters }),
    [data, view, origin, search, userUuid, filters]
  );

  const columns: SimpleTableColumn[] = [
    { key: 'status', header: text.columns.status },
    { key: 'code', header: text.columns.code },
    { key: 'description', header: text.columns.description },
    { key: 'origin', header: text.columns.origin },
    { key: 'operation', header: text.columns.operation },
    { key: 'answered', header: text.columns.answered, align: 'right' },
    { key: 'lowest', header: text.columns.lowest, align: 'right' },
    { key: 'deadline', header: text.columns.deadline },
    { key: 'buyer', header: text.columns.buyer },
    { key: 'actions', header: '', align: 'right', stickyEnd: true },
  ];

  const actionItems: Record<
    QuotationRowAction,
    { label: string; icon: 'view' | 'finish' | 'refresh' | 'cancel-balance' | 'cancel'; run: (uuid: string) => void }
  > = {
    view: {
      label: languageGB.requestPurchases.requestPurchase.list.table.actions.view,
      icon: 'view',
      run: (uuid) => navigate(quotationEntityPath(uuid)),
    },
    finish: {
      label: text.finishButton,
      icon: 'finish',
      run: (uuid) => navigate(`${quotationEntityPath(uuid)}?aba=mapa`),
    },
    requote: {
      label: flow.pendingItems.requote,
      icon: 'refresh',
      run: (uuid) => navigate(`${quotationEntityPath(uuid)}?acao=nova-rodada`),
    },
    closePending: { label: flow.pendingItems.close, icon: 'cancel-balance', run: setClosing },
    cancel: { label: text.cancelButton, icon: 'cancel', run: setCancelling },
  };

  const rows: SimpleTableRow[] = visible.map((quotation) => ({
    key: quotation.uuid,
    cells: {
      status: (
        <Flex direction="column" align="flex-start" gap={1}>
          <StatusTag size="sm" label={text.statuses[quotation.status]} color={quotationStatusColor(quotation.status)} />
          <PendingNotices quotation={quotation} />
        </Flex>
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
          {typeof quotation.lowest.covered === 'number' &&
            quotation.lowest.covered < (quotation.lowest.total ?? 0) && (
              <Text fontSize="sm" color="fg.muted" whiteSpace="nowrap">
                {flow.list.coversItems
                  .replace('{covered}', String(quotation.lowest.covered))
                  .replace('{total}', String(quotation.lowest.total))}
              </Text>
            )}
        </Box>
      ) : (
        <Text as="span" color="fg.muted">
          —
        </Text>
      ),
      deadline: quotation.deadline ? formatDate(quotation.deadline) : text.noDeadline,
      buyer: quotation.buyer?.name ?? '—',
      actions: (
        <Actions size="sm">
          {quotationRowActions(quotation).map((action) => (
            <Actions.Item
              key={action}
              icon={<Icon name={actionItems[action].icon} />}
              onClick={() => actionItems[action].run(quotation.uuid)}
              tone={action === 'cancel' ? 'danger' : undefined}
            >
              {actionItems[action].label}
            </Actions.Item>
          ))}
        </Actions>
      ),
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
        onOpenFilter={() => setFilterOpen(true)}
        filtersApplied={countQuotationFilters(filters)}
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
      <FilterSideQuotations
        isOpen={filterOpen}
        onClose={() => setFilterOpen(false)}
        quotations={data}
        filters={filters}
        onApply={setFilters}
      />
      {closing && <ClosePendingFromList uuid={closing} onClose={() => setClosing(null)} />}
      <PrototypeJustifyDialog
        isOpen={!!cancelling}
        onClose={() => setCancelling(null)}
        title={text.cancelTitle}
        description={text.cancelDescription}
        onConfirm={async (justify) => {
          if (!cancelling) return;
          await cancelQuotation(cancelling, justify);
          await queryClient.invalidateQueries({ queryKey: quotationEntityQueryKey.list });
        }}
      />
    </ContainerGrid>
  );
}
