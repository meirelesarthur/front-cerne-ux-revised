// 29/12/2026 (front oficial): Operação por item e produto exigido para cotar.
import { describe, expect, it } from 'vitest';

import { hasItemWithoutProductToQuote, operationOption, ownOperation, rowItemKind, savedItemKind } from './itemOperation';
import { canAcceptRequest, isAcceptBlocked } from './prototype/AcceptRequestDialog';

const insumos = { uuid: 'op-1', name: 'Insumos', item_kind: 'produto' as const };
const frete = { uuid: 'op-2', name: 'Frete', item_kind: 'servico' as const };
const product = { uuid: 'p1', description: 'Ureia' };

describe('itemOperation', () => {
  it('monta a opção do seletor', () => {
    expect(operationOption(insumos)).toEqual({ label: 'Insumos', value: 'op-1', item_kind: 'produto' });
    expect(operationOption(null)).toBeNull();
  });

  it('Operação do item igual à da solicitação não é própria', () => {
    expect(ownOperation({ operation: insumos }, 'op-1')).toBeNull();
    expect(ownOperation({ operation: null }, 'op-1')).toBeNull();
    expect(ownOperation({ operation: frete }, 'op-1')).toBe(frete);
  });

  it('o formato da linha é o da Operação efetiva', () => {
    expect(rowItemKind('produto', { operation: null })).toBe('produto');
    expect(rowItemKind('produto', { operation: operationOption(frete) })).toBe('servico');
    expect(savedItemKind(null, { operation: null })).toBeNull();
  });

  it('para cotar, item de produto ou "ambos" precisa do produto; serviço não', () => {
    expect(hasItemWithoutProductToQuote('produto', [{ operation: null, product: null }])).toBe(true);
    expect(hasItemWithoutProductToQuote('ambos', [{ operation: null, product: null }])).toBe(true);
    expect(hasItemWithoutProductToQuote('produto', [{ operation: frete, product: null }])).toBe(false);
    expect(hasItemWithoutProductToQuote('produto', [{ operation: null, product }])).toBe(false);
  });
});

describe('Aceitar e cotar', () => {
  const buyer = (permission: string) => permission === 'request-quotation_create';

  it('só para quem cota, na etapa Solicitação e em situação que ainda aceita cotar', () => {
    expect(canAcceptRequest({ stage: 'solicitacao', status: 1 }, buyer)).toBe(true);
    expect(canAcceptRequest({ status: 1 }, buyer)).toBe(true);
    expect(canAcceptRequest({ stage: 'cotacao', status: 1 }, buyer)).toBe(false);
    expect(canAcceptRequest({ stage: 'solicitacao', status: 10 }, buyer)).toBe(false);
    expect(canAcceptRequest({ stage: 'solicitacao', status: 1 }, () => false)).toBe(false);
  });

  it('fica barrado com item de produto sem o produto', () => {
    const items = [{ uuid: 'i1', operation: null, product: null }];
    expect(isAcceptBlocked({ operation: insumos, items } as never)).toBe(true);
    expect(isAcceptBlocked({ operation: frete, items } as never)).toBe(false);
  });
});
