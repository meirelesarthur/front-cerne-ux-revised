// src/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParametersService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (Onda 6, 02/12/2026) — caminhos, chaves e chamadas das três
// parametrizações de compra (Fluxo de compra, Faixas de cotação e Alçadas de
// aprovação). As rotas `/prototype/purchase-parameters/*` só existem nos dados
// de demonstração (`mocks/dev-api/handlers/purchaseParametersDemo.ts`).
// Regras puras em `purchaseParameters.ts` e `approvers.ts` (com teste).
// Fusão com Autorizadores (02/12/2026): o cadastro de Aprovadores (lista e
// ficha, com CRUD nos dados de demonstração) substitui Cadastros Base ›
// Pessoas › Autorizadores (`cad-pes-aut`), que sai do menu com o protótipo.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { AutoApprovalRule } from '../../Solicitacao/prototype/autoApprovalWindow';
import type { PurchaseOrderFlowProfile } from '../../Solicitacao/prototype/purchaseOrderSteps';
import { PURCHASE_ORDERS_PATH } from '../purchaseOrderViews';

import type { ApprovalSimulationKind } from '@/utils/approvalSimulator';

import type { Approver, ExcludedApproverReason } from './approvers';
import { type ApprovalRule, bandStart, type FinishRoute, type QuoteBand } from './purchaseParameters';

/** Telas do grupo "Parametrizações" (menu Suprimentos). */
export const FLOW_SETTINGS_PATH = `${PURCHASE_ORDERS_PATH}/parametros`;
export const QUOTE_BANDS_PATH = `${FLOW_SETTINGS_PATH}/faixas-de-cotacao`;
export const APPROVAL_TIERS_PATH = `${FLOW_SETTINGS_PATH}/alcadas`;
/** 02/12/2026: Aprovadores (lista e ficha), no lugar de `/cadastros-base/autorizadores`. */
export const APPROVERS_PATH = `${FLOW_SETTINGS_PATH}/aprovadores`;
export const APPROVER_NEW_PATH = `${APPROVERS_PATH}/novo`;
export const approverPath = (userUuid: string) => `${APPROVERS_PATH}/${userUuid}`;

const BASE = '/prototype/purchase-parameters';

export const purchaseParametersQueryKey = {
  flow: ['prototype-purchase-parameters', 'flow'] as const,
  quoteBands: ['prototype-purchase-parameters', 'quote-bands'] as const,
  approvalRules: ['prototype-purchase-parameters', 'approval-rules'] as const,
  approvers: ['prototype-purchase-parameters', 'approvers'] as const,
  approverOptions: ['prototype-purchase-parameters', 'approver-options'] as const,
};

export interface FlowParameters {
  profile: PurchaseOrderFlowProfile;
  auto_approval: AutoApprovalRule;
}

/** Resposta do salvar: quantas cotações abertas ou em análise passaram ao perfil novo (29/12/2026). */
export interface SavedFlowParameters extends FlowParameters {
  pending_moved?: number;
}

/** Pessoas (usuários) e fazendas que a ficha do Aprovador oferece. */
export interface ApproverOptions {
  people: { uuid: string; name: string }[];
  farms: { uuid: string; description: string }[];
}

/** O que a ficha grava (o nome vem da pessoa). */
export type ApproverPayload = Omit<Approver, 'name'>;

// Resposta no envelope de sempre da API: `{ data: ... }`.
export async function fetchFlowParameters(): Promise<FlowParameters> {
  const { data } = await api.V2.get<{ data: FlowParameters }>(`${BASE}/flow`);
  return data.data;
}

export async function saveFlowParameters(payload: FlowParameters): Promise<SavedFlowParameters> {
  const { data } = await api.V2.put<{ data: SavedFlowParameters }>(`${BASE}/flow`, payload);
  return data.data;
}

export async function fetchQuoteBands(): Promise<QuoteBand[]> {
  const { data } = await api.V2.get<{ data: QuoteBand[] }>(`${BASE}/quote-bands`);
  return data.data ?? [];
}

/**
 * Onda F10 da fila fiscal (03/12/2026): motivo (opcional) e "vale a partir de" da versão nova (C-04 e C-15). Sem
 * eles, vale hoje.
 */
export interface VersionMeta {
  reason?: string | null;
  effective_from?: string | null;
}

export async function saveQuoteBands(bands: QuoteBand[], meta: VersionMeta = {}): Promise<QuoteBand[]> {
  const { data } = await api.V2.put<{ data: QuoteBand[] }>(`${BASE}/quote-bands`, { bands, ...meta });
  return data.data ?? [];
}

export async function fetchApprovalRules(): Promise<ApprovalRule[]> {
  const { data } = await api.V2.get<{ data: ApprovalRule[] }>(`${BASE}/approval-rules`);
  return data.data ?? [];
}

export async function saveApprovalRules(rules: ApprovalRule[], meta: VersionMeta = {}): Promise<ApprovalRule[]> {
  const { data } = await api.V2.put<{ data: ApprovalRule[] }>(`${BASE}/approval-rules`, { rules, ...meta });
  return data.data ?? [];
}

/** F10: em vigor desde e alterações agendadas de cada parametrização. */
export interface ParameterSchedule {
  in_force_from: string | null;
  scheduled: { effective_from: string; at: string }[];
}

export interface PurchaseParametersSchedule {
  quote_bands: ParameterSchedule;
  approval_rules: ParameterSchedule;
  /** Compras aguardando aprovação agora (seguem com a alçada de quando foram enviadas). */
  awaiting_approval: number;
}

export const purchaseParametersF10QueryKey = {
  schedule: ['prototype-purchase-parameters', 'schedule'] as const,
  simulation: ['prototype-purchase-parameters', 'simulation'] as const,
};

export async function fetchParametersSchedule(): Promise<PurchaseParametersSchedule> {
  const { data } = await api.V2.get<{ data: PurchaseParametersSchedule }>(`${BASE}/schedule`);
  return data.data;
}

/** F10: a resposta do simulador (a mesma decisão do envio da Cotação e da Ordem avulsa). */
export interface ApprovalSimulationView {
  kind: ApprovalSimulationKind;
  requester: { uuid: string; name: string };
  route: FinishRoute;
  value: number;
  on: string;
  profile: PurchaseOrderFlowProfile;
  auto: AutoApprovalRule & { used: number; start: string };
  band: { from: number | null; to: number | null } | null;
  required: number;
  /** `has_chain` = falso: não consegue começar a rodada (falta encarregado acima dele). */
  approvers: { uuid: string; name: string; has_chain: boolean }[];
  excluded: { uuid: string; name: string; reason?: ExcludedApproverReason }[];
  /** `null` = não se aplica à Ordem avulsa. */
  quotes_required: number | null;
  science: boolean;
  /** Quem dá a ciência. */
  science_by: { uuid: string; name: string }[];
  science_counts_as_approval: boolean;
  rules_from: string | null;
}

export interface ApprovalSimulationQuery {
  value: number;
  operation_type_uuid: string;
  farm_uuid: string;
  /** AAAA-MM-DD (hoje ou futura). */
  date: string;
  kind: ApprovalSimulationKind;
  /** Vazio = o usuário logado. */
  requester_uuid?: string;
}

export async function simulateApprovalRoute(query: ApprovalSimulationQuery): Promise<ApprovalSimulationView> {
  const { data } = await api.V2.get<{ data: ApprovalSimulationView }>('/prototype/purchase-orders/approval-simulation', {
    ...query,
  });
  return data.data;
}

/** Cadastro de Aprovadores (ativos e inativos). */
export async function fetchApprovers(): Promise<Approver[]> {
  const { data } = await api.V2.get<{ data: Approver[] }>(`${BASE}/approvers`);
  return data.data ?? [];
}

export async function fetchApproverOptions(): Promise<ApproverOptions> {
  const { data } = await api.V2.get<{ data: ApproverOptions }>(`${BASE}/approver-options`);
  return data.data ?? { people: [], farms: [] };
}

export async function createApprover(payload: ApproverPayload): Promise<Approver> {
  const { data } = await api.V2.post<{ data: Approver }>(`${BASE}/approvers`, payload);
  return data.data;
}

export async function updateApprover(userUuid: string, payload: ApproverPayload): Promise<Approver> {
  const { data } = await api.V2.put<{ data: Approver }>(`${BASE}/approvers/${userUuid}`, payload);
  return data.data;
}

export async function deleteApprover(userUuid: string): Promise<void> {
  await api.V2.delete(`${BASE}/approvers/${userUuid}`);
}

/**
 * Texto de uma faixa ("Até R$ X", "De R$ X a R$ Y", "Acima de R$ X"), com os modelos do i18n. Desde 07/12/2026 o
 * "De" mostra onde a faixa começa de fato, um centavo acima do fim da anterior (`bandStart`: "De R$ 10.000,01 a
 * R$ 50.000,00"); "Acima de" segue com o fim da anterior ("Acima de R$ 50.000,00").
 */
export function bandLabel(
  range: { from: number | null; to: number | null },
  templates: { upTo: string; between: string; above: string; any: string },
  money: (value: number) => string
): string {
  if (range.from === null && range.to === null) return templates.any;
  if (range.from === null) return templates.upTo.replace('{value}', money(range.to ?? 0));
  if (range.to === null) return templates.above.replace('{value}', money(range.from));
  return templates.between.replace('{from}', money(bandStart(range.from))).replace('{to}', money(range.to));
}
