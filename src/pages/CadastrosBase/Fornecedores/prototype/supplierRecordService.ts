// src/pages/CadastrosBase/Fornecedores/prototype/supplierRecordService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (08/12/2026; não portar enquanto a API não existir) — a ficha do fornecedor com abas: a lista, ler,
// criar, gravar e ativar/desativar. Só existe no simulador (`mocks/dev-api/handlers/suppliersDemo.ts`), com
// `FISCAL_PROTOTYPE`. As regras puras estão em `utils/supplierRecordRules.ts`.
// "Produtos fornecidos" vem dos vínculos da ficha do produto (D-50) e "Cotações e ordens" dos pedidos de compra:
// a ficha do fornecedor só lê, não guarda cópia.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { ChangeLogEntry } from '@/utils/changeLogRules';
import type {
  SupplierCategory,
  SupplierPerson,
  SupplierPurchaseStats,
  SupplierRecordData,
} from '@/utils/supplierRecordRules';

import type { Response } from '@/@types/response-api';

export const SUPPLIERS_ROUTE = '/cadastros-base/fornecedores';

export const supplierRecordQueryKey = {
  list: 'prototype-supplier-list',
  record: 'prototype-supplier-record',
} as const;

export type SupplierStatusFilter = 'active' | 'inactive' | 'all';

export interface SupplierListFilter {
  search?: string;
  status?: SupplierStatusFilter;
  category?: SupplierCategory;
  person?: SupplierPerson;
}

export interface SupplierRow {
  uuid: string;
  code: string | null;
  name: string;
  nickname: string | null;
  person: SupplierPerson;
  document: string | null;
  /** "Cidade/UF" do endereço principal. */
  city: string | null;
  categories: SupplierCategory[];
  products_count: number;
  is_enabled: boolean;
}

/** Linha da aba "Produtos fornecidos": o vínculo da ficha do produto (D-50), visto pelo fornecedor. */
export interface SupplierProductRow {
  product_uuid: string;
  product_code: string;
  product_description: string;
  product_enabled: boolean;
  supplier_code: string | null;
  unit: string | null;
  conversion: 'multiply' | 'divide';
  factor: number | null;
  is_default: boolean;
}

export interface SupplierQuotationRow {
  uuid: string;
  code: string;
  description: string;
  /** Etapa atual do pedido (para o link). */
  stage: 'solicitacao' | 'cotacao' | 'ordem';
  date: string;
  answered: boolean;
  total: number | null;
  won: boolean;
}

export interface SupplierOrderRow {
  uuid: string;
  code: string;
  description: string;
  status: number;
  status_label: string;
  date: string;
  forecast: string | null;
  total: number;
  open: boolean;
  concluded: boolean;
  on_time: boolean | null;
}

export interface SupplierPurchases {
  stats: SupplierPurchaseStats;
  quotations: SupplierQuotationRow[];
  orders: SupplierOrderRow[];
}

export type SupplierChange = Omit<ChangeLogEntry, 'area'>;

export interface SupplierRecordDetail {
  uuid: string;
  data: SupplierRecordData;
  products: SupplierProductRow[];
  purchases: SupplierPurchases;
  history: SupplierChange[];
  updated_at: string | null;
  updated_by: string | null;
}

const BASE = '/prototype/suppliers';

export async function listSupplierRows(filter: SupplierListFilter = {}): Promise<SupplierRow[]> {
  const { data } = await api.V2.get<Response<SupplierRow[]>>(BASE, {
    search: filter.search || undefined,
    status: filter.status ?? undefined,
    category: filter.category ?? undefined,
    person: filter.person ?? undefined,
  });
  return data.data;
}

export async function getSupplierRecord(uuid: string): Promise<SupplierRecordDetail> {
  const { data } = await api.V2.get<Response<SupplierRecordDetail>>(`${BASE}/${uuid}`);
  return data.data;
}

export async function createSupplierRecord(payload: SupplierRecordData): Promise<SupplierRecordDetail> {
  const { data } = await api.V2.post<Response<SupplierRecordDetail>>(BASE, { data: payload });
  return data.data;
}

export async function saveSupplierRecord(uuid: string, payload: SupplierRecordData): Promise<SupplierRecordDetail> {
  const { data } = await api.V2.put<Response<SupplierRecordDetail>>(`${BASE}/${uuid}`, { data: payload });
  return data.data;
}

export async function setSupplierEnabled(uuid: string, isEnabled: boolean): Promise<SupplierRecordDetail> {
  const { data } = await api.V2.put<Response<SupplierRecordDetail>>(`${BASE}/${uuid}/enabled`, { is_enabled: isEnabled });
  return data.data;
}
