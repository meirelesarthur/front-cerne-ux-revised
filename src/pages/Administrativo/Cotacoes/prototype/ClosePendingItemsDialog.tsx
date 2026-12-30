// src/pages/Administrativo/Cotacoes/prototype/ClosePendingItemsDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, front oficial) — "Encerrar itens pendentes": o comprador encerra, sem compra e com
// justificativa obrigatória, os itens que ficaram sem fornecedor. O que já está na Ordem de compra não muda.
// Regra em `@/utils/quotationPending.ts` (`validateClosePending`), a mesma dos dados de demonstração.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Flex } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Textarea } from '@/components/Form/Textarea';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { CLOSE_JUSTIFICATION_MAX, validateClosePending } from '@/utils/quotationPending';

import { PendingItemsChecklist } from './PendingItemsBlock';
import { useRefresh } from './QuotationApprovalPanel';
import { closePendingItems, type QuotationEntity } from './quotationEntity';

export function ClosePendingItemsDialog({
  isOpen,
  onClose,
  quotation,
}: {
  isOpen: boolean;
  onClose: () => void;
  quotation: QuotationEntity;
}) {
  const { languageGB } = useLanguage();
  const flow = languageGB.requestPurchases.requestPurchase.form.prototype.quotationFlow;
  const text = flow.pendingItems.closeDialog;
  const refresh = useRefresh();
  const [selected, setSelected] = useState<string[]>([]);
  const [justification, setJustification] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  const items = quotation.uncovered ?? [];
  const pendingKey = items.map((item) => item.request_item_uuid).join('|');
  // Abre com todos marcados (como no front oficial).
  useEffect(() => {
    if (!isOpen) return;
    setSelected(pendingKey ? pendingKey.split('|') : []);
    setJustification('');
    setTried(false);
  }, [isOpen, pendingKey]);

  const error = validateClosePending({
    itemUuids: selected,
    pendingUuids: items.map((item) => item.request_item_uuid),
    justification,
  });

  async function confirm() {
    setTried(true);
    if (error) return;
    setBusy(true);
    try {
      await closePendingItems(quotation.uuid, { item_uuids: selected, justification: justification.trim() });
      await refresh();
      onClose();
      toaster.success({ title: text.success });
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.title}
      subtitle={text.description}
      size="form"
      scrollableBody
      footer={
        <ActionFooter>
          <Button
            title={flow.common.cancel}
            action="cancel"
            variant="secondary"
            type="button"
            onClick={onClose}
            disabled={busy}
          />
          <Button title={text.confirm} type="button" onClick={confirm} loading={busy} disabled={busy} />
        </ActionFooter>
      }
    >
      <Flex direction="column" gap={5}>
        <PendingItemsChecklist
          label={text.items}
          items={items}
          selected={selected}
          onChange={setSelected}
          disabled={busy}
          error={tried && error === 'items' ? text.errors.items : undefined}
        />
        <Textarea
          name="close_pending_justification"
          label={text.justification}
          placeholder={text.justificationHint}
          maxLength={CLOSE_JUSTIFICATION_MAX}
          value={justification}
          onChange={(event) => setJustification(event.target.value)}
          isRequired
          disabled={busy}
          error={
            tried && (error === 'justification' || error === 'justificationMax') ? text.errors[error] : undefined
          }
        />
      </Flex>
    </CustomDialog>
  );
}
