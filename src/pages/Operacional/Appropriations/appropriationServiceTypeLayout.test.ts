import { describe, expect, it } from 'vitest';

import {
  DEFAULT_SERVICE_TYPE_PARAMS,
  type ServiceTypeParams,
} from '@/pages/CadastrosBase/TiposServico/serviceTypeParams';

import {
  appropriationLayout,
  DEFAULT_APPROPRIATION_LAYOUT,
  visibleAppropriationTabs,
} from './appropriationServiceTypeLayout';

const params = (over: Partial<ServiceTypeParams>): ServiceTypeParams => ({ ...DEFAULT_SERVICE_TYPE_PARAMS, ...over });

describe('appropriationLayout (Apontamento conforme o Tipo de serviço)', () => {
  it('sem parâmetros fica como sempre foi', () => {
    expect(appropriationLayout(null)).toBe(DEFAULT_APPROPRIATION_LAYOUT);
    expect(visibleAppropriationTabs(DEFAULT_APPROPRIATION_LAYOUT)).toEqual([
      'labor',
      'equipment',
      'stock',
      'occurrences',
      'production',
    ]);
  });

  it('tipo sem parâmetros: área utilizada some, sem produção, sem lote e nada obrigatório', () => {
    const layout = appropriationLayout(params({}));
    expect(layout.fields.usedArea.show).toBe(false);
    expect(layout.fields.batch.show).toBe(false);
    expect(layout.fields.harvest.required).toBe(false);
    expect(visibleAppropriationTabs(layout)).toEqual(['labor', 'equipment', 'stock', 'occurrences']);
  });

  it('Pulverização: safra, cultura e área obrigatórias; insumos, máquinas e ocorrência obrigatórios', () => {
    const layout = appropriationLayout(
      params({
        requires_harvest: true,
        requires_cultivation: true,
        requires_used_area: true,
        tab_inputs: 'required',
        tab_machines: 'required',
        tab_occurrences: 'required',
      })
    );
    expect(layout.fields.harvest.required && layout.fields.cultivation.required).toBe(true);
    expect(layout.fields.usedArea).toEqual({ show: true, required: true });
    expect(layout.tabs.stock.required && layout.tabs.equipment.required && layout.tabs.occurrences.required).toBe(true);
    expect(layout.tabs.labor.required).toBe(false);
  });

  it('pecuária: lote aparece e é obrigatório', () => {
    const layout = appropriationLayout(params({ requires_batch: true, tab_labor: 'required' }));
    expect(layout.fields.batch).toEqual({ show: true, required: true });
    expect(layout.tabs.labor.required).toBe(true);
  });

  it('produção obrigatória e foto/assinatura abrem as abas Produção e Registro de campo', () => {
    const layout = appropriationLayout(params({ tab_production: 'required', requires_signature: true, min_photos: 2 }));
    expect(visibleAppropriationTabs(layout)).toContain('production');
    expect(visibleAppropriationTabs(layout)).toContain('fieldRecord');
    expect(layout.minPhotos).toBe(2);
    expect(layout.requiresSignature).toBe(true);
  });

  it('"Exige validação" passa para o layout (07/12/2026); sem parâmetros fica desligado', () => {
    expect(appropriationLayout(params({ requires_validation: true })).requiresValidation).toBe(true);
    expect(appropriationLayout(params({})).requiresValidation).toBe(false);
    expect(DEFAULT_APPROPRIATION_LAYOUT.requiresValidation).toBe(false);
  });

  it('na visualização, aba que o tipo não pede aparece se tiver lançamento (nada gravado fica escondido)', () => {
    const layout = appropriationLayout(params({}));
    expect(visibleAppropriationTabs(layout, { production: 1 }, 'view')).toContain('production');
    expect(visibleAppropriationTabs(layout, { production: 0 }, 'view')).not.toContain('production');
  });

  it('na visualização, aba opcional que o tipo não exige some sem lançamento (07/12/2026)', () => {
    const layout = appropriationLayout(params({ tab_labor: 'required' }));
    expect(visibleAppropriationTabs(layout, {}, 'view')).toEqual(['labor']);
    expect(visibleAppropriationTabs(layout, { labor: 0, equipment: 0, stock: 2, occurrences: 0 }, 'view')).toEqual([
      'labor',
      'stock',
    ]);
    expect(visibleAppropriationTabs(layout, { labor: 1, equipment: 1, stock: 1, occurrences: 1 }, 'view')).toEqual([
      'labor',
      'equipment',
      'stock',
      'occurrences',
    ]);
  });

  it('aba exigida pelo tipo aparece na visualização mesmo sem lançamento', () => {
    const layout = appropriationLayout(
      params({ tab_labor: 'required', tab_machines: 'required', tab_inputs: 'required', tab_occurrences: 'required' })
    );
    expect(visibleAppropriationTabs(layout, {}, 'view')).toEqual(['labor', 'equipment', 'stock', 'occurrences']);
  });

  it('na edição (sem contagem) as abas opcionais continuam aparecendo, para permitir lançar', () => {
    expect(visibleAppropriationTabs(appropriationLayout(params({})))).toEqual([
      'labor',
      'equipment',
      'stock',
      'occurrences',
    ]);
  });

  it('sem os parâmetros do tipo, a visualização fica como sempre foi (abas opcionais à vista)', () => {
    expect(visibleAppropriationTabs(DEFAULT_APPROPRIATION_LAYOUT, {}, 'view')).toEqual([
      'labor',
      'equipment',
      'stock',
      'occurrences',
      'production',
    ]);
  });

  it('aba que o tipo não usa some também na edição; com lançamento gravado, continua à vista (28/12/2026)', () => {
    const layout = appropriationLayout(params({ tab_machines: 'none', tab_production: 'optional' }));
    expect(visibleAppropriationTabs(layout)).toEqual(['labor', 'stock', 'occurrences', 'production']);
    expect(visibleAppropriationTabs(layout, { equipment: 1 })).toContain('equipment');
    expect(layout.tabs.production).toEqual({ show: true, required: false });
  });
});
