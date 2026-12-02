// src/pages/CadastrosBase/OperacoesFiscais/operationService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (01/12/2026, não portar) — chamadas de Operações e Tipos de operação. Só existem no
// simulador (`mocks/dev-api/handlers/fiscalOperationsDemo.ts`); a API de verdade ainda não existe.
// Caminhos próprios, que não colidem com `/operations` (operação agrícola) nem com a natureza de
// operação de hoje.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { Response, ResponsePagination } from '@/@types/response-api';

import { type PrototypeOption, toGridResponse } from '../TiposServico/serviceTypeService';
import type { OperationTypeRule } from './operationRules';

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
} as const;

export interface OperationTypeItem extends OperationTypeRule {
  uuid: string;
  name: string;
  description: string | null;
  is_enabled: boolean;
  /** Quantas operações usam este tipo (só leitura; trava a exclusão). */
  operations_count?: number;
}

export type OperationTypePayload = Omit<OperationTypeItem, 'uuid' | 'operations_count'>;

/** Opção do seletor de tipo: traz a regra para o resumo "O que esta operação faz". */
export type OperationTypeOption = PrototypeOption & OperationTypeRule;

export interface OperationItem {
  uuid: string;
  name: string;
  description: string | null;
  is_enabled: boolean;
  operation_type: OperationTypeOption | null;
}

export interface OperationPayload {
  name: string;
  description: string | null;
  is_enabled: boolean;
  operation_type_uuid: string;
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

// ---- Tipos de operação --------------------------------------------------------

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

export async function createOperationType(payload: OperationTypePayload) {
  const { data } = await api.V2.post<Response<OperationTypeItem>>(OPERATION_TYPES_PATH, payload);
  return data;
}

export async function updateOperationType(uuid: string, payload: OperationTypePayload) {
  const { data } = await api.V2.put<Response<OperationTypeItem>>(`${OPERATION_TYPES_PATH}/${uuid}`, payload);
  return data;
}

export async function deleteOperationType(uuid: string) {
  const { data } = await api.V2.delete(`${OPERATION_TYPES_PATH}/${uuid}`);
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
}

/** Operações ativas; com `direction`, só as do tipo com essa direção (a Ordem de compra pede `entrada`). */
export async function listOperationOptions(direction?: OperationTypeRule['direction']): Promise<OperationOption[]> {
  const { data } = await api.V2.get<Response<OperationOption[]>>(`${OPERATIONS_PATH}/options`, {
    direction: direction || undefined,
  });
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
