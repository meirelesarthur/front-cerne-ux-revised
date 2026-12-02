// src/pages/Administrativo/Solicitacao/prototype/quotationSendService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (Onda 3, 01/12/2026) — envio da cotação ao fornecedor e histórico.
// Rotas que SÓ existem nos dados de demonstração
// (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`, na memória do navegador):
//   GET  /prototype/request-quotations/{uuid}/send-history
//   POST /prototype/request-quotations/{uuid}/send
// O backend real ainda vai definir o contrato (plano da reunião, Onda 3).
// -----------------------------------------------------------------------------

import api from '@/services/api';

export type QuotationSendChannel = 'email' | 'whatsapp';

export interface QuotationSendHistoryEntry {
  uuid: string;
  channel: QuotationSendChannel;
  contact_name: string;
  /** E-mail ou telefone para onde foi. */
  destination: string;
  sent_by: { uuid: string; name: string } | null;
  sent_at: string;
}

export interface QuotationSendPayload {
  channel: QuotationSendChannel;
  recipients: { name: string; email?: string; phone?: string }[];
  /** Só no e-mail: assunto e texto (o mesmo link para todos). */
  subject?: string;
  message?: string;
}

const base = (quotationUuid: string) => `/prototype/request-quotations/${quotationUuid}`;

export async function getQuotationSendHistory(quotationUuid: string): Promise<QuotationSendHistoryEntry[]> {
  const { data } = await api.V2.get<{ data: QuotationSendHistoryEntry[] }>(`${base(quotationUuid)}/send-history`);
  return data.data ?? [];
}

/** Envia (e-mail) ou registra (WhatsApp, ao abrir) e devolve o histórico atualizado. */
export async function sendQuotation(
  quotationUuid: string,
  payload: QuotationSendPayload
): Promise<QuotationSendHistoryEntry[]> {
  const { data } = await api.V2.post<{ data: QuotationSendHistoryEntry[] }>(`${base(quotationUuid)}/send`, payload);
  return data.data ?? [];
}
