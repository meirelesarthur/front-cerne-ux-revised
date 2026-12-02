import { describe, expect, it } from 'vitest';

import {
  DEFAULT_SERVICE_COST_TYPE,
  SERVICE_COST_TYPES,
  SERVICE_LIMITS,
  type ServiceFormInput,
  validateService,
} from './serviceRules';

const input = (over: Partial<ServiceFormInput> = {}): ServiceFormInput => ({
  name: 'Aplicação de herbicida',
  description: '',
  vl_hectare: 0,
  type: 'custeio',
  service_type_uuid: 'st-1',
  ...over,
});

describe('Serviço (decisão do dono de 02/12/2026, alinhado à API oficial)', () => {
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

  it('Tipo de custo é obrigatório: Custeio, Investimento ou À Definir', () => {
    expect(SERVICE_COST_TYPES).toEqual(['custeio', 'investimento', 'a_definir']);
    expect(DEFAULT_SERVICE_COST_TYPE).toBe('a_definir');
    expect(validateService(input({ type: '' }))).toEqual({ type: 'typeRequired' });
    expect(validateService(input({ type: null }))).toEqual({ type: 'typeRequired' });
    SERVICE_COST_TYPES.forEach((type) => expect(validateService(input({ type }))).toEqual({}));
  });

  it('Nome obrigatório até 50 e Descrição até 50, como a API', () => {
    expect(SERVICE_LIMITS).toEqual({ name: 50, description: 50 });
    expect(validateService(input({ name: '   ' }))).toEqual({ name: 'nameRequired' });
    expect(validateService(input({ name: 'x'.repeat(51) }))).toEqual({ name: 'nameMaxLength' });
    expect(validateService(input({ name: 'x'.repeat(50) }))).toEqual({});
    expect(validateService(input({ description: 'y'.repeat(51) }))).toEqual({ description: 'descriptionMaxLength' });
  });
});
