// src/pages/Administrativo/Solicitacao/prototype/prototypeActions.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (lote 4 — F4) — ações simuladas da Solicitação. Chamam rotas
// `/request-purchases/{uuid}/prototype/*` que SÓ existem nos dados de
// demonstração (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`) e mudam o pedido
// na memória (recarregar a página volta ao estado inicial).
// Decisão do dono (02/12/2026, objeto único): ~~registrar recebimento, cancelar
// saldo e cancelar item na Solicitação (26/11)~~ — são da etapa Ordem
// (`OrdensCompra/prototype/purchaseOrderEntity.ts`).
// 29/12/2026 (front oficial): ~~`reopenPrototypeOrder`~~ (a Solicitação encerrada
// não reabre) e ~~`setPrototypeRequestOperation`~~ (a Operação vai no POST/PUT da
// própria Solicitação, `operation_uuid`).
// -----------------------------------------------------------------------------

import api from '@/services/api';

const base = (uuid: string) => `/request-purchases/${uuid}/prototype`;

/**
 * "Adicionar fornecedor" na aba de cotações (Onda 5, 02/12/2026, sobra da Onda 4): com o protótipo,
 * grava nos dados de demonstração (o fornecedor entra "Aguardando"); sem ele, segue a API real.
 */
export function addPrototypeQuotationProvider(uuid: string, providerUuid: string) {
  return api.V2.post(`${base(uuid)}/add-provider`, { provider_uuid: providerUuid });
}
