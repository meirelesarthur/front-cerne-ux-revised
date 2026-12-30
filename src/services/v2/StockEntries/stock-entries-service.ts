// src/services/v2/StockEntries/stock-entries-service.ts
// -----------------------------------------------------------------------------
// Serviço da lista única de entradas de estoque (D-13, ESP-21 alt. A, entrega 2
// da leva fiscal 1, esteira 116). Contrato DF-03 do plano:
//   GET /stock-entries?type[]=&search=&date_from=&date_to=&page=&per_page=
//   → envelope { success, message, data: StockEntryRow[], errors, meta }.
//
// Referência UX: UX-GAP — não existe em GB.Cerne.UX@51e08781; composição pelo
// Briefing v1.11 (ESP-21 alt. A).
//
// `X-Farm-Id` e a sessão vêm do interceptor de `@/services/api`. A rota pode não
// existir ainda: quem consome decide o fallback pelo status 404.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { ResponsePagination } from '@/@types/response-api';
import type {
  ListStockEntriesParams,
  StockEntriesListEnvelope,
  StockEntryRow,
} from '@/@types/v2/StockEntries';

async function listStockEntries(
  params: ListStockEntriesParams
): Promise<ResponsePagination<StockEntryRow[]>> {
  const { data } = await api.V2.get<StockEntriesListEnvelope>('/stock-entries', {
    // O axios serializa o array como `type[]=a&type[]=b`.
    type: params.types && params.types.length > 0 ? params.types : undefined,
    search: params.search || undefined,
    date_from: params.date_from || undefined,
    date_to: params.date_to || undefined,
    page: params.page,
    per_page: params.per_page,
  });

  const items = data.data ?? [];

  return {
    success: data.success,
    message: data.message,
    data: {
      items,
      pagination: {
        total: data.meta?.total ?? items.length,
        count: items.length,
        per_page: data.meta?.per_page ?? items.length,
        current_page: data.meta?.current_page ?? 1,
        total_pages: data.meta?.last_page ?? 1,
      },
    },
  };
}

export { listStockEntries };
