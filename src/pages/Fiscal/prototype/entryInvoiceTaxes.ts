// src/pages/Fiscal/prototype/entryInvoiceTaxes.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026, como o front oficial; não portar: no oficial a conta vem pronta da API) — os impostos
// da nota de entrada, em leitura. Regra pura, a mesma da tela e do simulador:
//   - impostos do item: com XML, o que o documento traz ("Do documento"); na nota digitada, o cálculo pela Operação
//     do item ("Calculado"); sem Operação, sem cálculo (nunca zero);
//   - previsto na Ordem × nota: o que a Ordem previa para a quantidade desta nota (na NFS-e, para o valor). Só
//     informa. A Ordem do protótipo calcula IBS e CBS; os demais ficam "Não estimado";
//   - totais do documento: itens, frete, seguro, outras despesas, desconto, IPI, ICMS-ST e FCP-ST;
//   - IBS/CBS do item somados ao total a pagar quando o documento soma esses tributos (vNFTot).
// As alíquotas da nota digitada são de demonstração.
// -----------------------------------------------------------------------------

import { round2 } from '@/utils/apportionmentRules';

import type { EntryOrderTaxKey, EntryTaxKey } from '@/@types/language/module-received-documents';

import type { ReceivedKind } from './receivedDocumentsRules';
import type { EntryDocItem, EntryDocument, EntryOrderLine } from './receivedDocumentsService';

/** Ordem em que os impostos aparecem na tabela do item. */
export const ENTRY_TAX_KEYS: readonly EntryTaxKey[] = [
  'icms',
  'icms_st',
  'fcp',
  'fcp_st',
  'ipi',
  'pis',
  'cofins',
  'ibs_uf',
  'ibs_mun',
  'cbs',
];

export interface EntryItemTaxRow {
  tax: EntryTaxKey;
  cst: string | null;
  base: number | null;
  rate: number | null;
  amount: number;
}

export interface EntryItemTaxes {
  /** Do documento (XML) ou calculado pela Operação (nota digitada). */
  source: 'document' | 'calculated';
  /** Nota digitada sem Operação no item: sem cálculo. */
  without_calculation: boolean;
  rows: EntryItemTaxRow[];
  total: number;
}

/** Valor do item: o do documento, já sem o desconto. */
export const entryItemTotal = (item: Pick<EntryDocItem, 'quantity' | 'unit_price' | 'discount'>) =>
  Math.max(0, round2(item.quantity * item.unit_price - (item.discount ?? 0)));

/** O que o documento traz de um imposto no item (0 = não traz). */
export function documentTaxOf(item: Pick<EntryDocItem, 'taxes' | 'extra_taxes'>, tax: EntryTaxKey): number {
  if (tax === 'icms' || tax === 'ipi' || tax === 'pis' || tax === 'cofins') return item.taxes[tax];
  return item.extra_taxes?.[tax] ?? 0;
}

const CST: Record<EntryTaxKey, string | null> = {
  icms: '00',
  icms_st: '10',
  fcp: null,
  fcp_st: null,
  ipi: '50',
  pis: '01',
  cofins: '01',
  ibs_uf: '000',
  ibs_mun: '000',
  cbs: '000',
};

/** Alíquotas de demonstração da nota digitada (produto e serviço). */
const MANUAL_RATES: Record<ReceivedKind, Partial<Record<EntryTaxKey, number>>> = {
  nfe: { icms: 12, pis: 1.65, cofins: 7.6, ibs_uf: 0.1, cbs: 0.9 },
  nfse: { pis: 0.65, cofins: 3, ibs_uf: 0.1, cbs: 0.9 },
};

const rateOf = (amount: number, base: number) => (base > 0 ? Math.round((amount / base) * 1_000_000) / 10_000 : null);

/** Os impostos do item, em leitura. */
export function entryItemTaxes(input: {
  item: EntryDocItem;
  kind: ReceivedKind;
  manual: boolean;
  operation_uuid: string | null;
}): EntryItemTaxes {
  const base = entryItemTotal(input.item);
  let rows: EntryItemTaxRow[];
  if (!input.manual) {
    rows = ENTRY_TAX_KEYS.filter((tax) => documentTaxOf(input.item, tax) > 0).map((tax) => {
      const amount = documentTaxOf(input.item, tax);
      return { tax, cst: CST[tax], base, rate: rateOf(amount, base), amount };
    });
  } else if (!input.operation_uuid) {
    rows = [];
  } else {
    const rates = MANUAL_RATES[input.kind];
    rows = ENTRY_TAX_KEYS.filter((tax) => rates[tax] !== undefined).map((tax) => {
      const rate = rates[tax] as number;
      return { tax, cst: CST[tax], base, rate, amount: round2((base * rate) / 100) };
    });
  }
  return {
    source: input.manual ? 'calculated' : 'document',
    without_calculation: input.manual && !input.operation_uuid,
    rows,
    total: round2(rows.reduce((sum, row) => sum + row.amount, 0)),
  };
}

// ---- previsto na Ordem × nota ----------------------------------------------------------------------------------

export interface EntryOrderTaxRow {
  tax: EntryOrderTaxKey;
  /** `null` = não estimado. */
  expected: number | null;
  /** `null` = a nota não traz. */
  invoice: number | null;
  /** Nota menos previsto; `null` sem previsto. */
  difference: number | null;
  different: boolean;
}

export interface EntryOrderTaxes {
  status: 'compared' | 'no_order' | 'no_estimate';
  rows: EntryOrderTaxRow[];
  different: boolean;
}

const ORDER_TAXES: readonly { tax: EntryOrderTaxKey; from: readonly EntryTaxKey[] }[] = [
  { tax: 'icms', from: ['icms'] },
  { tax: 'ipi', from: ['ipi'] },
  { tax: 'pis', from: ['pis'] },
  { tax: 'cofins', from: ['cofins'] },
  { tax: 'ibs', from: ['ibs_uf', 'ibs_mun'] },
  { tax: 'cbs', from: ['cbs'] },
  { tax: 'icms_st', from: ['icms_st'] },
  { tax: 'fcp', from: ['fcp'] },
  { tax: 'fcp_st', from: ['fcp_st'] },
];

/** Diferença de centavo não conta. */
const TOLERANCE = 0.01;

/** O imposto previsto na Ordem para esta nota, o que veio e a diferença. */
export function entryOrderTaxes(input: {
  item: EntryDocItem;
  kind: ReceivedKind;
  line: EntryOrderLine | null;
  taxes: EntryItemTaxes;
}): EntryOrderTaxes {
  const { item, line } = input;
  if (!line) return { status: 'no_order', rows: [], different: false };
  const forecast = line.taxes ?? null;
  if (!forecast || (forecast.ibs === null && forecast.cbs === null)) return { status: 'no_estimate', rows: [], different: false };
  // Produto: pela quantidade da nota; serviço: pelo valor (a quantidade da NFS-e costuma ser 1).
  const ordered = line.quantity * line.unit_price;
  const part =
    input.kind === 'nfse'
      ? ordered > 0
        ? entryItemTotal(item) / ordered
        : 0
      : line.quantity > 0
        ? item.quantity / line.quantity
        : 0;
  const rows = ORDER_TAXES.flatMap(({ tax, from }): EntryOrderTaxRow[] => {
    const found = input.taxes.rows.filter((row) => from.includes(row.tax));
    const invoice = found.length > 0 ? round2(found.reduce((sum, row) => sum + row.amount, 0)) : null;
    const planned = tax === 'ibs' || tax === 'cbs' ? forecast[tax] : null;
    // O FCP-ST só aparece quando a nota traz.
    if (tax === 'fcp_st' && invoice === null) return [];
    const expected = planned === null ? null : round2(planned * part);
    const difference = expected === null ? null : round2((invoice ?? 0) - expected);
    return [{ tax, expected, invoice, difference, different: difference !== null && Math.abs(difference) > TOLERANCE }];
  });
  return { status: 'compared', rows, different: rows.some((row) => row.different) };
}

// ---- totais do documento ---------------------------------------------------------------------------------------

/** IBS e CBS do item somados ao total quando o documento soma esses tributos. */
export const entryItemRtc = (item: EntryDocItem) =>
  round2(documentTaxOf(item, 'ibs_uf') + documentTaxOf(item, 'ibs_mun') + documentTaxOf(item, 'cbs'));

export interface EntryDocumentTotals {
  items: number;
  freight: number;
  insurance: number;
  ipi: number;
  st: number;
  fcp_st: number;
  other: number;
  discount: number;
  /** O total que o documento informa. */
  nf: number;
  /** O total pela soma das partes. */
  computed: number;
}

/** Os totais do documento, só leitura. O desconto dos itens digitados entra no desconto. */
export function entryDocumentTotals(document: EntryDocument): EntryDocumentTotals {
  const sum = (pick: (item: EntryDocItem) => number) => round2(document.items.reduce((total, item) => total + pick(item), 0));
  const items = sum((item) => item.quantity * item.unit_price);
  const freight = document.charges?.freight ?? 0;
  const insurance = document.charges?.insurance ?? 0;
  const other = document.charges?.other ?? 0;
  const discount = round2((document.charges?.discount ?? 0) + sum((item) => item.discount ?? 0));
  const ipi = sum((item) => documentTaxOf(item, 'ipi'));
  const st = sum((item) => documentTaxOf(item, 'icms_st'));
  const fcpSt = sum((item) => documentTaxOf(item, 'fcp_st'));
  const rtc = document.rtc_in_total ? sum(entryItemRtc) : 0;
  return {
    items,
    freight,
    insurance,
    ipi,
    st,
    fcp_st: fcpSt,
    other,
    discount,
    nf: round2(document.value),
    computed: round2(items + freight + insurance + other + ipi + st + fcpSt + rtc - discount),
  };
}
