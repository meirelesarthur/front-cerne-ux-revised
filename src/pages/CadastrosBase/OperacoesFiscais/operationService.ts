// src/pages/CadastrosBase/OperacoesFiscais/operationService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (01/12/2026, revisto em 02/12/2026; não portar) — chamadas de Operações e Tipos de operação.
// Só existem no simulador (`mocks/dev-api/handlers/fiscalOperationsDemo.ts`); a API de verdade ainda não
// existe. Caminhos próprios, que não colidem com `/operations` (operação agrícola) nem com a natureza de
// operação de hoje.
//
// Decisões do dono de 02/12/2026: ~~os Tipos de operação são uma lista FIXA da plataforma (só consulta)~~ (vale só
// sem `FISCAL_PROTOTYPE`); a Operação é a natureza de operação evoluída (na API, a MESMA tabela, D-15), nasce de um
// modelo e ganha "Categoria financeira padrão" e "Exige ordem de compra na entrada".
// Decisão do dono de 04/12/2026 (com `FISCAL_PROTOTYPE`): os Tipos de operação nascem de MODELOS do Padrão Cerne, com
// versão. A empresa edita (o tipo vira "Personalizado"), copia um modelo ou cria em branco ("Próprio"), e é avisada
// quando o modelo ganha versão nova ("Usar o modelo"). Regra pura em `src/utils/operationTypeModels.ts`.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { OperationTypeModel, OperationTypeOrigin, OperationTypeValues } from '@/utils/operationTypeModels';

import type { Response, ResponsePagination } from '@/@types/response-api';

import { type PrototypeOption, toGridResponse } from '../TiposServico/serviceTypeService';
import type { FinancialCategoryOption } from './financialCategories';
import type { OperationDirection, OperationLinkKind, OperationRule, OperationTypeRule } from './operationRules';

/**
 * Decisão do dono (02/12/2026): "Natureza de Operação" passa a se chamar "Operações" (Operação = a antiga
 * natureza de operação). Com a "Operações" agrícola fora do menu (outra frente), as Operações fiscais
 * ficam em `/cadastros-base/operacoes`; ~~`/cadastros-base/operacoes-fiscais`~~ (provisório de 01/12)
 * redireciona para cá, e `/cadastros-base/natureza-operacao` também (com o protótipo).
 */
export const OPERATIONS_ROUTE = '/cadastros-base/operacoes';
/** Caminho antigo (01/12), mantido só como redirecionamento para `OPERATIONS_ROUTE`. */
export const LEGACY_OPERATIONS_ROUTE = '/cadastros-base/operacoes-fiscais';
/** Cadastro de produção "Natureza de Operação": com o protótipo, redireciona para as Operações. */
export const NATURE_OPERATION_ROUTE = '/cadastros-base/natureza-operacao';
/** Lista e ficha `/:uuid`; `/novo` cria com `FISCAL_PROTOTYPE` (04/12/2026) e, sem a flag, redireciona para a lista. */
export const OPERATION_TYPES_ROUTE = '/cadastros-base/tipos-de-operacao';

export const OPERATION_TYPES_PATH = '/prototype/operation-types';
export const OPERATIONS_PATH = '/prototype/fiscal-operations';

export const operationTypeQueryKey = {
  list: 'prototype-operation-types-list',
  detail: 'prototype-operation-types-detail',
  options: 'prototype-operation-types-options',
  models: 'prototype-operation-types-models',
} as const;

export const operationQueryKey = {
  list: 'prototype-fiscal-operations-list',
  detail: 'prototype-fiscal-operations-detail',
  options: 'prototype-fiscal-operations-options',
  templates: 'prototype-fiscal-operations-templates',
} as const;

/** Tipo de operação ligado a outro (só informativo; ver `typeLinksOf`). */
export interface OperationTypeLinkView {
  kind: OperationLinkKind;
  uuid: string;
  name: string;
}

/**
 * Tipo de operação: com `FISCAL_PROTOTYPE`, com origem e modelo (04/12/2026); sem a flag, a lista fixa de 02/12. Os
 * uuids `demo-ot-001…007` continuam os mesmos (as Alçadas os usam).
 */
export interface OperationTypeItem extends OperationTypeRule {
  uuid: string;
  /** Número do tipo (como o ERP; 21/12/2026: "12 – Compra de insumos" nos Relacionados e no histórico). */
  number: number;
  name: string;
  description: string | null;
  /** Quantas operações usam este tipo (só leitura). */
  operations_count?: number;
  /** As operações do cliente ligadas ao tipo (ficha; ESP-03, aceite 5). */
  operations?: { uuid: string; name: string; is_enabled: boolean }[];
  links?: OperationTypeLinkView[];
  // ---- 04/12/2026 (com `FISCAL_PROTOTYPE`): modelos do Padrão Cerne e tipos da empresa ----
  /** "Padrão Cerne", "Personalizado" ou "Próprio". Ausente sem a flag fiscal (lista fixa de 02/12). */
  origin?: OperationTypeOrigin;
  /** O modelo de origem na versão atual (`null` = "Próprio"). */
  template?: OperationTypeModel | null;
  /** Versão do modelo com que o tipo está alinhado. */
  template_version?: number | null;
  /** Personalizado com versão nova do modelo: aviso "Modelo atualizado". */
  model_update_pending?: boolean;
  /** Criado pela empresa e sem uso: pode excluir. */
  can_delete?: boolean;
  /** 21/12/2026: o tipo se edita (os Relacionados ficam só leitura quando `false`). */
  can_edit?: boolean;
  is_active?: boolean;
  /** Última alteração (07/12/2026): quando e por quem (ISO; `null` = sem registro de autor). */
  updated_at?: string | null;
  updated_by?: string | null;
}

/** Filtros da lista de tipos (04/12/2026): busca, origem e "só com modelo atualizado". */
export interface OperationTypeFilter extends SearchFilter {
  origin?: OperationTypeOrigin;
  updates?: '1';
}

/** O que a ficha grava ao criar ou editar (com `template_uuid` só na criação a partir de um modelo). */
export interface OperationTypePayload extends OperationTypeValues {
  template_uuid?: string | null;
  reason?: string | null;
  effective_from?: string;
}

/** Opção do seletor de tipo: traz a regra para o resumo "O que esta operação faz" e para as Alçadas. */
export type OperationTypeOption = PrototypeOption & OperationTypeRule & { number?: number; is_active?: boolean };

export interface OperationItem {
  uuid: string;
  name: string;
  description: string | null;
  is_enabled: boolean;
  /** Entrada/Saída DA OPERAÇÃO (decisão 22, 19/12/2026). */
  direction: OperationDirection;
  /** "Gera financeiro" DA OPERAÇÃO (decisão 2-B, 19/12/2026: o Tipo não tem mais). */
  generates_financial: boolean;
  operation_type: OperationTypeOption | null;
  /** Categoria financeira padrão (opcional; só em compra que gera financeiro). */
  financial_category: FinancialCategoryOption | null;
  /** "Exige ordem de compra na entrada" (só nos tipos de entrada de compra; ESP-22, regra 5). */
  requires_purchase_order: boolean;
  /** Modelo de origem (somente leitura; ESP-08, regra 1). `null` = cadastro anterior aos modelos. */
  template: PrototypeOption | null;
}

export interface OperationPayload {
  name: string;
  description: string | null;
  is_enabled: boolean;
  operation_type_uuid: string;
  /** 19/12/2026: Entrada/Saída da Operação (sem ela, a natureza do Tipo). */
  direction?: OperationDirection;
  financial_category_uuid: string | null;
  requires_purchase_order: boolean;
  /** Só na criação: o modelo de onde a operação nasce. */
  template_uuid?: string | null;
}

/** Modelo de Operação (linha global da plataforma, como os modelos da natureza de hoje). */
export interface OperationTemplate {
  uuid: string;
  name: string;
  /** Direção e financeiro com que a Operação nasce deste modelo (19/12/2026: são da Operação). */
  direction: OperationDirection;
  generates_financial: boolean;
  operation_type: OperationTypeOption;
  financial_category_uuid: string | null;
  requires_purchase_order: boolean;
}

export interface SearchFilter {
  search?: string;
}

interface ListEnvelope<T> {
  success: boolean;
  message: string;
  data: T[];
  meta?: { total?: number; per_page?: number; current_page?: number; last_page?: number };
}

type ListParams = { page?: number; per_page?: number } & SearchFilter;

// ---- Tipos de operação (leitura; criar, editar, usar o modelo e excluir só com `FISCAL_PROTOTYPE`) ----

export async function listOperationTypes(params: ListParams): Promise<ResponsePagination<OperationTypeItem[]>> {
  const { data } = await api.V2.get<ListEnvelope<OperationTypeItem>>(OPERATION_TYPES_PATH, {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
  });
  return toGridResponse(data);
}

export async function listOperationTypeOptions(): Promise<OperationTypeOption[]> {
  const { data } = await api.V2.get<Response<OperationTypeOption[]>>(`${OPERATION_TYPES_PATH}/options`);
  return data.data ?? [];
}

export async function getOperationType(uuid: string) {
  const { data } = await api.V2.get<Response<OperationTypeItem>>(`${OPERATION_TYPES_PATH}/${uuid}`);
  return data;
}

// ---- 04/12/2026 (com `FISCAL_PROTOTYPE`): modelos, criar, editar, usar o modelo e excluir ------------------

export async function listOperationTypesFiltered(
  params: ListParams & OperationTypeFilter
): Promise<ResponsePagination<OperationTypeItem[]>> {
  const { data } = await api.V2.get<ListEnvelope<OperationTypeItem>>(OPERATION_TYPES_PATH, {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
    origin: params.origin || undefined,
    updates: params.updates || undefined,
  });
  return toGridResponse(data);
}

/** Os modelos do Padrão Cerne na versão atual ("Novo tipo" a partir de um modelo). */
export async function listOperationTypeModels(): Promise<OperationTypeModel[]> {
  const { data } = await api.V2.get<Response<OperationTypeModel[]>>(`${OPERATION_TYPES_PATH}/models`);
  return data.data ?? [];
}

export async function createOperationType(payload: OperationTypePayload): Promise<OperationTypeItem> {
  const { data } = await api.V2.post<Response<OperationTypeItem>>(OPERATION_TYPES_PATH, payload);
  return data.data;
}

export async function updateOperationType(uuid: string, payload: OperationTypePayload): Promise<OperationTypeItem> {
  const { data } = await api.V2.put<Response<OperationTypeItem>>(`${OPERATION_TYPES_PATH}/${uuid}`, payload);
  return data.data;
}

/** "Usar o modelo": a regra do modelo (versão atual) entra no tipo; nome e descrição ficam. */
export async function adoptOperationTypeModel(
  uuid: string,
  input: { reason: string | null; effective_from: string }
): Promise<OperationTypeItem> {
  const { data } = await api.V2.post<Response<OperationTypeItem>>(`${OPERATION_TYPES_PATH}/${uuid}/use-model`, input);
  return data.data;
}

export async function deleteOperationType(uuid: string) {
  const { data } = await api.V2.delete(`${OPERATION_TYPES_PATH}/${uuid}`);
  return data;
}

// ---- 21/12/2026 (decisão 19 = A do dono): tipos relacionados da empresa (aba "Relacionados") ------------------
// Mesmo contrato do front oficial (`operation-type-service.ts`): GET/POST `/{uuid}/related-types` e
// DELETE `/{uuid}/related-types/{relationUuid}` (exclusão lógica com motivo). Informativo: não muda cálculo nem
// documento.

/** Tipo relacionado efetivo (a cópia da empresa, se ela personalizou o modelo). */
export interface OperationTypeRelatedType {
  uuid: string;
  number: number;
  name: string;
  origin: OperationTypeOrigin;
  is_active: boolean;
}

/** Linha da aba "Relacionados". `uuid` é o da RELAÇÃO (usado na exclusão). */
export interface OperationTypeRelatedItem {
  uuid: string;
  related_operation_type: OperationTypeRelatedType | null;
  reason: string | null;
  created_at: string | null;
  created_by: { name: string } | null;
}

export const operationTypeRelatedQueryKey = 'prototype-operation-types-related';

export async function listOperationTypeRelated(uuid: string): Promise<OperationTypeRelatedItem[]> {
  const { data } = await api.V2.get<Response<OperationTypeRelatedItem[]>>(`${OPERATION_TYPES_PATH}/${uuid}/related-types`);
  return data.data ?? [];
}

export async function addOperationTypeRelated(
  uuid: string,
  payload: { related_operation_type_uuid: string; reason: string }
): Promise<OperationTypeRelatedItem> {
  const { data } = await api.V2.post<Response<OperationTypeRelatedItem>>(`${OPERATION_TYPES_PATH}/${uuid}/related-types`, payload);
  return data.data;
}

export async function removeOperationTypeRelated(uuid: string, relationUuid: string, reason: string) {
  const { data } = await api.V2.delete(`${OPERATION_TYPES_PATH}/${uuid}/related-types/${relationUuid}`, { data: { reason } });
  return data;
}

// ---- Operações ----------------------------------------------------------------

export async function listOperations(params: ListParams): Promise<ResponsePagination<OperationItem[]>> {
  const { data } = await api.V2.get<ListEnvelope<OperationItem>>(OPERATIONS_PATH, {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
  });
  return toGridResponse(data);
}

/** Opção do seletor de Operação (Ordem de compra, Onda 2 de 01/12): ativa e de tipo ativo. */
export interface OperationOption {
  uuid: string;
  name: string;
  /** Nome do Tipo de operação, para a pessoa conferir no seletor. */
  operation_type: string | null;
  /** Uuid do Tipo (02/12/2026: aviso de duplicidade da Operação). */
  operation_type_uuid?: string | null;
  /**
   * O Tipo da operação gera financeiro? (Onda 5, 02/12/2026: a linha de bonificação da Ordem de compra
   * não entra no total financeiro nem nas parcelas). Ausente = gera.
   */
  generates_financial?: boolean;
  /**
   * "Produto ou serviço" do Tipo (decisão do dono de 02/12/2026): a Operação é o "tipo" da Solicitação e
   * da Cotação, e o tipo legado da API sai daqui (`legacyTypeOfOperationKind`: produto → P, serviço → S,
   * ambos → P).
   */
  item_kind?: OperationRule['item_kind'];
  /** "Uso da compra" do Tipo (02/12/2026); `null` fora dos tipos de compra. */
  purchase_use?: OperationRule['purchase_use'];
  /** Entrada/Saída da Operação (19/12/2026). */
  direction?: OperationDirection;
  /** Categoria financeira padrão da Operação (02/12/2026; o rateio da Ordem parte dela). */
  financial_category_uuid?: string | null;
  /**
   * Tipos de produto fiscal aceitos pelo Tipo (onda F1 da fila fiscal, 02/12/2026): a busca de itens da Ordem e
   * da Cotação só traz esses (ESP-08, aceite 11).
   */
  accepted_product_types?: OperationRule['accepted_product_types'];
}

/**
 * Operações ativas; com `direction`, só as dessa direção (19/12/2026: a direção é da Operação). Com `entrada`
 * (Solicitação, Cotação e Ordem de compra), só as de tipo de COMPRA (`isPurchaseType`, 02/12/2026): devolução de
 * venda, transferência e simples remessa recebidas ficam de fora.
 */
export async function listOperationOptions(direction?: OperationDirection): Promise<OperationOption[]> {
  const { data } = await api.V2.get<Response<OperationOption[]>>(`${OPERATIONS_PATH}/options`, {
    direction: direction || undefined,
  });
  return data.data ?? [];
}

/** Modelos para a Operação nova (02/12/2026: a Operação nasce de um modelo; ESP-08, regra 9). */
export async function listOperationTemplates(): Promise<OperationTemplate[]> {
  const { data } = await api.V2.get<Response<OperationTemplate[]>>(`${OPERATIONS_PATH}/templates`);
  return data.data ?? [];
}

export async function getOperation(uuid: string) {
  const { data } = await api.V2.get<Response<OperationItem>>(`${OPERATIONS_PATH}/${uuid}`);
  return data;
}

export async function createOperation(payload: OperationPayload) {
  const { data } = await api.V2.post<Response<OperationItem>>(OPERATIONS_PATH, payload);
  return data;
}

export async function updateOperation(uuid: string, payload: OperationPayload) {
  const { data } = await api.V2.put<Response<OperationItem>>(`${OPERATIONS_PATH}/${uuid}`, payload);
  return data;
}

export async function deleteOperation(uuid: string) {
  const { data } = await api.V2.delete(`${OPERATIONS_PATH}/${uuid}`);
  return data;
}
