// src/pages/Fiscal/prototype/futureDeliveryService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F8, 03/12/2026; não portar enquanto a API não existir) — saldo de entrega futura (T-27,
// ESP-20): por fornecedor e por nota, comprado, recebido e saldo (C-17), as remessas vinculadas, o encerramento com
// motivo e as remessas que não acharam entrega futura. Hoje responde o simulador
// (`mocks/dev-api/handlers/futureDeliveryDemo.ts`); a regra é a de `utils/futureDeliveryBalance.ts`.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { FutureDeliveryItemFacts, FutureDeliveryStatus } from '@/utils/futureDeliveryBalance';

import type { Response } from '@/@types/response-api';

export const FUTURE_DELIVERY_ROUTE = '/administrativo/entrega-futura';

const BASE = '/prototype/future-deliveries';

export const futureDeliveryQueryKey = {
  list: 'prototype-future-deliveries',
} as const;

/** Situação na lista (as três da entrega futura e todas). */
export type FutureDeliveryFilterView = FutureDeliveryStatus | 'all';

export const FUTURE_DELIVERY_VIEWS: FutureDeliveryFilterView[] = ['open', 'concluded', 'closed', 'all'];

export interface FutureDeliveryFilter {
  view?: FutureDeliveryFilterView;
  supplier?: string;
  product?: string;
  harvest?: string;
}

export interface FutureDeliveryShipment {
  document_uuid: string;
  label: string;
  issued_at: string;
  at: string;
  by: string;
  lines: { item_key: string; product: string; unit: string; quantity: number }[];
  /** Estornada (29/12/2026, front oficial): fica no histórico, riscada, e não conta no recebido. `null` = vale. */
  reversed_at: string | null;
}

/** A nota de entrega futura com o saldo de cada item e as remessas. */
export interface FutureDeliveryDetail {
  uuid: string;
  label: string;
  document_uuid: string;
  supplier: { uuid: string | null; name: string; document: string };
  farm: { uuid: string; name: string } | null;
  issued_at: string;
  /**
   * A safra escolhida por quem lançou a nota de entrega futura (decisão do dono, 04/12/2026, presunção 16); `null`
   * quando não foi escolhida (como a safra da NF-e, é opcional).
   */
  harvest: string | null;
  value: number;
  status: FutureDeliveryStatus;
  items: FutureDeliveryItemFacts[];
  shipments: FutureDeliveryShipment[];
  concluded_at: string | null;
  closed: { at: string; by: string; reason: string } | null;
}

/** Remessa a lançar que não achou entrega futura com saldo (ESP-20, regra 3). */
export interface PendingShipment {
  document_uuid: string;
  label: string;
  supplier: { uuid: string | null; name: string };
  issued_at: string;
  product: string;
  quantity: number;
  unit: string;
}

/** O que falta receber de cada fornecedor (só as notas em aberto dos filtros). */
export interface FutureDeliverySupplierSummary {
  uuid: string | null;
  name: string;
  document: string;
  open_count: number;
  balances: { product: string; unit: string; balance: number }[];
}

export interface FutureDeliveryList {
  deliveries: FutureDeliveryDetail[];
  suppliers: FutureDeliverySupplierSummary[];
  pending: PendingShipment[];
  counts: Record<FutureDeliveryFilterView, number>;
  filters: { suppliers: { uuid: string; name: string }[]; products: string[]; harvests: string[] };
}

export interface FutureDeliveryAuthor {
  name: string;
}

export async function listFutureDeliveries(filter: FutureDeliveryFilter): Promise<FutureDeliveryList> {
  const { data } = await api.V2.get<Response<FutureDeliveryList>>(BASE, {
    view: filter.view,
    supplier: filter.supplier || undefined,
    product: filter.product || undefined,
    harvest: filter.harvest || undefined,
  });
  return data.data;
}

/**
 * Encerra o saldo com motivo (ESP-20, regra 6). A permissão vai no corpo só no protótipo; a API vai ler da sessão.
 */
export async function closeFutureDelivery(
  uuid: string,
  reason: string,
  canClose: boolean,
  author: FutureDeliveryAuthor
): Promise<FutureDeliveryDetail> {
  const { data } = await api.V2.post<Response<FutureDeliveryDetail>>(`${BASE}/${uuid}/close`, {
    reason,
    can_close: canClose,
    author,
  });
  return data.data;
}
