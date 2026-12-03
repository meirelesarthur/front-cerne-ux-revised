// src/pages/Administrativo/Requisition/prototype/requisitionPrototypeService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7b, 03/12/2026; não portar enquanto a API não existir) — opções da REQUISIÇÃO / SAÍDA com
// `FISCAL_PROTOTYPE` (ESP-34, custo do item de estoque no consumo): armazéns e estoques fictícios coerentes com as
// Ordens e as notas da F7a, e os centros de custo analíticos da fazenda pela estrutura gerencial (os mesmos do rateio
// C-18). Chama rotas que só existem nos dados de demonstração (`mocks/dev-api/handlers/requisitionsDemo.ts` e
// `managementStructureDemo.ts`). Não intercepta `/stocks` nem `/warehouses` (o Saldo de Estoque usa a de produção).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { ListStocksParams } from '@/services/v2/Stocks/stock-service';

import type { ResponsePagination } from '@/@types/response-api';
import type { CostCenterRef } from '@/@types/v2/CostCenters';
import type { StockListItem } from '@/@types/v2/Stocks';
import type { WarehouseListItem } from '@/@types/v2/Warehouses';

import { listApportionmentCenters } from '@/pages/Fiscal/prototype/managementStructureService';

type ListEnvelope<T> = {
  success: boolean;
  message: string;
  data: T[];
  meta?: { total: number; per_page: number; current_page: number; last_page: number };
};

function toPagination<T>(data: ListEnvelope<T>): ResponsePagination<T[]> {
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

interface PageParams {
  page?: number;
  per_page?: number;
  search?: string;
}

export async function listRequisitionWarehouses(params: PageParams): Promise<ResponsePagination<WarehouseListItem[]>> {
  const { data } = await api.V2.get<ListEnvelope<WarehouseListItem>>('/prototype/requisitions/warehouses', {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
  });
  return toPagination(data);
}

export async function listRequisitionStocks(params: ListStocksParams): Promise<ResponsePagination<StockListItem[]>> {
  const { data } = await api.V2.get<ListEnvelope<StockListItem>>('/prototype/requisitions/stocks', {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
    warehouse_uuid: params.warehouse_uuid || undefined,
  });
  return toPagination(data);
}

const plain = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Centros analíticos ativos da fazenda (os do rateio C-18), no formato do seletor da requisição. */
export async function listRequisitionCostCenters(farmUuid: string | null, params: PageParams): Promise<ResponsePagination<CostCenterRef[]>> {
  const centers = farmUuid ? await listApportionmentCenters(farmUuid) : [];
  const search = plain(String(params.search ?? '').trim());
  const items: CostCenterRef[] = centers
    .filter((center) => !search || plain(center.name).includes(search))
    .map((center) => ({ uuid: center.uuid, code: '', description: center.name }));
  return {
    success: true,
    message: '',
    data: {
      items,
      pagination: { total: items.length, count: items.length, per_page: items.length, current_page: 1, total_pages: 1 },
    },
  };
}
