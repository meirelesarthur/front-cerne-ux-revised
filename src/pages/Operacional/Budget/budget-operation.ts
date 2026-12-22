// src/pages/Operacional/Budget/budget-operation.ts
// -----------------------------------------------------------------------------
// Decisão "A" do dono (19/12/2026) — Operação do orçamento de venda. Regras PURAS (sem React):
//   - o seletor (cabeçalho e item) oferece só Operações de SAÍDA e ATIVAS (`/fiscal-operations/options`);
//   - o item herda a Operação do cabeçalho (`operation = null` no formulário = "a do cabeçalho") e pode trocar;
//   - compatibilidade do item: produto de tipo fiscal `servico` ↔ Operação cujo Tipo é de serviço
//     (`operation_type.is_service`); a API recusa o par errado com 422 em `items.N.operation_uuid`;
//   - corpo do envio: `operation_uuid` do cabeçalho e `items[].operation_uuid` (`null` = a do cabeçalho);
//   - recusas 422 em `operation_uuid` / `items.N.operation_uuid` vão para o campo certo.
// -----------------------------------------------------------------------------

import { isAxiosError } from 'axios';

import type { Option } from '@/@types/option';
import type { BudgetItemForm, BudgetOperationRef } from '@/@types/v2/Budgets';
import type { OperationOption, OperationOptionsFilterForm } from '@/@types/v2/Operations/operation-options';

/** Filtro fixo do seletor: só Operações de saída e ativas. */
export const BUDGET_OPERATION_FILTER: Readonly<OperationOptionsFilterForm> = {
  direction: 'saida',
  is_active: true,
};

/** Opção do seletor com a marca de serviço do Tipo (para filtrar pelo produto do item). */
export interface BudgetOperationOption extends Option<string> {
  isService?: boolean;
}

/**
 * `"{code} - {description}"`.
 * @param {object} operation - Operação com `code` e `description` (ou `name`).
 * @return {string} rótulo da Operação.
 */
export function budgetOperationLabel(operation: {
  code: number | string | null;
  description?: string | null;
  name?: string | null;
}): string {
  const name = operation.description ?? operation.name ?? '';
  return operation.code === null || operation.code === undefined || operation.code === ''
    ? name
    : `${operation.code} - ${name}`;
}

/**
 * Item do lookup → opção do seletor.
 * @param {OperationOption} item - item de `/operations/options`.
 * @return {BudgetOperationOption} opção com a marca de serviço do Tipo.
 */
export function mapBudgetOperationOption(item: OperationOption): BudgetOperationOption {
  return {
    label: budgetOperationLabel({ code: item.code, name: item.name }),
    value: item.uuid,
    isService: !!item.operation_type?.is_service,
  };
}

/**
 * Operação da API (`{uuid, code, description}`) → opção do seletor.
 * @param {BudgetOperationRef|null|undefined} operation - Operação devolvida pela API.
 * @return {BudgetOperationOption|null} opção do seletor, ou `null` sem Operação.
 */
export function budgetOperationOption(
  operation: BudgetOperationRef | null | undefined
): BudgetOperationOption | null {
  if (!operation) return null;
  return { label: budgetOperationLabel(operation), value: operation.uuid };
}

/**
 * A Operação serve para o produto do item? Produto de serviço só com Operação de serviço e vice-versa. Sem saber o
 * tipo do produto (ou sem a marca da Operação), não filtra: a API confere ao salvar.
 * @param {boolean|undefined} operationIsService - Tipo da Operação é de serviço.
 * @param {boolean|null|undefined} productIsService - produto de tipo fiscal `servico`.
 * @return {boolean} `true` quando a Operação pode ser oferecida.
 */
export function operationFitsProduct(
  operationIsService: boolean | undefined,
  productIsService: boolean | null | undefined
): boolean {
  if (productIsService === null || productIsService === undefined) return true;
  if (operationIsService === undefined) return true;
  return operationIsService === productIsService;
}

/**
 * Operação do item na carga: a API devolve a Operação EFETIVA; igual à do cabeçalho vira `null` ("do cabeçalho").
 * @param {BudgetOperationRef|null|undefined} itemOperation - `items[].operation` da API.
 * @param {string|null|undefined} headerUuid - uuid da Operação do cabeçalho.
 * @return {BudgetOperationOption|null} opção própria do item, ou `null`.
 */
export function itemOperationFromApi(
  itemOperation: BudgetOperationRef | null | undefined,
  headerUuid: string | null | undefined
): BudgetOperationOption | null {
  if (!itemOperation || itemOperation.uuid === headerUuid) return null;
  return budgetOperationOption(itemOperation);
}

/**
 * `items[].operation_uuid` do envio: a própria do item, ou `null` (= a do cabeçalho).
 * @param {Pick<BudgetItemForm, 'operation'>} item - linha do formulário.
 * @param {string|null|undefined} headerUuid - uuid da Operação do cabeçalho.
 * @return {string|null} uuid ou `null`.
 */
export function itemOperationPayload(
  item: Pick<BudgetItemForm, 'operation'>,
  headerUuid: string | null | undefined
): string | null {
  const own = item.operation?.value ?? null;
  return own && own !== headerUuid ? own : null;
}

/**
 * Campo do formulário para cada chave de erro da API ligada à Operação.
 * @param {string} apiField - chave do erro na 422 (`operation_uuid`, `items.N.operation_uuid`).
 * @return {string|null} campo do formulário, ou `null` se a chave não é de Operação.
 */
export function operationErrorField(apiField: string): string | null {
  if (apiField === 'operation_uuid') return 'operation';
  const match = /^items\.(\d+)\.operation_uuid$/.exec(apiField);
  return match ? `items.${match[1]}.operation` : null;
}

/**
 * Marca no formulário as recusas 422 de Operação (cabeçalho e itens).
 * @param {unknown} error - erro do axios.
 * @param {Function} setError - `setError` do formulário.
 * @return {number} quantos campos foram marcados.
 */
export function applyBudgetOperationErrors(
  error: unknown,
  setError: (field: string, error: { type: string; message: string }) => void
): number {
  if (!isAxiosError(error) || error.response?.status !== 422) return 0;
  const errors = (error.response.data?.errors ?? {}) as Record<string, unknown>;
  let marked = 0;
  Object.entries(errors).forEach(([apiField, messages]) => {
    const field = operationErrorField(apiField);
    const message = Array.isArray(messages)
      ? messages.find((m) => typeof m === 'string')
      : messages;
    if (field && typeof message === 'string') {
      setError(field, { type: 'server', message });
      marked += 1;
    }
  });
  return marked;
}
