// Regra pura dos impostos da nota de entrada (29/12/2026, front oficial; protótipo). Dados fictícios.
import { describe, expect, it } from 'vitest';

import { entryDocumentTotals, entryItemTaxes, entryOrderTaxes } from './entryInvoiceTaxes';
import type { EntryDocItem, EntryDocument, EntryOrderLine } from './receivedDocumentsService';

const item = (over: Partial<EntryDocItem> = {}): EntryDocItem => ({
  key: 'i1',
  supplier_code: 'A-1',
  description: 'ITEM DE TESTE',
  ncm: '31052000',
  cfop: '5102',
  unit: 'UN',
  quantity: 10,
  unit_price: 100,
  total: 1000,
  taxes: { icms: 120, ipi: 0, pis: 16.5, cofins: 76 },
  ...over,
});

const line = (over: Partial<EntryOrderLine> = {}): EntryOrderLine => ({
  uuid: 'l-1',
  index: 0,
  product: 'Item',
  description: 'Item',
  operation_uuid: 'op-1',
  operation: { uuid: 'op-1', name: 'Compra' },
  quantity: 20,
  received_quantity: 0,
  cancelled: false,
  unit_price: 100,
  generates_financial: true,
  registered: true,
  apportionment: [],
  taxes: { ibs: 2, cbs: 18 },
  ...over,
});

const taxesOf = (doc: EntryDocItem, manual = false, operation: string | null = 'op-1') =>
  entryItemTaxes({ item: doc, kind: 'nfe', manual, operation_uuid: operation });

describe('impostos do item', () => {
  it('com XML, só os impostos que o documento traz, com a alíquota pela base', () => {
    const taxes = taxesOf(item());
    expect(taxes.source).toBe('document');
    expect(taxes.rows.map((row) => [row.tax, row.rate, row.amount])).toEqual([
      ['icms', 12, 120],
      ['pis', 1.65, 16.5],
      ['cofins', 7.6, 76],
    ]);
    expect(taxes.total).toBe(212.5);
  });

  it('na nota digitada, calcula pela Operação; sem Operação, sem cálculo (nunca zero)', () => {
    const empty = item({ taxes: { icms: 0, ipi: 0, pis: 0, cofins: 0 }, discount: 200 });
    expect(taxesOf(empty, true, null)).toMatchObject({ source: 'calculated', without_calculation: true, rows: [] });
    const calculated = taxesOf(empty, true);
    expect(calculated.rows.every((row) => row.base === 800)).toBe(true);
    expect(calculated.rows.find((row) => row.tax === 'cbs')?.amount).toBe(7.2);
  });
});

describe('previsto na Ordem × nota', () => {
  const compare = (doc: EntryDocItem, orderLine: EntryOrderLine | null, kind: 'nfe' | 'nfse' = 'nfe') =>
    entryOrderTaxes({ item: doc, kind, line: orderLine, taxes: entryItemTaxes({ item: doc, kind, manual: false, operation_uuid: null }) });

  it('compara pela quantidade da nota e marca só o que difere', () => {
    const same = compare(item({ extra_taxes: { ibs_uf: 1, cbs: 9 } }), line());
    expect(same).toMatchObject({ status: 'compared', different: false });
    expect(same.rows.find((row) => row.tax === 'cbs')).toMatchObject({ expected: 9, invoice: 9, difference: 0 });
    // Os que a Ordem não calcula ficam sem previsão.
    expect(same.rows.find((row) => row.tax === 'icms')).toMatchObject({ expected: null, invoice: 120, difference: null });
    const missing = compare(item(), line());
    expect(missing.different).toBe(true);
    expect(missing.rows.find((row) => row.tax === 'cbs')).toMatchObject({ invoice: null, difference: -9, different: true });
  });

  it('na NFS-e, compara pelo valor', () => {
    const service = item({ quantity: 1, unit_price: 500, total: 500, extra_taxes: { ibs_uf: 0.5, cbs: 4.5 } });
    expect(compare(service, line(), 'nfse').different).toBe(false);
  });

  it('sem linha ou sem cálculo na Ordem, diz por que não há previsão', () => {
    expect(compare(item(), null).status).toBe('no_order');
    expect(compare(item(), line({ taxes: null })).status).toBe('no_estimate');
  });
});

describe('totais do documento', () => {
  it('soma itens, frete, seguro, outras, IPI e ST, tira o desconto e soma IBS/CBS quando o documento soma', () => {
    const document = {
      uuid: 'd-1',
      kind: 'nfe',
      number: '1',
      series: '1',
      access_key: null,
      supplier: { uuid: 's-1', name: 'Fornecedor', document: '' },
      farm: null,
      issued_at: '2026-12-01',
      value: 1098,
      manifest: null,
      items: [item({ taxes: { icms: 0, ipi: 50, pis: 0, cofins: 0 }, extra_taxes: { icms_st: 20, ibs_uf: 1, cbs: 9 }, discount: 2 })],
      duplicates: [],
      charges: { freight: 30, insurance: 5, other: 5, discount: 20 },
      rtc_in_total: true,
    } as EntryDocument;
    expect(entryDocumentTotals(document)).toEqual({
      items: 1000,
      freight: 30,
      insurance: 5,
      ipi: 50,
      st: 20,
      fcp_st: 0,
      other: 5,
      discount: 22,
      nf: 1098,
      computed: 1098,
    });
  });
});
