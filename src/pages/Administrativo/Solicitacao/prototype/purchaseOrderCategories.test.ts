import { describe, expect, it } from 'vitest';

import { categoryOfType, PURCHASE_ORDER_CATEGORIES } from './purchaseOrderCategories';

describe('categorias da ordem de compra', () => {
  it('são 4 e cobrem os 11 tipos atuais, cada um em uma categoria só', () => {
    expect(PURCHASE_ORDER_CATEGORIES).toHaveLength(4);
    const types = PURCHASE_ORDER_CATEGORIES.flatMap((c) => c.types);
    expect(types).toHaveLength(11);
    expect(new Set(types).size).toBe(11);
  });

  it('agrupa os tipos na categoria decidida', () => {
    expect(categoryOfType('P')).toBe('produto');
    expect(categoryOfType('S')).toBe('servico');
    expect(categoryOfType('D')).toBe('servico');
    expect(categoryOfType('C')).toBe('servico');
    expect(categoryOfType('E')).toBe('servico');
    expect(categoryOfType('M')).toBe('servico');
    expect(categoryOfType('R')).toBe('reembolsoAdiantamento');
    expect(categoryOfType('A')).toBe('reembolsoAdiantamento');
    expect(categoryOfType('B')).toBe('despesaFixa');
  });

  it('Emergencial e Compra efetuada caem em Produto (a marcação saiu em 01/12/2026)', () => {
    expect(categoryOfType('U')).toBe('produto');
    expect(categoryOfType('F')).toBe('produto');
  });

  it('tipo vazio ou desconhecido não tem categoria', () => {
    expect(categoryOfType(null)).toBeNull();
    expect(categoryOfType('Z')).toBeNull();
  });
});
