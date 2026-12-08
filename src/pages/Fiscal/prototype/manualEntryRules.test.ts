// Regras puras da nota de entrada sem XML e das abas da ficha (07/12/2026; decisão do dono, substitui a PF7-7).
import { describe, expect, it } from 'vitest';

import { languageReceivedDocuments as PT } from '@/constants/languages/languagePtBr/languageReceivedDocuments';

import {
  entryProblemTab,
  entryTabErrors,
  firstEntryTabWithError,
  type ManualEntryInput,
  manualEntryProblems,
  manualEntryProblemText,
} from './manualEntryRules';

const TODAY = '2026-12-07';

const input = (over: Partial<ManualEntryInput> = {}): ManualEntryInput => ({
  reason: 'producerNote',
  reason_text: null,
  supplier_uuid: 'prov-1',
  issuer_uuid: 'issuer-1',
  number: '418',
  series: null,
  issued_at: '2026-12-01',
  items: [{ description: 'Bezerros desmamados', unit: 'CB', quantity: 40, unit_price: 2100 }],
  ...over,
});

const codes = (value: ManualEntryInput) => manualEntryProblems(value, TODAY).map((problem) => problem.code);

describe('nota sem XML', () => {
  it('completa, não tem impedimento', () => {
    expect(manualEntryProblems(input(), TODAY)).toEqual([]);
  });

  it('o motivo é obrigatório; "Outro" pede o texto com 10 a 255 caracteres', () => {
    expect(codes(input({ reason: null }))).toEqual(['reason']);
    expect(codes(input({ reason: 'other', reason_text: 'curto' }))).toEqual(['reasonText']);
    expect(codes(input({ reason: 'other', reason_text: 'x'.repeat(256) }))).toEqual(['reasonText']);
    expect(codes(input({ reason: 'other', reason_text: 'Nota em papel da prefeitura' }))).toEqual([]);
    // Nos outros motivos o texto não é pedido.
    expect(codes(input({ reason: 'animalsGta', reason_text: null }))).toEqual([]);
  });

  it('pede fornecedor, emissor, número só com dígitos e emissão até hoje', () => {
    expect(codes(input({ supplier_uuid: null, issuer_uuid: null }))).toEqual(['supplier', 'issuer']);
    expect(codes(input({ number: '' }))).toEqual(['number']);
    expect(codes(input({ number: '12A' }))).toEqual(['number']);
    expect(codes(input({ issued_at: '' }))).toEqual(['issuedAt']);
    expect(codes(input({ issued_at: '2026-12-08' }))).toEqual(['issuedFuture']);
    expect(codes(input({ issued_at: TODAY }))).toEqual([]);
  });

  it('pede ao menos um item e aponta a linha do item incompleto', () => {
    expect(codes(input({ items: [] }))).toEqual(['items']);
    const problems = manualEntryProblems(
      input({
        items: [
          { description: 'Bezerros', unit: 'CB', quantity: 10, unit_price: 2000 },
          { description: ' ', unit: '', quantity: 0, unit_price: null },
        ],
      }),
      TODAY
    );
    expect(problems).toEqual([
      { code: 'itemDescription', row: 2 },
      { code: 'itemUnit', row: 2 },
      { code: 'itemQuantity', row: 2 },
      { code: 'itemPrice', row: 2 },
    ]);
    expect(manualEntryProblemText(problems[0], PT.manual.errors)).toBe('Item 2: informe a descrição.');
    // Preço zero vale (bonificação); quantidade zero, não.
    expect(codes(input({ items: [{ description: 'Brinde', unit: 'UN', quantity: 1, unit_price: 0 }] }))).toEqual([]);
  });

  it('a frase do motivo traz os limites', () => {
    expect(manualEntryProblemText({ code: 'reasonText' }, PT.manual.errors)).toBe('Descreva o motivo com 10 a 255 caracteres.');
  });
});

describe('abas da ficha da nota de entrada', () => {
  it('parcelas vão para Pagamento, rateio para Rateio e o resto para a Conferência', () => {
    expect(entryProblemTab('installments')).toBe('payment');
    expect(entryProblemTab('apportionment')).toBe('apportionment');
    expect(entryProblemTab('noProduct')).toBe('conference');
    expect(entryProblemTab('orderRequired')).toBe('conference');
    expect(entryProblemTab('warehouse')).toBe('conference');
  });

  it('conta os erros por aba e acha a primeira aba com erro', () => {
    expect(entryTabErrors(['noProduct', 'noProduct', 'installments'])).toEqual({ conference: 2, payment: 1 });
    expect(firstEntryTabWithError(['apportionment', 'installments'])).toBe('payment');
    expect(firstEntryTabWithError(['apportionment', 'undecided'])).toBe('conference');
    expect(firstEntryTabWithError([])).toBeNull();
  });
});
