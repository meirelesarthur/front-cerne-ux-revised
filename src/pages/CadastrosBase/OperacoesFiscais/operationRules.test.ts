import { describe, expect, it } from 'vitest';

import { activeEffects, suggestedEffects } from './operationRules';

describe('suggestedEffects', () => {
  it('bonificação movimenta estoque mas não gera financeiro', () => {
    expect(suggestedEffects('bonificacao')).toEqual({
      generates_financial: false,
      moves_stock: true,
      generates_fiscal: true,
      generates_accounting: true,
    });
  });

  it('consumo, imobilizado e frete não movimentam estoque', () => {
    for (const purpose of ['consumo', 'imobilizado', 'frete'] as const) {
      expect(suggestedEffects(purpose).moves_stock).toBe(false);
      expect(suggestedEffects(purpose).generates_financial).toBe(true);
    }
  });

  it('insumo e venda movimentam estoque e geram financeiro', () => {
    for (const purpose of ['insumo', 'venda'] as const) {
      expect(suggestedEffects(purpose).moves_stock).toBe(true);
      expect(suggestedEffects(purpose).generates_financial).toBe(true);
    }
  });
});

describe('activeEffects', () => {
  it('devolve só os ligados, na ordem fixa', () => {
    expect(
      activeEffects({ generates_accounting: true, generates_fiscal: false, moves_stock: true, generates_financial: true })
    ).toEqual(['generates_financial', 'moves_stock', 'generates_accounting']);
  });

  it('nenhum ligado devolve lista vazia', () => {
    expect(
      activeEffects({ generates_accounting: false, generates_fiscal: false, moves_stock: false, generates_financial: false })
    ).toEqual([]);
  });
});
