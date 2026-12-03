// src/pages/Fiscal/prototype/changeLogService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F1, 02/12/2026; não portar enquanto a API não existir) — registro de alterações (base
// da ESP-04): ler o histórico de um registro (C-04) ou o geral (T-21, F10) e gravar uma alteração com vigência
// e motivo. Só existe no simulador (`mocks/dev-api/handlers/changeLogDemo.ts`), com `FISCAL_PROTOTYPE`; a API
// de verdade reaproveita a auditoria que já grava (ESP-04, regra 10).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { ChangeArea, ChangeLogEntry, ChangeLogFilter, ChangeValue } from '@/utils/changeLogRules';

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
