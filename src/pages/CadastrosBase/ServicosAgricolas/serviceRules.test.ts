import { describe, expect, it } from 'vitest';

import {
  SERVICE_COST_TYPE_CODE,
  SERVICE_LIMITS,
  serviceCostTypeFromClassification,
  type ServiceFormInput,
  validateService,
} from './serviceRules';

const input = (over: Partial<ServiceFormInput> = {}): ServiceFormInput => ({
  name: 'Aplicação de herbicida',
  description: '',
  vl_hectare: 0,
  financial_category_uuid: 'fc-1',
  service_type_uuid: 'st-1',
  ...over,
});

describe('Serviço (decisões do dono de 02/12/2026, alinhado à API oficial)', () => {
  it('um serviço completo passa', () => {
    expect(validateService(input())).toEqual({});
  });

  it('Tipo de serviço é um só e obrigatório', () => {
    expect(validateService(input({ service_type_uuid: null }))).toEqual({ service_type_uuid: 'serviceTypeRequired' });
  });

  it('Valor/Hectare é obrigatório e não pode ser negativo (zero vale)', () => {
    expect(validateService(input({ vl_hectare: null }))).toEqual({ vl_hectare: 'vlHectareRequired' });
    expect(validateService(input({ vl_hectare: -0.01 }))).toEqual({ vl_hectare: 'vlHectareNegative' });
    expect(validateService(input({ vl_hectare: 0 }))).toEqual({});
    expect(validateService(input({ vl_hectare: 125.5 }))).toEqual({});
  });

  it('Categoria financeira padrão é obrigatória (D-21; o Tipo de custo saiu)', () => {
    expect(validateService(input({ financial_category_uuid: null }))).toEqual({
      financial_category_uuid: 'financialCategoryRequired',
    });
    expect(validateService(input({ financial_category_uuid: '' }))).toEqual({
      financial_category_uuid: 'financialCategoryRequired',
    });
  });

  it('o `type` da API é derivado da classificação da categoria: Custeio → 1, Investimento → 2', () => {
    expect(serviceCostTypeFromClassification('custeio')).toBe('custeio');
    expect(SERVICE_COST_TYPE_CODE[serviceCostTypeFromClassification('custeio')]).toBe(1);
    expect(serviceCostTypeFromClassification('investimento')).toBe('investimento');
    expect(SERVICE_COST_TYPE_CODE[serviceCostTypeFromClassification('investimento')]).toBe(2);
  });

  it('sem categoria (dado antigo) fica "não classificado" (À Definir, 3)', () => {
    expect(serviceCostTypeFromClassification(null)).toBe('a_definir');
    expect(serviceCostTypeFromClassification(undefined)).toBe('a_definir');
    expect(SERVICE_COST_TYPE_CODE.a_definir).toBe(3);
  });

  it('Nome obrigatório até 50 e Descrição até 50, como a API', () => {
    expect(SERVICE_LIMITS).toEqual({ name: 50, description: 50 });
    expect(validateService(input({ name: '   ' }))).toEqual({ name: 'nameRequired' });
    expect(validateService(input({ name: 'x'.repeat(51) }))).toEqual({ name: 'nameMaxLength' });
    expect(validateService(input({ name: 'x'.repeat(50) }))).toEqual({});
    expect(validateService(input({ description: 'y'.repeat(51) }))).toEqual({ description: 'descriptionMaxLength' });
  });
});
