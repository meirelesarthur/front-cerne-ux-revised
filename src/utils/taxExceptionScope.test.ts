import { describe, expect, it } from 'vitest';

import {
  affectedItems,
  EMPTY_EXCEPTION_SCOPE,
  exceptionConflicts,
  exceptionFor,
  exceptionStatus,
  periodsOverlap,
  scopeCovers,
  type ScopeUniverse,
  type TaxExceptionLike,
} from './taxExceptionScope';

const universe: ScopeUniverse = {
  products: [
    { uuid: 'soja', name: 'Soja em grão', product_type: 'producao_propria' },
    { uuid: 'milho', name: 'Milho em grão', product_type: 'producao_propria' },
    { uuid: 'ureia', name: 'Ureia', product_type: 'insumo' },
  ],
  operations: [
    { uuid: 'venda-soja', name: 'Venda de soja' },
    { uuid: 'venda-milho', name: 'Venda de milho' },
  ],
  ufs: ['TO', 'GO'],
};

const exception = (over: Partial<TaxExceptionLike>): TaxExceptionLike => ({
  uuid: 'e1',
  name: 'Diferimento — soja (TO)',
  is_enabled: true,
  scope: { ...EMPTY_EXCEPTION_SCOPE, product_uuids: ['soja'], ufs: ['TO'] },
  valid_from: '2026-11-01',
  valid_until: null,
  values: { icms_cst: '51' },
  ...over,
});

describe('taxExceptionScope', () => {
  it('períodos com fim aberto se sobrepõem; separados não', () => {
    expect(periodsOverlap('2026-01-01', null, '2027-01-01', null)).toBe(true);
    expect(periodsOverlap('2026-01-01', '2026-06-30', '2026-07-01', null)).toBe(false);
  });

  it('escopo vazio vale para tudo; tipo de produto cobre os produtos do tipo', () => {
    const item = { product_uuid: 'milho', product_type: 'producao_propria' as const, operation_uuid: 'venda-milho', uf: 'GO' };
    expect(scopeCovers(EMPTY_EXCEPTION_SCOPE, item)).toBe(true);
    expect(scopeCovers({ ...EMPTY_EXCEPTION_SCOPE, product_types: ['producao_propria'] }, item)).toBe(true);
    expect(scopeCovers({ ...EMPTY_EXCEPTION_SCOPE, ufs: ['TO'] }, item)).toBe(false);
  });

  it('prévia: produtos, Operações e UFs afetados antes de salvar (aceite 2)', () => {
    const affected = affectedItems({ ...EMPTY_EXCEPTION_SCOPE, product_types: ['producao_propria'], ufs: ['TO'] }, universe);
    expect(affected.products.map((p) => p.uuid)).toEqual(['milho', 'soja']);
    expect(affected.operations).toHaveLength(2);
    expect(affected.ufs).toEqual(['TO']);
  });

  it('segunda exceção para o mesmo produto, Operação e UF na mesma vigência é conflito (aceite 3)', () => {
    const existing = exception({});
    const candidate = exception({ uuid: 'e2', name: 'Isenção — grãos', scope: { ...EMPTY_EXCEPTION_SCOPE, product_types: ['producao_propria'] } });
    const conflicts = exceptionConflicts(candidate, [existing], universe);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]).toMatchObject({ exception_name: 'Diferimento — soja (TO)', uf: 'TO' });
    expect(conflicts[0].product.uuid).toBe('soja');
  });

  it('sem conflito: outra UF, outro período, desativada ou a própria', () => {
    const existing = exception({});
    expect(exceptionConflicts(exception({ uuid: 'e2', scope: { ...EMPTY_EXCEPTION_SCOPE, product_uuids: ['soja'], ufs: ['GO'] } }), [existing], universe)).toEqual([]);
    expect(exceptionConflicts(exception({ uuid: 'e2', valid_from: '2025-01-01', valid_until: '2025-12-31' }), [existing], universe)).toEqual([]);
    expect(exceptionConflicts(exception({ uuid: 'e2' }), [{ ...existing, is_enabled: false }], universe)).toEqual([]);
    expect(exceptionConflicts(existing, [existing], universe)).toEqual([]);
  });

  it('na nota, vale a exceção ativa na data que cobre o item', () => {
    const list = [exception({})];
    const soja = { product_uuid: 'soja', product_type: 'producao_propria' as const, operation_uuid: 'venda-soja', uf: 'TO' };
    expect(exceptionFor(list, soja, '2026-12-03')?.uuid).toBe('e1');
    expect(exceptionFor(list, soja, '2026-10-01')).toBeNull();
    expect(exceptionFor(list, { ...soja, uf: 'GO' }, '2026-12-03')).toBeNull();
  });

  it('situação por data', () => {
    expect(exceptionStatus(exception({}), '2026-12-03')).toBe('active');
    expect(exceptionStatus(exception({ valid_from: '2027-01-01' }), '2026-12-03')).toBe('scheduled');
    expect(exceptionStatus(exception({ valid_until: '2026-11-30' }), '2026-12-03')).toBe('ended');
    expect(exceptionStatus(exception({ is_enabled: false }), '2026-12-03')).toBe('inactive');
  });
});
