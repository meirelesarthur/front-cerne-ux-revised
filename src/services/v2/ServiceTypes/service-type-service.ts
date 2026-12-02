// src/services/v2/ServiceTypes/service-type-service.ts
// -----------------------------------------------------------------------------
// Tipos de serviço (ex-Operações) — API oficial `GET /service-types` (esteira 115,
// 25-26/11/2026: `/operations*` saiu da API). Mesmo arquivo e mesma função do front oficial
// (`GB.Cerne.FrontEnd/src/services/v2/ServiceTypes/service-type-service.ts`); aqui só a
// leitura usada pelo seletor "Tipo de serviço" do Apontamento.
//
// Adapta o envelope paginado do backend ({ data: [], meta: {} }) ao `ResponsePagination`
// ({ data: { items, pagination } }) que `SelectAsyncPaginate`/`useCustomGridQuery` consomem.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { PaginationQueryParams } from '@/@types/pagination';
import type { ResponsePagination } from '@/@types/response-api';
import type {
  ServiceTypeFilterForm,
  ServiceTypeListItem,
  ServiceTypesListEnvelope,
} from '@/@types/v2/ServiceTypes';

export interface ListServiceTypesParams extends PaginationQueryParams, ServiceTypeFilterForm {}

async function listServiceTypes(
  params: ListServiceTypesParams
): Promise<ResponsePagination<ServiceTypeListItem[]>> {
  const { data } = await api.V2.get<ServiceTypesListEnvelope>('/service-types', {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
    is_enabled: params.is_enabled || undefined,
    grouper_uuid: params.grouper_uuid || undefined,
  });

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

export { listServiceTypes };
