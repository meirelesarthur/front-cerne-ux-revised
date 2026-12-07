// Regras puras da ficha do produto com abas (decisões do dono de 07/12/2026: D-50, embalagens com GTIN, rastreio por
// fazenda, dados agronômicos).
import { describe, expect, it } from 'vitest';

import { EMPTY_PRODUCT_FISCAL } from './productFiscalCompleteness';
import {
  EMPTY_AGRONOMIC,
  EMPTY_STOCK,
  firstTabWithProblem,
  isValidGtin,
  normalizeRecord,
  type ProductPackaging,
  type ProductRecordData,
  productRecordProblems,
  supplierLinkFor,
  tabProblemCounts,
  withGtinCheckDigit,
} from './productRecordRules';

const packaging = (values: Partial<ProductPackaging> = {}): ProductPackaging => ({
  key: 'p1',
  unit: 'SC',
  use: 'purchase',
  conversion: 'multiply',
  factor: 20,
  gross_weight: 20.2,
  net_weight: 20,
  gtin_mode: 'none',
  gtin: null,
  is_active: true,
  ...values,
});

const record = (values: Partial<ProductRecordData> = {}): ProductRecordData => ({
  code: '000501',
  description: 'Ureia 45%',
  group_uuid: 'g1',
  category_uuid: 'c1',
  brand: null,
  reference: null,
  is_enabled: true,
  stock_unit: 'KG',
  packagings: [],
  stock: { ...EMPTY_STOCK },
  suppliers: [],
  agronomic: { ...EMPTY_AGRONOMIC },
  fiscal: { ...EMPTY_PRODUCT_FISCAL },
  ...values,
});

const context = { agroKind: null, warehouseFarm: (uuid: string) => (uuid === 'w-sr' ? 'f-sr' : 'f-bv') };

describe('GTIN', () => {
  it('confere o dígito verificador do GS1 (8, 12, 13 e 14 dígitos)', () => {
    expect(isValidGtin('7891000315507')).toBe(true);
    expect(isValidGtin('7891000315508')).toBe(false);
    expect(isValidGtin('96385074')).toBe(true);
    expect(isValidGtin('17891000315504')).toBe(true);
    expect(isValidGtin('789100031550')).toBe(false);
    expect(isValidGtin('SEM GTIN')).toBe(false);
    expect(isValidGtin(withGtinCheckDigit('789123400001'))).toBe(true);
  });
});

describe('problemas da ficha e a aba de cada um', () => {
  it('ficha mínima válida não tem problema', () => {
    expect(productRecordProblems(record(), context)).toEqual({});
  });

  it('descrição, grupo e unidade de estoque são obrigatórios; contador por aba e primeira aba com erro', () => {
    const problems = productRecordProblems(record({ description: ' ', group_uuid: null, stock_unit: null }), context);
    expect(problems).toMatchObject({ description: 'required', group_uuid: 'required', stock_unit: 'required' });
    expect(tabProblemCounts(Object.keys(problems))).toEqual({ general: 2, units: 1 });
    expect(firstTabWithProblem(['suppliers.0.factor', 'stock_unit'])).toBe('units');
    expect(firstTabWithProblem(['ncm'])).toBe('fiscal');
  });

  it('embalagem: fator positivo, peso líquido até o bruto, GTIN válido ou "Sem GTIN", sem repetida', () => {
    const problems = productRecordProblems(
      record({
        packagings: [
          packaging({ factor: 0, net_weight: 21, gtin_mode: 'gtin', gtin: '7891000315508' }),
          packaging({ key: 'p2', gtin_mode: null }),
          packaging({ key: 'p3' }),
        ],
      }),
      context
    );
    expect(problems).toMatchObject({
      'packagings.0.factor': 'positive',
      'packagings.0.net_weight': 'weights',
      'packagings.0.gtin': 'gtin_invalid',
      'packagings.1.gtin_mode': 'required',
      'packagings.2.unit': 'duplicate',
    });
  });

  it('por fazenda: sem fazenda repetida e o armazém é da fazenda da linha', () => {
    const problems = productRecordProblems(
      record({
        stock: {
          ...EMPTY_STOCK,
          controls_stock: true,
          farms: [
            { key: 'a', farm_uuid: 'f-sr', min_stock: 10, warehouse_uuid: 'w-bv', cost_center_uuid: null },
            { key: 'b', farm_uuid: 'f-sr', min_stock: -1, warehouse_uuid: null, cost_center_uuid: null },
          ],
        },
      }),
      context
    );
    expect(problems).toEqual({
      'stock.farms.0.warehouse_uuid': 'other_farm',
      'stock.farms.1.farm_uuid': 'duplicate',
      'stock.farms.1.min_stock': 'not_negative',
    });
  });

  it('fornecedores (D-50): código obrigatório, sem código repetido no mesmo fornecedor e um padrão só', () => {
    const link = { supplier_uuid: 's1', supplier_code: 'AN-1', unit: 'SC', conversion: 'multiply' as const, factor: 50, is_default: false };
    const problems = productRecordProblems(
      record({ suppliers: [{ key: 'a', ...link }, { key: 'b', ...link, supplier_code: 'an-1 ' }] }),
      context
    );
    expect(problems).toEqual({ 'suppliers.1.supplier_code': 'duplicate', 'suppliers.default': 'one_default' });
    expect(supplierLinkFor([link], 's1', ' an-1')).toBe(0);
    expect(supplierLinkFor([link], 's2', 'AN-1')).toBe(-1);
  });

  it('agronômico: defensivo exige princípio ativo, registro MAPA e classe; semente exige cultivar', () => {
    const defensivo = productRecordProblems(record(), { ...context, agroKind: 'defensivo' });
    expect(Object.keys(defensivo).sort()).toEqual([
      'agronomic.active_ingredients',
      'agronomic.mapa_registry',
      'agronomic.toxicological_class',
    ]);
    expect(productRecordProblems(record(), { ...context, agroKind: 'semente' })).toEqual({ 'agronomic.cultivar_uuid': 'required' });
    const percent = productRecordProblems(
      record({ agronomic: { ...EMPTY_AGRONOMIC, active_ingredients: [{ key: 'i', ingredient_uuid: 'gli', concentration: 120, unit: '%' }] } }),
      { ...context, agroKind: 'fertilizante' }
    );
    expect(percent).toEqual({ 'agronomic.active_ingredients.0.concentration': 'percent' });
  });
});

describe('normalizeRecord', () => {
  it('sem tipo agronômico tira os dados agronômicos; germinação só para semente; GTIN só com dígitos', () => {
    const normalized = normalizeRecord(
      record({
        agronomic: { ...EMPTY_AGRONOMIC, mapa_registry: 'MG-123' },
        stock: { ...EMPTY_STOCK, requires_germination: true },
        packagings: [packaging({ gtin_mode: 'gtin', gtin: '789 1000 315507' }), packaging({ key: 'p2', gtin: '123' })],
      }),
      null
    );
    expect(normalized.agronomic.mapa_registry).toBeNull();
    expect(normalized.stock.requires_germination).toBe(false);
    expect(normalized.packagings.map((p) => p.gtin)).toEqual(['7891000315507', null]);
  });
});
