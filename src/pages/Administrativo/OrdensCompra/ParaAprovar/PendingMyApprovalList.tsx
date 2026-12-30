// src/pages/Administrativo/OrdensCompra/ParaAprovar/PendingMyApprovalList.tsx
// -----------------------------------------------------------------------------
// Visão "Para eu aprovar" da tela "Solicitações de compra" (29/12/2026, front
// oficial), sobre `GET /request-purchases/pending-my-approval` (~~lista da
// Autorização~~). A API já entrega só o que está na vez da pessoa, em ciência ou
// aprovação; a tela não calcula vez, faixa nem alçada. A linha abre o pedido na etapa
// em que ele está, onde fica o painel de decisão.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Flex, Skeleton, Stack, Text } from '@chakra-ui/react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { QueryErrorState } from '@/components/QueryErrorState';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { SimpleTable } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import { queryKey } from '@/constants/query-key';

import { listPendingMyApproval } from '@/services/v2/RequestPurchases/request-purchase-service';

import type { PendingMyApprovalRow } from '@/@types/v2/RequestPurchases';

import { RequestTabEmpty } from '../../Solicitacao/RequestTabParts';
import { stagePath } from '../prototype/purchaseStage';

import { buildPendingCells, buildPendingColumns, type PendingColumnsText } from './pendingColumns';

const PER_PAGE = 20;
const SEARCH_DELAY_MS = 300;

/** Etapa que a API informa; sem ela, pelo tipo (Cotação ou Ordem avulsa). */
export function pendingRowPath(row: Pick<PendingMyApprovalRow, 'uuid' | 'stage' | 'kind'>): string {
  return stagePath(row.stage ?? (row.kind === 'quotation' ? 'cotacao' : 'ordem'), row.uuid);
}

/** Uma linha por proposta: o mesmo pedido pode aparecer mais de uma vez. */
export function pendingRowKey(row: Pick<PendingMyApprovalRow, 'uuid' | 'proposal'>): string {
  return row.proposal?.uuid ? `${row.uuid}:${row.proposal.uuid}` : row.uuid;
}

export default function PendingMyApprovalList() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const text = languageGB.requestPurchases.requestPurchase;
  const pendingText = text.form.prototype.requestFlow.pendingApproval;
  const pageText = text.form.prototype.orderFlow;

  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedSearch(search.trim());
      setPage(1);
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [search]);

  const params = { page, per_page: PER_PAGE, search: appliedSearch || undefined };
  const query = useQuery({
    queryKey: [queryKey.requestPurchases.pendingMyApprovalList, params],
    queryFn: () => listPendingMyApproval(params),
    placeholderData: keepPreviousData,
    // A decisão acontece na tela do pedido: ao voltar, a fila é lida de novo.
    staleTime: 0,
  });
  const items = query.data?.data.items ?? [];
  const totalPages = query.data?.data.pagination.total_pages ?? 1;

  const columnsText: PendingColumnsText = {
    table: text.list.table,
    phases: pendingText.phases,
    proposal: pendingText.proposal,
  };
  const open = (row: PendingMyApprovalRow) => navigate(pendingRowPath(row));

  function renderContent() {
    if (query.isPending) {
      return (
        <Stack gap={2}>
          <Skeleton height="40px" />
          <Skeleton height="40px" />
          <Skeleton height="40px" />
        </Stack>
      );
    }
    if (query.isError) {
      return <QueryErrorState error={query.error} onRetry={() => query.refetch()} isRetrying={query.isFetching} />;
    }
    if (items.length === 0) return <RequestTabEmpty>{pendingText.empty}</RequestTabEmpty>;
    return (
      <>
        <SimpleTable
          columns={buildPendingColumns(columnsText)}
          rows={items.map((row) => ({
            key: pendingRowKey(row),
            cells: buildPendingCells(row, columnsText, open),
          }))}
          ariaLabel={text.hub.views.aprovar}
          onRowClick={(key) => {
            const row = items.find((item) => pendingRowKey(item) === key);
            if (row) open(row);
          }}
        />
        {totalPages > 1 && (
          <Flex justify="flex-end" align="center" gap={3}>
            <Button
              title={pageText.common.previousPage}
              variant="outline"
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || query.isFetching}
            />
            <Text fontSize="sm" color="fg.muted" aria-live="polite">
              {pageText.common.pageOf.replace('{page}', String(page)).replace('{total}', String(totalPages))}
            </Text>
            <Button
              title={pageText.common.nextPage}
              variant="outline"
              type="button"
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={page >= totalPages || query.isFetching}
            />
          </Flex>
        )}
      </>
    );
  }

  return (
    <Stack gap={4}>
      <ListToolbar search={search} onSearch={setSearch} searchPlaceholder={languageGB.defaltStrings.searchList} />
      {renderContent()}
    </Stack>
  );
}
