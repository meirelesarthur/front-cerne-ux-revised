// src/pages/Administrativo/Solicitacao/requestPurchaseViewRules.ts
// -----------------------------------------------------------------------------
// Regras puras da visualização da Solicitação (execução 081, T-081-FE-05).
// -----------------------------------------------------------------------------

import { requestPurchaseStatus } from '@/constants/RequestPurchases/request-purchase-status';

import type { RequestClassification } from '@/@types/v2/RequestPurchases';

// Rótulo da classificação do rateio (`null`/ausente = "Não Classificado").
export function classificationLabel(
  classification: RequestClassification | null | undefined,
  labels: Record<RequestClassification, string>
): string {
  return labels[classification ?? 'N'] ?? labels.N;
}

// A seção "Recebimento" só aparece depois da compra recebida (status 8).
export function showReceiptSection(status: number | undefined): boolean {
  return status === requestPurchaseStatus.compraRecebida;
}

// 29/12/2026 (front oficial) — a seção "Autorização" só aparece com algum dado de autorização (a duração
// existe sempre e, sozinha, não abre a aba).
export function hasAuthorizationData(data: {
  authorizer?: { name?: string | null } | null;
  authorization_date?: string | null;
  final_justification?: string | null;
  classification?: RequestClassification | null;
  financial_due_date?: string | null;
  finalization_note?: string | null;
}): boolean {
  return (
    !!data.authorizer?.name ||
    !!data.authorization_date ||
    !!data.final_justification ||
    !!data.financial_due_date ||
    !!data.finalization_note ||
    (!!data.classification && data.classification !== 'N')
  );
}

// 29/12/2026 (front oficial) — a aba Cotações só aparece com ao menos uma cotação ou com o pedido na etapa
// Cotação.
export function showQuotationsTab(
  data: { stage?: string | null; quotations_count?: number | null } | null | undefined
): boolean {
  if (!data) return false;
  return (data.quotations_count ?? 0) > 0 || data.stage === 'cotacao';
}

const QUOTING_STATUS: readonly number[] = [requestPurchaseStatus.cotacaoEmAndamento, requestPurchaseStatus.analisarProcesso];
const BOUGHT_STATUS: readonly number[] = [requestPurchaseStatus.compraEfetuada, requestPurchaseStatus.compraRecebida];

// 29/12/2026 (front oficial, `finishBlock` da API) — "Finalizar" só com a compra andada: Cotação em andamento com
// proposta aprovada, ou Ordem com a compra efetuada ou recebida. Na etapa Solicitação não aparece.
export function canFinishRequest(
  data: { stage?: string | null; status: number; approved_quotations_count?: number | null } | null | undefined
): boolean {
  if (!data) return false;
  if (data.stage === 'ordem') return BOUGHT_STATUS.includes(data.status);
  return data.stage === 'cotacao' && QUOTING_STATUS.includes(data.status) && (data.approved_quotations_count ?? 0) > 0;
}

// 29/12/2026 (front oficial) — pedido anterior à Operação: abre só para leitura.
export function isLegacyWithoutOperation(request: { operation?: unknown } | null | undefined): boolean {
  return !!request && !request.operation;
}
