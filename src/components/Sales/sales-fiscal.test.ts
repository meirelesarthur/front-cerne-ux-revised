// U6 (UT-001228/UT-001229, DEC-534, P7) — mudança fiscal e motivo do recálculo. Escrito sem execução (DEC-483).
import { describe, expect, it } from 'vitest';

import {
  applyTaxReasonError,
  hasDirtyLeaf,
  hasTaxSheet,
  salesFiscalDirty,
  taxReasonRequired,
} from './sales-fiscal';

describe('hasDirtyLeaf', () => {
  it('árvore só com folhas `false` não conta', () => {
    expect(hasDirtyLeaf({ installments: [{ value: false }, { date: false }] })).toBe(false);
    expect(hasDirtyLeaf({ a: [{ b: true }] })).toBe(true);
  });
});

describe('salesFiscalDirty', () => {
  it('preço do item (orçamento `amount`, Pedido `price`) é mudança fiscal', () => {
    expect(salesFiscalDirty({ items: [undefined, { amount: true }] })).toBe(true);
    expect(salesFiscalDirty({ items: [{ price: true }] })).toBe(true);
  });

  it('cabeçalho: data, cliente, Operação e frete', () => {
    expect(salesFiscalDirty({ freight: true })).toBe(true);
    expect(salesFiscalDirty({ operation: true })).toBe(true);
  });

  it('observação, pagamentos e motivo não são mudança fiscal', () => {
    expect(salesFiscalDirty({ note: true, payments: [{ total: true }], tax_reason: true })).toBe(
      false
    );
    expect(salesFiscalDirty({ items: [{ discount_percent: true, unit: true }] })).toBe(false);
  });
});

describe('taxReasonRequired', () => {
  it('orçamento: só ENVIADO (status 2) e com mudança fiscal', () => {
    expect(taxReasonRequired({ kind: 'budget', status: 1 }, true)).toBe(false);
    expect(taxReasonRequired({ kind: 'budget', status: 2 }, false)).toBe(false);
    expect(taxReasonRequired({ kind: 'budget', status: 2 }, true)).toBe(true);
  });

  it('Pedido: já criado, com mudança fiscal e com foto fiscal em algum item', () => {
    expect(taxReasonRequired({ kind: 'order', isEditing: true, hasTaxSheet: true }, true)).toBe(
      true
    );
    expect(taxReasonRequired({ kind: 'order', isEditing: false, hasTaxSheet: true }, true)).toBe(
      false
    );
    expect(taxReasonRequired({ kind: 'order', isEditing: true, hasTaxSheet: true }, false)).toBe(
      false
    );
    // Pedido antigo, sem foto fiscal: edita como antes, sem motivo.
    expect(taxReasonRequired({ kind: 'order', isEditing: true, hasTaxSheet: false }, true)).toBe(
      false
    );
  });
});

describe('hasTaxSheet', () => {
  it('só conta foto com versão ≥ 1', () => {
    expect(hasTaxSheet([{ tax_sheet: null }, { tax_sheet: { version: 1 } }])).toBe(true);
    expect(hasTaxSheet([{ tax_sheet: null }, {}])).toBe(false);
    expect(hasTaxSheet([{ tax_sheet: { version: 0 } }])).toBe(false);
    expect(hasTaxSheet(undefined)).toBe(false);
  });
});

describe('applyTaxReasonError', () => {
  it('leva a frase do 422 em `tax_reason` para o campo', () => {
    const marked: string[] = [];
    const error = {
      isAxiosError: true,
      response: { status: 422, data: { errors: { tax_reason: ['Informe o motivo.'] } } },
    };
    expect(applyTaxReasonError(error, (m) => marked.push(m))).toBe(true);
    expect(marked).toEqual(['Informe o motivo.']);
  });
});
