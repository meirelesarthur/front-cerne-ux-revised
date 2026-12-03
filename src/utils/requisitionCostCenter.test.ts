import { describe, expect, it } from 'vitest';

import { languageRequisitions } from '@/constants/languages/languagePtBr/languageRequisitions';

import { requisitionCostCenter, requisitionCostCenterText } from './requisitionCostCenter';

const TEXTS = {
  one: languageRequisitions.requisition.form.costOnExit.blockOne,
  many: languageRequisitions.requisition.form.costOnExit.blockMany,
};

describe('centro de custo obrigatório na saída (ESP-34, regra 6 e aceite 3)', () => {
  it('todos os itens com centro: a saída segue', () => {
    expect(requisitionCostCenter([{ cost_center: 'cc-1' }, { cost_center: 'cc-2' }])).toBeNull();
  });

  it('um item sem centro: bloqueia apontando o item', () => {
    const problem = requisitionCostCenter([{ cost_center: 'cc-1' }, { cost_center: '' }]);
    expect(problem).toEqual({ rows: [2] });
    expect(requisitionCostCenterText(problem!, TEXTS)).toBe('Falta o centro de custo do item 2.');
  });

  it('vários itens sem centro: a contagem', () => {
    const problem = requisitionCostCenter([{ cost_center: null }, { cost_center: undefined }, { cost_center: '  ' }]);
    expect(problem).toEqual({ rows: [1, 2, 3] });
    expect(requisitionCostCenterText(problem!, TEXTS)).toBe('Falta o centro de custo de 3 itens.');
  });
});
