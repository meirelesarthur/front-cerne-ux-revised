// Decisões do dono de 07/12/2026 sobre a exceção fiscal (regras puras; portável):
//   - a exceção em vigor vale na nota e vence a regra da Operação por UF, que vence o produto, que vence o grupo;
//   - o escopo aceita grupo de produto;
//   - duas exceções só conflitam quando mexem no mesmo campo de tributação.
import { describe, expect, it } from 'vitest';

import {
  EMPTY_EXCEPTION_SCOPE,
  exceptionConflicts,
  exceptionsFor,
  scopeCovers,
  scopeCoversProduct,
  type ScopeUniverse,
  type TaxExceptionLike,
} from './taxExceptionScope';
import { type OperationUfRule, overlappingTaxFields, resolveTaxation } from './taxPrecedence';

const rules: OperationUfRule[] = [{ uf: 'TO', regime: 'normal', values: { icms_cst: '00', icms_rate: 12, pis_cst: '06' } }];
const byField = (list: ReturnType<typeof resolveTaxation>) => Object.fromEntries(list.map((tax) => [tax.field, tax]));

describe('ordem da tributação com a exceção (07/12/2026)', () => {
  it('a exceção vence a regra da Operação só no campo que ela define, e leva o nome para a etiqueta', () => {
    const taxes = byField(
      resolveTaxation({
        regime: 'normal',
        issuer_uf: 'TO',
        rules,
        product: { icms_cst: '40', cofins_cst: '01' },
        exceptions: [{ uuid: 'e1', name: 'Diferimento — soja (TO)', values: { icms_cst: '51' } }],
      })
    );
    expect(taxes.icms_cst).toMatchObject({ value: '51', origin: 'exception', exception: { uuid: 'e1', name: 'Diferimento — soja (TO)' } });
    expect(taxes.icms_rate).toMatchObject({ value: 12, origin: 'operation', uf: 'TO' });
    expect(taxes.pis_cst).toMatchObject({ value: '06', origin: 'operation' });
    expect(taxes.cofins_cst).toMatchObject({ value: '01', origin: 'product' });
  });

  it('duas exceções com campos diferentes valem juntas no mesmo item', () => {
    const taxes = byField(
      resolveTaxation({
        regime: 'normal',
        issuer_uf: 'TO',
        rules,
        product: {},
        exceptions: [
          { uuid: 'e1', name: 'ICMS', values: { icms_cst: '51' } },
          { uuid: 'e2', name: 'PIS e COFINS', values: { pis_cst: '07', cofins_cst: '07' } },
        ],
      })
    );
    expect(taxes.icms_cst.exception?.uuid).toBe('e1');
    expect(taxes.pis_cst).toMatchObject({ value: '07', origin: 'exception' });
    expect(taxes.cofins_cst.exception?.uuid).toBe('e2');
  });

  it('sem exceção e sem regra, o produto vence o grupo; campo que o produto não guarda vem do grupo', () => {
    const taxes = byField(
      resolveTaxation({
        regime: 'normal',
        issuer_uf: 'MT',
        rules,
        product: { icms_cst: '40' },
        group: { icms_cst: '51', pis_cst: '06' },
      })
    );
    expect(taxes.icms_cst).toMatchObject({ value: '40', origin: 'product' });
    expect(taxes.pis_cst).toMatchObject({ value: '06', origin: 'group' });
    expect(taxes.cofins_cst).toMatchObject({ value: null, origin: 'product' });
  });

  it('sem `exceptions` e sem `group`, a ordem antiga continua (Operação por UF, depois o produto)', () => {
    const taxes = byField(resolveTaxation({ regime: 'normal', issuer_uf: 'TO', rules, product: { icms_cst: '40', cofins_cst: '01' } }));
    expect(taxes.icms_cst).toMatchObject({ value: '00', origin: 'operation' });
    expect(taxes.cofins_cst).toMatchObject({ value: '01', origin: 'product' });
  });

  it('campos em comum entre duas listas de valores', () => {
    expect(overlappingTaxFields({ icms_cst: '51' }, { pis_cst: '07' })).toEqual([]);
    expect(overlappingTaxFields({ icms_cst: '51', icms_rate: 12 }, { icms_cst: '20', icms_rate: null })).toEqual(['icms_cst']);
    expect(overlappingTaxFields(null, { icms_cst: '20' })).toEqual([]);
  });
});

const universe: ScopeUniverse = {
  products: [
    { uuid: 'soja', name: 'Soja em grão', product_type: 'producao_propria', group_uuid: 'graos' },
    { uuid: 'ureia', name: 'Ureia', product_type: 'insumo', group_uuid: 'insumos' },
    { uuid: 'npk', name: 'Adubo NPK', product_type: 'insumo', group_uuid: 'insumos' },
  ],
  operations: [{ uuid: 'venda', name: 'Venda de soja' }],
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

describe('escopo por grupo de produto (07/12/2026)', () => {
  const byGroup = { ...EMPTY_EXCEPTION_SCOPE, product_group_uuids: ['insumos'] };

  it('o grupo cobre todo produto dele e soma com produtos e tipos', () => {
    expect(scopeCoversProduct(byGroup, { uuid: 'ureia', product_type: 'insumo', group_uuid: 'insumos' })).toBe(true);
    expect(scopeCoversProduct(byGroup, { uuid: 'soja', product_type: 'producao_propria', group_uuid: 'graos' })).toBe(false);
    expect(scopeCoversProduct({ ...byGroup, product_uuids: ['soja'] }, { uuid: 'soja', product_type: 'producao_propria', group_uuid: 'graos' })).toBe(true);
    expect(scopeCovers(byGroup, { product_uuid: 'npk', product_type: 'insumo', product_group_uuid: 'insumos', operation_uuid: 'venda', uf: 'GO' })).toBe(true);
  });

  it('escopo antigo, sem a chave de grupos, continua valendo', () => {
    const old = { product_uuids: [], product_types: [], operation_uuids: [], ufs: [] };
    expect(scopeCoversProduct(old, { uuid: 'ureia', product_type: 'insumo', group_uuid: 'insumos' })).toBe(true);
  });
});

describe('conflito só quando os campos se sobrepõem (07/12/2026)', () => {
  const existing = exception({});

  it('ICMS e PIS/COFINS no mesmo produto, Operação e UF não conflitam', () => {
    const candidate = exception({ uuid: 'e2', name: 'PIS e COFINS — soja', values: { pis_cst: '07', cofins_cst: '07' } });
    expect(exceptionConflicts(candidate, [existing], universe)).toEqual([]);
  });

  it('as duas no CST do ICMS conflitam, e o conflito diz o campo', () => {
    const candidate = exception({ uuid: 'e2', name: 'Isenção — soja', values: { icms_cst: '40', pis_cst: '07' } });
    const conflicts = exceptionConflicts(candidate, [existing], universe);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]).toMatchObject({ exception_uuid: 'e1', uf: 'TO', fields: ['icms_cst'] });
  });

  it('sem os valores da candidata (prévia só do escopo), vale o cruzamento do escopo', () => {
    const { values: _values, ...scopeOnly } = exception({ uuid: 'e2' });
    expect(exceptionConflicts(scopeOnly, [existing], universe)).toHaveLength(1);
  });

  it('na nota, valem todas as exceções em vigor que cobrem o item, em ordem de nome', () => {
    const pis = exception({ uuid: 'e2', name: 'PIS e COFINS — soja', values: { pis_cst: '07' } });
    const ended = exception({ uuid: 'e3', name: 'Antiga', valid_until: '2026-11-15' });
    const item = { product_uuid: 'soja', product_type: 'producao_propria' as const, product_group_uuid: 'graos', operation_uuid: 'venda', uf: 'TO' };
    expect(exceptionsFor([pis, existing, ended], item, '2026-12-07').map((e) => e.uuid)).toEqual(['e1', 'e2']);
    expect(exceptionsFor([pis, existing], { ...item, uf: 'GO' }, '2026-12-07')).toEqual([]);
  });
});
