// src/pages/CadastrosBase/TiposServico/serviceTypeService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (27/11/2026, revisto em 02/12/2026; não portar) — chamadas do cadastro de Tipos de serviço.
//
// A API oficial JÁ tem o cadastro (`/service-types`, esteira 115 de 25-26/11/2026; `/operations*` saiu)
// e o Apontamento deste repo já lê de lá (`src/services/v2/ServiceTypes/service-type-service.ts`). O que
// a API ainda NÃO tem são os parâmetros do Apontamento e o "Gera execução" (proposta, decisão do dono de
// 02/12/2026). Por isso este cadastro fala só com o simulador, em caminhos próprios
// (`mocks/dev-api/handlers/serviceTypesDemo.ts`, `/prototype/service-types`), que não colidem com a API
// real quando ela atende primeiro (`VITE_DEV_MOCKS_API_FIRST`).
//
// Contrato no formato do oficial (`ServiceTypeResource`: id, uuid, name, description, is_enabled, order,
// grouper_id, grouper_uuid, grouper_name), mais os parâmetros do protótipo e `services_count`.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { Response, ResponsePagination } from '@/@types/response-api';
import type { ServiceTypeFilterForm, ServiceTypeListItem as ApiServiceTypeListItem } from '@/@types/v2/ServiceTypes';

import type { ServiceTypeParams } from './serviceTypeParams';

/** Item da lista: o recurso oficial + parâmetros (proposta) + quantos Serviços estão ligados. */
export interface ServiceTypeListItem extends ApiServiceTypeListItem, ServiceTypeParams {
  /** Proposta do protótipo (a API não devolve): quantos Serviços têm este Tipo. */
  services_count: number;
}

export type ServiceTypeDetail = ServiceTypeListItem;

export interface ServiceTypePayload extends ServiceTypeParams {
  name: string;
  description: string | null;
  grouper_uuid: string | null;
  is_enabled: boolean;
  order: number;
}

export interface ServiceTypeFilter extends ServiceTypeFilterForm {
  /** Proposta do protótipo: filtra pelo "Gera execução". */
  generates_execution?: 'true' | 'false';
  /** Só para mostrar o nome no filtro; nunca vai à API. */
  grouper_label?: string;
}

export interface PrototypeOption {
  uuid: string;
  name: string;
}

export interface PrototypeGrouperOption {
  uuid: string;
  code: string;
  name: string;
}

interface ListEnvelope<T> {
  success: boolean;
  message: string;
  data: T[];
  meta?: { total?: number; per_page?: number; current_page?: number; last_page?: number };
}

export const SERVICE_TYPES_PATH = '/prototype/service-types';

export const serviceTypeQueryKey = {
  list: 'prototype-service-types-list',
  detail: 'prototype-service-types-detail',
  options: 'prototype-service-types-options',
  groupers: 'prototype-service-types-groupers',
  nextOrder: 'prototype-service-types-next-order',
} as const;

/** Adapta o envelope paginado ao formato que `useCustomGridQuery` espera. */
export function toGridResponse<T>(data: ListEnvelope<T>): ResponsePagination<T[]> {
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

export async function listServiceTypes(
  params: { page?: number; per_page?: number } & ServiceTypeFilter
): Promise<ResponsePagination<ServiceTypeListItem[]>> {
  const { data } = await api.V2.get<ListEnvelope<ServiceTypeListItem>>(SERVICE_TYPES_PATH, {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
    grouper_uuid: params.grouper_uuid || undefined,
    is_enabled: params.is_enabled || undefined,
    generates_execution: params.generates_execution || undefined,
  });
  return toGridResponse(data);
}

export async function getServiceType(uuid: string) {
  const { data } = await api.V2.get<Response<ServiceTypeDetail>>(`${SERVICE_TYPES_PATH}/${uuid}`);
  return data;
}

export async function getNextServiceTypeOrder() {
  const { data } = await api.V2.get<Response<{ next_order: number }>>(`${SERVICE_TYPES_PATH}/next-order`);
  return data;
}

export async function createServiceType(payload: ServiceTypePayload) {
  const { data } = await api.V2.post<Response<ServiceTypeDetail>>(SERVICE_TYPES_PATH, payload);
  return data;
}

export async function updateServiceType(uuid: string, payload: ServiceTypePayload) {
  const { data } = await api.V2.put<Response<ServiceTypeDetail>>(`${SERVICE_TYPES_PATH}/${uuid}`, payload);
  return data;
}

/** Recusada (422) quando há Serviço ligado ao tipo, como na API oficial. */
export async function deleteServiceType(uuid: string) {
  const { data } = await api.V2.delete(`${SERVICE_TYPES_PATH}/${uuid}`);
  return data;
}

/** Tipos de serviço ativos (nome) para o filtro e o formulário de Serviços. */
export async function listServiceTypeOptions(): Promise<PrototypeOption[]> {
  const { data } = await api.V2.get<Response<PrototypeOption[]>>(`${SERVICE_TYPES_PATH}/options`);
  return data.data;
}

export async function listPrototypeGrouperOptions(): Promise<PrototypeGrouperOption[]> {
  const { data } = await api.V2.get<Response<PrototypeGrouperOption[]>>(`${SERVICE_TYPES_PATH}/grouper-options`);
  return data.data;
}
