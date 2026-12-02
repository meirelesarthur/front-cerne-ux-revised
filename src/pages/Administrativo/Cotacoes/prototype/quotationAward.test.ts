import { describe, expect, it } from 'vitest';

import { buildQuotationMap } from '../../Solicitacao/prototype/quotationMap';

import {
  awardOptions,
  awardTotal,
  buildAwardOrders,
  itemsWithoutAward,
  suggestAward,
  validateAward,
} from './quotationAward';

// Mesmo desenho da 0022 de demonstração, menor: 3 itens, 3 fornecedores.
const map = buildQuotationMap({
  items: [
    { uuid: 'i1', product: 'Semente', description: 'Semente milho', quantity: 45 },
    { uuid: 'i2', product: 'NPK', description: 'Adubo NPK', quantity: 12 },
    { uuid: 'i3', product: 'Herbicida', description: 'Herbicida', quantity: 60 },
  ],
  suppliers: [
    {
      uuid: 'q-sementes', name: 'Sementes Brasil', received: true, date: null,
      prices: [880, null, null], total_reported: null, freight: 0, discount: 0, delivery_days: 5, payment_condition: null,
    },
    {
      uuid: 'q-agronutri', name: 'AgroNutri', received: true, date: null,
      prices: [925, 3090, 48.5], total_reported: null, freight: 0, discount: 0, delivery_days: 4, payment_condition: null,
    },
    {
      uuid: 'q-campo', name: 'Campo Forte', received: true, date: null,
      prices: [null, 3020, 51], total_reported: null, freight: 0, discount: 0, delivery_days: 6, payment_condition: null,
    },
    {
      uuid: 'q-agrovale', name: 'AgroVale', received: false, date: null,
      prices: [800, 2000, 10], total_reported: null, freight: 0, discount: 0, delivery_days: null, payment_condition: null,
    },
  ],
});

describe('finalizar a cotação e gerar as ordens', () => {
  it('sugere o menor preço de cada item, entre quem respondeu', () => {
    expect(suggestAward(map)).toEqual({ i1: 'q-sementes', i2: 'q-campo', i3: 'q-agronutri' });
  });

  it('opções do item: só quem respondeu e cotou o item, do menor para o maior', () => {
    expect(awardOptions(map, 'i2').map((o) => o.uuid)).toEqual(['q-campo', 'q-agronutri']);
    expect(awardOptions(map, 'x')).toEqual([]);
  });

  it('uma ordem por fornecedor, com o preço cotado', () => {
    const orders = buildAwardOrders(map, suggestAward(map));
    expect(orders.map((o) => o.quotation_uuid)).toEqual(['q-sementes', 'q-campo', 'q-agronutri']);
    expect(orders[1]).toEqual({
      quotation_uuid: 'q-campo',
      supplier_name: 'Campo Forte',
      items: [{ item_uuid: 'i2', quantity: 12, unit_price: 3020 }],
      total: 36240,
    });
    expect(awardTotal(orders)).toBe(45 * 880 + 12 * 3020 + 60 * 48.5);
  });

  it('o mesmo fornecedor em dois itens vira uma ordem só', () => {
    const orders = buildAwardOrders(map, { i1: 'q-agronutri', i2: 'q-agronutri', i3: null });
    expect(orders).toHaveLength(1);
    expect(orders[0].items.map((row) => row.item_uuid)).toEqual(['i1', 'i2']);
    expect(itemsWithoutAward(map, { i1: 'q-agronutri', i2: 'q-agronutri', i3: null })).toBe(1);
  });

  it('valida: nada escolhido, ou fornecedor que não cotou o item', () => {
    expect(validateAward(map, { i1: null, i2: null, i3: null })).toBe('empty');
    expect(validateAward(map, { i1: 'q-campo', i2: null, i3: null })).toBe('notQuoted');
    expect(validateAward(map, { i1: 'q-agrovale', i2: null, i3: null })).toBe('notQuoted');
    expect(validateAward(map, suggestAward(map))).toBeNull();
  });
});
