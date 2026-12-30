// FB-02/FB-03 — textos da entrada de estoque única nos 3 idiomas (mesmas chaves).
import { describe, expect, it } from 'vitest';

import { languageInputEntries as enUs } from '@/constants/languages/languageEnUs/languageInputEntries';
import { languageInputEntries as esEs } from '@/constants/languages/languageEsEs/languageInputEntries';
import { languageInputEntries as ptBr } from '@/constants/languages/languagePtBr/languageInputEntries';

function collectKeys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    collectKeys(child, prefix ? `${prefix}.${key}` : key)
  );
}

describe('languageInputEntries.stockEntry', () => {
  it('os 3 idiomas têm as mesmas chaves', () => {
    const base = collectKeys(ptBr.stockEntry).sort();
    expect(collectKeys(enUs.stockEntry).sort()).toEqual(base);
    expect(collectKeys(esEs.stockEntry).sort()).toEqual(base);
  });

  it('traz a frase de quando usar de cada tipo e a orientação da devolução ao fornecedor', () => {
    const text = ptBr.stockEntry;
    expect(text.types.with_invoice.when).toBe(
      'Chegou mercadoria com nota fiscal do fornecedor. Você confere a nota item a item.'
    );
    expect(text.types.without_invoice.when).toBe(
      'Chegou insumo sem nota fiscal. Você informa produtos, quantidades e valores.'
    );
    expect(text.types.internal_return.label).toBe('Devolução interna ao estoque');
    expect(text.supplierReturnHint).toContain('Devolver');
  });
});
