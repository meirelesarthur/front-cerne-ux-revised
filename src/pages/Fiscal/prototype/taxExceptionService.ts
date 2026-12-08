// src/pages/Fiscal/prototype/taxExceptionService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — Regras Fiscais como CAMADA DE
// EXCEÇÃO (T-07 alternativa A, ESP-10; D-03): nome, a quem se aplica (produtos, grupos de produto, tipos de produto,
// Operações, UFs de emissão), tributação, vigência (início pelo diálogo de gravação, fim opcional), situação; prévia
// dos itens afetados e conflito bloqueado antes de salvar (só quando os campos se sobrepõem). Só existe no simulador
// (`mocks/dev-api/handlers/taxExceptionsDemo.ts`), com `FISCAL_PROTOTYPE`. Desde 07/12/2026 (decisão do dono) a
// exceção vale na nota e a tela se chama "Exceções fiscais" (a rota segue `/cadastros-base/regras-fiscais`).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import type { TaxRegime } from '@/utils/fiscalCodeRules';
import type { AffectedItems, ExceptionConflict, TaxExceptionScope } from '@/utils/taxExceptionScope';
import type { TaxValues } from '@/utils/taxPrecedence';

import type { Response } from '@/@types/response-api';

export const TAX_RULES_ROUTE = '/cadastros-base/regras-fiscais';
const BASE = '/prototype/tax-exceptions';

export const taxExceptionQueryKey = {
  list: 'prototype-tax-exceptions',
  detail: 'prototype-tax-exception',
  options: 'prototype-tax-exception-options',
  preview: 'prototype-tax-exception-preview',
} as const;

export type TaxExceptionStatus = 'active' | 'scheduled' | 'ended' | 'inactive';

export interface TaxExceptionRef {
  uuid: string;
  name: string;
}

export interface TaxExceptionRow {
  uuid: string;
  name: string;
  scope: TaxExceptionScope;
  /** Quantos produtos, Operações e UFs a exceção afeta hoje. */
  affected: { products: number; operations: number; ufs: number };
  /** AAAA-MM-DD */
  valid_from: string;
  valid_until: string | null;
  status: TaxExceptionStatus;
  values: TaxValues;
}

export interface TaxExceptionFilter {
  search?: string;
  status?: TaxExceptionStatus | null;
}

/** O que a tela edita (o início da vigência vem do diálogo de gravação; premissa PF5-30). */
export interface TaxExceptionEditable {
  name: string;
  description: string | null;
  scope: TaxExceptionScope;
  values: TaxValues;
  /** AAAA-MM-DD (inclusive); `null` = sem fim. */
  valid_until: string | null;
  is_enabled: boolean;
}

export interface TaxExceptionDetail extends TaxExceptionEditable {
  uuid: string;
  valid_from: string;
  status: TaxExceptionStatus;
  affected: AffectedItems;
  /** Notas em digitação com itens afetados (impacto, C-03). */
  draft_invoices: number;
}

export interface TaxExceptionOptions {
  products: (TaxExceptionRef & { product_type: FiscalProductType | null })[];
  /** Grupos de produto (escopo por grupo, 07/12/2026). */
  product_groups: TaxExceptionRef[];
  operations: (TaxExceptionRef & { direction: 'entrada' | 'saida' | null })[];
  /** UFs dos emissores do cliente. */
  ufs: string[];
  /** Regime dos emissores de cada UF (decide CST do ICMS × CSOSN). */
  uf_regimes: { uf: string; regime: TaxRegime }[];
  /** Nomes de todas as exceções (nome único; a tela confere antes de salvar). */
  exception_names: TaxExceptionRef[];
}

export interface TaxExceptionPreviewInput {
  uuid?: string | null;
  scope: TaxExceptionScope;
  /** Os valores do rascunho: o conflito só existe quando os campos se sobrepõem (07/12/2026). */
  values?: TaxValues;
  is_enabled: boolean;
  valid_from: string;
  valid_until: string | null;
}

export interface TaxExceptionPreview {
  affected: AffectedItems;
  conflicts: ExceptionConflict[];
  /** Notas em digitação dos emissores das UFs afetadas (impacto, C-03). */
  draft_invoices: number;
}

// ---- chamadas --------------------------------------------------------------------------------------------------

export async function listTaxExceptions(filter: TaxExceptionFilter): Promise<TaxExceptionRow[]> {
  const { data } = await api.V2.get<Response<TaxExceptionRow[]>>(BASE, {
    search: filter.search || undefined,
    status: filter.status || undefined,
  });
  return data.data ?? [];
}

export async function getTaxException(uuid: string): Promise<TaxExceptionDetail> {
  const { data } = await api.V2.get<Response<TaxExceptionDetail>>(`${BASE}/${uuid}`);
  return data.data;
}

export async function getTaxExceptionOptions(): Promise<TaxExceptionOptions> {
  const { data } = await api.V2.get<Response<TaxExceptionOptions>>(`${BASE}/options`);
  return data.data;
}

/** Prévia dos itens afetados e dos conflitos, antes de salvar (ESP-10, regras 3 e 4). */
export async function previewTaxException(input: TaxExceptionPreviewInput): Promise<TaxExceptionPreview> {
  const { data } = await api.V2.post<Response<TaxExceptionPreview>>(`${BASE}/preview`, input);
  return data.data;
}

export async function createTaxException(payload: {
  exception: TaxExceptionEditable;
  reason: string | null;
  effective_from: string;
}): Promise<TaxExceptionDetail> {
  const { data } = await api.V2.post<Response<TaxExceptionDetail>>(BASE, payload);
  return data.data;
}

export async function saveTaxException(
  uuid: string,
  payload: { exception: TaxExceptionEditable; reason: string | null; effective_from: string }
): Promise<TaxExceptionDetail> {
  const { data } = await api.V2.put<Response<TaxExceptionDetail>>(`${BASE}/${uuid}`, payload);
  return data.data;
}
