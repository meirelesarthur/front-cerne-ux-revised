// src/pages/Administrativo/Solicitacao/prototype/AcceptRequestDialog.tsx
// -----------------------------------------------------------------------------
// "Aceitar e cotar" da Solicitação, usado pelo formulário e pela lista
// (29/12/2026, front oficial): o MESMO pedido muda para a etapa Cotação.
//   - `canAcceptRequest`: quem pode cotar, só na etapa Solicitação e em situação
//     que ainda aceita cotar;
//   - `isAcceptBlocked`: item de Operação de produto (ou "ambos") sem produto barra o
//     aceite, com os dados JÁ SALVOS;
//   - `AcceptRequestDialog`: no perfil Simples com muitos itens ou mais de um
//     fornecedor, o painel por fornecedor (decisão do dono de 08/12/2026); nos demais
//     casos, o diálogo pequeno de sempre.
// -----------------------------------------------------------------------------

import { acceptLayout } from '@/utils/supplierGroups';

import { requestPurchaseStatus } from '@/constants/RequestPurchases/request-purchase-status';

import type { RequestPurchaseData } from '@/@types/v2/RequestPurchases';

import { hasItemWithoutProductToQuote } from '../itemOperation';

import { AcceptAndQuoteDialog } from './AcceptAndQuoteDialog';
import { AcceptBySupplierPanel, groupableItemsOf } from './AcceptBySupplierPanel';
import type { PrototypePurchaseOrder } from './prototypeFields';

/** Situações em que o comprador ainda pode aceitar a Solicitação e cotar. */
export const ACCEPTABLE_STATUS: ReadonlySet<number> = new Set<number>([
  requestPurchaseStatus.solicitacao,
  requestPurchaseStatus.cotacaoEmAndamento,
  requestPurchaseStatus.analisarProcesso,
]);

export function canAcceptRequest(
  data: { stage?: string | null; status: number } | null | undefined,
  can: (permission: string) => boolean
): boolean {
  if (!data) return false;
  return (
    (data.stage ?? 'solicitacao') === 'solicitacao' &&
    ACCEPTABLE_STATUS.has(data.status) &&
    can('request-quotation_create')
  );
}

export function isAcceptBlocked(data: Pick<RequestPurchaseData, 'operation' | 'items'>): boolean {
  return hasItemWithoutProductToQuote(data.operation?.item_kind, data.items);
}

/** O perfil Simples gera as Ordens direto: muda o rótulo da ação. */
export function isSimpleFlow(data: { flow_profile?: string | null } | null | undefined): boolean {
  return data?.flow_profile === 'simples';
}

interface AcceptRequestDialogProps {
  isOpen: boolean;
  onClose: () => void;
  data: PrototypePurchaseOrder;
}

export function AcceptRequestDialog({ isOpen, onClose, data }: AcceptRequestDialogProps) {
  return isSimpleFlow(data) && acceptLayout(groupableItemsOf(data)) === 'panel' ? (
    <AcceptBySupplierPanel isOpen={isOpen} onClose={onClose} data={data} />
  ) : (
    <AcceptAndQuoteDialog isOpen={isOpen} onClose={onClose} data={data} />
  );
}
