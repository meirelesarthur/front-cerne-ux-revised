import { describe, expect, it } from 'vitest';

import {
  cfopFacts,
  checkFiscalCode,
  describeFiscalCode,
  type FiscalCodeEntry,
  fiscalCodeLabel,
  fiscalCodeProblem,
  isFiscalCodeInForce,
  selectableFiscalCodes,
  todayYmd,
} from './fiscalCodeRules';

const cfop = (code: string, description: string, over: Partial<FiscalCodeEntry> = {}): FiscalCodeEntry => ({
  kind: 'cfop',
  code,
  description,
  ...(cfopFacts(code) ?? {}),
  valid_from: '2003-01-01',
  ...over,
});

const ENTRIES: FiscalCodeEntry[] = [
  cfop('5101', 'Venda de produção do estabelecimento'),
  cfop('6101', 'Venda de produção do estabelecimento'),
  cfop('7101', 'Venda de produção do estabelecimento'),
  cfop('1101', 'Compra para industrialização ou produção rural'),
  cfop('2101', 'Compra para industrialização ou produção rural'),
  cfop('5929', 'Lançamento relativo a operação também registrada em ECF', { valid_until: '2025-12-31' }),
  { kind: 'cst_icms', code: '00', description: 'Tributada integralmente', regimes: ['normal'], valid_from: '2003-01-01' },
  { kind: 'csosn', code: '102', description: 'Tributada pelo Simples Nacional sem permissão de crédito', regimes: ['simples'], valid_from: '2009-01-01' },
  { kind: 'cst_pis_cofins', code: '01', description: 'Operação tributável com alíquota básica', direction: 'saida', valid_from: '2004-01-01' },
  { kind: 'cst_pis_cofins', code: '50', description: 'Operação com direito a crédito', direction: 'entrada', valid_from: '2004-01-01' },
];

describe('cfopFacts', () => {
  it('lê direção e destino pelo primeiro dígito', () => {
    expect(cfopFacts('5101')).toEqual({ direction: 'saida', scope: 'dentro' });
    expect(cfopFacts('6.101')).toEqual({ direction: 'saida', scope: 'fora' });
    expect(cfopFacts('7101')).toEqual({ direction: 'saida', scope: 'exterior' });
    expect(cfopFacts('1101')).toEqual({ direction: 'entrada', scope: 'dentro' });
    expect(cfopFacts('2101')).toEqual({ direction: 'entrada', scope: 'fora' });
    expect(cfopFacts('3101')).toEqual({ direction: 'entrada', scope: 'exterior' });
  });

  it('recusa formato que não é de CFOP', () => {
    expect(cfopFacts('4101')).toBeNull();
    expect(cfopFacts('510')).toBeNull();
    expect(cfopFacts('')).toBeNull();
  });
});

describe('vigência (ESP-02, regra 2)', () => {
  it('vale do início ao último dia, inclusive', () => {
    const entry = { valid_from: '2024-01-01', valid_until: '2025-12-31' };
    expect(isFiscalCodeInForce(entry, '2023-12-31')).toBe(false);
    expect(isFiscalCodeInForce(entry, '2024-01-01')).toBe(true);
    expect(isFiscalCodeInForce(entry, '2025-12-31')).toBe(true);
    expect(isFiscalCodeInForce(entry, '2026-01-01')).toBe(false);
    expect(isFiscalCodeInForce({ valid_from: '2024-01-01' }, '2099-01-01')).toBe(true);
  });

  it('código vencido não aparece para escolha nova, mas continua legível com descrição', () => {
    const on = '2026-12-02';
    const codes = selectableFiscalCodes(ENTRIES, 'cfop', { direction: 'saida', scope: 'dentro', on });
    expect(codes.map((c) => c.code)).toEqual(['5101']);
    const old = describeFiscalCode(ENTRIES, 'cfop', '5929', on);
    expect(old?.inForce).toBe(false);
    expect(old && fiscalCodeLabel(old.entry)).toBe('5929 — Lançamento relativo a operação também registrada em ECF');
  });

  it('o mesmo código vencido ainda vale numa data anterior ao fim', () => {
    expect(describeFiscalCode(ENTRIES, 'cfop', '5929', '2025-06-01')?.inForce).toBe(true);
  });

  it('todayYmd monta a data local', () => {
    expect(todayYmd(new Date(2026, 11, 2, 23, 30))).toBe('2026-12-02');
  });
});

describe('seletor por contexto (ESP-02, regra 3)', () => {
  const on = '2026-12-02';

  it('numa Operação de saída, o CFOP não oferece código de entrada', () => {
    const codes = selectableFiscalCodes(ENTRIES, 'cfop', { direction: 'saida', on }).map((c) => c.code);
    expect(codes).toEqual(['5101', '6101', '7101']);
    expect(codes.some((c) => c.startsWith('1') || c.startsWith('2'))).toBe(false);
  });

  it('o destino escolhe entre dentro do estado, outro estado e exterior', () => {
    expect(selectableFiscalCodes(ENTRIES, 'cfop', { direction: 'saida', scope: 'fora', on }).map((c) => c.code)).toEqual(['6101']);
    expect(selectableFiscalCodes(ENTRIES, 'cfop', { direction: 'entrada', scope: 'dentro', on }).map((c) => c.code)).toEqual(['1101']);
  });

  it('a situação tributária respeita o regime do emissor', () => {
    expect(selectableFiscalCodes(ENTRIES, 'cst_icms', { regime: 'normal', on }).map((c) => c.code)).toEqual(['00']);
    expect(selectableFiscalCodes(ENTRIES, 'cst_icms', { regime: 'simples', on })).toEqual([]);
    expect(selectableFiscalCodes(ENTRIES, 'csosn', { regime: 'simples', on }).map((c) => c.code)).toEqual(['102']);
  });

  it('PIS/COFINS separa os códigos de saída e de entrada', () => {
    expect(selectableFiscalCodes(ENTRIES, 'cst_pis_cofins', { direction: 'saida', on }).map((c) => c.code)).toEqual(['01']);
    expect(selectableFiscalCodes(ENTRIES, 'cst_pis_cofins', { direction: 'entrada', on }).map((c) => c.code)).toEqual(['50']);
  });

  it('sem contexto, vale a lista vigente inteira do tipo', () => {
    expect(selectableFiscalCodes(ENTRIES, 'cfop', { on }).length).toBe(5);
  });
});

describe('gravação sem texto livre (ESP-02, regra 4)', () => {
  const on = '2026-12-02';

  it('recusa código fora da lista, vazio ou "0" provisório', () => {
    expect(checkFiscalCode(ENTRIES, 'cfop', '9999', { on })).toBe('unknown');
    expect(checkFiscalCode(ENTRIES, 'cfop', '', { on })).toBe('unknown');
    expect(checkFiscalCode(ENTRIES, 'cfop', '0', { on })).toBe('unknown');
    expect(checkFiscalCode(ENTRIES, 'cfop', null, { on })).toBe('unknown');
  });

  it('diz o motivo na ordem: vigência, direção, destino, regime', () => {
    expect(checkFiscalCode(ENTRIES, 'cfop', '5929', { direction: 'entrada', on })).toBe('not_in_force');
    expect(checkFiscalCode(ENTRIES, 'cfop', '1101', { direction: 'saida', on })).toBe('direction');
    expect(checkFiscalCode(ENTRIES, 'cfop', '6101', { direction: 'saida', scope: 'dentro', on })).toBe('scope');
    expect(checkFiscalCode(ENTRIES, 'csosn', '102', { regime: 'normal', on })).toBe('regime');
    expect(checkFiscalCode(ENTRIES, 'cfop', ' 5101 ', { direction: 'saida', scope: 'dentro', on })).toBeNull();
  });

  it('fiscalCodeProblem sem registro é "unknown"', () => {
    expect(fiscalCodeProblem(undefined)).toBe('unknown');
  });
});
