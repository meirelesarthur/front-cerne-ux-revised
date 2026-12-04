// src/pages/Fiscal/prototype/changeLogService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F1, 02/12/2026; não portar enquanto a API não existir) — registro de alterações (base
// da ESP-04): ler o histórico de um registro (C-04) ou o geral (T-21, F10) e gravar uma alteração com vigência
// e motivo. Só existe no simulador (`mocks/dev-api/handlers/changeLogDemo.ts`), com `FISCAL_PROTOTYPE`; a API
// de verdade reaproveita a auditoria que já grava (ESP-04, regra 10).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type {
  ChangeArea,
  ChangeLogEntry,
  ChangeLogFilter,
  ChangeLogSettings,
  ChangeValue,
} from '@/utils/changeLogRules';

import type { Response } from '@/@types/response-api';

export const CHANGE_LOG_PATH = '/prototype/change-log';

export const changeLogQueryKey = { list: 'prototype-change-log' } as const;

export async function listChangeLog(filter: ChangeLogFilter = {}): Promise<ChangeLogEntry[]> {
  const { data } = await api.V2.get<Response<ChangeLogEntry[]>>(CHANGE_LOG_PATH, {
    area: filter.area || undefined,
    record_uuid: filter.record_uuid || undefined,
    author: filter.author || undefined,
    from: filter.from || undefined,
    to: filter.to || undefined,
  });
  return data.data ?? [];
}

export interface RecordChangePayload {
  area: ChangeArea;
  record_uuid: string;
  record_label: string;
  before: Record<string, ChangeValue>;
  after: Record<string, ChangeValue>;
  /** Ordem dos campos no histórico. */
  fields?: string[];
  reason: string | null;
  /** AAAA-MM-DD ("Vale a partir de"). */
  effective_from: string;
}

export async function recordChange(payload: RecordChangePayload): Promise<ChangeLogEntry> {
  const { data } = await api.V2.post<Response<ChangeLogEntry>>(CHANGE_LOG_PATH, payload);
  return data.data;
}

// ---- Onda F10 (03/12/2026): histórico geral, segunda checagem e restaurar -------------------------------------

/** Tela do histórico geral (Administrativo › Sistema). `?alteracao=<uuid>` abre a alteração. */
export const CHANGE_HISTORY_ROUTE = '/administrativo/historico-de-alteracoes';
export const changeHistoryPath = (entryUuid?: string | null) =>
  entryUuid ? `${CHANGE_HISTORY_ROUTE}?alteracao=${encodeURIComponent(entryUuid)}` : CHANGE_HISTORY_ROUTE;

export const changeLogF10QueryKey = {
  settings: 'prototype-change-log-settings',
  pending: 'prototype-change-log-pending',
} as const;

export interface ChangeLogSettingsView extends ChangeLogSettings {
  /** Áreas que se restauram pelo histórico (as outras, pelo próprio registro). */
  restorable_areas: ChangeArea[];
}

export async function getChangeLogSettings(): Promise<ChangeLogSettingsView> {
  const { data } = await api.V2.get<Response<ChangeLogSettingsView>>(`${CHANGE_LOG_PATH}/settings`);
  return data.data;
}

export async function saveChangeLogSettings(settings: ChangeLogSettings): Promise<ChangeLogSettingsView> {
  const { data } = await api.V2.put<Response<ChangeLogSettingsView>>(`${CHANGE_LOG_PATH}/settings`, settings);
  return data.data;
}

/** Fila "Aguardando aprovação" (mais nova primeiro). */
export async function listPendingChanges(): Promise<ChangeLogEntry[]> {
  const { data } = await api.V2.get<Response<ChangeLogEntry[]>>(`${CHANGE_LOG_PATH}/pending`);
  return data.data ?? [];
}

export async function reviewPendingChange(uuid: string, decision: 'approve' | 'reject'): Promise<ChangeLogEntry> {
  const { data } = await api.V2.post<Response<ChangeLogEntry>>(`${CHANGE_LOG_PATH}/pending/${uuid}/${decision}`, {});
  return data.data;
}

export interface RestoreVersionPayload {
  area: ChangeArea;
  record_uuid: string;
  version: number;
  reason: string | null;
  effective_from: string;
}

/** Restaurar grava uma versão nova; com a segunda checagem, ela espera a aprovação (`pending`). */
export async function restoreVersion(payload: RestoreVersionPayload): Promise<ChangeLogEntry & { pending: boolean }> {
  const { data } = await api.V2.post<Response<ChangeLogEntry & { pending: boolean }>>(`${CHANGE_LOG_PATH}/restore`, payload);
  return data.data;
}

/** "Abrir o registro": a tela de cada área (o detalhe quando existe; a lista quando o registro não tem página). */
export function changeRecordPath(area: ChangeArea, recordUuid: string): string {
  const id = encodeURIComponent(recordUuid);
  switch (area) {
    case 'operation':
      return `/cadastros-base/operacoes/${id}`;
    case 'operation_type':
      return `/cadastros-base/tipos-de-operacao/${id}`;
    case 'issuer':
      return `/cadastros-base/emissores/${id}`;
    case 'note_message':
      return `/cadastros-base/mensagens-da-nota/${id}`;
    case 'tax_rule':
      return '/cadastros-base/regras-fiscais';
    case 'product_fiscal':
      return `/cadastros-base/produtos/${id}`;
    case 'purchase_parameters':
      return '/administrativo/ordens-de-compra/parametros/faixas-de-cotacao';
    case 'approval_tier':
      return '/administrativo/ordens-de-compra/parametros/alcadas';
    case 'profile':
      return `/cadastros-base/perfil/${id}`;
    case 'financial_category':
      return `/cadastros-base/categorias/${id}`;
    case 'cost_center':
      return `/cadastros-base/centros-custo/${id}/detalhe`;
    case 'chart_of_accounts':
      return `/cadastros-base/plano-de-contas/${id}`;
    default:
      return CHANGE_HISTORY_ROUTE;
  }
}
