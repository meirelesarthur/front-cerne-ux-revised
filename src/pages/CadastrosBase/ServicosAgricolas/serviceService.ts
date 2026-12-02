// src/pages/CadastrosBase/ServicosAgricolas/serviceService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (27/11/2026, revisto em 02/12/2026; não portar) — chamadas do cadastro de Serviços (o antigo
// cadastro de Atividades). Fala com o simulador (`/prototype/services`), no MESMO contrato da API
// oficial (`ServiceResource`/`ServiceRequest`, esteira 115): um Tipo de serviço por Serviço
// (`service_type_uuid`) e Valor/Hectare (`vl_hectare`). Os parâmetros do Apontamento ficam no Tipo de
// serviço.
//
// Decisão do dono de 02/12/2026 (D-21): ~~Tipo de custo~~ sai; entra a "Categoria financeira padrão"
// (`financial_category_uuid`, PROPOSTA para a API), de onde a classificação Custeio/Investimento é herdada.
// O `type` continua no recurso e no corpo, DERIVADO da categoria (`serviceCostTypeFromClassification`),
// para a API de hoje; proposta: `services.type` só leitura e depois removido.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { Response, ResponsePagination } from '@/@types/response-api';
import type { ServiceCostTypeSlug, ServiceFilterForm, ServiceListItem as ApiServiceListItem } from '@/@types/v2/Services';

import type { FinancialCategoryOption, FinancialClassification } from '../OperacoesFiscais/financialCategories';
import { toGridResponse } from '../TiposServico/serviceTypeService';

/** Recurso oficial MAIS a categoria padrão (proposta). `type`/`type_label` vêm derivados da categoria. */
export interface ServiceListItem extends ApiServiceListItem {
  financial_category_uuid: string | null;
  financial_category: FinancialCategoryOption | null;
}

/** Corpo de `POST/PUT /services` da API oficial, mais a categoria (proposta). */
export interface ServicePayload {
  name: string;
  description: string | null;
  is_enabled: boolean;
  vl_hectare: number;
  /** Derivado da classificação da categoria (só leitura na proposta; a API de hoje ainda pede). */
  type: ServiceCostTypeSlug;
  service_type_uuid: string;
  financial_category_uuid: string;
}

/** Filtro por classificação herdada (02/12/2026, no lugar do Tipo de custo). */
export type ServiceClassificationFilter = FinancialClassification | 'nao_classificado';

export interface ServiceFilter extends Omit<ServiceFilterForm, 'type'> {
  classification?: ServiceClassificationFilter;
  /** Só para mostrar o nome no filtro; nunca vai à API. */
  service_type_label?: string;
}

interface ListEnvelope<T> {
  success: boolean;
  message: string;
  data: T[];
  meta?: { total?: number; per_page?: number; current_page?: number; last_page?: number };
}

export const SERVICES_PATH = '/prototype/services';

export const serviceQueryKey = {
  list: 'prototype-services-list',
  detail: 'prototype-services-detail',
  byType: 'prototype-services-by-type',
} as const;

export async function listServices(
  params: { page?: number; per_page?: number } & ServiceFilter
): Promise<ResponsePagination<ServiceListItem[]>> {
  const { data } = await api.V2.get<ListEnvelope<ServiceListItem>>(SERVICES_PATH, {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
    classification: params.classification || undefined,
    service_type_uuid: params.service_type_uuid || undefined,
    is_enabled: params.is_enabled || undefined,
  });
  return toGridResponse(data);
}

export async function getService(uuid: string) {
  const { data } = await api.V2.get<Response<ServiceListItem>>(`${SERVICES_PATH}/${uuid}`);
  return data;
}

export async function createService(payload: ServicePayload) {
  const { data } = await api.V2.post<Response<ServiceListItem>>(SERVICES_PATH, payload);
  return data;
}

/** Recusada (422 em `service_type_uuid`) ao trocar o tipo de um serviço já usado em lançamentos. */
export async function updateService(uuid: string, payload: ServicePayload) {
  const { data } = await api.V2.put<Response<ServiceListItem>>(`${SERVICES_PATH}/${uuid}`, payload);
  return data;
}

export async function deleteService(uuid: string) {
  const { data } = await api.V2.delete(`${SERVICES_PATH}/${uuid}`);
  return data;
}
