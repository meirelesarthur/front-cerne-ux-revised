import { describe, expect, it } from 'vitest';

import {
  destinationInApportionment,
  destinationNeedsWarehouse,
  destinationTotals,
  itemCostTiming,
  itemDestination,
  missingWarehouses,
} from './invoiceItemDestination';

const facts = (over: Partial<Parameters<typeof itemDestination>[0]> = {}) => ({
  product_type: null,
  product_warehouse: null,
  operation_item_kind: 'produto' as const,
  operation_moves_stock: false,
  ...over,
});

describe('itemDestination — destino pelo tipo do produto (ESP-19, regra 6)', () => {
  it('imobilizado vai para o patrimônio, mesmo numa Operação que movimenta estoque (aceite 5)', () => {
    expect(itemDestination(facts({ product_type: 'imobilizado', product_warehouse: true, operation_moves_stock: true }))).toBe('asset');
  });

  it('serviço é despesa', () => {
    expect(itemDestination(facts({ product_type: 'servico' }))).toBe('expense');
  });

  it('insumo, uso e consumo e revenda: estoque com armazém, despesa sem', () => {
    expect(itemDestination(facts({ product_type: 'insumo', product_warehouse: true }))).toBe('stock');
    expect(itemDestination(facts({ product_type: 'uso_consumo', product_warehouse: true }))).toBe('stock');
    expect(itemDestination(facts({ product_type: 'uso_consumo', product_warehouse: false }))).toBe('expense');
    expect(itemDestination(facts({ product_type: 'revenda', product_warehouse: true }))).toBe('stock');
  });

  it('sem produto cadastrado vale o Tipo da Operação', () => {
    expect(itemDestination(facts({ operation_item_kind: 'servico', operation_moves_stock: true }))).toBe('expense');
    expect(itemDestination(facts({ operation_moves_stock: true }))).toBe('stock');
    expect(itemDestination(facts())).toBe('expense');
  });
});

describe('custo agora ou na saída (ESP-34, regra 2 e aceite 6)', () => {
  it('decorre do destino', () => {
    expect(itemCostTiming('stock')).toBe('onExit');
    expect(itemCostTiming('expense')).toBe('now');
    expect(itemCostTiming('asset')).toBe('asset');
  });

  it('armazém só para estoque; o rateio cobre o resto', () => {
    expect(destinationNeedsWarehouse('stock')).toBe(true);
    expect(destinationNeedsWarehouse('expense')).toBe(false);
    expect(destinationInApportionment('stock')).toBe(false);
    expect(destinationInApportionment('asset')).toBe(true);
    expect(destinationInApportionment('expense')).toBe(true);
  });

  it('as partes somam o total da nota (ESP-34, regra 3)', () => {
    const totals = destinationTotals([
      { destination: 'expense', value: 18810 },
      { destination: 'stock', value: 1956 },
      { destination: 'stock', value: 0.1 },
    ]);
    expect(totals).toEqual({ stock: 1956.1, asset: 0, expense: 18810, apportioned: 18810, total: 20766.1 });
  });

  it('item de estoque que entra sem armazém impede confirmar; o recusado não conta', () => {
    expect(
      missingWarehouses([
        { key: '1', destination: 'stock', warehouse_uuid: null, enters: true },
        { key: '2', destination: 'stock', warehouse_uuid: 'w', enters: true },
        { key: '3', destination: 'expense', warehouse_uuid: null, enters: true },
        { key: '4', destination: 'stock', warehouse_uuid: null, enters: false },
      ])
    ).toEqual(['1']);
  });
});
