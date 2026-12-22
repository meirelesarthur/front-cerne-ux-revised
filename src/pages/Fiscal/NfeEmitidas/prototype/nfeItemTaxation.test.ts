import { describe, expect, it } from 'vitest';

import { ibsCodeLabel, intentItemsWithPersisted, percentText } from './nfeItemTaxation';

const active = [
  { value: 'op-1', label: 'Venda de soja — Tocantins', group: 'vender' },
  { value: 'op-2', label: 'Venda de milho', group: 'vender' },
];

describe('intentItemsWithPersisted', () => {
  it('nota nova ou Operação gravada ainda ativa: a lista fica como está', () => {
    expect(intentItemsWithPersisted(active, null, 'Inativa')).toBe(active);
    expect(intentItemsWithPersisted(active, { uuid: 'op-2', name: 'Venda de milho' }, 'Inativa')).toBe(active);
  });

  it('Operação gravada e hoje inativa continua na lista, no fim, com o selo de aviso', () => {
    const items = intentItemsWithPersisted(
      active,
      { uuid: 'op-9', name: 'Venda de soja', intent_group: 'vender' },
      'Inativa'
    );
    expect(items).toHaveLength(3);
    expect(items[2]).toEqual({
      value: 'op-9',
      label: 'Venda de soja',
      group: 'vender',
      badge: 'Inativa',
      badgeTone: 'warning',
    });
    expect(items[2].unavailable).toBeUndefined();
  });

  it('sem grupo, a gravada vai para "outras"', () => {
    const items = intentItemsWithPersisted(active, { uuid: 'op-9', name: 'Venda de soja' }, 'Inativa');
    expect(items[2].group).toBe('outras');
  });
});

describe('ibsCodeLabel e percentText', () => {
  it('rótulo do idioma, o próprio código quando desconhecido e nulo sem código', () => {
    const labels = { operation_rule: 'Parâmetro da Operação', cfop_rule: 'Parâmetro do CFOP' };
    expect(ibsCodeLabel('operation_rule', labels)).toBe('Parâmetro da Operação');
    expect(ibsCodeLabel('novo', labels)).toBe('novo');
    expect(ibsCodeLabel(null, labels)).toBeNull();
  });

  it('percentual com vírgula e vazio sem número', () => {
    expect(percentText(0.9)).toBe('0,9%');
    expect(percentText(null)).toBe('');
    expect(percentText('x')).toBe('');
  });
});
