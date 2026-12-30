// src/pages/Fiscal/Complementar/complementaryService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026, front oficial; não portar enquanto a API não existir) — chamadas da nota complementar
// a partir da NF-e de origem. Hoje responde o simulador (`mocks/dev-api/handlers/nfeDemo.ts`); a emissão é a da NF-e.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type {
  ComplementaryCheckResult,
  ComplementaryPayload,
  ComplementarySaved,
  ComplementarySource,
} from '@/@types/v2/ComplementaryNfe';
import type { Response } from '@/@types/response-api';

import type { NfeAuthor } from '@/pages/Fiscal/prototype/nfeService';

const BASE = '/prototype/complements';

export const complementaryQueryKey = {
  source: 'prototype-complementary-source',
  saved: 'prototype-complementary',
} as const;

export async function getComplementarySource(nfeUuid: string): Promise<ComplementarySource> {
  const { data } = await api.V2.get<Response<ComplementarySource>>(`${BASE}/sources/nfe/${nfeUuid}`);
  return data.data;
}

/** Confere sem gravar: problemas por linha e avisos de prazo. */
export async function checkComplementary(
  payload: ComplementaryPayload
): Promise<ComplementaryCheckResult> {
  const { data } = await api.V2.post<Response<ComplementaryCheckResult>>(`${BASE}/check`, payload);
  return data.data;
}

export async function createComplementary(
  payload: ComplementaryPayload,
  author: NfeAuthor
): Promise<ComplementarySaved> {
  const { data } = await api.V2.post<Response<ComplementarySaved>>(BASE, { ...payload, author });
  return data.data;
}

export async function getComplementary(uuid: string): Promise<ComplementarySaved> {
  const { data } = await api.V2.get<Response<ComplementarySaved>>(`${BASE}/${uuid}`);
  return data.data;
}
