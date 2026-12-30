// 29/12/2026 (front oficial): duplicar copia a Operação (geral e por item) e o encarregado, e deixou de copiar a
// prioridade; o caso antigo, que esperava tipo e prioridade copiados, mudou por isso.
import { describe, expect, it } from 'vitest';

import { buildDuplicateState, duplicableItems, isDuplicateOrderState } from './duplicateOrder';

const insumos = { uuid: 'op-1', name: 'Compra de insumos', item_kind: 'produto' };
const frete = { uuid: 'op-2', name: 'Frete', item_kind: 'servico' };

const order = {
  uuid: 'o1',
  code: '0012',
  type: 'P',
  type_label: 'Produto',
  operation: insumos,
  harvest: { uuid: 'h1', description: 'Safra 26/27' },
  status: 7,
  priority: 0,
  priority_label: 'Alta',
  request_date: '2026-11-03',
  justification: 'Plantio',
  description: 'Adubação',
  observation: 'Duas cargas',
  nfe: '123',
  items: [
    { uuid: 'i1', product: { uuid: 'p1', description: 'NPK' }, description: 'NPK (t)', quantity: 40, operation: insumos, delivery_date: '2026-11-20' },
    { uuid: 'i2', product: null, description: 'Frete do adubo', quantity: 12, operation: frete, observation: 'Até a sede' },
    { uuid: 'i3', product: null, description: 'Cancelado', quantity: 1, status: 'C' },
  ],
  attachments: [{ uuid: 'a1', name: 'nota.pdf', file_url: null }],
  movements: [{ uuid: 'm1' }],
} as never;

describe('buildDuplicateState', () => {
  const state = buildDuplicateState(order, ['i1', 'i2', 'i3'], '2026-11-25');

  it('copia os dados gerais, com a Operação, e põe a data de hoje', () => {
    expect(state.duplicateOf.code).toBe('0012');
    expect(state.values).toMatchObject({
      operation: { value: 'op-1', label: 'Compra de insumos', item_kind: 'produto' },
      request_date: '2026-11-25',
      justification: 'Plantio',
      description: 'Adubação',
      observation: 'Duas cargas',
    });
  });

  it('não copia prioridade, safra nem anexos', () => {
    expect(state.values).not.toHaveProperty('priority');
    expect(state.values).not.toHaveProperty('harvest_uuid');
    expect(state.values.attachments).toEqual([]);
  });

  it('os itens entram como novos, sem data de entrega; só a Operação diferente da geral fica na linha', () => {
    expect(state.values.items).toHaveLength(2);
    expect(state.values.items?.at(0)).toMatchObject({ item_uuid: null, operation: null, delivery_date: null });
    expect(state.values.items?.at(1)).toMatchObject({ operation: { value: 'op-2' }, observation: 'Até a sede' });
  });

  it('leva só os itens marcados', () => {
    expect(buildDuplicateState(order, ['i2'], '2026-11-25').values.items).toHaveLength(1);
  });

  it('item cancelado não é oferecido', () => {
    expect(duplicableItems(order).map((item) => item.uuid)).toEqual(['i1', 'i2']);
  });

  it('reconhece o estado de navegação', () => {
    expect(isDuplicateOrderState(state)).toBe(true);
    expect(isDuplicateOrderState(null)).toBe(false);
    expect(isDuplicateOrderState({ foo: 1 })).toBe(false);
  });
});
