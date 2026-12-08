// src/pages/Administrativo/Solicitacao/prototype/PrototypeOrderActions.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (lote 4 — F4) — diálogos e ações de protótipo da Solicitação e da
// Ordem:
//   - `PrototypeJustifyDialog` (cancelar saldo, cancelar item, reabrir), usado
//     pela tela da Ordem e pelas rodadas de aprovação. ~~`PrototypeReceiptDialog`
//     "Registrar recebimento" (NF + quantidade por item; baixava o saldo)~~ —
//     decisão do dono de 02/12/2026: o saldo só baixa pela nota vinculada
//     (`OrdensCompra/prototype/LinkInvoiceDialog.tsx`) e a chegada física virou
//     a conferência (`OrdensCompra/prototype/PhysicalConferenceDialog.tsx`);
//   - `PrototypeOrderActions`, no rodapé da Solicitação: "Aceitar e cotar"
//     (decisão do dono de 02/12/2026: o MESMO pedido muda para a etapa Cotação;
//     ~~nascia a Cotação e a Solicitação terminava "Convertida em cotação"~~) e
//     "Reabrir". ~~"Gerar ordens de compra" (26/11)~~ saiu da Solicitação na Onda
//     4: as Ordens nascem da Cotação.
// As ações chamam rotas que só existem nos dados de demonstração
// (`prototypeActions.ts`) e recarregam a tela; cada uma vai para a linha do tempo.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Text } from '@chakra-ui/react';
import { useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Textarea } from '@/components/Form/Textarea';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { acceptLayout } from '@/utils/supplierGroups';

import { queryKey } from '@/constants/query-key';
import { requestPurchaseStatus } from '@/constants/RequestPurchases/request-purchase-status';

import { AcceptAndQuoteDialog } from './AcceptAndQuoteDialog';
import { AcceptBySupplierPanel, groupableItemsOf } from './AcceptBySupplierPanel';
import { reopenPrototypeOrder } from './prototypeActions';
import type { PrototypePurchaseOrder } from './prototypeFields';

/** Recarrega a ordem depois de uma ação simulada. */
export function useRefreshPurchaseOrder(uuid: string) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: [queryKey.requestPurchases.requestPurchase, uuid] });
}

interface JustifyDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description: string;
  onConfirm: (justify: string) => Promise<unknown>;
}

/** Diálogo com justificativa obrigatória (cancelar saldo, cancelar item, reabrir). */
export function PrototypeJustifyDialog({ isOpen, onClose, title, description, onConfirm }: JustifyDialogProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.actions;
  const [justify, setJustify] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isOpen) setJustify('');
  }, [isOpen]);

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm(justify.trim());
      toaster.success({ title, description: text.toastDone });
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <ActionFooter>
          <Button title={text.cancel} action="cancel" variant="secondary" type="button" onClick={onClose} />
          <Button
            title={text.confirm}
            action="confirm"
            type="button"
            onClick={confirm}
            loading={busy}
            disabled={!justify.trim() || busy}
          />
        </ActionFooter>
      }
    >
      <Text fontSize="sm" color="fg.muted" mb={4}>
        {description}
      </Text>
      <Textarea
        name="prototype_justify"
        label={text.justification}
        placeholder={text.justificationPlaceholder}
        value={justify}
        onChange={(event) => setJustify(event.target.value)}
        rows={3}
        isRequired
      />
    </CustomDialog>
  );
}

/** Situações em que o comprador ainda pode aceitar a Solicitação e cotar (pedido, cotação, analisar). */
const ACCEPTABLE_STATUS = new Set<number>([
  requestPurchaseStatus.solicitacao,
  requestPurchaseStatus.cotacaoEmAndamento,
  requestPurchaseStatus.analisarProcesso,
]);

/** Botões do rodapé da Solicitação (protótipo) e seus diálogos. */
export function PrototypeOrderActions({ data }: { data: PrototypePurchaseOrder }) {
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const { can } = usePermissions();
  const refresh = useRefreshPurchaseOrder(data.uuid);
  const [open, setOpen] = useState<'reopen' | 'accept' | null>(null);

  // Onda 4: "Aceitar e cotar" para quem pode cotar. 02/12/2026 (objeto único): só enquanto o pedido está
  // na etapa Solicitação (~~enquanto não virou cotação~~ — ele muda de etapa, `nextStage`).
  const inRequestStage = (data.stage ?? 'solicitacao') === 'solicitacao';
  const canAccept = inRequestStage && ACCEPTABLE_STATUS.has(data.status) && can('request-quotation_create');

  // Reabrir só na etapa Solicitação (depois, o processo segue na Cotação e na Ordem).
  const canReopen =
    inRequestStage &&
    (data.status === requestPurchaseStatus.pedidoFinalizado ||
      data.status === requestPurchaseStatus.pedidoCancelado);

  return (
    <>
      {canReopen && (
        <Button
          title={proto.actions.reopen}
          action="reopen"
          variant="outline"
          type="button"
          onClick={() => setOpen('reopen')}
        />
      )}
      {canAccept && (
        <Button
          title={proto.quotationEntity.acceptButton}
          action="accept-quote"
          type="button"
          onClick={() => setOpen('accept')}
        />
      )}

      {/* 08/12/2026 (perfil Simples): a partir de 8 itens ou de 2 grupos de fornecedor, o painel largo por
          fornecedor; com um fornecedor e poucos itens, o diálogo pequeno de sempre. */}
      {(data.flow_profile ?? 'padrao') === 'simples' && acceptLayout(groupableItemsOf(data)) === 'panel' ? (
        <AcceptBySupplierPanel isOpen={open === 'accept'} onClose={() => setOpen(null)} data={data} />
      ) : (
        <AcceptAndQuoteDialog isOpen={open === 'accept'} onClose={() => setOpen(null)} data={data} />
      )}

      <PrototypeJustifyDialog
        isOpen={open === 'reopen'}
        onClose={() => setOpen(null)}
        title={proto.actions.reopenTitle}
        description={proto.actions.reopenDescription}
        onConfirm={async (justify) => {
          await reopenPrototypeOrder(data.uuid, justify);
          await refresh();
        }}
      />
    </>
  );
}
