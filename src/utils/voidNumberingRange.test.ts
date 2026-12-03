// Inutilização de numeração (ESP-17, regra 4 e aceites 1 e 2; onda F6 da fila fiscal, 03/12/2026).
import { describe, expect, it } from 'vitest';

import {
  usedNumbersInRange,
  type VoidRangeInput,
  voidRangeErrors,
  voidRangeMessage,
  voidRangeProblems,
  type VoidRangeTexts,
} from './voidNumberingRange';

const SERIES = [
  { number: 1, is_active: true },
  { number: 2, is_active: false },
];
const USED = [
  { number: 1246, status: 'authorized' as const },
  { number: 1245, status: 'cancelled' as const },
  { number: 1248, status: 'rejected' as const },
  { number: 1240, status: 'voided' as const },
];
const context = { series: SERIES, used: USED };

const input = (over: Partial<VoidRangeInput> = {}): VoidRangeInput => ({
  issuer_uuid: 'e1',
  series: 1,
  start: 1249,
  end: 1250,
  justification: 'Numeração pulada por falha no envio do lote.',
  ...over,
});

const TEXTS: VoidRangeTexts = {
  required: {
    issuer: 'Escolha o emissor.',
    series: 'Escolha a série.',
    start: 'Informe o número inicial.',
    end: 'Informe o número final.',
    justification: 'Informe a justificativa.',
  },
  series_unknown: 'Esta série não é do emissor.',
  series_inactive: 'Esta série está desativada.',
  number_invalid: 'Use um número de 1 a {max}.',
  end_before_start: 'O número final não pode ser menor que o inicial.',
  used: 'A faixa inclui números já usados: {numbers}.',
  justification_min: 'Escreva ao menos {min} caracteres.',
  justification_max: 'Use no máximo {max} caracteres.',
  usedStatus: {
    authorized: 'autorizada',
    cancelled: 'cancelada',
    rejected: 'à espera de correção',
    voided: 'já inutilizado',
  },
};

describe('voidRangeProblems', () => {
  it('aceite 1: os cinco campos, e faixa livre passa', () => {
    expect(voidRangeProblems(input(), context)).toEqual([]);
    const empty = voidRangeProblems(
      { issuer_uuid: null, series: null, start: null, end: null, justification: '' },
      context
    );
    expect(empty.map((p) => p.field)).toEqual([
      'issuer',
      'series',
      'start',
      'end',
      'justification',
    ]);
    expect(empty.every((p) => p.code === 'required')).toBe(true);
  });

  it('aceite 2: faixa com número já autorizado é recusada antes do envio, com os números e a situação', () => {
    const problems = voidRangeProblems(input({ start: 1244, end: 1246 }), context);
    expect(problems).toHaveLength(1);
    expect(problems[0].code).toBe('used');
    expect(voidRangeMessage(problems[0], TEXTS)).toBe(
      'A faixa inclui números já usados: 1245 (cancelada), 1246 (autorizada).'
    );
  });

  it('número à espera de correção e número já inutilizado também contam como usados', () => {
    expect(usedNumbersInRange(USED, 1240, 1248).map((u) => u.number)).toEqual([
      1240, 1245, 1246, 1248,
    ]);
  });

  it('faixa coerente com a série: série do emissor e ativa; inicial não passa do final', () => {
    expect(voidRangeProblems(input({ series: 9 }), context)[0].code).toBe('series_unknown');
    expect(voidRangeProblems(input({ series: 2 }), context)[0].code).toBe('series_inactive');
    expect(voidRangeProblems(input({ start: 1260, end: 1250 }), context)).toEqual([
      { field: 'end', code: 'end_before_start' },
    ]);
    expect(voidRangeProblems(input({ start: 0 }), context)).toEqual([
      { field: 'start', code: 'number_invalid' },
    ]);
    expect(voidRangeProblems(input({ end: 1_000_000_000 }), context)).toEqual([
      { field: 'end', code: 'number_invalid' },
    ]);
  });

  it('justificativa de 15 a 255 caracteres, como no cancelamento', () => {
    expect(voidRangeProblems(input({ justification: 'curta' }), context)[0].code).toBe(
      'justification_min'
    );
    expect(voidRangeProblems(input({ justification: 'x'.repeat(256) }), context)[0].code).toBe(
      'justification_max'
    );
    expect(voidRangeProblems(input({ justification: 'x'.repeat(15) }), context)).toEqual([]);
  });

  it('erros por campo, o primeiro de cada um, com a frase da tela', () => {
    const errors = voidRangeErrors(
      voidRangeProblems(input({ start: 0, justification: 'curta' }), context),
      TEXTS
    );
    expect(errors).toEqual({
      start: 'Use um número de 1 a 999999999.',
      justification: 'Escreva ao menos 15 caracteres.',
    });
  });
});
