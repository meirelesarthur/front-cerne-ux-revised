// O começo da nota a partir da origem (29/12/2026, front oficial; não portar): Venda, Venda de animais, Baixa e Pesagem.
// Dados fictícios.
import { describe, expect, it, vi } from 'vitest';

import type { SaleNfeDraft } from '@/@types/v2/Sales';

import { EMPTY_NFE_DRAFT } from '@/pages/Fiscal/prototype/nfeService';

import {
  applyNoteSource,
  noteSourceLabel,
  noteSourcePath,
  prioritizeGroup,
  readNoteSource,
  readStockWriteoffSource,
  showsTransportGuide,
} from './sourcePrefill';

vi.mock('@/services/api', () => ({ default: { V2: {} } }));

const operation = { uuid: 'op-1', code: '017', description: 'Venda de soja' };
const sale = (over: Record<string, unknown> = {}) =>
  ({
    sale: { uuid: 'v-1', code: '000001' },
    client: { uuid: 'c-1' },
    type_payment: '15',
    items: [
      { product: { uuid: 'p-1' }, quantity: '100', amount: '10', discount: '50' },
      { product: null, quantity: '1', amount: '5' },
    ],
    financial_installments: [{ due_date: '2027-01-15', value: '950' }],
    operation,
    ...over,
  }) as unknown as SaleNfeDraft;

let counter = 0;
const newKey = () => {
  counter += 1;
  return `k-${counter}`;
};

describe('Venda', () => {
  it('leva cliente, pagamento, itens com o desconto no unitário e parcelas; sugere a Operação do Pedido', () => {
    const prefill = readNoteSource({ saleHandoff: sale() });
    expect(prefill).toMatchObject({
      source: { kind: 'sale', uuid: 'v-1', code: '000001', financial_locked: false },
      suggestedOperation: { uuid: 'op-1', label: '017 - Venda de soja' },
    });
    const draft = applyNoteSource(EMPTY_NFE_DRAFT, prefill!, newKey);
    expect(draft).toMatchObject({ recipient_uuid: 'c-1', payment_type: '15' });
    // O item sem produto não vai; R$ 50 de desconto em 100 = R$ 0,50 a menos no unitário.
    expect(draft.items).toHaveLength(1);
    expect(draft.items[0]).toMatchObject({ product_uuid: 'p-1', quantity: 100, unit_price: 9.5 });
    expect(draft.financial.installments).toEqual([{ due_date: '2027-01-15', value: 950 }]);
  });

  it('a Venda que já gerou financeiro trava o da nota e não leva parcelas', () => {
    const prefill = readNoteSource({ saleHandoff: sale({ financial_blocked: true }) })!;
    expect(prefill.source.financial_locked).toBe(true);
    expect(applyNoteSource(EMPTY_NFE_DRAFT, prefill, newKey).financial.installments).toBeNull();
  });

  it('com Operações diferentes nos itens, não sugere: oferece as escolhas', () => {
    const other = { uuid: 'op-2', code: '018', description: 'Venda de milho' };
    const prefill = readNoteSource({
      saleHandoff: sale({ operation_conflict: true, operations: [operation, other] }),
    })!;
    expect(prefill.suggestedOperation).toBeNull();
    expect(prefill.operationChoices.map((choice) => choice.uuid)).toEqual(['op-1', 'op-2']);
  });
});

describe('Venda de animais, Pesagem e Baixa', () => {
  it('Venda de animais leva a guia e o GTA', () => {
    const prefill = readNoteSource({
      movementSaleHandoff: { model_uuid: 'm-1', client_uuid: 'c-2', gta: '12345', uf_guide: 'TO', items: [] },
      sourceCode: '7',
    })!;
    expect(prefill.source).toMatchObject({ kind: 'movement_sale', code: '7' });
    const draft = applyNoteSource(EMPTY_NFE_DRAFT, prefill, newKey);
    expect(draft).toMatchObject({ recipient_uuid: 'c-2', gta: '12345', uf_guide: 'TO' });
    expect(showsTransportGuide(draft)).toBe(true);
  });

  it('Pesagem leva os pesos', () => {
    const prefill = readNoteSource({
      moduleWeighingNfePrefill: { module_weighing_uuid: 'w-1', gross_weight: '48000', net_weight: '32000', items: [] },
    })!;
    expect(applyNoteSource(EMPTY_NFE_DRAFT, prefill, newKey)).toMatchObject({ gross_weight: 48000, net_weight: 32000 });
  });

  it('a Baixa manda só o uuid; navegação sem origem não preenche nada', () => {
    expect(readStockWriteoffSource({ stockWriteoffUuidForNfe: 'b-1' })).toEqual({ uuid: 'b-1', code: null });
    expect(readNoteSource({ stockWriteoffUuidForNfe: 'b-1' })).toBeNull();
    expect(readNoteSource(null)).toBeNull();
    expect(showsTransportGuide(EMPTY_NFE_DRAFT)).toBe(false);
  });
});

describe('rótulo, caminho e grupo sugerido', () => {
  it('rótulo com e sem o código e o caminho da origem', () => {
    const texts = {
      labels: { sale: 'Venda nº {code}' },
      labelsNoCode: { sale: 'Venda' },
    } as unknown as Parameters<typeof noteSourceLabel>[1];
    expect(noteSourceLabel({ kind: 'sale', code: '000001' }, texts)).toBe('Venda nº 000001');
    expect(noteSourceLabel({ kind: 'sale', code: null }, texts)).toBe('Venda');
    expect(noteSourcePath({ kind: 'stock_writeoff', uuid: 'b-1' })).toBe('/administrativo/baixa-estoque/b-1');
  });

  it('o grupo sugerido vem primeiro; o desconhecido não muda a lista', () => {
    const groups = [{ key: 'a' }, { key: 'b' }, { key: 'c' }];
    expect(prioritizeGroup(groups, 'c').map((g) => g.key)).toEqual(['c', 'a', 'b']);
    expect(prioritizeGroup(groups, 'z')).toBe(groups);
  });
});
