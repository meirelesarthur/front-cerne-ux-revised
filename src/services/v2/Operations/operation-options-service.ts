// src/services/v2/Operations/operation-options-service.ts
// -----------------------------------------------------------------------------
// Lookup das Operações fiscais — mesmo caminho e parâmetros do front oficial (`operation-service.ts` de lá,
// `listOperationOptions`/`listOperationOptionsPaginated`; ajustes fiscais de 18–21/12/2026):
//   GET /fiscal-operations/options?direction=&is_active=&document=&search=&limit=  → data: OperationOption[]
// Lista plana (sem paginar); o adaptador devolve uma página só para o `SelectAsyncPaginate`.
// Separado de `operation-service.ts` (Operações agrícolas, `/operations`) para não misturar os dois cadastros.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { PaginationQueryParams } from '@/@types/pagination';
import type { Response, ResponsePagination } from '@/@types/response-api';
import type { OperationOption, OperationOptionsFilterForm } from '@/@types/v2/Operations/operation-options';

async function listOperationOptions(params: OperationOptionsFilterForm = {}): Promise<OperationOption[]> {
  const { data } = await api.V2.get<Response<OperationOption[]>>('/fiscal-operations/options', {
    direction: params.direction || undefined,
    search: params.search || undefined,
    is_active: params.is_active === undefined ? undefined : String(params.is_active),
    document: params.document || undefined,
    limit: params.limit ?? undefined,
  });
  return data.data ?? [];
}

/** Adaptador para o `SelectAsyncPaginate` (uma página só; a busca vai em `search`). */
async function listOperationOptionsPaginated(
  params: PaginationQueryParams & OperationOptionsFilterForm
): Promise<ResponsePagination<OperationOption[]>> {
  const items = await listOperationOptions({
    direction: params.direction,
    search: params.search,
    is_active: params.is_active,
    document: params.document,
    limit: params.limit,
  });
  return {
    success: true,
    message: '',
    data: {
      items,
      pagination: {
        total: items.length,
        count: items.length,
        per_page: items.length,
        current_page: 1,
        total_pages: 1,
      },
    },
  } as ResponsePagination<OperationOption[]>;
}

export { listOperationOptions, listOperationOptionsPaginated };
