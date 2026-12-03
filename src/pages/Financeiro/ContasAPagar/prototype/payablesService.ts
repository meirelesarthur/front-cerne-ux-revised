// src/pages/Financeiro/ContasAPagar/prototype/payablesService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7b, 03/12/2026; não portar enquanto a API não existir) — CONTAS A PAGAR: o título a pagar
// nascido da nota de entrada (ESP-19, aceite 6), do "Gerar financeiro" da Ordem de compra sem nota (ESP-25, regra 5)
// ou do lançamento direto. Um título tem N parcelas (na produção de hoje, cada parcela é uma despesa) e o rateio
// pela peça única C-18, com a conta contábil vinda da categoria (ESP-32, aceite 7). Chama rotas
// `/prototype/payables*` e `/prototype/purchase-orders/:uuid/financial`, que só existem nos dados de demonstração
// (`mocks/dev-api/handlers/payablesDemo.ts` e `purchaseOrdersDemo.ts`).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { PayableHistoryKind } from '@/@types/language/module-payables';
import type { Response, ResponsePagination } from '@/@types/response-api';
import type { ApportionmentLine } from '@/utils/apportionmentRules';
import type { EntryInstallment } from '@/utils/entryInvoiceFinance';
import type { PayableOrigin } from '@/utils/payableFromPurchase';

export const PAYABLES_ROUTE = '/financeiro/pagar';
export const payablePath = (uuid: string) => `${PAYABLES_ROUTE}/titulo/${uuid}`;

export const payablesQueryKey = {
  list: 'prototype-payables-list',
  detail: 'prototype-payable',
} as const;

export type PayableStatus = 'open' | 'partial' | 'paid';
export type PayableView = 'open' | 'paid' | 'all';

/** Referência curta do título (na nota, na ordem e no histórico). */
export interface PayableRef {
  uuid: string;
  code: string;
  origin: PayableOrigin;
}

export interface PayableRow {
  uuid: string;
  code: string;
  origin: PayableOrigin;
  /** Nota de entrada de origem: `uuid` do documento recebido (`null` = nota anterior aos documentos recebidos). */
  document: { uuid: string | null; label: string } | null;
  order: { uuid: string; code: string } | null;
  provider: { uuid: string; name: string };
  farm: { uuid: string; name: string } | null;
  value: number;
  balance: number;
  next_due: string | null;
  installments_count: number;
  status: PayableStatus;
}

export interface PayableInstallment extends EntryInstallment {
  status: 'open' | 'paid';
  paid_at: string | null;
}

export interface PayableHistoryEntry {
  kind: PayableHistoryKind;
  at: string;
  by: string;
  params: Record<string, string>;
}

export interface PayableDetail extends PayableRow {
  description: string;
  created_at: string;
  created_by: string;
  /** Parte dos itens de estoque (fora do rateio; entra no custo na saída). */
  stock: number;
  installments: PayableInstallment[];
  /** Rateio pela C-18, com a categoria completa (classificação e conta contábil). */
  apportionment: ApportionmentLine[];
  /** Quem ajustou as parcelas ou o rateio herdados ao gerar o título. */
  adjusted: { name: string; at: string } | null;
  history: PayableHistoryEntry[];
}

type ListEnvelope<T> = {
  success: boolean;
  message: string;
  data: T[];
  meta?: { total: number; per_page: number; current_page: number; last_page: number };
};

function toGrid<T>(data: ListEnvelope<T>): ResponsePagination<T[]> {
  return {
    success: data.success,
    message: data.message,
    data: {
      items: data.data,
      pagination: {
        total: data.meta?.total ?? data.data.length,
        count: data.data.length,
        per_page: data.meta?.per_page ?? data.data.length,
        current_page: data.meta?.current_page ?? 1,
        total_pages: data.meta?.last_page ?? 1,
      },
    },
  };
}

export async function listPayableRows(params: { page?: number; per_page?: number; search?: string; view?: PayableView }) {
  const { data } = await api.V2.get<ListEnvelope<PayableRow>>('/prototype/payables', {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
    view: params.view ?? 'open',
  });
  return toGrid(data);
}

export async function getPayable(uuid: string): Promise<PayableDetail> {
  const { data } = await api.V2.get<Response<PayableDetail>>(`/prototype/payables/${uuid}`);
  return data.data;
}

/** "Gerar financeiro" da ordem sem nota: as parcelas e o rateio revisados no diálogo (ESP-25, regra 5). */
export interface GenerateFinancialPayload {
  installments: EntryInstallment[];
  /** `origin`: "Do documento" (herdado da ordem) ou "Ajustado" (mudado no diálogo). */
  apportionment: { category_uuid: string; cost_center_uuid: string; value: number; percent: number; origin: 'document' | 'adjusted' }[];
  /** As parcelas ou o rateio herdados foram ajustados no diálogo (registra quem mudou). */
  adjusted: boolean;
  author: { name: string };
}

export async function generateOrderPayable(orderUuid: string, payload: GenerateFinancialPayload): Promise<PayableDetail> {
  const { data } = await api.V2.post<Response<PayableDetail>>(`/prototype/purchase-orders/${orderUuid}/financial`, payload);
  return data.data;
}
