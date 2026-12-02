// src/pages/Administrativo/Cotacoes/prototype/quotationEntity.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 4) — a COTAÇÃO como
// entidade própria: tipos, caminhos e chamadas. Chama rotas
// `/prototype/quotations*` e `/request-purchases/{uuid}/prototype/accept-and-quote`,
// que só existem nos dados de demonstração (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`).
// Regras puras em `quotationEntityRules.ts` e `quotationAward.ts` (com teste).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { GeneratedOrder } from '../../Solicitacao/prototype/generateOrders';
import type { PurchaseOrderFlowProfile } from '../../Solicitacao/prototype/purchaseOrderSteps';
import { PURCHASE_ORDERS_PATH } from '../../OrdensCompra/purchaseOrderViews';

import type { AwardOrder } from './quotationAward';
import type { QuotationEntityStatus, QuotationListRow } from './quotationEntityRules';

/** Lista, nova e detalhe da Cotação (ao lado da lista das Ordens, no mesmo módulo). */
export const QUOTATION_ENTITY_PATH = `${PURCHASE_ORDERS_PATH}/cotacoes`;
export const QUOTATION_NEW_PATH = `${QUOTATION_ENTITY_PATH}/nova`;
export const quotationEntityPath = (uuid: string) => `${QUOTATION_ENTITY_PATH}/${uuid}`;

/** Aba Cotações da Solicitação (para o link "Solicitação de origem"). */
export const requestViewPath = (uuid: string) => `/administrativo/solicitacao/${uuid}/visualizar`;

export interface QuotationEntitySummary extends QuotationListRow {
  uuid: string;
  status: QuotationEntityStatus;
  /** Solicitação de origem; `null` = Cotação direta (sem Solicitação). */
  origin: { uuid: string; code: string; description: string } | null;
  farm: { uuid: string; description: string };
  buyer: { uuid: string; name: string } | null;
  /** Operação (a mesma da Onda 2), obrigatória na Cotação. */
  operation: { uuid: string; name: string } | null;
  date: string;
  /** Prazo de resposta dos fornecedores. */
  deadline: string | null;
  /** Fornecedores convidados e quantos responderam. */
  invited: number;
  answered: number;
  /** Menor valor final entre as respostas (com o fornecedor). */
  lowest: { value: number; provider: string } | null;
  orders_count: number;
  flow_profile: PurchaseOrderFlowProfile;
}

export interface QuotationEntityItem {
  uuid: string;
  product: string | null;
  description: string;
  quantity: number;
}

/**
 * Ordem gerada pela Cotação (a Cotação mostra as Ordens; a Ordem mostra a Cotação). Mesmo formato
 * do antigo `GeneratedOrder` da Solicitação, para reaproveitar `itemCoverage`.
 */
export interface QuotationGeneratedOrder extends GeneratedOrder {
  status: number;
  total: number;
}

export interface QuotationEntity extends QuotationEntitySummary {
  /**
   * Registro de apoio (`uuid` de Solicitação) com os itens e as respostas dos fornecedores: a aba de
   * cotações, o mapa e o envio (Onda 3) trabalham por ele. Na Cotação que veio de uma Solicitação, é a
   * própria Solicitação; na direta, um registro oculto (não aparece nas listas). Só no protótipo.
   */
  support_uuid: string;
  finished_at: string | null;
  /** Onda 5 (02/12/2026): "Cancelar cotação" (só enquanto não finalizada), com a justificativa. */
  cancelled_at?: string | null;
  cancel_note?: string | null;
  items: QuotationEntityItem[];
  orders: QuotationGeneratedOrder[];
}

export const quotationEntityQueryKey = {
  list: ['prototype-quotations'] as const,
  detail: (uuid: string) => ['prototype-quotations', uuid] as const,
};

// Resposta no envelope de sempre da API: `{ data: ... }`.
export async function fetchQuotations(): Promise<QuotationEntitySummary[]> {
  const { data } = await api.V2.get<{ data: QuotationEntitySummary[] }>('/prototype/quotations');
  return data.data ?? [];
}

export async function fetchQuotation(uuid: string): Promise<QuotationEntity> {
  const { data } = await api.V2.get<{ data: QuotationEntity }>(`/prototype/quotations/${uuid}`);
  return data.data;
}

export interface DirectQuotationPayload {
  description: string;
  farm_uuid: string;
  operation_uuid: string;
  deadline: string | null;
  provider_uuids: string[];
  items: { description: string; quantity: number }[];
}

/** Cotação direta (sem Solicitação, fluxo 2 da reunião). */
export async function createDirectQuotation(payload: DirectQuotationPayload): Promise<QuotationEntity> {
  const { data } = await api.V2.post<{ data: QuotationEntity }>('/prototype/quotations', payload);
  return data.data;
}

/** "Finalizar e gerar ordens": uma Ordem por fornecedor escolhido, com o preço cotado. */
export async function finishQuotation(uuid: string, orders: AwardOrder[]): Promise<QuotationEntity> {
  const { data } = await api.V2.post<{ data: QuotationEntity }>(`/prototype/quotations/${uuid}/finish`, {
    orders: orders.map((order) => ({ quotation_uuid: order.quotation_uuid, items: order.items })),
  });
  return data.data;
}

/** "Cancelar cotação" (Onda 5, sobra da Onda 4): a Cotação fica Cancelada e deixa de receber respostas. */
export async function cancelQuotation(uuid: string, justify: string): Promise<QuotationEntity> {
  const { data } = await api.V2.post<{ data: QuotationEntity }>(`/prototype/quotations/${uuid}/cancel`, { justify });
  return data.data;
}

export interface AcceptAndQuotePayload {
  provider_uuids: string[];
  operation_uuid: string;
  deadline: string | null;
}

/** Solicitação → "Aceitar e cotar": nasce a Cotação e a Solicitação fica "Convertida em cotação". */
export function acceptAndQuote(requestUuid: string, payload: AcceptAndQuotePayload) {
  return api.V2.post(`/request-purchases/${requestUuid}/prototype/accept-and-quote`, payload);
}
