// src/pages/Administrativo/Solicitacao/prototype/AcceptAndQuoteFromList.tsx
// -----------------------------------------------------------------------------
// Atalho "Aceitar e cotar" no menu da linha da lista de Solicitações (29/12/2026,
// front oficial). A linha só diz que a ação existe (`can_accept_and_quote`); o
// diálogo precisa do detalhe (perfil, Operação, itens). Carrega o detalhe na mesma
// chave do formulário, aplica o mesmo bloqueio de item sem produto e abre o mesmo
// diálogo do formulário.
//
// O diálogo é montado fechado e abre logo depois: montado já aberto, o foco devolvido
// pelo menu da linha contava como clique fora e ele fechava.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { queryKey } from '@/constants/query-key';

import { getRequestPurchase } from '@/services/v2/RequestPurchases/request-purchase-service';

import { AcceptRequestDialog, isAcceptBlocked } from './AcceptRequestDialog';
import type { PrototypePurchaseOrder } from './prototypeFields';

const OPEN_DELAY_MS = 150;

interface AcceptAndQuoteFromListProps {
  /** Pedido escolhido na linha; `null` fecha. */
  uuid: string | null;
  /** Rótulo da ação naquela linha (título dos avisos). */
  title: string;
  onClose: () => void;
}

export function AcceptAndQuoteFromList({ uuid, title, onClose }: AcceptAndQuoteFromListProps) {
  const { languageGB } = useLanguage();
  const [isOpen, setOpen] = useState(false);

  const detailQuery = useQuery({
    queryKey: [queryKey.requestPurchases.requestPurchase, uuid],
    queryFn: async () => (await getRequestPurchase(uuid as string)).data,
    enabled: !!uuid,
    refetchOnWindowFocus: false,
  });
  const purchase = uuid && detailQuery.data?.uuid === uuid ? detailQuery.data : null;
  const isFresh = !!purchase && !detailQuery.isFetching;
  const failed = !!uuid && !purchase && detailQuery.isError;

  useEffect(() => {
    if (failed) {
      toaster.error({
        title,
        description:
          languageGB.requestPurchases.requestPurchase.form.prototype.requestFlow.duplicate.loadError,
      });
      onClose();
      return undefined;
    }
    if (!isFresh || !purchase) return undefined;
    if (isAcceptBlocked(purchase)) {
      toaster.warning({
        title,
        description: languageGB.requestQuotations.requestQuotation.stage.itemsBlock.blockedNotice,
      });
      onClose();
      return undefined;
    }
    const timer = window.setTimeout(() => setOpen(true), OPEN_DELAY_MS);
    return () => window.clearTimeout(timer);
    // Só reage à chegada do detalhe: textos e `onClose` não repetem o aviso.
  }, [uuid, isFresh, failed]);

  if (!purchase) return null;

  return (
    <AcceptRequestDialog
      isOpen={isOpen}
      onClose={() => {
        setOpen(false);
        onClose();
      }}
      data={purchase as PrototypePurchaseOrder}
    />
  );
}
