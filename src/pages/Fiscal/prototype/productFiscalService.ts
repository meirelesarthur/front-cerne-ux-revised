// src/pages/Fiscal/prototype/productFiscalService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — etapa Fiscal do produto (T-09,
// ESP-11): lista com a completude e o filtro "incompletos para nota", classificação fiscal do produto (ler e
// gravar com vigência e motivo), Operações em que o produto pode ser usado, modelos de tributação e produtos de
// onde copiar. Só existe no simulador (`mocks/dev-api/handlers/productFiscalDemo.ts`), com `FISCAL_PROTOTYPE`.
// Os dados de identificação continuam no cadastro de produção (`services/v2/Products/product-service.ts`).
// -----------------------------------------------------------------------------

import { useQueries } from '@tanstack/react-query';

import api from '@/services/api';

import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import type { FiscalCodeEntry, FiscalCodeKind } from '@/utils/fiscalCodeRules';
import type {
  GroupTaxation,
  ProductFiscalClassification,
  ProductFiscalField,
  ProductFiscalStatus,
  ProductFiscalTemplateValues,
} from '@/utils/productFiscalCompleteness';

import type { Response, ResponsePagination } from '@/@types/response-api';

import { fiscalCatalogQueryKey, listFiscalCatalog } from './fiscalCatalogService';

export const PRODUCTS_ROUTE = '/cadastros-base/produtos';
const BASE = '/prototype/products';

export const productFiscalQueryKey = {
  list: 'prototype-products',
  fiscal: 'prototype-product-fiscal',
  groupUsage: 'prototype-product-group-usage',
  operations: 'prototype-product-operations',
  templates: 'prototype-product-fiscal-templates',
  sources: 'prototype-product-fiscal-sources',
} as const;

/** Linha da lista de produtos (com a completude para nota, C-10). */
export interface ProductRow {
  uuid: string;
  code: string;
  description: string;
  group: string | null;
  product_type: FiscalProductType | null;
  /** Unidade de estoque (código da lista de unidades; desde 07/12/2026). */
  stock_unit?: string | null;
  issues_invoice: boolean;
  status: ProductFiscalStatus;
  missing: ProductFiscalField[];
  is_enabled: boolean;
}

export interface ProductFilter {
  search?: string;
  /** "Incompletos para nota" (ESP-11, regra 5). */
  incomplete?: boolean;
}

export interface ProductOperationRef {
  uuid: string;
  name: string;
  type_name: string;
  direction: 'entrada' | 'saida';
}

/** O grupo do produto com o tipo de produto fiscal dele (decisão do dono de 04/12/2026: o tipo vem do grupo). */
export interface ProductFiscalGroup {
  uuid: string;
  description: string;
  product_type: FiscalProductType | null;
  /** Tributação padrão do grupo (D-51, 07/12/2026): o produto herda e só guarda a exceção. */
  taxation?: GroupTaxation | null;
}

export interface ProductFiscalDetail {
  product: { uuid: string; code: string; description: string };
  /** O que o produto guarda: `product_type` é a exceção ao tipo do grupo (`null` = segue o grupo). */
  fiscal: ProductFiscalClassification;
  group: ProductFiscalGroup | null;
  /** Notas em digitação com o produto (impacto da gravação, C-03). */
  draft_invoices: number;
}

export interface ProductFiscalSavePayload {
  fiscal: ProductFiscalClassification;
  reason: string | null;
  effective_from: string | null;
  /** Gravação do produto novo: entra no histórico como criação, sem motivo. */
  creation?: boolean;
  /** Código e descrição do produto (a identificação é gravada pelo cadastro de produção). */
  code?: string;
  description?: string;
  /** Grupo escolhido no formulário (o tipo vem dele; o cadastro de produção grava o grupo depois). */
  group_uuid?: string | null;
}

/** Produtos de um grupo: quantos seguem o tipo do grupo e quantos têm o próprio. */
export interface ProductGroupUsage {
  following: number;
  /** Produtos com algum campo da tributação vindo do grupo (D-51, 07/12/2026). */
  following_taxation?: number;
  own: number;
  total: number;
}

export interface ProductFiscalTemplate {
  uuid: string;
  name: string;
  description: string;
  values: ProductFiscalTemplateValues;
}

export interface ProductFiscalSource {
  uuid: string;
  code: string;
  description: string;
  fiscal: ProductFiscalClassification;
}

type ListEnvelope<T> = { success: boolean; message: string; data: T[]; meta?: { total: number; per_page: number; current_page: number; last_page: number } };

function toGrid<T>(data: ListEnvelope<T>): ResponsePagination<T[]> {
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

export async function listProductRows(params: { page?: number; per_page?: number } & ProductFilter) {
  const { data } = await api.V2.get<ListEnvelope<ProductRow>>(BASE, {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
    incomplete: params.incomplete ? 'true' : undefined,
  });
  return toGrid(data);
}

export async function getProductFiscal(uuid: string): Promise<ProductFiscalDetail> {
  const { data } = await api.V2.get<Response<ProductFiscalDetail>>(`${BASE}/${uuid}/fiscal`);
  return data.data;
}

export async function saveProductFiscal(uuid: string, payload: ProductFiscalSavePayload): Promise<ProductFiscalDetail> {
  const { data } = await api.V2.put<Response<ProductFiscalDetail>>(`${BASE}/${uuid}/fiscal`, payload);
  return data.data;
}

/** Impacto da troca do tipo no grupo: os produtos que seguem o grupo mudam de tipo junto. */
export async function getProductGroupUsage(groupUuid: string): Promise<ProductGroupUsage> {
  const { data } = await api.V2.get<Response<ProductGroupUsage>>(`/prototype/product-groups/${groupUuid}/usage`);
  return data.data;
}

/** Operações ativas cujo Tipo aceita o tipo de produto (ESP-11, aceite 4). */
export async function listOperationsForProductType(productType: FiscalProductType): Promise<ProductOperationRef[]> {
  const { data } = await api.V2.get<Response<ProductOperationRef[]>>('/prototype/product-operations', { product_type: productType });
  return data.data ?? [];
}

export async function listProductFiscalTemplates(): Promise<ProductFiscalTemplate[]> {
  const { data } = await api.V2.get<Response<ProductFiscalTemplate[]>>('/prototype/product-fiscal-templates');
  return data.data ?? [];
}

/** Produtos que saem com nota, de onde copiar a classificação (ESP-11, regra 7). */
export async function listProductFiscalSources(): Promise<ProductFiscalSource[]> {
  const { data } = await api.V2.get<Response<ProductFiscalSource[]>>('/prototype/product-fiscal-sources');
  return data.data ?? [];
}

/** As listas oficiais da etapa (C-02), juntas, da fonte única (ESP-02). */
export const PRODUCT_FISCAL_CATALOG_KINDS: readonly FiscalCodeKind[] = [
  'ncm',
  'cest',
  'origem',
  'unidade_tributavel',
  'beneficio',
  'anp',
  'cst_icms',
  'csosn',
  'cst_pis_cofins',
  'cst_ipi',
  'cst_ibs_cbs',
  'cclass_trib',
];

export function useFiscalCatalogs(kinds: readonly FiscalCodeKind[], enabled = true): { entries: FiscalCodeEntry[]; loading: boolean } {
  const results = useQueries({
    queries: kinds.map((kind) => ({
      queryKey: [fiscalCatalogQueryKey.catalog, kind],
      queryFn: () => listFiscalCatalog(kind),
      staleTime: Infinity,
      refetchOnWindowFocus: false,
      enabled,
    })),
  });
  return {
    entries: results.flatMap((r) => r.data ?? []),
    loading: results.some((r) => r.isLoading),
  };
}
