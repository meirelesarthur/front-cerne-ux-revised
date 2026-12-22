import { describe, expect, it } from 'vitest';

import { formatBudgetQuantity } from './budget-format';

describe('formatBudgetQuantity', () => {
  it('formata em pt-BR com milhar e sem zeros à direita', () => {
    expect(formatBudgetQuantity(2400)).toBe('2.400');
    expect(formatBudgetQuantity('150000')).toBe('150.000');
    expect(formatBudgetQuantity(12.5)).toBe('12,5');
    expect(formatBudgetQuantity(0.1234)).toBe('0,1234');
  });

  it('vazio vira travessão', () => {
    expect(formatBudgetQuantity(null)).toBe('—');
    expect(formatBudgetQuantity(undefined)).toBe('—');
    expect(formatBudgetQuantity('')).toBe('—');
  });
});
