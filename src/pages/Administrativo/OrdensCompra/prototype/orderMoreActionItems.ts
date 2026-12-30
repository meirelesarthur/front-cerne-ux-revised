// src/pages/Administrativo/OrdensCompra/prototype/orderMoreActionItems.ts
// PROTÓTIPO (29/12/2026, novidades do front oficial) — regra PURA do menu "Mais ações" da Ordem.

import { STANDALONE_ORDER_STATUS } from './standaloneOrder';

export type OrderMoreActionKey = 'transfer' | 'receive' | 'inform_status' | 'order_pdf' | 'send_order';

export interface OrderMoreActionItem {
  key: OrderMoreActionKey;
  /** Só "Transferir", com a Ordem em aprovação (aparece com o motivo). */
  disabled: boolean;
}

export function orderMoreActionItems(
  order: { status: number; responsible?: { uuid: string } | null },
  canEdit: boolean
): OrderMoreActionItem[] {
  const awaiting = order.status === STANDALONE_ORDER_STATUS.awaitingApproval;
  const receiving = [6, 7].includes(order.status);
  // Aprovada em diante: aguardando a compra, parcialmente recebida e recebida.
  const approved = receiving || [8, 9].includes(order.status);
  const shown: Record<OrderMoreActionKey, boolean> = {
    transfer: canEdit && (awaiting || receiving),
    receive: canEdit && receiving && !order.responsible,
    inform_status: canEdit && receiving,
    order_pdf: approved,
    send_order: canEdit && approved,
  };
  return (Object.keys(shown) as OrderMoreActionKey[])
    .filter((key) => shown[key])
    .map((key) => ({ key, disabled: key === 'transfer' && awaiting }));
}
