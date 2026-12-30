// Regras da nota complementar (29/12/2026, front oficial; não portar): cada modo abre só o seu campo, a complementar só
// aumenta valor, base e imposto andam juntos, o bloqueio da origem, os prazos e a cooperativa no ES. Fictício.
import { AxiosError, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';

import type { ComplementarySource, ComplementarySourceLine } from '@/@types/v2/ComplementaryNfe';

import {
  blockedTextKey,
  canStart,
  complementaryBlock,
  complementaryLineValues,
  complementaryPath,
  complementaryProblems,
  complementaryTotals,
  cooperativeWarning,
  deadlineWarnings,
  editableFields,
  lineDifference,
  lineIsFilled,
  readComplementaryRefusals,
  toPayload,
  toRefusal,
  validateLine,
  withCooperativeAck,
} from './complementaryRules';

const line = (over: Partial<ComplementarySourceLine> = {}): ComplementarySourceLine => ({
  uuid: 'l1',
  position: 1,
  product: { uuid: 'p1', name: 'Café arábica', code: '10' },
  unit: 'SC',
  quantity: 10,
  unit_price: 100,
  value: 1000,
  icms: { base: 1000, amount: 120 },
  ipi: { base: null, amount: null },
  ...over,
});

const source = (over: Partial<ComplementarySource> = {}): ComplementarySource => ({
  source: {
    uuid: 'n1',
    number: 8801,
    series: 1,
    chave: null,
    issued_at: null,
    total: 1000,
    finnfe: 1,
    state: 'authorized',
  },
  partner: { name: 'Cooperativa Fictícia', uf: 'ES' },
  issuer: { uuid: 'i1', name: 'Fazenda', environment: 'homologacao' },
  operation: { uuid: 'o1', name: 'Venda' },
  lines: [line()],
  block: null,
  complements: [],
  can_complement: true,
  warnings: [],
  ...over,
});

describe('campos e diferença por modo', () => {
  it('cada modo abre só o seu campo', () => {
    expect(editableFields('price')).toEqual(['new_unit_price']);
    expect(editableFields('quantity')).toEqual(['quantity']);
    expect(editableFields('tax')).toEqual(['icms_base', 'icms_amount', 'ipi_base', 'ipi_amount']);
    expect(lineIsFilled('price', { quantity: 5 })).toBe(false);
    expect(lineIsFilled('quantity', { quantity: 5 })).toBe(true);
  });

  it('a diferença da linha', () => {
    expect(lineDifference('price', line(), { new_unit_price: 110 })).toBe(100);
    expect(lineDifference('quantity', line(), { quantity: 2.5 })).toBe(250);
    expect(
      lineDifference('tax', line(), { icms_base: 100, icms_amount: 12.5, ipi_base: 50, ipi_amount: 3 })
    ).toBe(15.5);
    expect(lineDifference('price', line(), {})).toBe(0);
  });
});

describe('só aumenta valor', () => {
  it('preço menor ou igual e quantidade zerada são recusados; campo vazio, não', () => {
    expect(validateLine('price', line(), { new_unit_price: 100 })).toEqual({ new_unit_price: 'reduction' });
    expect(validateLine('price', line(), { new_unit_price: 100.01 })).toEqual({});
    expect(validateLine('price', line(), {})).toEqual({});
    expect(validateLine('quantity', line(), { quantity: 0 })).toEqual({ quantity: 'reduction' });
  });

  it('imposto: base e valor andam juntos; zero é "sem imposto", só negativo é redução', () => {
    expect(validateLine('tax', line(), { icms_base: 100 })).toEqual({ icms_amount: 'taxPair' });
    expect(validateLine('tax', line(), { icms_amount: 12 })).toEqual({ icms_base: 'taxPair' });
    expect(
      validateLine('tax', line(), { icms_base: 100, icms_amount: 12, ipi_base: 0, ipi_amount: 0 })
    ).toEqual({});
    expect(validateLine('tax', line(), { ipi_base: -5, ipi_amount: 2 })).toEqual({ ipi_base: 'reduction' });
  });
});

describe('corpo da gravação e conferência do servidor', () => {
  it('só as linhas preenchidas, só com os campos do modo', () => {
    const lines = [line(), line({ uuid: 'l2' })];
    expect(toPayload('n1', 'price', lines, { l1: { new_unit_price: 120, quantity: 9 }, l2: {} }).lines).toEqual([
      { source_line_uuid: 'l1', difference: 200 },
    ]);
    expect(toPayload('n1', 'quantity', lines, { l1: { quantity: 3 } }).lines).toEqual([
      { source_line_uuid: 'l1', quantity: 3 },
    ]);
    expect(
      toPayload('n1', 'tax', lines, {
        l1: { icms_base: 1000, icms_amount: 120, ipi_base: 0, ipi_amount: 0 },
      }).lines
    ).toEqual([{ source_line_uuid: 'l1', icms_base: 1000, icms_amount: 120 }]);
  });

  it('o servidor recusa o mesmo que a tela', () => {
    const codes = (mode: 'price' | 'quantity' | 'tax', lines: object[]) =>
      complementaryProblems({ source_uuid: 'n1', mode, lines: lines as never }, [line()]).map((p) => p.code);
    expect(codes('price', [])).toEqual(['complement.no_lines']);
    expect(codes('price', [{ source_line_uuid: 'l1', difference: -10 }])).toEqual(['complement.reduction']);
    expect(codes('price', [{ source_line_uuid: 'outra', difference: 10 }])).toEqual(['complement.line_not_in_source']);
    expect(codes('tax', [{ source_line_uuid: 'l1', icms_base: 100 }])).toEqual(['complement.tax_pair']);
    // A origem não destaca IPI: não há o que complementar dele.
    expect(codes('tax', [{ source_line_uuid: 'l1', ipi_base: 100, ipi_amount: 5 }])).toEqual([
      'complement.origin_without_ipi',
    ]);
    expect(codes('quantity', [{ source_line_uuid: 'l1', quantity: 2 }])).toEqual([]);
  });

  it('a linha gravada: preço sai sem quantidade, com o ICMS na alíquota da origem', () => {
    const price = complementaryLineValues('price', { source_line_uuid: 'l1', difference: 200 }, line());
    expect(price).toMatchObject({ quantity: 0, value: 200, icms_base: 200, icms_amount: 24 });
    const tax = complementaryLineValues('tax', { source_line_uuid: 'l1', icms_base: 100, icms_amount: 12 }, line());
    expect(tax).toMatchObject({ quantity: 0, value: 0, icms_base: 100, icms_amount: 12 });
    expect(complementaryTotals([price, tax])).toEqual({ products: 200, icms_base: 300, icms: 36, ipi: 0, total: 200 });
  });
});

describe('origem, prazos e cooperativa', () => {
  it('cancelada, não autorizada e já complementar não são complementadas', () => {
    expect(complementaryBlock({ state: 'authorized', finality: '1' })).toBeNull();
    expect(blockedTextKey(complementaryBlock({ state: 'cancelled', finality: '1' }))).toBe('cancelled');
    expect(blockedTextKey(complementaryBlock({ state: 'draft', finality: '1' }))).toBe('notAuthorized');
    expect(blockedTextKey(complementaryBlock({ state: 'authorized', finality: '2' }))).toBe('ofComplementary');
    expect(canStart(source())).toBe(true);
    expect(canStart(source({ can_complement: false }))).toBe(false);
    expect(canStart(null)).toBe(false);
  });

  it('avisa depois de 3 dias (só preço) e fora do mês da origem', () => {
    const codes = (mode: 'price' | 'quantity', issued: string, today: string) =>
      deadlineWarnings(mode, issued, today).map((warning) => warning.code);
    expect(codes('price', '2026-12-10', '2026-12-13')).toEqual([]);
    expect(codes('price', '2026-12-10', '2026-12-14')).toEqual(['complement.price_deadline']);
    expect(codes('quantity', '2026-12-10', '2026-12-14')).toEqual([]);
    expect(codes('quantity', '2026-11-30', '2026-12-01')).toEqual(['complement.out_of_period']);
  });

  it('a cooperativa no ES é aviso com confirmação, não bloqueio', () => {
    const warning = { code: 'complement.cooperative_accredited_es', message: 'x', requires_acknowledgement: true };
    expect(cooperativeWarning(source({ warnings: [warning] }))).toEqual(warning);
    expect(cooperativeWarning(source())).toBeNull();
    expect(canStart(source({ warnings: [warning] }))).toBe(true);
    const payload = toPayload('n1', 'quantity', [line()], { l1: { quantity: 2 } });
    expect(withCooperativeAck(payload, false, false)).toEqual(payload);
    expect(withCooperativeAck(payload, true, true).cooperative_es_acknowledged).toBe(true);
  });
});

describe('caminho e recusas', () => {
  it('caminho com e sem a complementar gravada', () => {
    expect(complementaryPath('n1')).toBe('/fiscal/nfe-emitidas/n1/complementar');
    expect(complementaryPath('n1', 'd1')).toBe('/fiscal/nfe-emitidas/n1/complementar?nota=d1');
  });

  it('lê as recusas por linha; código desconhecido fica com a frase do servidor', () => {
    const error = new AxiosError('422');
    error.response = {
      status: 422,
      data: {
        meta: {
          problems: [
            { code: 'complement.reduction', message: 'x', source_line_uuid: 'l1' },
            { code: 'complement.no_lines', message: 'y' },
          ],
        },
      },
    } as AxiosResponse;
    expect(readComplementaryRefusals(error)).toEqual([
      { key: 'reduction', message: 'x', sourceLineUuid: 'l1' },
      { key: 'nothing', message: 'y', sourceLineUuid: null },
    ]);
    expect(readComplementaryRefusals(new Error('rede'))).toEqual([]);
    expect(toRefusal({ code: 'complement.value_not_informed', message: 'z' }).key).toBe('unknown');
    expect(toRefusal({ code: 'complement.cooperative_es_acknowledgement_required' }).key).toBe('cooperative');
  });
});
