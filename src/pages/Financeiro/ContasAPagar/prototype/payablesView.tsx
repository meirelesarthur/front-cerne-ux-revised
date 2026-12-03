// src/pages/Financeiro/ContasAPagar/prototype/payablesView.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7b, 03/12/2026; não portar enquanto a API não existir) — peças de leitura do título a
// pagar, comuns à lista e ao detalhe: a situação (StatusTag do kit) e a origem ligada (nota de entrada ou Ordem de
// compra). A nota anterior aos documentos recebidos (sem `uuid`) aparece só como texto.
// -----------------------------------------------------------------------------

import { Text } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';

import { StatusTag } from '@/components/ui/StatusTag';

import type { ModulePayables } from '@/@types/language/module-payables';

import { purchaseOrderEntityPath } from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderEntity';
import { fill } from '@/pages/Fiscal/NfeEmitidas/prototype/nfeView';
import { entryInvoicePath } from '@/pages/Fiscal/prototype/receivedDocumentsService';

import type { PayableRow, PayableStatus } from './payablesService';

export const PAYABLE_STATUS_COLOR: Record<PayableStatus, string> = {
  open: 'blue.600',
  partial: 'orange.500',
  paid: 'green.600',
};

export function PayableStatusTag({ status, text }: { status: PayableStatus; text: ModulePayables }) {
  return <StatusTag size="sm" label={text.status[status]} color={PAYABLE_STATUS_COLOR[status]} />;
}

/** O texto da origem: a nota, a ordem ou "Lançamento direto". */
export function payableOriginLabel(row: Pick<PayableRow, 'origin' | 'document' | 'order'>, text: ModulePayables): string {
  if (row.origin === 'document' && row.document) return row.document.label;
  if (row.origin === 'order' && row.order) return fill(text.originLabels.order, { code: row.order.code });
  return text.originLabels.manual;
}

/** Caminho da origem (a nota abre na conferência em leitura; a ordem, no detalhe); `null` = sem tela. */
export function payableOriginPath(row: Pick<PayableRow, 'origin' | 'document' | 'order'>): string | null {
  if (row.origin === 'document') return row.document?.uuid ? entryInvoicePath({ document: row.document.uuid }) : null;
  if (row.origin === 'order' && row.order) return purchaseOrderEntityPath(row.order.uuid);
  return null;
}

/** A origem ligada; dentro da linha da lista, o clique não abre o título. */
export function PayableOriginLink({ row, text }: { row: Pick<PayableRow, 'origin' | 'document' | 'order'>; text: ModulePayables }) {
  const label = payableOriginLabel(row, text);
  const to = payableOriginPath(row);
  if (!to) return <Text as="span">{label}</Text>;
  return (
    <RouterLink to={to} onClick={(event) => event.stopPropagation()}>
      <Text as="span" color="primaryMain" textDecoration="underline">
        {label}
      </Text>
    </RouterLink>
  );
}
