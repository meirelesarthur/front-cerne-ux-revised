// src/components/ui/fitColumns.test.ts
// Rodada final fiscal (03/12/2026): a conta da grade que cabe na peça (`fitColumns`).

import { describe, expect, it } from 'vitest';

import { fitColumns } from './fitColumns';

describe('fitColumns', () => {
  it('uma coluna (ou valor inválido) ocupa a largura toda', () => {
    expect(fitColumns(1)).toBe('minmax(0, 1fr)');
    expect(fitColumns(0)).toBe('minmax(0, 1fr)');
    expect(fitColumns(Number.NaN)).toBe('minmax(0, 1fr)');
  });

  it('no máximo N colunas, com a largura mínima e o espaço do token da grade', () => {
    expect(fitColumns(3, { minWidth: '12rem', gap: 4 })).toBe(
      'repeat(auto-fill, minmax(min(100%, max(12rem, calc((100% - 2 * var(--chakra-spacing-4)) / 3 - 0.1px))), 1fr))'
    );
  });

  it('usa 8rem e o espaço 6 por padrão; espaço inválido volta ao 6', () => {
    expect(fitColumns(2)).toBe(
      'repeat(auto-fill, minmax(min(100%, max(8rem, calc((100% - 1 * var(--chakra-spacing-6)) / 2 - 0.1px))), 1fr))'
    );
    expect(fitColumns(2, { gap: 1.5 })).toContain('var(--chakra-spacing-6)');
  });
});
