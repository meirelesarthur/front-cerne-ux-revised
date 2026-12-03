// src/pages/CadastrosBase/OperacoesFiscais/operationService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (01/12/2026, revisto em 02/12/2026; não portar) — chamadas de Operações e Tipos de operação.
// Só existem no simulador (`mocks/dev-api/handlers/fiscalOperationsDemo.ts`); a API de verdade ainda não
// existe. Caminhos próprios, que não colidem com `/operations` (operação agrícola) nem com a natureza de
// operação de hoje.
//
// Decisões do dono de 02/12/2026: os Tipos de operação são uma lista FIXA da plataforma (só consulta: sem
// criar, editar nem excluir); a Operação é a natureza de operação evoluída (na API, a MESMA tabela, D-15),
// nasce de um modelo e ganha "Categoria financeira padrão" e "Exige ordem de compra na entrada".
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { Response, ResponsePagination } from '@/@types/response-api';

import { type PrototypeOption, toGridResponse } from '../TiposServico/serviceTypeService';
import type { FinancialCategoryOption } from './financialCategories';
import type { OperationLinkKind, OperationTypeRule } from './operationRules';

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
/** Lista fixa (só consulta) e ficha `/:uuid`; ~~`/novo`~~ redireciona para a lista (02/12/2026). */
export const OPERATION_TYPES_ROUTE = '/cadastros-base/tipos-de-operacao';

export const OPERATION_TYPES_PATH = '/prototype/operation-types';
export const OPERATIONS_PATH = '/prototype/fiscal-operations';

export const operationTypeQueryKey = {
  list: 'prototype-operation-types-list',
  detail: 'prototype-operation-types-detail',
  options: 'prototype-operation-types-options',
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
 * Item da lista FIXA de Tipos de operação (decisão do dono de 02/12/2026: só consulta). Os uuids
 * `demo-ot-001…007` continuam os mesmos (as Alçadas os usam).
 */
export interface OperationTypeItem extends OperationTypeRule {
  uuid: string;
  name: string;
  description: string | null;
  /** Quantas operações usam este tipo (só leitura). */
  operations_count?: number;
  /** As operações do cliente ligadas ao tipo (ficha; ESP-03, aceite 5). */
  operations?: { uuid: string; name: string; is_enabled: boolean }[];
  links?: OperationTypeLinkView[];
}

/** Opção do seletor de tipo: traz a regra para o resumo "O que esta operação faz" e para as Alçadas. */
export type OperationTypeOption = PrototypeOption & OperationTypeRule;

export interface OperationItem {
  uuid: string;
  name: string;
  description: string | null;
  is_enabled: boolean;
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
  financial_category_uuid: string | null;
  requires_purchase_order: boolean;
  /** Só na criação: o modelo de onde a operação nasce. */
  template_uuid?: string | null;
}

/** Modelo de Operação (linha global da plataforma, como os modelos da natureza de hoje). */
export interface OperationTemplate {
  uuid: string;
  name: string;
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

// ---- Tipos de operação (lista fixa, só leitura) --------------------------------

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
  item_kind?: OperationTypeRule['item_kind'];
  /** "Uso da compra" do Tipo (02/12/2026); `null` fora dos tipos de compra. */
  purchase_use?: OperationTypeRule['purchase_use'];
  /** Categoria financeira padrão da Operação (02/12/2026; o rateio da Ordem parte dela). */
  financial_category_uuid?: string | null;
  /**
   * Tipos de produto fiscal aceitos pelo Tipo (onda F1 da fila fiscal, 02/12/2026): a busca de itens da Ordem e
   * da Cotação só traz esses (ESP-08, aceite 11).
   */
  accepted_product_types?: OperationTypeRule['accepted_product_types'];
}

/**
 * Operações ativas; com `direction`, só as do tipo com essa direção. Com `entrada` (Solicitação, Cotação e
 * Ordem de compra), só as de tipo de COMPRA (`isPurchaseType`, 02/12/2026): devolução de venda,
 * transferência e simples remessa recebidas ficam de fora.
 */
export async function listOperationOptions(direction?: OperationTypeRule['direction']): Promise<OperationOption[]> {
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
