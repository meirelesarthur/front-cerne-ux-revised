// src/pages/Fiscal/prototype/returnService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F8, 03/12/2026; não portar enquanto a API não existir) — devolução a partir do documento
// (T-14, ESP-16): a nota de origem com o saldo de cada item (C-17), as Operações que a desfazem, os impostos na
// proporção e a emissão pelo mesmo fluxo da NF-e (F6). Hoje responde o simulador
// (`mocks/dev-api/handlers/returnsDemo.ts`); a regra é a de `utils/returnBalance.ts`, a mesma na tela e no simulador.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { ReturnSourceItem, ReturnSourceState, ReturnTaxes, ReturnTotals } from '@/utils/returnBalance';
import type { ReturnEffect, ReturnEffectsPreview } from '@/utils/returnEffects';

import type { Response } from '@/@types/response-api';

import type { NfeFreight } from './nfeService';
import type { ReturnKind } from './returnRules';

export {
  ENTRY_RETURN_ROUTE,
  RETURN_PARAM,
  type ReturnKind,
  returnPath,
  returnSourcePath,
  SALE_RETURN_ROUTE,
} from './returnRules';

const BASE = '/prototype/returns';

export const returnQueryKey = {
  source: 'prototype-return-source',
  detail: 'prototype-return',
} as const;

export interface ReturnPartner {
  uuid: string | null;
  name: string;
  document: string;
  uf: string | null;
}

export interface ReturnOperationOption {
  uuid: string;
  name: string;
  /** CFOP da Operação para o destino da devolução. */
  cfop: string | null;
}

export interface ReturnIssuer {
  uuid: string;
  name: string;
  uf: string | null;
  environment: 'producao' | 'homologacao';
  series: number | null;
}

/** `draft` (29/12/2026, front oficial): gravada e ainda não emitida; já reserva o saldo da origem. */
export type ReturnStatus = 'draft' | 'processing' | 'authorized' | 'rejected' | 'cancelled';

export interface ReturnLine {
  key: string;
  description: string;
  unit: string;
  quantity: number;
  unit_price: number;
  value: number;
  taxes: ReturnTaxes;
}

export interface ReturnView {
  uuid: string;
  kind: ReturnKind;
  source_uuid: string;
  source_label: string;
  number: number | null;
  series: number | null;
  status: ReturnStatus;
  /** Etapa do envio (só em `processing`). */
  transmission: 'sending' | 'waiting' | null;
  operation: { uuid: string; name: string };
  cfop: string | null;
  partner: ReturnPartner;
  partner_reason: string | null;
  issuer: ReturnIssuer | null;
  lines: ReturnLine[];
  totals: ReturnTotals;
  reason: string;
  notes: string;
  freight: NfeFreight;
  authorization: { access_key: string; protocol: string; authorized_at: string; environment: 'producao' | 'homologacao' } | null;
  cancellation: { at: string; by: string; reason: string; protocol: string } | null;
  /** O que a autorização fez no estoque e no título; vazio antes de autorizar. */
  effects: ReturnEffect[];
  /** O que a autorização faria; só na devolução em digitação. */
  effects_preview: ReturnEffectsPreview | null;
  created_at: string;
  created_by: string;
}

/** Item da origem com o que já foi devolvido e a descrição do documento. */
export type ReturnSourceLine = ReturnSourceItem & { supplier_description: string };

export interface ReturnSource {
  kind: ReturnKind;
  source: {
    uuid: string;
    label: string;
    number: string;
    series: string | null;
    access_key: string | null;
    partner: ReturnPartner;
    issued_at: string;
    farm: { uuid: string; name: string } | null;
    value: number;
    state: ReturnSourceState;
  };
  items: ReturnSourceLine[];
  /** Só as Operações cujo tipo desfaz o da origem (ESP-03, aceite 4). */
  operations: ReturnOperationOption[];
  default_operation_uuid: string | null;
  /** Parceiros para a troca (com permissão e motivo; ESP-16, regra 4). */
  partners: { uuid: string; name: string; document: string }[];
  issuer: ReturnIssuer | null;
  returns: ReturnView[];
}

export interface ReturnAuthor {
  name: string;
}

export interface ReturnInput {
  kind: ReturnKind;
  source_uuid: string;
  operation_uuid: string | null;
  quantities: Record<string, number | null>;
  partner_uuid: string | null;
  partner_reason: string;
  /** Só no protótipo: a API vai ler a permissão da sessão. */
  can_change_partner: boolean;
  reason: string;
  notes: string;
  freight: NfeFreight;
  author: ReturnAuthor;
}

/** A nota de origem com o saldo; `returnUuid` é a devolução aberta, cujo saldo reservado não conta em digitação. */
export async function getReturnSource(kind: ReturnKind, uuid: string, returnUuid?: string | null): Promise<ReturnSource> {
  const { data } = await api.V2.get<Response<ReturnSource>>(`${BASE}/source`, {
    kind,
    uuid,
    ...(returnUuid ? { return_uuid: returnUuid } : {}),
  });
  return data.data;
}

/**
 * Grava a devolução em digitação (confere de novo); `returnUuid` regrava a que já existe. A nota só é numerada na
 * transmissão.
 */
export async function saveReturn(input: ReturnInput, returnUuid?: string | null): Promise<ReturnView> {
  const body = { ...input, draft: true };
  const { data } = returnUuid
    ? await api.V2.put<Response<ReturnView>>(`${BASE}/${returnUuid}`, body)
    : await api.V2.post<Response<ReturnView>>(BASE, body);
  return data.data;
}

/** Confere de novo e transmite a devolução gravada (responde em `processing`; o GET conclui). */
export async function transmitReturn(uuid: string): Promise<ReturnView> {
  const { data } = await api.V2.post<Response<ReturnView>>(`${BASE}/${uuid}/transmit`, {});
  return data.data;
}

export async function getReturn(uuid: string): Promise<ReturnView> {
  const { data } = await api.V2.get<Response<ReturnView>>(`${BASE}/${uuid}`);
  return data.data;
}

/**
 * Cancela a devolução autorizada (motivo com os limites da NF-e); o saldo volta para a nota de origem. `canCancel` é
 * a permissão `nfe_edit` de quem pede (07/12/2026: a mesma do cancelamento da NF-e); sem ela, o simulador recusa.
 */
export async function cancelReturn(uuid: string, reason: string, author: ReturnAuthor, canCancel: boolean): Promise<ReturnView> {
  const { data } = await api.V2.post<Response<ReturnView>>(`${BASE}/${uuid}/cancel`, { reason, author, can_cancel: canCancel });
  return data.data;
}
