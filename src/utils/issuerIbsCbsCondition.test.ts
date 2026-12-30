// Regras da condição IBS/CBS e do próximo número em produção do emissor (29/12/2026, iguais às do sistema oficial).
import { describe, expect, it } from 'vitest';

import {
  conditionOn,
  effectiveFromBasis,
  type IbsCbsConditionInput,
  ibsCbsConditionProblems,
  type IbsCbsConditionRow,
  requiresDeclaration,
  suggestedValidFrom,
} from './issuerIbsCbsCondition';
import { asksProductionNumber, initialProductionNumber, productionNumberProblem } from './issuerProductionNumber';

const TODAY = '2026-12-29';
const row = (patch: Partial<IbsCbsConditionRow>): IbsCbsConditionRow => ({
  condition: 'regular',
  basis: 'regular_taxpayer',
  valid_from: '2026-01-01',
  event_date: null,
  reason: null,
  ...patch,
});
const input = (patch: Partial<IbsCbsConditionInput>): IbsCbsConditionInput => ({
  condition: 'regular',
  basis: 'regular_taxpayer',
  event_date: null,
  valid_from: '2027-01-01',
  reason: 'Orientação do contador.',
  ...patch,
});

describe('início da vigência', () => {
  it('cada base calcula o início pela data do fato', () => {
    expect(effectiveFromBasis('option', '2026-12-10')).toBe('2027-01-01');
    expect(effectiveFromBasis('exceeded_over_20', '2026-11-30')).toBe('2027-01-01');
    expect(effectiveFromBasis('exceeded_up_to_20', '2026-03-10')).toBe('2027-01-01');
    expect(effectiveFromBasis('renunciation', '2026-03-10')).toBe('2027-01-01');
    expect(effectiveFromBasis('below_limit', '2026-03-10')).toBeNull();
  });

  it('sugere 1º/01/2027 sem registro e o mês seguinte com registro', () => {
    expect(suggestedValidFrom(true, TODAY)).toBe('2027-01-01');
    expect(suggestedValidFrom(false, '2026-05-15')).toBe('2026-06-01');
  });
});

describe('condição na data', () => {
  it('vale a última que começou; falta declarar enquanto nada cobre 2027', () => {
    const rows = [row({}), row({ condition: 'simples', basis: 'simples_national', valid_from: '2027-01-01' })];
    expect(conditionOn(rows, TODAY)?.condition).toBe('regular');
    expect(conditionOn(rows, '2027-02-01')?.condition).toBe('simples');
    expect(requiresDeclaration([], TODAY)).toBe(true);
    expect(requiresDeclaration([row({})], TODAY)).toBe(false);
  });
});

describe('recusas', () => {
  it('campos obrigatórios e base de outra condição', () => {
    expect(ibsCbsConditionProblems(input({ condition: null, reason: ' ' }), [], TODAY)).toEqual({ condition: 'conditionRequired', reason: 'reasonRequired' });
    expect(ibsCbsConditionProblems(input({ basis: null }), [], TODAY)).toEqual({ basis: 'basisRequired' });
    expect(ibsCbsConditionProblems(input({ basis: 'integrated' }), [], TODAY)).toEqual({ basis: 'basisMismatch' });
    expect(ibsCbsConditionProblems(input({ valid_from: null }), [], TODAY)).toEqual({ date: 'dateRequired' });
  });

  it('data antes deste ano, data usada, fato futuro e condição igual', () => {
    expect(ibsCbsConditionProblems(input({ valid_from: '2025-12-31' }), [], TODAY)).toEqual({ date: 'pastStart' });
    expect(ibsCbsConditionProblems(input({ valid_from: '2026-01-01' }), [row({})], TODAY)).toEqual({ date: 'dateTaken' });
    expect(ibsCbsConditionProblems(input({ basis: 'option', event_date: '2026-12-30' }), [], TODAY)).toEqual({ date: 'futureEvent' });
    expect(ibsCbsConditionProblems(input({}), [row({})], TODAY)).toEqual({ condition: 'sameAsCurrent' });
  });

  it('a opção não se desfaz no mesmo ano; na virada do ano, sim', () => {
    const rows = [row({ basis: 'option', valid_from: '2026-02-01' })];
    const leave = { condition: 'rural_non_taxpayer', basis: 'below_limit' } as const;
    expect(ibsCbsConditionProblems(input({ ...leave, valid_from: '2026-08-01' }), rows, TODAY)).toEqual({ condition: 'irrevocableInYear' });
    expect(ibsCbsConditionProblems(input({ ...leave, valid_from: '2027-01-01' }), rows, TODAY)).toEqual({});
  });
});

describe('próximo número em produção', () => {
  it('só pergunta antes de a numeração de produção começar e sugere o número da nota de teste', () => {
    expect(asksProductionNumber({ number: 1, last_number: 4 })).toBe(true);
    expect(asksProductionNumber({ number: 1, last_number: 4, production_last: 0 })).toBe(false);
    expect(initialProductionNumber({ number: 1, last_number: 4 }, 3)).toBe('3');
    expect(initialProductionNumber({ number: 1, last_number: 4 }, null)).toBe('5');
  });

  it('inteiro de 1 a 999.999.999 e maior que o último usado', () => {
    expect(productionNumberProblem('', 0)).toBe('required');
    expect(productionNumberProblem('0', 0)).toBe('invalid');
    expect(productionNumberProblem('10', 10)).toBe('tooLow');
    expect(productionNumberProblem('1000000000', 0)).toBe('tooHigh');
    expect(productionNumberProblem('11', 10)).toBeNull();
  });
});
