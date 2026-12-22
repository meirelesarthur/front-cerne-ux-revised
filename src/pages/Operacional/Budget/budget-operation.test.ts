// Decisão "A" do dono (19/12/2026) — Operação do orçamento de venda: regras puras. Escrito sem execução.
import { AxiosError } from 'axios';
import { describe, expect, it, vi } from 'vitest';

import {
  BUDGET_OPERATION_FILTER,
  applyBudgetOperationErrors,
  budgetOperationLabel,
  budgetOperationOption,
  itemOperationFromApi,
  itemOperationPayload,
  mapBudgetOperationOption,
  operationErrorField,
  operationFitsProduct,
} from './budget-operation';

const axios422 = (errors: Record<string, string[]>) =>
  new AxiosError('erro', 'ERR_BAD_REQUEST', undefined, undefined, {
    status: 422,
    data: { message: 'Inválido', errors },
    statusText: '',
    headers: {},
    config: {} as never,
  });

describe('seletor de Operação do orçamento', () => {
  it('só Operações de saída e ativas', () => {
    expect(BUDGET_OPERATION_FILTER).toEqual({ direction: 'saida', is_active: true });
  });

  it('rótulo "{code} - {nome}" e marca de serviço do Tipo', () => {
    expect(
      mapBudgetOperationOption({
        uuid: 'op-1',
        code: 510201,
        name: 'VENDA',
        operation_type: { is_service: true },
      } as never)
    ).toEqual({ label: '510201 - VENDA', value: 'op-1', isService: true });
    expect(budgetOperationLabel({ code: 7, description: 'Venda' })).toBe('7 - Venda');
    expect(budgetOperationOption({ uuid: 'u', code: 7, description: 'Venda' })).toEqual({
      label: '7 - Venda',
      value: 'u',
    });
    expect(budgetOperationOption(null)).toBeNull();
  });
});

describe('compatibilidade produto ↔ Operação do item', () => {
  it('produto de serviço só com Operação de serviço e vice-versa', () => {
    expect(operationFitsProduct(true, true)).toBe(true);
    expect(operationFitsProduct(false, true)).toBe(false);
    expect(operationFitsProduct(true, false)).toBe(false);
    expect(operationFitsProduct(false, false)).toBe(true);
  });

  it('sem saber o tipo do produto (ou da Operação), não filtra', () => {
    expect(operationFitsProduct(true, null)).toBe(true);
    expect(operationFitsProduct(undefined, true)).toBe(true);
  });
});

describe('item herda a Operação do cabeçalho e pode trocar', () => {
  it('na carga, a Operação efetiva igual à do cabeçalho vira "do cabeçalho" (null)', () => {
    expect(itemOperationFromApi({ uuid: 'h', code: 1, description: 'Venda' }, 'h')).toBeNull();
    expect(itemOperationFromApi({ uuid: 's', code: 2, description: 'Serviço' }, 'h')).toEqual({
      label: '2 - Serviço',
      value: 's',
    });
    expect(itemOperationFromApi(null, 'h')).toBeNull();
  });

  it('no envio, o item sem Operação própria (ou igual à do cabeçalho) manda null', () => {
    expect(itemOperationPayload({ operation: null }, 'h')).toBeNull();
    expect(itemOperationPayload({ operation: { label: 'x', value: 'h' } }, 'h')).toBeNull();
    expect(itemOperationPayload({ operation: { label: 'x', value: 's' } }, 'h')).toBe('s');
  });
});

describe('422 de Operação no campo certo', () => {
  it('mapeia cabeçalho e item', () => {
    expect(operationErrorField('operation_uuid')).toBe('operation');
    expect(operationErrorField('items.2.operation_uuid')).toBe('items.2.operation');
    expect(operationErrorField('client_uuid')).toBeNull();
  });

  it('marca a recusa de compatibilidade do item e a do cabeçalho', () => {
    const setError = vi.fn();
    const marked = applyBudgetOperationErrors(
      axios422({
        operation_uuid: ['Informe uma Operação de saída ativa.'],
        'items.0.operation_uuid': ['Produto de serviço só aceita Operação de serviço.'],
        note: ['outro'],
      }),
      setError
    );
    expect(marked).toBe(2);
    expect(setError).toHaveBeenCalledWith('operation', {
      type: 'server',
      message: 'Informe uma Operação de saída ativa.',
    });
    expect(setError).toHaveBeenCalledWith('items.0.operation', {
      type: 'server',
      message: 'Produto de serviço só aceita Operação de serviço.',
    });
  });

  it('erro que não é 422 não marca nada', () => {
    const setError = vi.fn();
    expect(applyBudgetOperationErrors(new Error('x'), setError)).toBe(0);
    expect(setError).not.toHaveBeenCalled();
  });
});
