// src/pages/CadastrosBase/Produtos/Catalogo/prototype/productRecordService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (07/12/2026; não portar enquanto a API não existir) — a ficha do produto com abas: ler, criar e gravar
// a ficha inteira (Geral, Unidades e embalagens, Estoque e rastreio, Fornecedores, Agronômico e a classificação
// fiscal) e as listas que ela usa. Só existe no simulador (`mocks/dev-api/handlers/productFiscalDemo.ts`), com
// `FISCAL_PROTOTYPE`. As regras puras estão em `utils/productRecordRules.ts` e `utils/productFiscalCompleteness.ts`.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import type { GroupTaxation } from '@/utils/productFiscalCompleteness';
import type { ProductAgroKind, ProductRecordData } from '@/utils/productRecordRules';

import type { Response } from '@/@types/response-api';

export const productRecordQueryKey = {
  record: 'prototype-product-record',
  options: 'prototype-product-record-options',
} as const;

export interface RecordOptionUnit {
  code: string;
  name: string;
}

export interface RecordOptionGroup {
  uuid: string;
  description: string;
  product_type: FiscalProductType | null;
  taxation: GroupTaxation | null;
}

export interface RecordOptionCategory {
  uuid: string;
  name: string;
  group_uuid: string;
  /** Defensivo, semente ou fertilizante abre a aba Agronômico. */
  agro_kind: ProductAgroKind | null;
}

export interface RecordOptionRef {
  uuid: string;
  name: string;
}

export interface RecordOptionFarmRef extends RecordOptionRef {
  farm_uuid: string;
}

export interface ProductRecordOptions {
  /** Unidades de medida (uma lista, sem duplicatas): de estoque, de embalagem e do fornecedor. */
  units: RecordOptionUnit[];
  groups: RecordOptionGroup[];
  categories: RecordOptionCategory[];
  farms: RecordOptionRef[];
  warehouses: RecordOptionFarmRef[];
  cost_centers: RecordOptionFarmRef[];
  financial_categories: RecordOptionRef[];
  /** `is_enabled`: o fornecedor inativo continua na lista, mas não pode ser o padrão (29/12/2026). */
  suppliers: (RecordOptionRef & { document: string; is_enabled: boolean })[];
  ingredients: RecordOptionRef[];
  /** Unidades da concentração do princípio ativo (g/kg, g/L, %). */
  concentration_units: RecordOptionUnit[];
  toxicological_classes: RecordOptionUnit[];
  cultivars: (RecordOptionRef & { crop: string })[];
}

export interface ProductRecordDetail {
  uuid: string;
  data: ProductRecordData;
  /** Notas em digitação com o produto (impacto da gravação da classificação, C-03). */
  draft_invoices: number;
  updated_at: string | null;
  updated_by: string | null;
}

export interface ProductRecordSavePayload {
  data: ProductRecordData;
  /** Motivo e vigência: pedidos quando a classificação fiscal muda (parâmetro fiscal). */
  reason: string | null;
  effective_from: string | null;
}

const BASE = '/prototype/products';

export async function getProductRecordOptions(): Promise<ProductRecordOptions> {
  const { data } = await api.V2.get<Response<ProductRecordOptions>>('/prototype/product-record-options');
  return data.data;
}

export async function getProductRecord(uuid: string): Promise<ProductRecordDetail> {
  const { data } = await api.V2.get<Response<ProductRecordDetail>>(`${BASE}/${uuid}/record`);
  return data.data;
}

export async function createProductRecord(payload: ProductRecordSavePayload): Promise<ProductRecordDetail> {
  const { data } = await api.V2.post<Response<ProductRecordDetail>>(`${BASE}/record`, payload);
  return data.data;
}

export async function saveProductRecord(uuid: string, payload: ProductRecordSavePayload): Promise<ProductRecordDetail> {
  const { data } = await api.V2.put<Response<ProductRecordDetail>>(`${BASE}/${uuid}/record`, payload);
  return data.data;
}

export async function setProductEnabled(uuid: string, isEnabled: boolean): Promise<ProductRecordDetail> {
  const { data } = await api.V2.put<Response<ProductRecordDetail>>(`${BASE}/${uuid}/enabled`, { is_enabled: isEnabled });
  return data.data;
}
