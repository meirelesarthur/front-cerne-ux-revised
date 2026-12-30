import { describe, expect, it } from 'vitest';

import { buildSaleFromOrderValues, type SaleDraftWithOrder } from './sale-from-order-mapper';

const draft = {
  order: {
    uuid: 'o',
    code: '1',
    status: { value: 1, label: 'Em aberto', color: 'x' },
    client: null,
    installment_details: null,
  },
  payment_methods: [{ value: '01', label: 'Dinheiro' }],
  items: [
    {
      product: { uuid: 'p1', description: 'Milho', measurement: 'KG' },
      ordered_quantity: 10,
      remaining_quantity: 10,
    },
    {
      product: { uuid: 'p2', description: 'Soja', measurement: 'KG' },
      ordered_quantity: 5,
      remaining_quantity: 0,
    },
    {
      product: { uuid: 'p1', description: 'Milho', measurement: 'KG' },
      ordered_quantity: 4,
      remaining_quantity: 2,
    },
  ],
  order_detail: {
    due_date: '2026-11-15',
    note: 'obs do pedido',
    freight: 50,
    payment_method: { value: '01', label: 'Dinheiro' },
    items: [
      { uuid: 'i1', product: { uuid: 'p1' }, quantity: 10, price: 12.5, discount: 5, total: 120 },
      { uuid: 'i2', product: { uuid: 'p2' }, quantity: 5, price: 3, discount: 0, total: 15 },
      { uuid: 'i3', product: { uuid: 'p1' }, quantity: 4, price: 20, discount: 100, total: 0 },
    ],
  },
} as unknown as SaleDraftWithOrder;

describe('buildSaleFromOrderValues', () => {
  const form = buildSaleFromOrderValues(draft, '2026-10-20');

  it('preenche o cabeçalho com os dados do pedido', () => {
    expect(form.due_date).toBe('2026-11-15');
    expect(form.note).toBe('obs do pedido');
    expect(form.freight).toBe(50);
    expect(form.payment_method).toEqual({ value: '01', label: 'Dinheiro' });
  });

  it('traz a quantidade restante, o preço e o desconto do pedido; item sem saldo fica de fora', () => {
    expect(form.items).toHaveLength(2);
    expect(form.items[0]).toMatchObject({ quantity: 10, price: 12.5, discount: 5 });
  });

  it('casa o produto repetido pela ordem e limita o desconto ao bruto da linha', () => {
    expect(form.items[1]).toMatchObject({ quantity: 2, price: 20, discount: 40 });
  });

  it('sem o detalhe do pedido, vencimento e preço ficam vazios', () => {
    const empty = buildSaleFromOrderValues(
      { ...draft, order_detail: null } as SaleDraftWithOrder,
      '2026-10-20'
    );
    expect(empty.due_date).toBeNull();
    expect(empty.items[0].price).toBe('');
  });
});
