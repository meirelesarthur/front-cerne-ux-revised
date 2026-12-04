import { describe, expect, it } from 'vitest';

import {
  DESCRIPTION_MATCH_MIN,
  descriptionSimilarity,
  recallProduct,
  rememberProduct,
  suggestByDescription,
  supplierMemoryKey,
} from './supplierProductMemory';

const UREIA = { uuid: 'p-ureia', name: 'Ureia 45%' };
const NPK = { uuid: 'p-npk', name: 'NPK 20-05-20' };

describe('memória do produto por fornecedor (ESP-19, regra 2)', () => {
  it('a chave é fornecedor + código do item no fornecedor, sem caixa e sem espaços nas pontas', () => {
    expect(supplierMemoryKey('campoforte', ' cf-ur45 ')).toBe(supplierMemoryKey('campoforte', 'CF-UR45'));
    expect(supplierMemoryKey('campoforte', 'CF-UR45')).not.toBe(supplierMemoryKey('agronutri', 'CF-UR45'));
  });

  it('primeira nota: aprende; segunda nota do mesmo item e fornecedor: o produto vem preenchido (aceite 2)', () => {
    const first = rememberProduct([], {
      supplier_uuid: 'campoforte',
      supplier_code: 'cf-ur45',
      product: UREIA,
      operation_uuid: 'op-fert',
      by: 'Caio Nunes',
      at: '2026-12-03T10:00:00Z',
    });
    expect(first.change).toBe('learned');
    const recalled = recallProduct(first.entries, 'campoforte', 'CF-UR45');
    expect(recalled).toMatchObject({ product: UREIA, operation_uuid: 'op-fert', learned_by: 'Caio Nunes' });
    // Outro fornecedor com o mesmo código não herda.
    expect(recallProduct(first.entries, 'agronutri', 'CF-UR45')).toBeNull();
  });

  it('corrigir a associação é permitido e fica registrado (antes e depois)', () => {
    const { entries } = rememberProduct([], { supplier_uuid: 's', supplier_code: 'X1', product: NPK, by: 'A', at: 't1' });
    const fixed = rememberProduct(entries, { supplier_uuid: 's', supplier_code: 'x1', product: UREIA, by: 'B', at: 't2' });
    expect(fixed.change).toBe('corrected');
    expect(fixed.entries).toHaveLength(1);
    expect(fixed.entry.product).toEqual(UREIA);
    expect(fixed.entry.corrections).toEqual([{ at: 't2', by: 'B', from: NPK, to: UREIA }]);
    // O mesmo produto de novo não é correção (só a Operação muda, se veio).
    const same = rememberProduct(fixed.entries, { supplier_uuid: 's', supplier_code: 'X1', product: UREIA, operation_uuid: 'op', by: 'C', at: 't3' });
    expect(same.change).toBe('unchanged');
    expect(same.entry).toMatchObject({ operation_uuid: 'op', corrections: fixed.entry.corrections });
  });

  it('a descrição acha o produto a partir de 90% de semelhança (API-13; presunção 23)', () => {
    expect(DESCRIPTION_MATCH_MIN).toBe(0.9);
    expect(descriptionSimilarity('UREIA AGRICOLA 45% N GRANULADA', 'Ureia 45%')).toBe(1);
    expect(suggestByDescription('UREIA AGRICOLA 45% N GRANULADA BIG BAG', [NPK, UREIA])).toEqual({ product: UREIA, score: 1 });
    expect(suggestByDescription('CALCARIO DOLOMITICO', [NPK, UREIA])).toBeNull();
    // "NPK 20-05-20" tem 3 palavras distintas; "NPK 10-05" casa 2 (67%): antes sugeria (60%), agora não.
    expect(descriptionSimilarity('FERTILIZANTE NPK 10-05 GRANULADO', 'NPK 20-05-20')).toBe(0.67);
    expect(suggestByDescription('FERTILIZANTE NPK 10-05 GRANULADO', [NPK, UREIA])).toBeNull();
  });
});
