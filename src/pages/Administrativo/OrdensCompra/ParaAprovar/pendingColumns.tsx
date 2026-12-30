// src/pages/Administrativo/OrdensCompra/ParaAprovar/pendingColumns.tsx
// -----------------------------------------------------------------------------
// Colunas de "Para eu aprovar" (29/12/2026, front oficial): Situação · Código ·
// Dt. Pedido · Descrição/Chamado · Proposta · Duração · Solicitante · Fazenda ·
// Responsável Atual · ações. Uma linha por PROPOSTA em decisão: o mesmo pedido pode
// aparecer mais de uma vez, por isso a coluna Proposta (fornecedor e valor; a Ordem
// avulsa mostra só o valor).
// -----------------------------------------------------------------------------

import type { MouseEvent, ReactNode } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';

import { Actions } from '@/components/Action';
import { Icon } from '@/components/ui/Icon';
import type { SimpleTableColumn } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';

import {
  type RequestPurchaseStatus,
  requestPurchaseStatusDotToken,
} from '@/constants/RequestPurchases/request-purchase-status';

import type { PendingMyApprovalRow } from '@/@types/v2/RequestPurchases';

export interface PendingColumnsText {
  table: {
    status: string;
    code: string;
    requestDate: string;
    justification: string;
    duration: string;
    requester: string;
    farm: string;
    responsible: string;
    actions: { view: string };
  };
  proposal: string;
  phases: Record<PendingMyApprovalRow['phase'], string>;
}

const EMPTY = '—';

export function buildPendingColumns({ table, proposal }: PendingColumnsText): SimpleTableColumn[] {
  return [
    { key: 'status', header: table.status, minWidth: '130px' },
    { key: 'code', header: table.code, minWidth: '100px' },
    { key: 'requestDate', header: table.requestDate, minWidth: '110px' },
    { key: 'description', header: table.justification, minWidth: '220px' },
    { key: 'proposal', header: proposal, minWidth: '200px' },
    { key: 'duration', header: table.duration, minWidth: '100px' },
    { key: 'requester', header: table.requester, minWidth: '160px' },
    { key: 'farm', header: table.farm, minWidth: '160px' },
    { key: 'responsible', header: table.responsible, minWidth: '160px' },
    { key: 'actions', header: '', align: 'right', stickyEnd: true },
  ];
}

/**
 * Com o pedido já em outra etapa (outra proposta dele foi aprovada antes), a situação do pedido confunde numa
 * linha que ainda pede decisão: ali vale a fase da própria proposta (Ciência ou Aprovação).
 */
export function showsRoundPhase(row: Pick<PendingMyApprovalRow, 'kind' | 'stage'>): boolean {
  return row.kind === 'quotation' && !!row.stage && row.stage !== 'cotacao';
}

function purchaseStatusOf(row: PendingMyApprovalRow): { label: string; color: string } | null {
  if (showsRoundPhase(row) || !row.status || !row.status_label) return null;
  const color = requestPurchaseStatusDotToken[row.status as RequestPurchaseStatus];
  return color ? { label: row.status_label, color } : null;
}

// O menu fica dentro da linha clicável: o clique nele não pode abrir a linha também.
const stopRowClick = (event: MouseEvent) => event.stopPropagation();

export function buildPendingCells(
  row: PendingMyApprovalRow,
  text: PendingColumnsText,
  onView: (row: PendingMyApprovalRow) => void
): Record<string, ReactNode> {
  const muted = (value: string | null | undefined) => (
    <Text fontSize="sm" color="fg.muted" lineClamp="1">
      {value || EMPTY}
    </Text>
  );
  const status = purchaseStatusOf(row) ?? {
    label: text.phases[row.phase],
    color: row.phase === 'science' ? 'blue.500' : 'orange.500',
  };
  return {
    status: <StatusTag label={status.label} color={status.color} />,
    code: (
      <Text fontFamily="mono" fontSize="sm" fontWeight="medium">
        {row.code ?? EMPTY}
      </Text>
    ),
    requestDate: muted(row.request_date ? formatDate(row.request_date) : null),
    description: (
      <Text fontSize="sm" color="fg.muted" lineClamp="2">
        {row.description || EMPTY}
      </Text>
    ),
    proposal: (
      <Box minW={0}>
        <Text fontSize="sm" fontWeight="medium" color="strongText" lineClamp="1">
          {row.proposal?.provider?.name || EMPTY}
        </Text>
        {row.value !== null && (
          <Text fontSize="xs" color="fg.muted">
            {formatCurrencyBRL(row.value)}
          </Text>
        )}
      </Box>
    ),
    duration: muted(row.duration_label),
    requester: muted(row.requester?.name),
    farm: muted(row.farm?.description),
    responsible: muted(row.responsible?.name),
    actions: (
      <Flex justify="flex-end">
        <Box onClick={stopRowClick}>
          <Actions size="sm">
            <Actions.Item icon={<Icon name="view" />} onClick={() => onView(row)}>
              {text.table.actions.view}
            </Actions.Item>
          </Actions>
        </Box>
      </Flex>
    ),
  };
}
