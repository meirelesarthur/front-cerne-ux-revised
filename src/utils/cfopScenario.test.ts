import { describe, expect, it } from 'vitest';

import {
  autofillCfopScenario,
  cfopFieldProblem,
  cfopForDestination,
  cfopScenarioFields,
  cfopScenarioProblems,
  type CfopScenario,
  destinationScope,
  EMPTY_CFOP_SCENARIO,
  mainCfop,
  pairedCfop,
  sanitizeCfopScenario,
} from './cfopScenario';

const sale: CfopScenario = { inside: '5101', outside: '6101', export: '7101', export_enabled: true };

describe('cfopScenario', () => {
  it('mostra só os campos do cenário: exportação só na saída e quando habilitada (Q-03)', () => {
    expect(cfopScenarioFields('saida', false)).toEqual(['inside', 'outside']);
    expect(cfopScenarioFields('saida', true)).toEqual(['inside', 'outside', 'export']);
    expect(cfopScenarioFields('entrada', true)).toEqual(['inside', 'outside']);
  });

  it('escolhe o CFOP pelo destino da nota', () => {
    expect(destinationScope('TO', 'TO')).toBe('dentro');
    expect(destinationScope('TO', 'go')).toBe('fora');
    expect(destinationScope('TO', 'EX')).toBe('exterior');
    expect(cfopForDestination(sale, 'saida', 'dentro')).toBe('5101');
    expect(cfopForDestination(sale, 'saida', 'fora')).toBe('6101');
    expect(cfopForDestination(sale, 'saida', 'exterior')).toBe('7101');
    expect(cfopForDestination({ ...sale, export_enabled: false }, 'saida', 'exterior')).toBeNull();
  });

  it('acusa código de outra direção ou de outro destino no campo (aceite 1)', () => {
    expect(cfopFieldProblem('1101', 'inside', 'saida')).toBe('direction');
    expect(cfopFieldProblem('6101', 'inside', 'saida')).toBe('scope');
    expect(cfopFieldProblem('', 'inside', 'saida')).toBe('required');
    expect(cfopFieldProblem('5101', 'inside', 'saida')).toBeNull();
  });

  it('não exige campo que a tela não mostra', () => {
    const problems = cfopScenarioProblems({ ...EMPTY_CFOP_SCENARIO, inside: '5101', outside: '6101' }, 'saida');
    expect(problems).toEqual({});
    expect(cfopScenarioProblems({ ...EMPTY_CFOP_SCENARIO, inside: '1101' }, 'entrada')).toEqual({ outside: 'required' });
  });

  it('o preenchimento automático nunca grava código de entrada em campo de saída (aceite 2)', () => {
    expect(pairedCfop('5101', 'outside', 'saida')).toBe('6101');
    expect(pairedCfop('5101', 'export', 'saida')).toBe('7101');
    expect(pairedCfop('1101', 'outside', 'saida')).toBeNull();
    const filled = autofillCfopScenario({ ...EMPTY_CFOP_SCENARIO, inside: '1101' }, 'inside', 'saida');
    expect(filled.outside).toBeNull();
    const ok = autofillCfopScenario({ ...EMPTY_CFOP_SCENARIO, inside: '5101', export_enabled: true }, 'inside', 'saida');
    expect(ok).toMatchObject({ outside: '6101', export: '7101' });
  });

  it('só preenche par que existe na lista e não sobrescreve campo preenchido', () => {
    const known = (code: string) => code !== '7102';
    const filled = autofillCfopScenario(
      { inside: '5102', outside: '6949', export: null, export_enabled: true },
      'inside',
      'saida',
      known
    );
    expect(filled).toMatchObject({ outside: '6949', export: null });
  });

  it('a gravação leva só os campos do cenário e nenhum código de outra direção', () => {
    expect(sanitizeCfopScenario({ inside: '5101', outside: '2101', export: '7101', export_enabled: false }, 'saida')).toEqual({
      inside: '5101',
      outside: null,
      export: null,
      export_enabled: false,
    });
    expect(sanitizeCfopScenario({ ...sale }, 'entrada').export_enabled).toBe(false);
  });

  it('CFOP principal para a lista', () => {
    expect(mainCfop(sale)).toBe('5101');
    expect(mainCfop({ ...EMPTY_CFOP_SCENARIO, outside: '6101' })).toBe('6101');
    expect(mainCfop(EMPTY_CFOP_SCENARIO)).toBeNull();
  });
});
