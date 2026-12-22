// src/@types/v2/TaxReform/index.d.ts
// -----------------------------------------------------------------------------
// Alinhamento ERP, fatia 05-G (CONTRATO-05, FORMATO-05 seção 6) — tabelas da reforma (telas OBFI5050 a OBFI5130):
// cada empresa edita a SUA cópia; o padrão da GB só aparece na comparação. Envelope ApiResponse, prefixo
// `v1/tax-reform/{recurso}`, identificação por `uuid`, referência por código na entrada e objeto na saída.
// -----------------------------------------------------------------------------

/** Um recurso por tabela (FORMATO-05, 6.1). */
export type TaxReformResource =
  | 'product-groups'
  | 'rates'
  | 'transitions'
  | 'state-rates'
  | 'city-rates'
  | 'csts'
  | 'classes'
  | 'rules'
  | 'ncm-rules'
  | 'group-rules'
  | 'recipient-rules'
  | 'cfop-rules'
  | 'recipients'
  | 'credits';

/** Estado exibido da linha (FORMATO-05, 1.2). */
export type TaxReformRowState = 'standard' | 'customized' | 'created' | 'default_changed';

/** Situação da linha (na tela: Inativo, Ativo, Editando). */
export type TaxReformStatus = 'inactive' | 'active' | 'draft';

/** Situação da cópia da empresa (`tax_reform_copies.status`). */
export type TaxReformCopyStatus = 'pending' | 'running' | 'ready' | 'failed';

export interface TaxReformCopyInfo {
  status: TaxReformCopyStatus | string;
  version: string | { code?: string } | null;
}

/** Campos comuns de toda linha devolvida pela API, mais os campos próprios do recurso. */
export interface TaxReformRow {
  uuid: string;
  row_state: TaxReformRowState;
  status: TaxReformStatus;
  standard_uuid: string | null;
  customized_at: string | null;
  default_changed_at: string | null;
  default_version: { code: string } | null;
  updated_by: { name: string } | null;
  updated_at: string | null;
  [field: string]: unknown;
}

export interface TaxReformCounts {
  total: number;
  standard: number;
  customized: number;
  created: number;
  default_changed: number;
}

/** Município do seletor da 5060 (`GET /tax-reform/options/municipalities`). */
export interface TaxReformMunicipality {
  ibge_code: number;
  name: string;
  uf: string;
}

export interface TaxReformMunicipalityParams {
  search?: string;
  page?: number;
  per_page?: number;
}

export interface TaxReformListParams {
  page?: number;
  per_page?: number;
  order?: string;
  row_state?: TaxReformRowState | 'changed';
  status?: TaxReformStatus;
  search?: string;
  cst_code?: string;
  classification_code?: string;
  /** Filtros próprios de cada recurso (`year`, `uf`, `ibge_code`, `ncm`, `requires_group`...). */
  [filter: string]: string | number | boolean | undefined;
}

export interface TaxReformListResult {
  items: TaxReformRow[];
  total: number;
  lastPage: number;
  page: number;
  perPage: number;
  copy: TaxReformCopyInfo | null;
  counts: TaxReformCounts | null;
  /** `meta.unused_fields`; `null` = a resposta não trouxe a lista (valem as marcas de reserva da tela). */
  unusedFields: string[] | null;
  /** `meta.law_fields`; `null` = a resposta não trouxe a lista. */
  lawFields: string[] | null;
}

/** Aviso que não impede salvar (`meta.warnings`, FORMATO-05 6.5). */
export interface TaxReformWarning {
  code: string;
  message: string;
  fields?: string[];
  source?: string | null;
  cfop?: string;
  lists?: string[];
  year?: number;
  rules?: { uuid: string; cst_code: string; classification_code: string }[];
  [extra: string]: unknown;
}

/** Corpo de gravação: os campos do recurso mais o motivo. */
export type TaxReformPayload = Record<string, unknown>;

export interface TaxReformSaveResult {
  row: TaxReformRow;
  warnings: TaxReformWarning[];
}

export interface TaxReformDiffField {
  field: string;
  standard: unknown;
  mine: unknown;
  changed: boolean;
  law: boolean;
}

export interface TaxReformDiff {
  standard: TaxReformRow | null;
  mine: TaxReformRow | null;
  fields: TaxReformDiffField[];
}

export interface TaxReformAdoptResult {
  row?: TaxReformRow;
  adopted?: number;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}

export interface TaxReformTableSummary {
  resource: TaxReformResource | string;
  total: number;
  standard: number;
  customized: number;
  created: number;
  default_changed: number;
}

export interface TaxReformSummary {
  copy: TaxReformCopyInfo;
  standard_version: { code: string; title: string } | null;
  tables: TaxReformTableSummary[];
}

export interface TaxReformHistoryChange {
  field: string;
  before: unknown;
  after: unknown;
}

/** Linha do livro de alterações (área `tax_reform_*`; `uuid` é o da alteração, usado em `config-changes/{uuid}/restore`). */
export interface TaxReformHistoryEntry {
  uuid: string | null;
  resource: string | null;
  event: string | null;
  eventLabel: string | null;
  changes: TaxReformHistoryChange[];
  author: string | null;
  reason: string | null;
  createdAt: string | null;
  restorable: boolean;
  /** Resumo da atualização da GB (`tax_reform_default_update`): sem restaurar. */
  isDefaultUpdate: boolean;
}

export interface TaxReformHistoryPage {
  items: TaxReformHistoryEntry[];
  total: number;
  lastPage: number;
}

export interface TaxReformHistoryParams {
  resource?: TaxReformResource;
  from?: string;
  to?: string;
  page?: number;
  per_page?: number;
}

// ---------------------------------------------------------------------------- 05-H: regras de escolha (5110)

/** Referência por código devolvida como objeto (`{ code, description }` do CST, `{ code, name }` da classe). */
export interface TaxReformCodeRef {
  code: string;
  description?: string | null;
  name?: string | null;
}

/** Linha só de leitura do bloco "Operações com regra própria" (`operation_ibs_cbs_rules` da Operação da empresa). */
export interface TaxReformOperationRule {
  operation: { uuid: string; code: string; name: string };
  /** `null` = a regra da Operação não depende do CFOP. */
  cfop: string | null;
  active: boolean;
}

export interface TaxReformChoiceParams {
  cst_code: string;
  classification_code: string;
}

/** `GET /tax-reform/choice`: o par e as Operações da empresa que têm regra própria para ele. */
export interface TaxReformChoice {
  pair: { cst: TaxReformCodeRef | null; classification: TaxReformCodeRef | null };
  operationRules: TaxReformOperationRule[];
}

export interface TaxReformReachParams extends TaxReformChoiceParams {
  cfop: string;
}

export interface TaxReformReachOperation {
  uuid: string;
  code: string;
  name: string;
}

/** Alcance da regra geral por CFOP, antes de salvar (`GET /tax-reform/cfop-rules/reach`). */
export interface TaxReformCfopReach {
  operationsReached: { total: number; items: TaxReformReachOperation[] };
  operationsWithOwnRule: { total: number; items: TaxReformReachOperation[] };
  /** CFOP de venda comum (5101, 5102, 6101, 6102, 6107, 6108): a regra vem antes do NCM e do grupo. */
  isCommonSale: boolean;
  pairHasLists: { ncm: boolean; group: boolean; recipient: boolean };
}
