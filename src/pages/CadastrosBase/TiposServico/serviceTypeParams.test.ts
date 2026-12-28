import { describe, expect, it } from 'vitest';

import {
  DEFAULT_SERVICE_TYPE_PARAMS,
  SERVICE_TYPE_LIMITS,
  appointmentPreview,
  canDeleteServiceType,
  validateServiceTypeParams,
  type ServiceTypeParams,
} from './serviceTypeParams';

const base = (over: Partial<ServiceTypeParams> = {}): ServiceTypeParams => ({ ...DEFAULT_SERVICE_TYPE_PARAMS, ...over });

describe('Tipo de serviço sem "Uso" (decisão de 02/12/2026)', () => {
  it('os parâmetros não têm mais o campo uso', () => {
    expect(DEFAULT_SERVICE_TYPE_PARAMS).not.toHaveProperty('use');
  });

  it('safra, cultura, área e lote valem juntos (nada é travado por uso)', () => {
    const preview = appointmentPreview(
      base({ requires_harvest: true, requires_cultivation: true, requires_used_area: true, requires_batch: true })
    );
    expect(preview.map((i) => i.key)).toEqual(['harvest', 'cultivation', 'batch', 'usedArea']);
  });

  it('limites de Nome e Descrição iguais aos da API oficial', () => {
    expect(SERVICE_TYPE_LIMITS).toEqual({ name: 30, description: 50 });
  });
});

describe('validação dos números', () => {
  it('aceita os valores padrão', () => {
    expect(validateServiceTypeParams(base())).toEqual([]);
  });

  it('texto máximo não pode ser menor que o mínimo', () => {
    expect(validateServiceTypeParams(base({ text_min: 50, text_max: 20 }))).toEqual(['textMaxLessThanMin']);
    expect(validateServiceTypeParams(base({ text_min: 50, text_max: 50 }))).toEqual([]);
  });

  it('máximo zero significa sem limite', () => {
    expect(validateServiceTypeParams(base({ text_min: 50, text_max: 0 }))).toEqual([]);
  });

  it('fotos e textos não podem ser negativos', () => {
    expect(validateServiceTypeParams(base({ min_photos: -1 }))).toEqual(['minPhotosNegative']);
    expect(validateServiceTypeParams(base({ text_min: -1 }))).toEqual(['textNegative']);
  });
});

describe('prévia "Como fica o Apontamento"', () => {
  it('sem exigências, a lista vem vazia', () => {
    expect(appointmentPreview(base())).toEqual([]);
  });

  it('lista, na ordem do formulário, só o que o tipo pede', () => {
    const preview = appointmentPreview(
      base({
        requires_harvest: true,
        requires_cultivation: true,
        requires_used_area: true,
        tab_inputs: 'required',
        tab_production: 'required',
        min_photos: 2,
        text_min: 20,
        text_max: 200,
        notify_on_finish: true,
      })
    );
    expect(preview.map((i) => i.key)).toEqual([
      'harvest',
      'cultivation',
      'usedArea',
      'inputs',
      'production',
      'photos',
      'text',
      'notify',
    ]);
    expect(preview.find((i) => i.key === 'photos')?.count).toBe(2);
    expect(preview.find((i) => i.key === 'text')).toMatchObject({ min: 20, max: 200 });
  });

  it('"Gera execução" não muda o Apontamento (só a compra)', () => {
    expect(appointmentPreview(base({ generates_execution: false }))).toEqual([]);
  });

  it('"Exige validação" é parâmetro próprio, desligado por padrão, e entra por último na prévia (07/12/2026)', () => {
    expect(DEFAULT_SERVICE_TYPE_PARAMS.requires_validation).toBe(false);
    expect(appointmentPreview(base({ requires_validation: true }))).toEqual([{ key: 'validation' }]);
    expect(appointmentPreview(base({ notify_on_finish: true, requires_validation: true })).map((i) => i.key)).toEqual([
      'notify',
      'validation',
    ]);
    // Não é o "Gera execução": desligar este não liga a validação.
    expect(appointmentPreview(base({ generates_execution: false, requires_validation: false }))).toEqual([]);
  });

  it('texto só com máximo também aparece', () => {
    expect(appointmentPreview(base({ text_max: 100 }))).toEqual([{ key: 'text', min: 0, max: 100 }]);
  });
});

describe('exclusão do Tipo de serviço', () => {
  it('só exclui quando não há Serviço ligado', () => {
    expect(canDeleteServiceType(0)).toBe(true);
    expect(canDeleteServiceType(undefined)).toBe(true);
    expect(canDeleteServiceType(1)).toBe(false);
    expect(canDeleteServiceType(3)).toBe(false);
  });
});
