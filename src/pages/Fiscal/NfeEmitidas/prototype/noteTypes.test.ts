// Tipo da nota de débito ou de crédito (29/12/2026, front oficial): só nas finalidades 6 e 5; vem da Operação, mas a
// escolha da pessoa fica.
import { describe, expect, it } from 'vitest';

import { nextNoteTypeValue, noteTypeKind, noteTypeOptions, operationNoteType } from './noteTypes';

describe('noteTypes', () => {
  it('débito na finalidade 6, crédito na 5 e nada nas outras', () => {
    expect(noteTypeKind('6')).toBe('debit');
    expect(noteTypeKind('5')).toBe('credit');
    expect(noteTypeKind('1')).toBeNull();
    expect(noteTypeKind(null)).toBeNull();
    expect(noteTypeOptions('debit')).toHaveLength(8);
    expect(noteTypeOptions('credit')).toHaveLength(5);
  });

  it('código da Operação fora da lista oficial não é imposto à nota', () => {
    expect(operationNoteType('debit', '08')).toBe('08');
    expect(operationNoteType('credit', '08')).toBeNull();
    expect(operationNoteType('credit', null)).toBeNull();
  });

  it('preenche o vazio, acompanha a Operação e respeita a escolha da pessoa', () => {
    expect(nextNoteTypeValue(null, null, '01')).toBe('01');
    expect(nextNoteTypeValue('01', '01', '02')).toBe('02');
    expect(nextNoteTypeValue('03', '01', '02')).toBeUndefined();
    expect(nextNoteTypeValue('01', '01', null)).toBeNull();
    expect(nextNoteTypeValue(null, null, null)).toBeUndefined();
  });
});
