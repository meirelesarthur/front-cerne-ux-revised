import { describe, expect, it } from 'vitest';

import { itemOperationLock, topOperationAfter } from './quotationItemOperation';

const PRODUCT = { item_kind: 'produto', generates_financial: true } as const;
const SERVICE = { item_kind: 'servico', generates_financial: true } as const;
const BOTH = { item_kind: 'ambos', generates_financial: true } as const;
const BONUS = { item_kind: 'produto', generates_financial: false } as const;

describe('itemOperationLock', () => {
  it('sem preço informado, qualquer troca vale', () => {
    expect(itemOperationLock(false, PRODUCT, SERVICE)).toBeNull();
    expect(itemOperationLock(false, PRODUCT, BONUS)).toBeNull();
  });

  it('com preço, não troca de produto para serviço nem o contrário', () => {
    expect(itemOperationLock(true, PRODUCT, SERVICE)).toBe('priced');
    expect(itemOperationLock(true, SERVICE, PRODUCT)).toBe('priced');
    expect(itemOperationLock(true, PRODUCT, BOTH)).toBeNull();
  });

  it('com preço, não troca entre operação que gera financeiro e que não gera', () => {
    expect(itemOperationLock(true, PRODUCT, BONUS)).toBe('bonus');
    expect(itemOperationLock(true, BONUS, PRODUCT)).toBe('bonus');
    expect(itemOperationLock(true, PRODUCT, { item_kind: 'produto' })).toBeNull();
  });
});

describe('topOperationAfter', () => {
  it('só muda o topo quando todos os itens ficam com a mesma operação', () => {
    expect(topOperationAfter('a', ['b', 'b'])).toBe('b');
    expect(topOperationAfter('a', ['b', null])).toBeNull();
    expect(topOperationAfter('a', [null, null])).toBeNull();
  });
});
