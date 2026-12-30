// src/pages/Fiscal/EntregaFutura/prototype/FutureDeliveryPage.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F8, 03/12/2026; não portar enquanto a API não existir) — saldo de entrega futura (T-27,
// ESP-20). Rota /administrativo/entrega-futura, item de menu "Entrega futura" em Administrativo › Estoque (logo
// depois de "DFe Recebidas"), só com `FISCAL_PROTOTYPE`:
//   - por fornecedor (o que falta receber de cada produto) e por nota (C-17: comprado, recebido e saldo), com as
//     remessas vinculadas; filtros por situação, fornecedor, produto e safra;
//   - a remessa que não achou entrega futura com saldo aparece em destaque (C-16) com "Vincular" (abre a remessa
//     na nota de entrada, onde a pessoa escolhe a entrega futura);
//   - "Encerrar saldo" com motivo (ESP-20, regra 6; premissa PF8-9: `invoices_edit`). Quem só consulta lê tudo.
// 07/12/2026: lista no padrão (`PageHeader` + `ListToolbar`): busca por nota, fornecedor ou produto, o botão
// "Filtros" abre fornecedor, produto e safra (com a contagem dos aplicados) e a situação fica no seletor de visão da
// mesma linha; sem nenhuma entrega futura e sem filtro, estado vazio guiado (C-08) com a próxima ação.
// 29/12/2026 (front oficial): 10 notas por página (visão, filtro ou busca voltam à primeira), "Limpar filtros" e a
// remessa estornada riscada, com a data do estorno.
// A regra do saldo é a de `utils/futureDeliveryBalance.ts`, a mesma do simulador e da nota de entrada.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Spinner, Stack, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { ContainerGrid } from '@/components/ContainerGrid';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { FormSection } from '@/components/FormSection';
import { QueryErrorState } from '@/components/QueryErrorState';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { fitColumns } from '@/components/ui/fitColumns';
import { GuidedEmptyState } from '@/components/ui/GuidedEmptyState';
import { ItemBalance } from '@/components/ui/ItemBalance';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';
import { ViewSelect } from '@/components/ui/ViewSelect';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import {
  closeDeliveryProblem,
  closeDeliveryProblemText,
  deliveryItemBalance,
  FUTURE_DELIVERY_REASON_MAX,
  type FutureDeliveryStatus,
} from '@/utils/futureDeliveryBalance';

import type { Option } from '@/@types/option';

import { dateBr, fill, money, useNfeAuthor } from '@/pages/Fiscal/NfeEmitidas/prototype/nfeView';
import {
  closeFutureDelivery,
  FUTURE_DELIVERY_VIEWS,
  type FutureDeliveryDetail,
  type FutureDeliveryFilterView,
  futureDeliveryQueryKey,
  listFutureDeliveries,
} from '@/pages/Fiscal/prototype/futureDeliveryService';
import { RECEIVED_DOCUMENTS_ROUTE } from '@/pages/Fiscal/prototype/receivedDocumentsRules';
import { entryInvoicePath, receivedDocumentsQueryKey } from '@/pages/Fiscal/prototype/receivedDocumentsService';

/** Busca sem acento e sem caixa (nota, fornecedor, produto e safra). */
const fold = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

const quantityText = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/** Os três filtros lado a lado, que passam a menos por linha quando a peça é estreita (rodada final fiscal). */
const FILTER_COLUMNS = { base: 'minmax(0, 1fr)', md: fitColumns(3, { minWidth: '12rem', gap: 4 }) };

/** Notas por página (29/12/2026, front oficial). */
const PER_PAGE = 10;

const STATUS_COLOR: Record<FutureDeliveryStatus, string> = {
  open: 'blue.600',
  concluded: 'green.600',
  closed: 'semanticNeutral.400',
};

export default function FutureDeliveryPage() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const author = useNfeAuthor();
  const T = languageGB.futureDelivery;
  const C = T.card;

  const canClose = can('invoices_edit');
  /** Quem lança a nota de entrada vincula a remessa; quem só consulta (Contador) só abre a nota. */
  const canLink = can('invoices_create') || can('invoices_edit');

  // ---- filtros ----
  const [view, setView] = useState<FutureDeliveryFilterView>('open');
  const [supplier, setSupplier] = useState<string | null>(null);
  const [product, setProduct] = useState<string | null>(null);
  const [harvest, setHarvest] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  /** Mudou a visão, um filtro ou a busca: volta à primeira página. */
  const refine =
    <V,>(set: (value: V) => void) =>
    (value: V) => {
      set(value);
      setPage(1);
    };

  const listQuery = useQuery({
    queryKey: [futureDeliveryQueryKey.list, view, supplier, product, harvest],
    queryFn: () =>
      listFutureDeliveries({ view, supplier: supplier ?? undefined, product: product ?? undefined, harvest: harvest ?? undefined }),
    refetchOnWindowFocus: false,
  });
  const data = listQuery.data;
  const term = fold(search);
  const deliveries = (data?.deliveries ?? []).filter(
    (delivery) =>
      !term ||
      [delivery.label, delivery.supplier.name, delivery.harvest ?? '', ...delivery.items.map((item) => item.product)].some((text) =>
        fold(text).includes(term)
      )
  );
  const pages = Math.max(1, Math.ceil(deliveries.length / PER_PAGE));
  const currentPage = Math.min(page, pages);
  const pageDeliveries = deliveries.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);
  const pending = data?.pending ?? [];
  const suppliers = data?.suppliers ?? [];

  // ---- encerrar o saldo ----
  const [closing, setClosing] = useState<FutureDeliveryDetail | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const problemTexts = { ...T.blocks, close: T.close.errors };

  const balanceText = (delivery: FutureDeliveryDetail) =>
    delivery.items
      .filter((item) => deliveryItemBalance(item) > 0)
      .map((item) => fill(T.summary.balanceLine, { quantity: quantityText(deliveryItemBalance(item)), unit: item.unit, product: item.product }))
      .join(', ');

  const confirmClose = async () => {
    if (!closing) return;
    const problem = closeDeliveryProblem({ status: closing.status, allowed: canClose, reason });
    if (problem) {
      setReasonError(closeDeliveryProblemText(problem, problemTexts));
      return;
    }
    setSaving(true);
    try {
      await closeFutureDelivery(closing.uuid, reason.trim(), canClose, author);
      toaster.success({ title: T.closeDialog.done });
      setClosing(null);
      await queryClient.invalidateQueries({ queryKey: [futureDeliveryQueryKey.list] });
      await queryClient.invalidateQueries({ queryKey: [receivedDocumentsQueryKey.detail] });
    } catch (error) {
      setReasonError(extractApiErrorMessage(error) ?? undefined);
    } finally {
      setSaving(false);
    }
  };

  // ---- opções dos filtros ----
  const supplierOptions: Option[] = (data?.filters.suppliers ?? []).map((item) => ({ value: item.uuid, label: item.name }));
  const productOptions: Option[] = (data?.filters.products ?? []).map((item) => ({ value: item, label: item }));
  const harvestOptions: Option[] = (data?.filters.harvests ?? []).map((item) => ({ value: item, label: item }));
  const pick = (options: Option[], value: string | null) => options.find((option) => option.value === value) ?? null;
  const filtersApplied = [supplier, product, harvest].filter(Boolean).length;
  const filtered = view !== 'open' || filtersApplied > 0 || !!term;
  /** Nada lançado ainda (nenhuma entrega futura em nenhuma situação): o vazio guiado, com a próxima ação. */
  const nothingYet = !filtered && deliveries.length === 0 && pending.length === 0 && (data?.counts.all ?? 0) === 0;

  // ---- partes ----
  const pendingNotice = pending.length > 0 && (
    <BlockNotice
      mt={0}
      reason={pending.length === 1 ? T.pending.reasonOne : fill(T.pending.reasonMany, { count: pending.length })}
      nextStep={T.pending.nextStep}
      items={pending.map((shipment) => ({
        key: shipment.document_uuid,
        text: fill(T.pending.item, {
          document: shipment.label,
          supplier: shipment.supplier.name,
          quantity: quantityText(shipment.quantity),
          unit: shipment.unit,
          product: shipment.product,
        }),
        action: {
          label: canLink ? T.pending.link : C.openDocument,
          to: entryInvoicePath({ document: shipment.document_uuid }),
        },
      }))}
    />
  );

  const summary = suppliers.length > 0 && (
    <FormSection title={T.summary.title} columns={1}>
      <SimpleTable
        ariaLabel={T.summary.title}
        columns={[
          { key: 'supplier', header: T.summary.columns.supplier, minWidth: '220px' },
          { key: 'open', header: T.summary.columns.open },
          { key: 'balance', header: T.summary.columns.balance, minWidth: '220px' },
        ]}
        rows={suppliers.map((item) => ({
          key: item.uuid ?? item.name,
          cells: {
            supplier: (
              <Stack gap={0}>
                <Text fontWeight="medium">{item.name}</Text>
                <Text fontSize="sm" color="fg.muted">
                  {item.document || '—'}
                </Text>
              </Stack>
            ),
            open: item.open_count === 1 ? T.summary.openCount : fill(T.summary.openCountMany, { count: item.open_count }),
            balance: (
              <Stack gap={0}>
                {item.balances.map((line) => (
                  <Text key={`${line.product}-${line.unit}`} css={{ fontVariantNumeric: 'tabular-nums' }}>
                    {fill(T.summary.balanceLine, { quantity: quantityText(line.balance), unit: line.unit, product: line.product })}
                  </Text>
                ))}
              </Stack>
            ),
          },
        }))}
      />
    </FormSection>
  );

  const deliveryCard = (delivery: FutureDeliveryDetail) => (
    <FormSection key={delivery.uuid} title={`${delivery.label} · ${delivery.supplier.name}`} columns={1}>
      <Stack gap={4}>
        <Flex justify="space-between" align="center" gap={3} wrap="wrap">
          <StatusTag size="sm" label={T.statuses[delivery.status]} color={STATUS_COLOR[delivery.status]} />
          <Flex gap={2} wrap="wrap">
            <Button
              title={C.openDocument}
              variant="secondary"
              size="sm"
              type="button"
              onClick={() => navigate(entryInvoicePath({ document: delivery.document_uuid }))}
            />
            {delivery.status === 'open' && canClose && (
              <Button
                title={C.close}
                variant="secondary"
                size="sm"
                type="button"
                onClick={() => {
                  setReason('');
                  setReasonError(undefined);
                  setClosing(delivery);
                }}
              />
            )}
          </Flex>
        </Flex>
        <DetailGrid
          columns={{ base: 1, md: 4 }}
          items={[
            { itemKey: 'issuedAt', label: C.issuedAt, value: dateBr(delivery.issued_at) },
            { itemKey: 'farm', label: C.farm, value: delivery.farm?.name ?? '—' },
            { itemKey: 'harvest', label: C.harvest, value: delivery.harvest ?? '—' },
            { itemKey: 'value', label: C.value, value: money(delivery.value) },
          ]}
        />
        <ItemBalance
          ariaLabel={fill(C.balanceAria, { document: delivery.label })}
          labels={{ item: T.balance.item, original: T.balance.purchased, moved: T.balance.received, balance: T.balance.balance }}
          formatQuantity={quantityText}
          rows={delivery.items.map((item) => ({
            key: item.key,
            label: item.product,
            original: item.purchased,
            moved: item.received,
            unit: item.unit,
          }))}
        />
        <Stack gap={1}>
          <Text fontWeight="semibold">{C.shipments}</Text>
          {delivery.shipments.length === 0 ? (
            <Text color="fg.muted">{C.shipmentsEmpty}</Text>
          ) : (
            delivery.shipments.flatMap((shipment) =>
              shipment.lines.map((line) => (
                <Text key={`${shipment.document_uuid}-${line.item_key}`} css={{ fontVariantNumeric: 'tabular-nums' }}>
                  <Box as="span" textDecoration={shipment.reversed_at ? 'line-through' : undefined}>
                    {fill(C.shipmentLine, {
                      document: shipment.label,
                      date: dateBr(shipment.issued_at),
                      quantity: quantityText(line.quantity),
                      unit: line.unit,
                      product: line.product,
                    })}
                  </Box>
                  {shipment.reversed_at && (
                    <Box as="span" color="fg.muted">
                      {` (${fill(C.shipmentReversed, { date: dateBr(shipment.reversed_at) })})`}
                    </Box>
                  )}
                </Text>
              ))
            )
          )}
        </Stack>
        {delivery.status === 'closed' && delivery.closed && (
          <Text color="fg.muted">
            {fill(C.closedInfo, { date: dateBr(delivery.closed.at), name: delivery.closed.by, reason: delivery.closed.reason })}
          </Text>
        )}
        {delivery.status === 'concluded' && delivery.concluded_at && (
          <Text color="fg.muted">{fill(C.concludedInfo, { date: dateBr(delivery.concluded_at) })}</Text>
        )}
      </Stack>
    </FormSection>
  );

  return (
    <ContainerGrid>
      <Box mb={1}>
        <PageHeader title={T.pageTitle} description={T.pageSubtitle} count={data ? deliveries.length : undefined} />
      </Box>

      <ListToolbar
        search={search}
        onSearch={refine(setSearch)}
        searchPlaceholder={T.searchPlaceholder}
        onOpenFilter={() => setFiltersOpen((open) => !open)}
        filtersApplied={filtersApplied}
        actions={
          <ViewSelect<FutureDeliveryFilterView>
            ariaLabel={T.viewsLabel}
            options={FUTURE_DELIVERY_VIEWS.map((key) => ({ key, label: T.views[key], count: data?.counts[key] }))}
            value={view}
            onChange={refine(setView)}
          />
        }
      />

      <Box overflowY="auto">
        <Stack gap={4}>
          <SimpleGrid templateColumns={FILTER_COLUMNS} gap={4} display={filtersOpen || filtersApplied > 0 ? 'grid' : 'none'}>
            <Select
              name="supplier"
              label={T.filters.supplier}
              placeholder={T.filters.supplierAll}
              options={supplierOptions}
              value={pick(supplierOptions, supplier)}
              onChange={(selected) => refine(setSupplier)((selected as Option | null)?.value ?? null)}
            />
            <Select
              name="product"
              label={T.filters.product}
              placeholder={T.filters.productAll}
              options={productOptions}
              value={pick(productOptions, product)}
              onChange={(selected) => refine(setProduct)((selected as Option | null)?.value ?? null)}
            />
            <Select
              name="harvest"
              label={T.filters.harvest}
              placeholder={T.filters.harvestAll}
              options={harvestOptions}
              value={pick(harvestOptions, harvest)}
              onChange={(selected) => refine(setHarvest)((selected as Option | null)?.value ?? null)}
            />
          </SimpleGrid>
          {filtersApplied > 0 && (
            <Flex justify="flex-end">
              <Button
                title={T.filters.clear}
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => {
                  setSupplier(null);
                  setProduct(null);
                  setHarvest(null);
                  setPage(1);
                }}
              />
            </Flex>
          )}

          {listQuery.isError ? (
            <QueryErrorState error={listQuery.error} onRetry={() => listQuery.refetch()} isRetrying={listQuery.isFetching} />
          ) : listQuery.isLoading ? (
            <Flex justify="center" py={10}>
              <Spinner />
            </Flex>
          ) : (
            <Stack gap={2}>
              {pendingNotice}
              {view !== 'concluded' && view !== 'closed' && summary}
              {deliveries.length > 0 ? (
                <>
                  {pageDeliveries.map(deliveryCard)}
                  {pages > 1 && (
                    <Flex mt={2} gap={3} justify="flex-end" align="center">
                      <Text fontSize="sm" color="fg.muted" aria-live="polite">
                        {fill(T.pagination.page, { page: currentPage, pages })}
                      </Text>
                      <Button
                        title={T.pagination.previous}
                        action="previous"
                        variant="outline"
                        size="sm"
                        type="button"
                        disabled={currentPage <= 1}
                        onClick={() => setPage(currentPage - 1)}
                      />
                      <Button
                        title={T.pagination.next}
                        action="next"
                        variant="outline"
                        size="sm"
                        type="button"
                        disabled={currentPage >= pages}
                        onClick={() => setPage(currentPage + 1)}
                      />
                    </Flex>
                  )}
                </>
              ) : nothingYet ? (
                <GuidedEmptyState
                  icon="document"
                  title={T.empty.title}
                  description={T.empty.description}
                  action={{ label: T.empty.action, onClick: () => navigate(RECEIVED_DOCUMENTS_ROUTE) }}
                />
              ) : (
                <Stack align="center" gap={1} py={10} textAlign="center">
                  <Text fontWeight="semibold">{filtered ? T.empty.filteredTitle : T.empty.title}</Text>
                  <Text color="fg.muted">{filtered ? T.empty.filteredDescription : T.empty.description}</Text>
                </Stack>
              )}
            </Stack>
          )}
        </Stack>
      </Box>

      <ProportionalConfirmDialog
        isOpen={!!closing}
        onClose={() => setClosing(null)}
        onConfirm={confirmClose}
        action="close_future_delivery"
        title={T.closeDialog.title}
        size="md"
        description={
          closing ? (
            <Stack gap={4}>
              <Text>{T.closeDialog.description}</Text>
              <Text fontWeight="medium">
                {fill(T.closeDialog.summary, {
                  document: closing.label,
                  supplier: closing.supplier.name,
                  balance: balanceText(closing),
                })}
              </Text>
              <Textarea
                name="close.reason"
                label={T.closeDialog.reasonLabel}
                placeholder={T.closeDialog.reasonPlaceholder}
                isRequired
                maxLength={FUTURE_DELIVERY_REASON_MAX}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  if (reasonError) setReasonError(undefined);
                }}
                helperText={fill(T.closeDialog.counter, { count: reason.trim().length, max: FUTURE_DELIVERY_REASON_MAX })}
                error={reasonError}
              />
            </Stack>
          ) : null
        }
        confirmLabel={T.closeDialog.confirm}
        loading={saving}
      />
    </ContainerGrid>
  );
}
