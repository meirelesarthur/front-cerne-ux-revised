// src/pages/Administrativo/OrdensCompra/LegacyRedirects.tsx
// -----------------------------------------------------------------------------
// 29/12/2026 (front oficial) — rotas antigas nunca viram página inexistente (sino,
// favoritos, links externos):
//   - `/administrativo/compras`                       → lista de Ordens de compra (mantém `?search=`);
//   - `/administrativo/autorizacao`                   → visão "Para eu aprovar";
//   - `/administrativo/autorizacao/:uuid`             → pedido na etapa em que ele está; excluído → "Para eu
//     aprovar", com aviso;
//   - `/administrativo/recebimentos`                  → Ordens abertas (mantém `?search=`);
//   - `/administrativo/recebimentos/:uuid/confirmar`  → Ordem, aba Notas fiscais;
//   - `/administrativo/recebimentos/:uuid/financeiro` → Ordem, aba Pagamento, abrindo "Gerar financeiro";
//   - `/administrativo/recebimentos/:uuid/finalizar`  → Ordem.
// -----------------------------------------------------------------------------

import { useEffect } from 'react';

import { Flex, Spinner } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';

import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { queryKey } from '@/constants/query-key';

import { getRequestPurchase } from '@/services/v2/RequestPurchases/request-purchase-service';

import { type PurchaseStage, stagePath } from './prototype/purchaseStage';
import { PURCHASE_ORDERS_PATH, purchaseOrderViewPath } from './purchaseOrderViews';

/** Lista própria das Ordens de compra (mesmo caminho de `PURCHASE_ORDER_ENTITY_PATH`, sem carregar as regras dela). */
export const ORDERS_LIST_PATH = `${PURCHASE_ORDERS_PATH}/ordens`;

/** Destino da lista antiga de Recebimentos: as Ordens abertas. */
export const RECEIPTS_LIST_REDIRECT = `${ORDERS_LIST_PATH}?visao=abertas`;

/** Aba e ação do detalhe da Ordem para cada tela antiga de Recebimentos. */
export const RECEIPT_REDIRECT_SEARCH = {
  confirmar: 'tab=invoices',
  financeiro: 'tab=payment&acao=financeiro',
  finalizar: '',
} as const;

/** Detalhe da Ordem com a aba e a ação (`search` sem "?"); sem uuid, a lista de Ordens. */
export function orderRedirectPath(uuid: string | undefined, search: string): string {
  if (!uuid) return RECEIPTS_LIST_REDIRECT;
  const path = stagePath('ordem', uuid);
  return search ? `${path}?${search}` : path;
}

/** Destino somado aos parâmetros da URL antiga; os do destino valem em caso de repetição. */
export function mergeRedirectSearch(to: string, currentSearch: string): string {
  const [path, query = ''] = to.split('?');
  const params = new URLSearchParams(query);
  new URLSearchParams(currentSearch).forEach((value, key) => {
    if (!params.has(key)) params.set(key, value);
  });
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

export function OrderDetailRedirect({ search }: { search: string }) {
  const { uuid } = useParams<{ uuid: string }>();
  return <Navigate to={orderRedirectPath(uuid, search)} replace />;
}

export function RedirectPreservingSearch({ to }: { to: string }) {
  const location = useLocation();
  return <Navigate to={mergeRedirectSearch(to, location.search)} replace />;
}

export function AuthorizationDetailRedirect() {
  const { uuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const { languageGB } = useLanguage();
  const notFound = languageGB.requestPurchases.requestPurchase.form.prototype.requestFlow.pendingApproval.notFound;
  const detail = useQuery({
    queryKey: [queryKey.requestPurchases.requestPurchase, uuid],
    // Mesma chave e mesmo formato do detalhe da Solicitação (o conteúdo, sem o envelope).
    queryFn: async () => (await getRequestPurchase(uuid as string)).data,
    enabled: !!uuid,
    retry: false,
  });
  const purchase = detail.data as { uuid: string; stage?: PurchaseStage } | undefined;

  useEffect(() => {
    if (!uuid) {
      navigate(purchaseOrderViewPath('aprovar'), { replace: true });
      return;
    }
    if (purchase) {
      navigate(stagePath(purchase.stage ?? 'ordem', purchase.uuid), { replace: true });
      return;
    }
    if (detail.isError) {
      toaster.warning({ title: notFound, duration: 7000 });
      navigate(purchaseOrderViewPath('aprovar'), { replace: true });
    }
  }, [uuid, purchase, detail.isError, navigate, notFound]);

  return (
    <Flex justify="center" py={10} role="status" aria-busy="true">
      <Spinner color="green.600" />
    </Flex>
  );
}
