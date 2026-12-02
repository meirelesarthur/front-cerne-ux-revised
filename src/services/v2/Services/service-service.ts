// src/services/v2/Services/service-service.ts
// -----------------------------------------------------------------------------
// Serviços (ex-Atividades) — API oficial `GET /services` (esteira 115, 25-26/11/2026:
// `/activities*` saiu da API). Mesmo arquivo e mesma função do front oficial
// (`GB.Cerne.FrontEnd/src/services/v2/Services/service-service.ts`); aqui só a leitura usada
// pelo seletor "Serviço" do Apontamento, filtrado pelo Tipo de serviço (`service_type_uuid`,
// no lugar do antigo `operation_id` numérico).
//
// Adapta o envelope paginado do backend ao `ResponsePagination` que `SelectAsyncPaginate`
// e `useCustomGridQuery` consomem.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { PaginationQueryParams } from '@/@types/pagination';
import type { ResponsePagination } from '@/@types/response-api';
import type { ServiceFilterForm, ServiceListItem, ServicesListEnvelope } from '@/@types/v2/Services';

export interface ListServicesParams extends PaginationQueryParams, ServiceFilterForm {}

async function listServices(params: ListServicesParams): Promise<ResponsePagination<ServiceListItem[]>> {
  const { data } = await api.V2.get<ServicesListEnvelope>('/services', {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
    type: params.type || undefined,
    is_enabled: params.is_enabled || undefined,
    service_type_uuid: params.service_type_uuid || undefined,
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

export { listServices };
