import { describe, expect, it } from 'vitest';

import {
  canSubmitQuotation,
  countAnsweredItems,
  countNotQuotedItems,
  countPricedItems,
  formatCurrency,
  isItemAnswered,
  isItemNotQuoted,
  isItemPriced,
} from './publicQuotationProgress';

// 29/12/2026 (front oficial): saíram os casos de quantidade ofertada e de oferta parcial, porque a quantidade da
// cotação pública passou a ser só leitura; "sem estoque" virou "Não cotar", com os mesmos casos.
describe('publicQuotationProgress', () => {
  it('item sem preço, com 0 ou nulo não conta como preenchido', () => {
    expect(isItemPriced({ unitary_value: null })).toBe(false);
    expect(isItemPriced({ unitary_value: 0 })).toBe(false);
    expect(isItemPriced(undefined)).toBe(false);
    expect(isItemPriced({ unitary_value: 17.5 })).toBe(true);
  });

  it('conta só os itens com preço', () => {
    const items = [{ unitary_value: 880 }, { unitary_value: null }, { unitary_value: 0 }];
    expect(countPricedItems(items)).toBe(1);
  });

  it('libera o envio só quando todos os itens foram respondidos', () => {
    expect(canSubmitQuotation([])).toBe(false);
    expect(canSubmitQuotation([{ unitary_value: 1 }, { unitary_value: null }])).toBe(false);
    expect(canSubmitQuotation([{ unitary_value: 1 }, { unitary_value: 2 }])).toBe(true);
  });

  it('formata em reais', () => {
    expect(formatCurrency(1234.5).replace(/\s/g, ' ')).toBe('R$ 1.234,50');
    expect(formatCurrency(Number.NaN).replace(/\s/g, ' ')).toBe('R$ 0,00');
  });
});

describe('não cotar', () => {
  const priced = { unitary_value: 5, not_quoted: false };
  const none = { unitary_value: null, not_quoted: true };
  const blank = { unitary_value: null, not_quoted: false };

  it('item não cotado conta como respondido, mas não como cotado', () => {
    expect(isItemPriced({ unitary_value: 5, not_quoted: true })).toBe(false);
    expect(isItemNotQuoted(none)).toBe(true);
    expect(isItemAnswered(none)).toBe(true);
    expect(isItemAnswered(blank)).toBe(false);
    expect(countNotQuotedItems([priced, none, blank])).toBe(1);
    expect(countAnsweredItems([priced, none, blank])).toBe(2);
  });

  it('só envia com todos os itens respondidos e ao menos um cotado', () => {
    expect(canSubmitQuotation([priced, none])).toBe(true);
    expect(canSubmitQuotation([priced, blank])).toBe(false);
    expect(canSubmitQuotation([none, none])).toBe(false);
  });
});
