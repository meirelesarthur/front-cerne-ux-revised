import { describe, expect, it } from 'vitest';

import type { AppropriationMovement } from '@/@types/v2/Appropriations';

import type { PrototypeAppropriationReview } from './appropriationServiceTypeLayout';
import {
  appropriationHistory,
  availableAppropriationActions,
  executionDurationMinutes,
  formatVariancePct,
  latestReview,
  needsValidation,
  plannedEntries,
  plannedVsRealized,
  reviewItemKey,
  reviewPayload,
  validateReviewForm,
} from './appropriationValidation';

const ALL = { canEdit: true, canDelete: true, canValidate: true };
const empty = { grade: null, comment: '', reason: '', items: [] as string[] };

describe('needsValidation (D5 + D7)', () => {
  it('só o que vem do app com "Exige validação" no tipo', () => {
    expect(needsValidation('app', { requires_validation: true })).toBe(true);
    expect(needsValidation('web', { requires_validation: true })).toBe(false);
    expect(needsValidation('app', { requires_validation: false })).toBe(false);
    expect(needsValidation(undefined, { requires_validation: true })).toBe(false);
    expect(needsValidation('app', null)).toBe(false);
  });
});

describe('ações por situação', () => {
  it('Executado: recusar, pedir correção e validar (nessa ordem), só com a permissão', () => {
    expect(availableAppropriationActions('E', ALL)).toEqual(['reject', 'requestCorrection', 'validate']);
    expect(availableAppropriationActions('E', { ...ALL, canValidate: false })).toEqual([]);
  });

  it('Correção pedida: nenhuma ação no web (aguarda o app)', () => {
    expect(availableAppropriationActions('C', ALL)).toEqual([]);
  });

  it('as demais seguem as regras de hoje', () => {
    expect(availableAppropriationActions('O', ALL)).toEqual(['delete', 'edit']);
    expect(availableAppropriationActions('F', ALL)).toEqual(['delete', 'revertStatus', 'appropriate']);
    expect(availableAppropriationActions('A', ALL)).toEqual(['delete', 'revertStatus']);
    expect(availableAppropriationActions('R', ALL)).toEqual(['delete']);
    expect(availableAppropriationActions('F', { canEdit: false, canDelete: false, canValidate: true })).toEqual([]);
    expect(availableAppropriationActions(undefined, ALL)).toEqual([]);
  });
});

describe('previsto × realizado (D4)', () => {
  it('casa pelo uuid e calcula a diferença em %', () => {
    const rows = plannedVsRealized(
      [
        { uuid: 'glif', quantity: 2 },
        { uuid: 'adj', quantity: 0.5 },
        { uuid: 'npk', quantity: 1 },
      ],
      [
        { uuid: 'glif', quantity: 2.5 },
        { uuid: 'adj', quantity: 0.5 },
        { uuid: 'extra', quantity: 3 },
      ]
    );
    expect(rows).toEqual([
      { uuid: 'glif', planned: 2, realized: 2.5, diffPct: 25 },
      { uuid: 'adj', planned: 0.5, realized: 0.5, diffPct: 0 },
      { uuid: 'extra', planned: null, realized: 3, diffPct: null },
      { uuid: 'npk', planned: 1, realized: null, diffPct: null },
    ]);
  });

  it('máquina prevista 7 h e realizada 8,4 h dá +20%', () => {
    expect(plannedVsRealized([{ uuid: 'pulv', quantity: 7 }], [{ uuid: 'pulv', quantity: 8.4 }])[0].diffPct).toBe(20);
  });

  it('lançamento repetido soma; sem previsto, nada a comparar', () => {
    expect(plannedVsRealized([{ uuid: 'a', quantity: 4 }], [{ uuid: 'a', quantity: 2 }, { uuid: 'a', quantity: 1 }])[0]).toMatchObject({ realized: 3, diffPct: -25 });
    expect(plannedVsRealized(null, [{ uuid: 'a', quantity: 1 }])[0].diffPct).toBeNull();
  });

  it('o previsto de cada grupo vira lista por uuid', () => {
    const p = plannedEntries({ labor: [{ person_uuid: 'ze', quantity: 0.07, total_quantity: 8.4 }], equipment: [{ equipment_uuid: 'pulv', quantity: 7 }] });
    expect(p.labor).toEqual([{ uuid: 'ze', quantity: 0.07 }]);
    expect(p.equipment).toEqual([{ uuid: 'pulv', quantity: 7 }]);
    expect(p.stock).toEqual([]);
  });

  it('formata a diferença com sinal', () => {
    expect(formatVariancePct(20)).toBe('+20%');
    expect(formatVariancePct(-16.7)).toBe('−16,7%');
    expect(formatVariancePct(0)).toBe('0%');
  });
});

describe('formulário de revisão (D2, D6)', () => {
  it('validar: nota e comentário opcionais; nota só de 1 a 5', () => {
    expect(validateReviewForm('validate', empty)).toEqual([]);
    expect(validateReviewForm('validate', { ...empty, grade: 5 })).toEqual([]);
    expect(validateReviewForm('validate', { ...empty, grade: 0 })).toEqual(['gradeOutOfRange']);
    expect(validateReviewForm('validate', { ...empty, grade: 6 })).toEqual(['gradeOutOfRange']);
  });

  it('pedir correção e recusar: motivo obrigatório', () => {
    expect(validateReviewForm('correction', empty)).toEqual(['reasonRequired']);
    expect(validateReviewForm('reject', { ...empty, reason: '   ' })).toEqual(['reasonRequired']);
    expect(validateReviewForm('reject', { ...empty, reason: 'Serviço não feito.' })).toEqual([]);
  });

  it('monta o corpo de cada rota', () => {
    expect(reviewPayload('validate', { ...empty, grade: 4, comment: ' ok ' })).toEqual({ grade: 4, comment: 'ok' });
    expect(reviewPayload('validate', empty)).toEqual({ grade: null, comment: null });
    expect(reviewPayload('correction', { ...empty, reason: ' falta foto ', items: ['fieldRecord'] })).toEqual({ reason: 'falta foto', items: ['fieldRecord'] });
    expect(reviewPayload('reject', { ...empty, reason: 'x', items: ['a'] })).toEqual({ reason: 'x' });
  });

  it('chave do lançamento marcado', () => {
    expect(reviewItemKey('stock', 'glif')).toBe('stock:glif');
    expect(reviewItemKey('fieldRecord')).toBe('fieldRecord');
  });
});

describe('execução e histórico', () => {
  it('duração em minutos', () => {
    expect(executionDurationMinutes('2026-11-28T07:10:00', '2026-11-28T15:34:00')).toBe(504);
    expect(executionDurationMinutes('2026-11-28T15:00:00', '2026-11-28T07:00:00')).toBeNull();
    expect(executionDurationMinutes(null, '2026-11-28T07:00:00')).toBeNull();
  });

  const user = { uuid: 'u', name: 'Ana' };
  const reviews: PrototypeAppropriationReview[] = [
    { round: 1, decision: 'correction', reason: 'Falta foto', user, at: '2026-03-15T08:30:00' },
    { round: 2, decision: 'validated', grade: 5, user, at: '2026-03-15T14:00:00' },
  ];
  const mv = (current: 'O' | 'E' | 'C' | 'F', at: string): AppropriationMovement => ({
    previous_status: null,
    previous_status_label: null,
    current_status: current,
    current_status_label: current,
    observation: null,
    user,
    created_at: at,
  });

  it('última revisão pela rodada', () => {
    expect(latestReview(reviews)?.round).toBe(2);
    expect(latestReview(reviews, 'correction')?.round).toBe(1);
    expect(latestReview([])).toBeNull();
  });

  it('junta a revisão ao movimento do mesmo instante e ordena do mais novo', () => {
    const history = appropriationHistory(
      [mv('O', '2026-03-14T07:10:00'), mv('E', '2026-03-14T17:45:00'), mv('C', '2026-03-15T08:30:00'), mv('F', '2026-03-15T14:00:00')],
      reviews
    );
    expect(history.map((h) => h.movement?.current_status)).toEqual(['F', 'C', 'E', 'O']);
    expect(history[0].review?.decision).toBe('validated');
    expect(history[1].review?.decision).toBe('correction');
    expect(history[2].review).toBeUndefined();
  });

  it('revisão sem movimento vira evento próprio', () => {
    const history = appropriationHistory([mv('O', '2026-03-14T07:10:00')], [reviews[0]]);
    expect(history).toHaveLength(2);
    expect(history[0].movement).toBeUndefined();
    expect(history[0].review?.round).toBe(1);
  });
});
