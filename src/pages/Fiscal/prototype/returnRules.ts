// src/pages/Fiscal/prototype/returnRules.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F8, 03/12/2026; não portar enquanto a API não existir) — caminhos da devolução a partir do
// documento (T-14, ESP-16), sem chamada à API: ficam fora de `returnService.ts` para o simulador usar sem importar o
// cliente HTTP. Sem item de menu: a devolução entra pela ação "Devolver" da nota de origem.
// -----------------------------------------------------------------------------

import { entryInvoicePath } from './receivedDocumentsRules';

/** Devolução de compra (a partir da nota de entrada) ou de venda (a partir da NF-e emitida). */
export type ReturnKind = 'entry' | 'sale';

/** Lista das NF-e emitidas (o mesmo `NFE_ROUTE` de `nfeService.ts`). */
const NFE_LIST_ROUTE = '/fiscal/nfe-emitidas';

export const ENTRY_RETURN_ROUTE = '/administrativo/doc-fiscal/:invoiceId/devolver';
export const SALE_RETURN_ROUTE = `${NFE_LIST_ROUTE}/:nfeId/devolver`;

/** Parâmetro da devolução já gravada (29/12/2026, front oficial). */
export const RETURN_PARAM = 'devolucao';

/** A tela da devolução; com `returnUuid`, abre a devolução já gravada. */
export function returnPath(kind: ReturnKind, sourceUuid: string, returnUuid?: string | null): string {
  const path =
    kind === 'entry'
      ? `/administrativo/doc-fiscal/${encodeURIComponent(sourceUuid)}/devolver`
      : `${NFE_LIST_ROUTE}/${encodeURIComponent(sourceUuid)}/devolver`;
  return returnUuid ? `${path}?${RETURN_PARAM}=${encodeURIComponent(returnUuid)}` : path;
}

/** Onde abre a nota de origem (a nota de entrada ou a NF-e emitida). */
export function returnSourcePath(kind: ReturnKind, sourceUuid: string): string {
  return kind === 'entry' ? entryInvoicePath({ document: sourceUuid }) : `${NFE_LIST_ROUTE}/${encodeURIComponent(sourceUuid)}`;
}
