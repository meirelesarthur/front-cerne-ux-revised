import { describe, expect, it } from 'vitest';

import {
  activeFromText,
  type CurrentAccount,
  importIsEmpty,
  importNeedsReinforced,
  importPreview,
  natureFromText,
  parseAccountSheet,
  sheetProblemMessage,
  splitCsvLine,
} from './accountImportPreview';

const current = (code: string, name: string, over: Partial<CurrentAccount> = {}): CurrentAccount => ({
  uuid: `u-${code}`,
  code,
  name,
  nature: 'debit',
  active: true,
  catalog_default: true,
  from_catalog: true,
  usage_count: 0,
  ...over,
});

const PLAN: CurrentAccount[] = [
  current('4', 'CUSTOS E DESPESAS'),
  current('4.1', 'Custos de produção'),
  current('4.1.2', 'Custos da pecuária'),
  current('4.1.2.02', 'Reprodução e manejo'),
  current('4.1.2.02.001', 'Inseminação artificial, sêmen e embriões'),
  current('4.1.2.02.002', 'Custos com ordenha'),
  current('4.1.3', 'Custos comuns da produção'),
  current('4.1.3.02', 'Máquinas, veículos e instalações'),
  current('4.1.3.02.001', 'Combustíveis e lubrificantes', { usage_count: 12 }),
  current('4.1.3.02.002', 'Manutenção de máquinas e implementos', { usage_count: 2 }),
];

const SHEET = [
  'Código;Conta;Natureza;Situação',
  '4;CUSTOS E DESPESAS;Devedora;Ativa',
  '4.1;Custos de produção;Devedora;Ativa',
  '4.1.3;Custos comuns da produção;Devedora;Ativa',
  '4.1.3.02;Máquinas, veículos e instalações;Devedora;Ativa',
  '4.1.3.02.001;Combustíveis e lubrificantes da frota;Devedora;Ativa',
  '4.1.3.02.003;"Aluguel de máquinas; colheita";Devedora;',
  '',
].join('\r\n');

describe('leitura da planilha', () => {
  it('separador do cabeçalho, aspas, BOM e linhas em branco', () => {
    expect(splitCsvLine('1;"a; b";"x ""y"""', ';')).toEqual(['1', 'a; b', 'x "y"']);
    const { rows, problems } = parseAccountSheet(`﻿${SHEET}`);
    expect(problems).toEqual([]);
    expect(rows).toHaveLength(6);
    expect(rows[5]).toEqual({ line: 7, code: '4.1.3.02.003', name: 'Aluguel de máquinas; colheita', nature: 'Devedora', status: '' });
    expect(parseAccountSheet('Código,Conta,Natureza\n4,X,D').rows[0].code).toBe('4');
    expect(parseAccountSheet('Código;Conta;Natureza\n4;X').problems).toEqual([{ line: 2, code: '4', problem: 'columns' }]);
  });

  it('natureza e situação em texto', () => {
    expect(natureFromText('Débito')).toBe('debit');
    expect(natureFromText(' credora ')).toBe('credit');
    expect(natureFromText('Ambas')).toBe('both');
    expect(natureFromText('x')).toBeNull();
    expect(activeFromText('')).toBe(true);
    expect(activeFromText('Inativa')).toBe(false);
    expect(activeFromText('talvez')).toBeNull();
  });
});

describe('prévia da importação (ESP-32, regra 18; aceite 8)', () => {
  it('lista o que será criado, alterado, excluído e desativado', () => {
    const { rows } = parseAccountSheet(SHEET);
    const preview = importPreview(rows, PLAN);
    expect(preview.problems).toEqual([]);
    expect(preview.create).toEqual([{ code: '4.1.3.02.003', name: 'Aluguel de máquinas; colheita', nature: 'debit', active: true }]);
    expect(preview.update).toEqual([
      {
        uuid: 'u-4.1.3.02.001',
        code: '4.1.3.02.001',
        before: { name: 'Combustíveis e lubrificantes', nature: 'debit', active: true },
        after: { name: 'Combustíveis e lubrificantes da frota', nature: 'debit', active: true },
        leaves_catalog: true,
      },
    ]);
    // Fora da planilha: a pecuária inteira sem uso sai; a manutenção, em uso, só desativa.
    expect(preview.delete.map((d) => d.code)).toEqual(['4.1.2', '4.1.2.02', '4.1.2.02.001', '4.1.2.02.002']);
    expect(preview.deactivate).toEqual([
      { uuid: 'u-4.1.3.02.002', code: '4.1.3.02.002', name: 'Manutenção de máquinas e implementos', leaves_catalog: true },
    ]);
    expect(preview.unchanged).toBe(4);
    expect(importNeedsReinforced(preview)).toBe(true);
    expect(importIsEmpty(preview)).toBe(false);
  });

  it('a conta em uso mantém os grupos acima dela (desativados, não excluídos)', () => {
    const plan = PLAN.map((a) => (a.code === '4.1.2.02.002' ? { ...a, usage_count: 1 } : a));
    const { rows } = parseAccountSheet(SHEET);
    const preview = importPreview(rows, plan);
    expect(preview.delete.map((d) => d.code)).toEqual(['4.1.2.02.001']);
    expect(preview.deactivate.map((d) => d.code)).toEqual(['4.1.2', '4.1.2.02', '4.1.2.02.002', '4.1.3.02.002']);
  });

  it('sem exclusão, a confirmação é simples', () => {
    const sheet = ['Código;Conta;Natureza', ...PLAN.map((a) => `${a.code};${a.name};D`)].join('\n');
    const preview = importPreview(parseAccountSheet(sheet).rows, PLAN);
    expect(importNeedsReinforced(preview)).toBe(false);
    expect(importIsEmpty(preview)).toBe(true);
  });

  it('linha com problema impede a importação e aponta a linha', () => {
    const sheet = [
      'Código;Conta;Natureza',
      '4;CUSTOS;D',
      '4.1;;D',
      '4.2.1.001;Velha;D',
      '4.3.1;Sem grupo;D',
      '4;Repetida;D',
      '4.4;Natureza;X',
    ].join('\n');
    const preview = importPreview(parseAccountSheet(sheet).rows, PLAN);
    expect(preview.problems.map((p) => [p.line, p.problem])).toEqual([
      [3, 'name_required'],
      [4, 'code_format'],
      [5, 'parent_missing'],
      [6, 'code_duplicate'],
      [7, 'nature_invalid'],
    ]);
    expect(preview.create).toEqual([]);
    expect(preview.delete).toEqual([]);
    expect(sheetProblemMessage(preview.problems[1], { code_format: 'Linha {line}: o código {code} não segue o formato.' } as never)).toBe(
      'Linha 4: o código 4.2.1.001 não segue o formato.'
    );
  });
});
