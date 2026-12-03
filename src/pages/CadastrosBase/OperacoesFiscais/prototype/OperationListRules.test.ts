// Regras puras da lista de Operações por intenção e da criação pelo seletor (onda F5 da fila fiscal, 03/12/2026).
import { describe, expect, it } from 'vitest';

import type { OperationIntentRow } from '@/pages/Fiscal/prototype/operationFiscalService';

import { similarOperationGroups } from '../similarOperations';

import {
  countPanelFilters,
  createRefusalFields,
  EMPTY_PANEL_FILTER,
  filterOperationRows,
  groupOperationRows,
  hasListFilter,
  isOperationNameTaken,
  missingLabels,
  type OperationListFilter,
  similarCandidateOf,
  ymdToBr,
} from './OperationListRules';

const row = (over: Partial<OperationIntentRow> & Pick<OperationIntentRow, 'uuid' | 'name'>): OperationIntentRow => ({
  description: null,
  template_name: null,
  origin_kind: 'own',
  intent_group: 'vender',
  direction: 'saida',
  operation_type: { uuid: 'ot-venda', name: 'Venda' },
  cfop: '5101',
  usage_90d: 3,
  is_enabled: true,
  missing: [],
  similar_key: null,
  unsupported: null,
  ...over,
});

const ROWS: OperationIntentRow[] = [
  row({ uuid: 'a', name: 'Venda de soja — Tocantins', template_name: 'Venda de produção própria', origin_kind: 'renamed' }),
  row({ uuid: 'b', name: 'Venda de milho', usage_90d: 0 }),
  row({
    uuid: 'c',
    name: 'Compra de adubo',
    intent_group: 'comprar',
    direction: 'entrada',
    operation_type: { uuid: 'ot-compra', name: 'Compra' },
    cfop: '1101',
    missing: [{ kind: 'uf_rule', uf: 'GO' }],
  }),
  row({ uuid: 'd', name: 'Remessa para depósito', intent_group: 'armazem', is_enabled: false, cfop: '5905' }),
];

const filter = (over: Partial<OperationListFilter> = {}): OperationListFilter => ({ search: '', quick: 'all', ...EMPTY_PANEL_FILTER, ...over });

describe('filtro da lista (ESP-08, aceite 8)', () => {
  it('busca no nome, no modelo e no CFOP, sem acento e sem caixa', () => {
    expect(filterOperationRows(ROWS, filter({ search: 'PRODUCAO propria' })).map((r) => r.uuid)).toEqual(['a']);
    expect(filterOperationRows(ROWS, filter({ search: '1101' })).map((r) => r.uuid)).toEqual(['c']);
  });

  it('"Incompletas" e "Sem uso"', () => {
    expect(filterOperationRows(ROWS, filter({ quick: 'incomplete' })).map((r) => r.uuid)).toEqual(['c']);
    expect(filterOperationRows(ROWS, filter({ quick: 'unused' })).map((r) => r.uuid)).toEqual(['b']);
  });

  it('direção, grupo e situação', () => {
    expect(filterOperationRows(ROWS, filter({ direction: 'entrada' })).map((r) => r.uuid)).toEqual(['c']);
    expect(filterOperationRows(ROWS, filter({ group: 'armazem' })).map((r) => r.uuid)).toEqual(['d']);
    expect(filterOperationRows(ROWS, filter({ status: 'inactive' })).map((r) => r.uuid)).toEqual(['d']);
    expect(filterOperationRows(ROWS, filter({ status: 'active' }))).toHaveLength(3);
  });

  it('conta os filtros do painel e sabe se há filtro', () => {
    expect(countPanelFilters({ direction: 'saida', group: null, status: 'active' })).toBe(2);
    expect(hasListFilter(filter())).toBe(false);
    expect(hasListFilter(filter({ quick: 'unused' }))).toBe(true);
    expect(hasListFilter(filter({ search: '  ' }))).toBe(false);
  });
});

describe('agrupamento pela intenção (T-05)', () => {
  it('segue a ordem dos 9 grupos, sem grupo vazio, nomes em ordem', () => {
    const groups = groupOperationRows(ROWS);
    expect(groups.map((g) => g.group)).toEqual(['vender', 'comprar', 'armazem']);
    expect(groups[0].rows.map((r) => r.name)).toEqual(['Venda de milho', 'Venda de soja — Tocantins']);
  });
});

describe('completude (C-10)', () => {
  it('diz o que falta com os rótulos compartilhados', () => {
    const texts = {
      missing: { cfop: 'CFOP {field}', finality: 'Finalidade da NF-e', ufRule: 'Tributação para {uf}' },
      cfopFields: { inside: 'Dentro do estado', outside: 'Para outro estado', export: 'Exterior' },
    };
    expect(missingLabels([{ kind: 'cfop', field: 'outside' }, { kind: 'finality' }, { kind: 'uf_rule', uf: 'GO' }], texts)).toEqual([
      'CFOP para outro estado',
      'Finalidade da NF-e',
      'Tributação para GO',
    ]);
  });
});

describe('parecidas (ESP-08, regra 10)', () => {
  it('a linha vira candidata: mesmo tipo, direção e CFOP formam o grupo; inativa fica de fora', () => {
    const groups = similarOperationGroups(ROWS.map(similarCandidateOf));
    expect(groups).toHaveLength(1);
    expect(groups[0].operations.map((op) => op.row.uuid)).toEqual(['b', 'a']);
  });
});

describe('nome repetido na criação', () => {
  it('compara sem acento, sem caixa e sem espaço sobrando', () => {
    expect(isOperationNameTaken('  venda DE milho ', ROWS)).toBe(true);
    expect(isOperationNameTaken('Remessa para deposito', ROWS)).toBe(true);
    expect(isOperationNameTaken('Venda de milho', ROWS, 'b')).toBe(false);
    expect(isOperationNameTaken('Venda de feijão', ROWS)).toBe(false);
    expect(isOperationNameTaken('', ROWS)).toBe(false);
  });
});

describe('recusa do servidor na criação', () => {
  const phrases = {
    nameRequired: 'Informe o nome da Operação.',
    nameTaken: 'Já existe uma Operação com este nome.',
    templateRequired: 'Escolha o modelo da Operação.',
    templateUnavailable: 'O Cerne ainda não emite este cenário.',
  };
  const refusal = (data: unknown) => ({ response: { data } });

  it('vai para o campo pelo envelope de erros', () => {
    expect(createRefusalFields(refusal({ message: phrases.nameTaken, errors: { name: [phrases.nameTaken] } }), phrases)).toEqual({
      fields: { name: phrases.nameTaken },
      general: null,
    });
    expect(createRefusalFields(refusal({ message: 'x', errors: { template_uuid: [phrases.templateUnavailable] } }), phrases).fields).toEqual({
      template_uuid: phrases.templateUnavailable,
    });
  });

  it('sem envelope, reconhece a frase; o resto fica geral', () => {
    expect(createRefusalFields(refusal({ message: phrases.templateRequired }), phrases).fields).toEqual({ template_uuid: phrases.templateRequired });
    expect(createRefusalFields(refusal({ message: 'Falha de rede' }), phrases)).toEqual({ fields: {}, general: 'Falha de rede' });
    expect(createRefusalFields(new Error('x'), phrases)).toEqual({ fields: {}, general: null });
  });
});

describe('data', () => {
  it('AAAA-MM-DD vira DD/MM/AAAA', () => {
    expect(ymdToBr('2026-11-28')).toBe('28/11/2026');
    expect(ymdToBr(null)).toBe('');
  });
});
