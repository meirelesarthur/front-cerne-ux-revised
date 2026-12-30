// src/services/v2/IbsCbsDefaults/ibs-cbs-default-service.ts
// Parâmetros de cálculo IBS/CBS da empresa (29/12/2026; mesmo contrato do front oficial):
//   GET /ibs-cbs-defaults          (`tax-rules_view`) → IbsCbsDefault
//   PUT /ibs-cbs-defaults          (`tax-rules_edit`) → IbsCbsDefault
//        422 `ibs_cbs_default.pair_not_found | .legacy_pair_not_found | .operation_not_found | .rpa_unavailable |
//        .reason_required`, ou erro por campo
//   GET /ibs-cbs-defaults/history  (`tax-rules_view`) → alterações, da mais nova para a mais antiga
//   GET /tax-reform/options/pairs  → pares CST x classe da cópia da empresa; aqui só os que valem hoje
// As recusas sobem como erro do axios; a tela lê `code` e `errors` (`ibsCbsDefaultErrors.ts`).

import api from '@/services/api';

import type { Response } from '@/@types/response-api';
import type {
  IbsCbsActivePair,
  IbsCbsDefault,
  IbsCbsDefaultHistoryEntry,
  IbsCbsDefaultPayload,
} from '@/@types/v2/IbsCbsDefaults';

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors: Record<string, unknown> | null;
  meta?: Record<string, unknown> | null;
}

interface PairRow {
  cst?: { uuid?: string; code?: string; name?: string | null } | null;
  classification?: { uuid?: string; code?: string; name?: string | null } | null;
  /** `false` = a regra ainda não vale. */
  current?: boolean;
}

async function getIbsCbsDefault(): Promise<Response<IbsCbsDefault>> {
  const { data } = await api.V2.get<Response<IbsCbsDefault>>('/ibs-cbs-defaults');
  return data;
}

async function saveIbsCbsDefault(payload: IbsCbsDefaultPayload): Promise<IbsCbsDefault> {
  const { data } = await api.V2.put<Envelope<IbsCbsDefault>>('/ibs-cbs-defaults', payload);
  return data.data;
}

async function listIbsCbsDefaultHistory(): Promise<IbsCbsDefaultHistoryEntry[]> {
  const { data } = await api.V2.get<Envelope<IbsCbsDefaultHistoryEntry[]>>('/ibs-cbs-defaults/history');
  return data.data ?? [];
}

/** Pares que valem hoje; `copyReady = false` quando a cópia da empresa ainda não está pronta. */
async function listActiveIbsCbsPairs(): Promise<{ items: IbsCbsActivePair[]; copyReady: boolean }> {
  const { data } = await api.V2.get<Envelope<PairRow[]>>('/tax-reform/options/pairs');
  const seen = new Set<string>();
  const items: IbsCbsActivePair[] = [];
  (data.data ?? []).forEach(({ cst, classification, current }) => {
    if (current === false || !cst?.uuid || !classification?.uuid) return;
    const key = `${cst.uuid}:${classification.uuid}`;
    if (seen.has(key)) return;
    seen.add(key);
    items.push({
      cst: { uuid: cst.uuid, code: String(cst.code ?? ''), description: cst.name ?? null },
      classification: {
        uuid: classification.uuid,
        code: String(classification.code ?? ''),
        description: classification.name ?? null,
      },
    });
  });
  return { items, copyReady: data.meta?.copy_ready !== false };
}

export { getIbsCbsDefault, listActiveIbsCbsPairs, listIbsCbsDefaultHistory, saveIbsCbsDefault };
