// src/pages/Fiscal/prototype/receivedDocumentsRules.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7a, 03/12/2026; não portar enquanto a API não existir) — regras puras dos documentos
// recebidos (T-12, ESP-18), sem chamada à API: as visões da lista, os limites da manifestação e os caminhos da
// nota de entrada. Ficam fora de `receivedDocumentsService.ts` para o simulador usar sem importar o cliente HTTP.
// -----------------------------------------------------------------------------

export const RECEIVED_DOCUMENTS_ROUTE = '/fiscal/dfes';
export const ENTRY_INVOICE_ROUTE = '/administrativo/doc-fiscal/novo';

/** A nota de entrada do documento (e da ordem escolhida, quando vem da Ordem). */
export function entryInvoicePath(input: { document?: string | null; order?: string | null }): string {
  const params = new URLSearchParams();
  if (input.document) params.set('documento', input.document);
  if (input.order) params.set('ordem', input.order);
  const query = params.toString();
  return query ? `${ENTRY_INVOICE_ROUTE}?${query}` : ENTRY_INVOICE_ROUTE;
}

// 04/12/2026 (decisão do dono): o CT-e recebido não entra nesta lista; fica em Gestão Fiscal › CT-e › Manifestar CTe.
export type ReceivedKind = 'nfe' | 'nfse';
export type ManifestState = 'pending' | 'awareness' | 'confirmed' | 'unknown' | 'notPerformed';
export type ManifestEvent = Exclude<ManifestState, 'pending'>;
export const MANIFEST_EVENTS: readonly ManifestEvent[] = ['awareness', 'confirmed', 'unknown', 'notPerformed'];
/** A manifestação que pede justificativa (desconhecimento e operação não realizada, como hoje). */
export const MANIFEST_NEEDS_REASON: readonly ManifestEvent[] = ['unknown', 'notPerformed'];
/** Limites da justificativa da manifestação e do lote (os de hoje). */
export const MANIFEST_REASON_MIN = 15;
export const MANIFEST_REASON_MAX = 255;
export const MANIFEST_BATCH_MAX = 20;

// 04/12/2026 (decisão do dono, presunção 13): sai "Ignorar" (e a visão "Ignorados"); todo documento fica na fila até
// ser lançado.
// 29/12/2026 (front oficial): sai "Aguardando aprovação" (a nota de entrada não vai à alçada) e entra a visão pronta
// "Digitadas" (nota sem XML, em qualquer situação, sem contagem).
export type LaunchState = 'toLaunch' | 'draft' | 'divergent' | 'launched' | 'linked';
export type ReceivedView = 'pending' | 'divergent' | 'launched' | 'all' | 'manual';
export const RECEIVED_VIEWS: readonly ReceivedView[] = ['pending', 'divergent', 'launched', 'all', 'manual'];
/** Documentos por página da lista. */
export const RECEIVED_PER_PAGE = 20;

/** O documento está na fila "a lançar" (sai dela quando é lançado). */
export const isPendingLaunch = (state: LaunchState) => state === 'toLaunch' || state === 'draft' || state === 'divergent';

/** O documento já virou entrada (sozinho ou vinculado à ordem). */
export const isLaunched = (state: LaunchState) => state === 'launched' || state === 'linked';

/** Situações de cada visão da lista ("Digitadas" olha a origem do documento, não a situação). */
export function viewIncludes(view: ReceivedView, state: LaunchState, source: 'xml' | 'manual' = 'xml'): boolean {
  switch (view) {
    case 'pending':
      return isPendingLaunch(state);
    case 'divergent':
      return state === 'divergent';
    case 'manual':
      return source === 'manual';
    case 'launched':
      return isLaunched(state);
    default:
      return true;
  }
}
