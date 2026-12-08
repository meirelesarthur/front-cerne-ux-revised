import { describe, expect, it } from 'vitest';

import {
  acceptLayout,
  assignAll,
  assignPending,
  canAcceptGroups,
  defaultAssignment,
  type GroupableItem,
  groupBySupplier,
  groupsNeedingOperation,
  moveItems,
  ordersCount,
  pendingCount,
  searchGroupItems,
} from './supplierGroups';

const item = (uuid: string, name: string, amount: number, defaultSupplierUuid: string | null): GroupableItem => ({
  uuid,
  name,
  quantity: 1,
  amount,
  defaultSupplierUuid,
});

// Mesmo desenho da 0026 de demonstração, menor: dois fornecedores padrão e um item sem fornecedor.
const ITEMS = [
  item('i1', 'Filtro de óleo', 400, 'tratormaq'),
  item('i2', 'Rolamento', 1800, 'tratormaq'),
  item('i3', 'Diesel S10', 6000, 'posto'),
  item('i4', 'Papel A4', 150, null),
];

describe('agrupamento pelo fornecedor padrão', () => {
  it('um grupo por fornecedor, o de maior valor com o código do pedido, e os sem fornecedor por último', () => {
    const groups = groupBySupplier(ITEMS, defaultAssignment(ITEMS), '0026');
    expect(groups.map((g) => [g.code, g.supplierUuid, g.items.length, g.total])).toEqual([
      ['0026', 'posto', 1, 6000],
      ['0026-2', 'tratormaq', 2, 2200],
      [null, null, 1, 150],
    ]);
  });

  it('só libera sem item pendente', () => {
    const start = defaultAssignment(ITEMS);
    expect(pendingCount(ITEMS, start)).toBe(1);
    expect(canAcceptGroups(ITEMS, start)).toBe(false);
    const done = assignPending(ITEMS, start, 'tratormaq');
    expect(pendingCount(ITEMS, done)).toBe(0);
    expect(canAcceptGroups(ITEMS, done)).toBe(true);
    expect(ordersCount(ITEMS, done)).toBe(2);
    expect(canAcceptGroups([], {})).toBe(false);
  });

  it('mover itens para outro fornecedor muda os grupos e os códigos previstos', () => {
    const moved = moveItems(defaultAssignment(ITEMS), ['i3', 'i4'], 'tratormaq');
    const groups = groupBySupplier(ITEMS, moved, '0026');
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ code: '0026', supplierUuid: 'tratormaq', total: 8350 });
  });

  it('atribuir todos os pendentes não mexe em quem já tem fornecedor', () => {
    const done = assignPending(ITEMS, defaultAssignment(ITEMS), 'posto');
    expect(done).toEqual({ i1: 'tratormaq', i2: 'tratormaq', i3: 'posto', i4: 'posto' });
  });

  it('mesmo fornecedor para todos: uma ordem só', () => {
    const all = assignAll(ITEMS, 'agrovale');
    expect(ordersCount(ITEMS, all)).toBe(1);
    expect(groupBySupplier(ITEMS, all, '0026').map((g) => g.code)).toEqual(['0026']);
  });

  it('diálogo pequeno com um fornecedor e poucos itens; painel a partir de 8 itens ou 2 grupos', () => {
    const single = [item('a', 'Rolamento', 10, 'tratormaq'), item('b', 'Retentor', 10, 'tratormaq')];
    expect(acceptLayout(single)).toBe('dialog');
    expect(acceptLayout([item('a', 'Rolamento', 10, null)])).toBe('dialog');
    expect(acceptLayout(ITEMS)).toBe('panel');
    expect(acceptLayout([...single, item('c', 'Papel', 5, null)])).toBe('panel');
    const many = Array.from({ length: 8 }, (_, index) => item(`m${index}`, 'Peça', 1, 'tratormaq'));
    expect(acceptLayout(many)).toBe('panel');
  });

  it('busca no grupo sem diferenciar acento e maiúsculas', () => {
    expect(searchGroupItems(ITEMS, 'oleo').map((i) => i.uuid)).toEqual(['i1']);
    expect(searchGroupItems(ITEMS, '  ')).toHaveLength(4);
  });

  it('operação por ordem: só os grupos com item que a operação da solicitação não aceita', () => {
    const groups = groupBySupplier(ITEMS, defaultAssignment(ITEMS), '0026');
    expect(groupsNeedingOperation(groups, () => true)).toEqual([]);
    expect(groupsNeedingOperation(groups, (i) => i.uuid !== 'i3')).toEqual(['posto']);
  });
});
