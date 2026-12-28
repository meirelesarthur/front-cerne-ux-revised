// src/pages/CadastrosBase/TiposOcorrencia/occurrenceTypeService.ts
// PROTÓTIPO (28/12/2026; não portar) — chamadas do cadastro de Tipos de ocorrência. Só o simulador responde
// (`mocks/dev-api/handlers/occurrenceTypesDemo.ts`, `/prototype/occurrence-types`).

import api from '@/services/api';

import type { Response, ResponsePagination } from '@/@types/response-api';

import { toGridResponse } from '../TiposServico/serviceTypeService';
import type { OccurrenceTypeParams } from './occurrenceTypeRules';

export interface OccurrenceTypePayload extends OccurrenceTypeParams {
  name: string;
  description: string | null;
  is_enabled: boolean;
}

export interface OccurrenceType extends OccurrenceTypePayload {
  uuid: string;
}

export interface OccurrenceTypeFilter {
  search?: string;
}

export const OCCURRENCE_TYPES_PATH = '/prototype/occurrence-types';

export const occurrenceTypeQueryKey = {
  list: 'prototype-occurrence-types-list',
  detail: 'prototype-occurrence-types-detail',
  options: 'prototype-occurrence-types-options',
} as const;

export async function listOccurrenceTypes(
  params: { page?: number; per_page?: number } & OccurrenceTypeFilter
): Promise<ResponsePagination<OccurrenceType[]>> {
  const { data } = await api.V2.get<Parameters<typeof toGridResponse<OccurrenceType>>[0]>(OCCURRENCE_TYPES_PATH, {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
  });
  return toGridResponse(data);
}

/** Tipos ativos, com os parâmetros, para o seletor da ocorrência no Apontamento. */
export async function listOccurrenceTypeOptions(): Promise<OccurrenceType[]> {
  const { data } = await api.V2.get<Response<OccurrenceType[]>>(`${OCCURRENCE_TYPES_PATH}/options`);
  return data.data;
}

export async function getOccurrenceType(uuid: string) {
  const { data } = await api.V2.get<Response<OccurrenceType>>(`${OCCURRENCE_TYPES_PATH}/${uuid}`);
  return data;
}

export async function createOccurrenceType(payload: OccurrenceTypePayload) {
  const { data } = await api.V2.post<Response<OccurrenceType>>(OCCURRENCE_TYPES_PATH, payload);
  return data;
}

export async function updateOccurrenceType(uuid: string, payload: OccurrenceTypePayload) {
  const { data } = await api.V2.put<Response<OccurrenceType>>(`${OCCURRENCE_TYPES_PATH}/${uuid}`, payload);
  return data;
}

/** Recusada (422) quando o tipo já foi usado em ocorrência. */
export async function deleteOccurrenceType(uuid: string) {
  const { data } = await api.V2.delete(`${OCCURRENCE_TYPES_PATH}/${uuid}`);
  return data;
}
