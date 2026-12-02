// src/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParametersService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (Onda 6, 02/12/2026) — caminhos, chaves e chamadas das três
// parametrizações de compra (Fluxo de compra, Faixas de cotação e Alçadas de
// aprovação). As rotas `/prototype/purchase-parameters/*` só existem nos dados
// de demonstração (`mocks/dev-api/handlers/purchaseParametersDemo.ts`).
// Regras puras em `purchaseParameters.ts` (com teste).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { AutoApprovalRule } from '../../Solicitacao/prototype/autoApprovalWindow';
import type { PurchaseOrderFlowProfile } from '../../Solicitacao/prototype/purchaseOrderSteps';
import { PURCHASE_ORDERS_PATH } from '../purchaseOrderViews';

import type { ApprovalRule, QuoteBand } from './purchaseParameters';

/** Telas do grupo "Parametrizações" (menu Suprimentos). */
export const FLOW_SETTINGS_PATH = `${PURCHASE_ORDERS_PATH}/parametros`;
export const QUOTE_BANDS_PATH = `${FLOW_SETTINGS_PATH}/faixas-de-cotacao`;
export const APPROVAL_TIERS_PATH = `${FLOW_SETTINGS_PATH}/alcadas`;

const BASE = '/prototype/purchase-parameters';

export const purchaseParametersQueryKey = {
  flow: ['prototype-purchase-parameters', 'flow'] as const,
  quoteBands: ['prototype-purchase-parameters', 'quote-bands'] as const,
  approvalRules: ['prototype-purchase-parameters', 'approval-rules'] as const,
  approvers: ['prototype-purchase-parameters', 'approvers'] as const,
};

export interface FlowParameters {
  profile: PurchaseOrderFlowProfile;
  auto_approval: AutoApprovalRule;
}

/** Quem pode aprovar (no produto, os Autorizadores de `cad-pes-aut`). */
export interface ApproverOption {
  uuid: string;
  name: string;
  role: string;
}

// Resposta no envelope de sempre da API: `{ data: ... }`.
export async function fetchFlowParameters(): Promise<FlowParameters> {
  const { data } = await api.V2.get<{ data: FlowParameters }>(`${BASE}/flow`);
  return data.data;
}

export async function saveFlowParameters(payload: FlowParameters): Promise<FlowParameters> {
  const { data } = await api.V2.put<{ data: FlowParameters }>(`${BASE}/flow`, payload);
  return data.data;
}

export async function fetchQuoteBands(): Promise<QuoteBand[]> {
  const { data } = await api.V2.get<{ data: QuoteBand[] }>(`${BASE}/quote-bands`);
  return data.data ?? [];
}

export async function saveQuoteBands(bands: QuoteBand[]): Promise<QuoteBand[]> {
  const { data } = await api.V2.put<{ data: QuoteBand[] }>(`${BASE}/quote-bands`, { bands });
  return data.data ?? [];
}

export async function fetchApprovalRules(): Promise<ApprovalRule[]> {
  const { data } = await api.V2.get<{ data: ApprovalRule[] }>(`${BASE}/approval-rules`);
  return data.data ?? [];
}

export async function saveApprovalRules(rules: ApprovalRule[]): Promise<ApprovalRule[]> {
  const { data } = await api.V2.put<{ data: ApprovalRule[] }>(`${BASE}/approval-rules`, { rules });
  return data.data ?? [];
}

export async function fetchApprovers(): Promise<ApproverOption[]> {
  const { data } = await api.V2.get<{ data: ApproverOption[] }>(`${BASE}/approvers`);
  return data.data ?? [];
}

/** Texto de uma faixa ("Até R$ X", "De R$ X a R$ Y", "Acima de R$ X"), com os modelos do i18n. */
export function bandLabel(
  range: { from: number | null; to: number | null },
  templates: { upTo: string; between: string; above: string; any: string },
  money: (value: number) => string
): string {
  if (range.from === null && range.to === null) return templates.any;
  if (range.from === null) return templates.upTo.replace('{value}', money(range.to ?? 0));
  if (range.to === null) return templates.above.replace('{value}', money(range.from));
  return templates.between.replace('{from}', money(range.from)).replace('{to}', money(range.to));
}
