// src/pages/Administrativo/OrdensCompra/prototype/OrderMoreActions.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, novidades do front oficial) — menu "Mais ações" do detalhe
// da Ordem: Transferir responsável, Assumir compra, Informar status, PDF da ordem e
// Enviar ordem ao fornecedor. Regra em `orderMoreActionItems` (com teste):
//   - Transferir fica desabilitado, com o motivo, enquanto a Ordem está em aprovação;
//   - Assumir compra some quando a compra já tem responsável;
//   - Informar status só com a Ordem aguardando a compra ou parcialmente recebida;
//   - PDF e envio ao fornecedor só depois de aprovada.
// Diálogos e chamadas são os mesmos das outras telas de Suprimentos.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { Actions } from '@/components/Action';
import { invalidateSupplyQueries } from '@/components/Suprimentos/invalidateSupplyQueries';
import { TransferResponsibleDialog } from '@/components/Suprimentos/TransferResponsibleDialog';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { InformRequestPurchaseStatusDialog } from '@/pages/Administrativo/Compras/InformRequestPurchaseStatusDialog';
import { getOrderPdf, receiveRequestPurchase, sendOrderEmail } from '@/services/v2/RequestPurchases/request-purchase-service';

import { type OrderMoreActionKey, orderMoreActionItems } from './orderMoreActionItems';
import type { PurchaseOrderEntity } from './purchaseOrderEntity';

export interface OrderMoreActionsProps {
  order: PurchaseOrderEntity;
  /** Pode mudar a compra (transferir, assumir, informar status e enviar); o PDF é de quem consulta. */
  canEdit: boolean;
  onDone: () => Promise<unknown> | void;
}

export function OrderMoreActions({ order, canEdit, onDone }: OrderMoreActionsProps) {
  const { languageGB } = useLanguage();
  const flow = languageGB.requestPurchases.requestPurchase.form.prototype.orderFlow;
  const text = flow.orderDetail;
  const client = useQueryClient();
  const [dialog, setDialog] = useState<'transfer' | 'inform_status' | null>(null);
  const [busy, setBusy] = useState(false);

  const labels: Record<OrderMoreActionKey, string> = {
    transfer: text.actions.transfer,
    receive: text.actions.receive,
    inform_status: text.actions.informStatus,
    order_pdf: text.actions.orderPdf,
    send_order: text.actions.sendOrder,
  };

  const afterChange = async () => {
    invalidateSupplyQueries(client);
    await onDone();
  };

  async function run(title: string, action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      toaster.error({ title, description: extractApiErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  const handlers: Record<OrderMoreActionKey, () => void> = {
    transfer: () => setDialog('transfer'),
    inform_status: () => setDialog('inform_status'),
    receive: () =>
      void run(labels.receive, async () => {
        await receiveRequestPurchase(order.uuid);
        toaster.success({ title: labels.receive, description: text.receiveSuccess });
        await afterChange();
      }),
    order_pdf: () =>
      void run(labels.order_pdf, async () => {
        const result = await getOrderPdf(order.uuid);
        if (result?.data?.url) window.open(result.data.url, '_blank', 'noopener,noreferrer');
      }),
    send_order: () =>
      void run(labels.send_order, async () => {
        await sendOrderEmail(order.uuid);
        toaster.success({ title: labels.send_order, description: text.sendOrderSuccess });
      }),
  };

  const items = orderMoreActionItems(order, canEdit);
  if (items.length === 0) return null;
  const closeAndRefresh = () => {
    setDialog(null);
    void onDone();
  };

  return (
    <>
      <Actions text={flow.common.moreActions} size="sm">
        {items.map((item) => (
          <Actions.Item
            key={item.key}
            onClick={handlers[item.key]}
            disabled={busy || item.disabled}
            disabledReason={item.disabled ? text.transferInApproval : undefined}
          >
            {labels[item.key]}
          </Actions.Item>
        ))}
      </Actions>
      <TransferResponsibleDialog
        isOpen={dialog === 'transfer'}
        onClose={() => setDialog(null)}
        requestPurchaseUuid={dialog === 'transfer' ? order.uuid : null}
        onSuccess={closeAndRefresh}
      />
      <InformRequestPurchaseStatusDialog
        isOpen={dialog === 'inform_status'}
        onClose={() => setDialog(null)}
        requestPurchaseUuid={dialog === 'inform_status' ? order.uuid : null}
        onSuccess={closeAndRefresh}
      />
    </>
  );
}
