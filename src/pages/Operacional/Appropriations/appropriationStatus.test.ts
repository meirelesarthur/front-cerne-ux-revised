import { describe, expect, it } from 'vitest';

import { APPROPRIATION_STATUS_META, isAppropriationEditable } from './appropriationStatus';

describe('APPROPRIATION_STATUS_META', () => {
  it('E, C e R não têm "Voltar status" (protótipo de 07/12/2026)', () => {
    expect(APPROPRIATION_STATUS_META.E.nextStatusOnRevert).toBeNull();
    expect(APPROPRIATION_STATUS_META.C.nextStatusOnRevert).toBeNull();
    expect(APPROPRIATION_STATUS_META.R.nextStatusOnRevert).toBeNull();
    expect(APPROPRIATION_STATUS_META.A.nextStatusOnRevert).toBe('F');
  });
});

describe('isAppropriationEditable', () => {
  it('permite editar somente Aberto (O)', () => {
    expect(isAppropriationEditable('O')).toBe(true);
  });

  it('bloqueia Finalizado (F) e Apropriado (A)', () => {
    expect(isAppropriationEditable('F')).toBe(false);
    expect(isAppropriationEditable('A')).toBe(false);
  });

  it('bloqueia Executado (E), Correção pedida (C) e Recusado (R) — protótipo de 07/12/2026', () => {
    expect(isAppropriationEditable('E')).toBe(false);
    expect(isAppropriationEditable('C')).toBe(false);
    expect(isAppropriationEditable('R')).toBe(false);
    expect(isAppropriationEditable('I')).toBe(false);
  });

  it('bloqueia status ausente', () => {
    expect(isAppropriationEditable(null)).toBe(false);
    expect(isAppropriationEditable(undefined)).toBe(false);
  });
});
