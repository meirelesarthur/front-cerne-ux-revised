import { describe, expect, it } from 'vitest';

import { copiesToDeactivate, findSimilarOperations, similarityKey, similarOperationGroups, type SimilarCandidate } from './similarOperations';

const op = (uuid: string, name: string, over: Partial<SimilarCandidate> = {}): SimilarCandidate => ({
  uuid,
  name,
  is_enabled: true,
  operation_type_uuid: 'venda',
  direction: 'saida',
  cfop: '5101',
  ...over,
});

const ops = [
  op('a', 'Venda de milho'),
  op('b', 'Venda de soja — Tocantins'),
  op('c', 'Venda de soja — Goiás'),
  op('d', 'Venda de soja', { is_enabled: false }),
  op('e', 'Venda de mercadoria', { cfop: '5102' }),
  op('f', 'Devolução', { direction: 'entrada', cfop: '1201' }),
];

describe('similarOperations', () => {
  it('chave = tipo + direção + CFOP; sem um dos três, não agrupa', () => {
    expect(similarityKey(op('x', 'x'))).toBe('venda|saida|5101');
    expect(similarityKey(op('x', 'x', { cfop: null }))).toBeNull();
  });

  it('ao criar, acha as ativas parecidas (aceite 7)', () => {
    const found = findSimilarOperations({ operation_type_uuid: 'venda', direction: 'saida', cfop: '5101' }, ops);
    expect(found.map((o) => o.uuid)).toEqual(['a', 'c', 'b']);
  });

  it('ao salvar, a própria Operação fica de fora', () => {
    const found = findSimilarOperations({ uuid: 'a', operation_type_uuid: 'venda', direction: 'saida', cfop: '5101' }, ops);
    expect(found.map((o) => o.uuid)).not.toContain('a');
  });

  it('a lista destaca o grupo de 3 parecidas (desativada não conta)', () => {
    const groups = similarOperationGroups(ops);
    expect(groups).toHaveLength(1);
    expect(groups[0].operations.map((o) => o.uuid)).toEqual(['a', 'c', 'b']);
  });

  it('desativar cópias deixa a escolhida', () => {
    expect(copiesToDeactivate([op('a', 'a'), op('b', 'b'), op('c', 'c')], 'b')).toEqual(['a', 'c']);
    expect(copiesToDeactivate([op('a', 'a')], 'z')).toEqual([]);
  });
});
