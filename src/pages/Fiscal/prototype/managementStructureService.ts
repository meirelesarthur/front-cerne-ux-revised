// src/pages/Fiscal/prototype/managementStructureService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F2, 02/12/2026; não portar enquanto a API não existir) — chamadas da estrutura
// gerencial: Categorias Financeiras (T-28, ESP-31), Centros de Custo (T-29, ESP-33) e as opções da peça de
// rateio (C-18, ESP-30). Só existem no simulador (`mocks/dev-api/handlers/managementStructureDemo.ts`), com
// `FISCAL_PROTOTYPE`. Na API de verdade: `/financial-categories`, `/cost-centers`, `/apportionments` e o plano
// de contas, com os campos novos (linha da DRE ou "fora do resultado", conta padrão, rateio padrão por
// fazenda) e sem "Gera obrigação ou direito" e "Condição" (Q-21).
// -----------------------------------------------------------------------------

import { useQuery } from '@tanstack/react-query';

import api from '@/services/api';

import type { ApportionmentCategory } from '@/utils/apportionmentRules';
import type { Activity, CostCenterKind } from '@/utils/costCenterRules';
import type { CategoryClassification, CategoryFacts, CategoryKind, DreStatus } from '@/utils/financialCategoryRules';

import type { Response, ResponsePagination } from '@/@types/response-api';

export const CATEGORIES_ROUTE = '/cadastros-base/categorias';
export const COST_CENTERS_ROUTE = '/cadastros-base/centros-custo';
/** Item "Rateios / Categorias" (`cad-est-rat`): com o protótipo, abre a aba "Rateio padrão" das categorias. */
export const LEGACY_APPORTIONMENTS_ROUTE = '/cadastros-base/rateios-categorias';
/** Aba da categoria aberta pela URL (`?aba=rateio`). */
export const DEFAULT_SPLIT_TAB = 'rateio';

const BASE = '/prototype/management';

export const managementQueryKey = {
  reference: 'prototype-management-reference',
  categories: 'prototype-management-categories',
  category: 'prototype-management-category',
  categoryOptions: 'prototype-management-category-options',
  centers: 'prototype-management-centers',
  center: 'prototype-management-center',
  centerOptions: 'prototype-cost-centers',
} as const;

export interface RefName {
  uuid: string;
  name: string;
}

export interface CodeRef extends RefName {
  code: string;
}

export interface AccountRef {
  code: string;
  name: string;
}

export interface ManagementReference {
  farms: RefName[];
  dre_lines: RefName[];
  cost_lines: RefName[];
  /** Contas analíticas do plano (cópia do catálogo, esboço 0.2 do Doc. 3). */
  accounts: AccountRef[];
  /** Níveis do catálogo de centros por atividade (modelo por atividade). */
  activity_levels: { activity: Activity; uuid: string; name: string }[];
  /** Centros (todos), para os seletores de vínculo, de rateio padrão e de distribuição. */
  centers: (CodeRef & { parent_uuid: string | null; analytic: boolean; active: boolean; farm_uuids: string[] })[];
}

// ---- Categorias ------------------------------------------------------------------------------------------

export interface CategoryRow {
  uuid: string;
  code: string;
  name: string;
  depth: number;
  parent_uuid: string | null;
  analytic: boolean;
  catalog: boolean;
  active: boolean;
  kind: CategoryKind;
  classification: CategoryClassification | null;
  dre: { status: DreStatus; line: RefName | null; inherited_from: RefName | null };
  cost_line: { line: RefName | null; inherited_from: RefName | null };
  account: AccountRef | null;
  usage_count: number;
  children_count: number;
  /** Categoria de lançamento sem linha da DRE e sem a marca "Fora do resultado" (destacada). */
  attention: boolean;
}

export interface DefaultSplitView {
  farm: RefName;
  shares: { cost_center: RefName; hectares: number | null; percent: number }[];
}

export interface CategoryDetail extends CategoryRow {
  parent: CodeRef | null;
  own_dre_line: RefName | null;
  own_out_of_result: boolean;
  own_cost_line: RefName | null;
  cost_centers: (CodeRef & { farms: RefName[] })[];
  default_split: DefaultSplitView[];
  usage: { operations: RefName[]; services: RefName[]; products: RefName[]; documents: number };
}

export interface CategoryFilter {
  search?: string;
  /** Só as categorias de lançamento sem linha da DRE. */
  attention?: boolean;
}

export interface DefaultSplitPayload {
  farm_uuid: string;
  shares: { cost_center_uuid: string; hectares: number | null; percent: number }[];
}

/** Gravação da categoria: definição (só a não catalogada), vínculos (só a analítica), vigência e motivo. */
export interface CategorySavePayload {
  parent_uuid?: string | null;
  name?: string;
  kind?: CategoryKind;
  classification?: CategoryClassification | null;
  dre_line_uuid?: string | null;
  out_of_result?: boolean;
  cost_line_uuid?: string | null;
  account_code?: string | null;
  cost_center_uuids?: string[];
  default_split?: DefaultSplitPayload[];
  reason: string | null;
  effective_from: string;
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

export async function getManagementReference(): Promise<ManagementReference> {
  const { data } = await api.V2.get<Response<ManagementReference>>(`${BASE}/reference`);
  return data.data;
}

/** Referências da estrutura gerencial (fazendas, linhas, contas, centros). */
export function useManagementReference() {
  return useQuery({ queryKey: [managementQueryKey.reference], queryFn: getManagementReference, refetchOnWindowFocus: false });
}

/**
 * Fatos das categorias (o que `financialCategoryRules` lê) a partir das linhas da lista: a linha própria é a
 * que não veio herdada. A tela confere com a mesma regra do simulador antes de gravar.
 */
export function categoryFactsFromRows(rows: CategoryRow[]): CategoryFacts[] {
  return rows.map((row) => ({
    uuid: row.uuid,
    name: row.name,
    parent_uuid: row.parent_uuid,
    analytic: row.analytic,
    catalog: row.catalog,
    active: row.active,
    kind: row.kind,
    classification: row.classification,
    dre_line: row.dre.inherited_from ? null : row.dre.line,
    out_of_result: row.dre.status === 'out_of_result' && !row.dre.inherited_from,
    cost_line: row.cost_line.inherited_from ? null : row.cost_line.line,
    cost_center_uuids: [],
  }));
}

export async function listCategories(params: { page?: number; per_page?: number } & CategoryFilter) {
  const { data } = await api.V2.get<ListEnvelope<CategoryRow>>(`${BASE}/categories`, {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
    attention: params.attention ? 1 : undefined,
  });
  return toGrid(data);
}

export async function getCategory(uuid: string): Promise<CategoryDetail> {
  const { data } = await api.V2.get<Response<CategoryDetail>>(`${BASE}/categories/${uuid}`);
  return data.data;
}

export async function createCategory(payload: CategorySavePayload): Promise<CategoryDetail> {
  const { data } = await api.V2.post<Response<CategoryDetail>>(`${BASE}/categories`, payload);
  return data.data;
}

export async function updateCategory(uuid: string, payload: CategorySavePayload): Promise<CategoryDetail> {
  const { data } = await api.V2.put<Response<CategoryDetail>>(`${BASE}/categories/${uuid}`, payload);
  return data.data;
}

export async function setCategoryActive(uuid: string, active: boolean): Promise<CategoryDetail> {
  const { data } = await api.V2.post<Response<CategoryDetail>>(`${BASE}/categories/${uuid}/status`, { active });
  return data.data;
}

export async function deleteCategory(uuid: string): Promise<void> {
  await api.V2.delete(`${BASE}/categories/${uuid}`);
}

/** Categorias analíticas ativas para o rateio (C-18): com classificação, conta e centros ligados. */
export async function listApportionmentCategories(kind: 'expense' | 'income'): Promise<ApportionmentCategory[]> {
  const { data } = await api.V2.get<Response<ApportionmentCategory[]>>(`${BASE}/categories/options`, { kind });
  return data.data ?? [];
}

// ---- Centros de custo ------------------------------------------------------------------------------------

export interface CenterRow {
  uuid: string;
  code: string;
  name: string;
  depth: number;
  parent_uuid: string | null;
  analytic: boolean;
  catalog: boolean;
  active: boolean;
  kind: CostCenterKind;
  farms: RefName[];
  receives_appointment: boolean;
  /** Fazendas de que é o centro padrão. */
  farm_default_of: RefName[];
  activity: Activity | null;
  usage_count: number;
  children_count: number;
}

export interface CenterDetail extends CenterRow {
  parent: CodeRef | null;
  distribution: { cost_center: RefName; percent: number }[];
  categories: CodeRef[];
  usage: {
    categories: RefName[];
    default_splits: { category: RefName; farm: RefName; percent: number }[];
    distributions: RefName[];
    products: RefName[];
    documents: number;
  };
}

export interface CenterFilter {
  search?: string;
  farm_uuid?: string;
}

export interface CenterSavePayload {
  parent_uuid?: string | null;
  name?: string;
  kind?: CostCenterKind;
  farm_uuids?: string[];
  receives_appointment?: boolean;
  distribution?: { cost_center_uuid: string; percent: number }[];
  reason: string | null;
  effective_from: string;
}

export async function listCenters(params: { page?: number; per_page?: number } & CenterFilter) {
  const { data } = await api.V2.get<ListEnvelope<CenterRow> & { farm_has_centers?: boolean }>(`${BASE}/cost-centers`, {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
    farm_uuid: params.farm_uuid || undefined,
  });
  return toGrid(data);
}

export async function getCenter(uuid: string): Promise<CenterDetail> {
  const { data } = await api.V2.get<Response<CenterDetail>>(`${BASE}/cost-centers/${uuid}`);
  return data.data;
}

export async function createCenter(payload: CenterSavePayload): Promise<CenterDetail> {
  const { data } = await api.V2.post<Response<CenterDetail>>(`${BASE}/cost-centers`, payload);
  return data.data;
}

export async function updateCenter(uuid: string, payload: CenterSavePayload): Promise<CenterDetail> {
  const { data } = await api.V2.put<Response<CenterDetail>>(`${BASE}/cost-centers/${uuid}`, payload);
  return data.data;
}

export async function setCenterActive(uuid: string, active: boolean): Promise<CenterDetail> {
  const { data } = await api.V2.post<Response<CenterDetail>>(`${BASE}/cost-centers/${uuid}/status`, { active });
  return data.data;
}

export async function deleteCenter(uuid: string): Promise<void> {
  await api.V2.delete(`${BASE}/cost-centers/${uuid}`);
}

/** Quantos centros analíticos a fazenda tem (para o estado vazio guiado). */
export async function farmCenterCount(farmUuid: string): Promise<number> {
  const { data } = await api.V2.get<Response<{ count: number }>>(`${BASE}/cost-centers/farm-count`, { farm_uuid: farmUuid });
  return data.data?.count ?? 0;
}

/** Cria os centros do modelo por atividade, já ligados à fazenda (ESP-33, regra 4). */
export async function applyActivityModel(farmUuid: string, activities: Activity[]): Promise<CenterRow[]> {
  const { data } = await api.V2.post<Response<CenterRow[]>>(`${BASE}/cost-centers/model`, { farm_uuid: farmUuid, activities });
  return data.data ?? [];
}

/** Centros analíticos ativos da fazenda para o rateio (C-18); `is_default` = centro padrão da fazenda. */
export async function listApportionmentCenters(farmUuid: string): Promise<{ uuid: string; name: string; is_default: boolean }[]> {
  const { data } = await api.V2.get<Response<{ uuid: string; name: string; is_default: boolean }[]>>('/prototype/cost-centers/options', {
    farm_uuid: farmUuid,
  });
  return data.data ?? [];
}
