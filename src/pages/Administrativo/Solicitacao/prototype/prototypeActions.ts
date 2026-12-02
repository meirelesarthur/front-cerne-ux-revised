// src/pages/Administrativo/Solicitacao/prototype/prototypeActions.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (lote 4 — F4) — ações simuladas da Solicitação. Chamam rotas
// `/request-purchases/{uuid}/prototype/*` que SÓ existem nos dados de
// demonstração (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`) e mudam o pedido
// na memória (recarregar a página volta ao estado inicial). Os nomes dos campos
// seguem o documento do desenvolvedor; a API de verdade é outra conversa.
// Decisão do dono (02/12/2026, objeto único): ~~registrar recebimento, cancelar
// saldo e cancelar item na Solicitação (`receipt`, `cancel-balance`,
// `cancel-item`, 26/11)~~ — são da etapa Ordem (`OrdensCompra/prototype/purchaseOrderEntity.ts`);
// aqui ficam reabrir, adicionar fornecedor e a Operação da Solicitação.
// -----------------------------------------------------------------------------

import api from '@/services/api';

// ~~`PrototypeReceiptPayload` ("Registrar recebimento": NF + quantidade por item)~~ — decisão do dono de
// 02/12/2026: o saldo da Ordem só baixa pela nota vinculada (`OrdensCompra/prototype/purchaseOrderEntity.ts`,
// `linkPurchaseOrderInvoice`); a chegada física virou a "Conferência física".

const base = (uuid: string) => `/request-purchases/${uuid}/prototype`;

// ~~Solicitação gera Ordens de compra (26/11, `generate-orders`)~~ — saiu na Onda 4 (01/12/2026):
// as Ordens nascem da Cotação (`Cotacoes/prototype/quotationEntity.ts`, `finishQuotation`).

export function reopenPrototypeOrder(uuid: string, justify: string) {
  return api.V2.post(`${base(uuid)}/reopen`, { justify });
}

/**
 * "Adicionar fornecedor" na aba de cotações (Onda 5, 02/12/2026, sobra da Onda 4): com o protótipo,
 * grava nos dados de demonstração (o fornecedor entra "Aguardando"); sem ele, segue a API real.
 */
export function addPrototypeQuotationProvider(uuid: string, providerUuid: string) {
  return api.V2.post(`${base(uuid)}/add-provider`, { provider_uuid: providerUuid });
}

/**
 * Decisão do dono (02/12/2026): o "tipo" da Solicitação é a OPERAÇÃO. O serviço de produção
 * (`request-purchase-service.ts`) ainda não manda `operation_uuid`; no protótipo, a Operação vai logo
 * depois de criar ou salvar, por esta rota (que também grava o tipo legado derivado). Proposta para a
 * API: `operation_uuid` no POST/PUT de `/request-purchases`.
 */
export function setPrototypeRequestOperation(uuid: string, operationUuid: string) {
  return api.V2.post(`${base(uuid)}/operation`, { operation_uuid: operationUuid });
}
