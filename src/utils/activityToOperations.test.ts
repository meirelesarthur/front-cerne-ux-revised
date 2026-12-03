// Onda F9 da fila fiscal (03/12/2026): "O que a fazenda faz?" e o pacote sugerido (ESP-14, regras 5 e 6, aceite 4;
// ESP-13, regras 4 e 6).

import { describe, expect, it } from 'vitest';

import {
  type ActivityPackageMap,
  activitiesProblem,
  defaultPackageSelection,
  firstActivitiesMessage,
  firstPackageSelectionMessage,
  normalizeActivities,
  type PackageTemplateFacts,
  packageSelectionProblem,
  suggestFromActivities,
  unsupportedActivity,
} from './activityToOperations';

const MAP: ActivityPackageMap = {
  sells_production: {
    operation_templates: ['venda-soja', 'venda-futura'],
    message_templates: ['msg-safra'],
  },
  buys_inputs: { operation_templates: ['compra-insumo'], message_templates: ['msg-frete'] },
  uses_warehouse: { operation_templates: ['remessa-armazem'], message_templates: ['msg-armazem'] },
  rural_partnership: { operation_templates: ['parceria'], message_templates: [] },
  exports: { operation_templates: ['venda-soja'], message_templates: ['msg-safra'] },
  transfers_between_farms: { operation_templates: ['transferencia'], message_templates: [] },
  sells_assets: { operation_templates: ['venda-maquina', 'importacao'], message_templates: [] },
  sells_with_tax_substitution: {
    operation_templates: [],
    message_templates: [],
    unsupported: 'substitution',
  },
  imports_inputs: {
    operation_templates: ['importacao'],
    message_templates: [],
    unsupported: 'import',
  },
};

const template = (
  uuid: string,
  extra: Partial<PackageTemplateFacts> = {}
): PackageTemplateFacts => ({
  uuid,
  in_use: false,
  unsupported: null,
  readiness: [
    { regime: 'normal', status: 'ready' },
    { regime: 'simples', status: 'ready' },
  ],
  ...extra,
});

const TEMPLATES: PackageTemplateFacts[] = [
  template('venda-soja'),
  template('venda-futura', {
    readiness: [
      { regime: 'normal', status: 'ready' },
      { regime: 'simples', status: 'incomplete' },
    ],
  }),
  template('compra-insumo', { in_use: true }),
  template('remessa-armazem'),
  template('parceria', { readiness: [{ regime: 'normal', status: 'incomplete' }] }),
  template('transferencia'),
  template('venda-maquina'),
  template('importacao', {
    unsupported: 'import',
    readiness: [{ regime: 'normal', status: 'unavailable' }],
  }),
];

const TEXTS = {
  activities: {
    none: 'Marque ao menos uma atividade.',
    only_unsupported: 'Marque uma atividade que o Cerne emite.',
  },
  selection: {
    empty: 'Aceite ao menos uma Operação.',
    not_offered: 'Esta Operação não está no pacote sugerido.',
  },
};

describe('activityToOperations', () => {
  it('normaliza as atividades: sem repetir, na ordem da tela e sem o que não é atividade', () => {
    expect(normalizeActivities(['exports', 'sells_production', 'exports', 'voa'])).toEqual([
      'sells_production',
      'exports',
    ]);
  });

  it('sugere as Operações e as mensagens das atividades marcadas, sem repetir', () => {
    const suggestion = suggestFromActivities({
      activities: ['sells_production', 'exports'],
      map: MAP,
      templates: TEMPLATES,
      regime: 'normal',
    });
    expect(suggestion.operations.map((o) => o.template_uuid)).toEqual([
      'venda-soja',
      'venda-futura',
    ]);
    expect(suggestion.operations[0].activities).toEqual(['sells_production', 'exports']);
    expect(suggestion.message_templates).toEqual(['msg-safra']);
    expect(suggestion.unsupported).toEqual([]);
  });

  it('vem marcada de saída só a Operação pronta no regime do emissor (ESP-13, regra 4)', () => {
    const simples = suggestFromActivities({
      activities: ['sells_production'],
      map: MAP,
      templates: TEMPLATES,
      regime: 'simples',
    });
    expect(simples.operations.find((o) => o.template_uuid === 'venda-futura')).toMatchObject({
      state: 'selectable',
      ready: false,
      checked_by_default: false,
    });
    expect(defaultPackageSelection(simples)).toEqual(['venda-soja']);
    const semRegime = suggestFromActivities({
      activities: ['sells_production'],
      map: MAP,
      templates: TEMPLATES,
      regime: null,
    });
    expect(defaultPackageSelection(semRegime)).toEqual([]);
  });

  it('a Operação que já existe não é criada de novo e a indisponível não pode ser marcada', () => {
    const suggestion = suggestFromActivities({
      activities: ['buys_inputs', 'sells_assets'],
      map: MAP,
      templates: TEMPLATES,
      regime: 'normal',
    });
    expect(suggestion.operations.find((o) => o.template_uuid === 'compra-insumo')).toMatchObject({
      state: 'in_use',
      checked_by_default: false,
    });
    expect(suggestion.operations.find((o) => o.template_uuid === 'importacao')).toMatchObject({
      state: 'unavailable',
      ready: false,
    });
    expect(defaultPackageSelection(suggestion)).toEqual(['venda-maquina']);
  });

  it('atividade não suportada avisa e não traz Operação (ESP-14, aceite 4)', () => {
    expect(unsupportedActivity('sells_with_tax_substitution', MAP)).toBe('substitution');
    expect(unsupportedActivity('sells_production', MAP)).toBeNull();
    const suggestion = suggestFromActivities({
      activities: ['imports_inputs', 'sells_with_tax_substitution'],
      map: MAP,
      templates: TEMPLATES,
      regime: 'normal',
    });
    expect(suggestion.operations).toEqual([]);
    expect(suggestion.unsupported).toEqual([
      { activity: 'sells_with_tax_substitution', reason: 'substitution' },
      { activity: 'imports_inputs', reason: 'import' },
    ]);
  });

  it('o passo 3 pede ao menos uma atividade que o pacote atende', () => {
    expect(activitiesProblem([], MAP)).toBe('none');
    expect(activitiesProblem(['imports_inputs'], MAP)).toBe('only_unsupported');
    expect(activitiesProblem(['imports_inputs', 'sells_production'], MAP)).toBeNull();
    expect(firstActivitiesMessage([], MAP, TEXTS)).toBe(TEXTS.activities.none);
  });

  it('o passo 4 aceita ao menos uma Operação e recusa o que não está oferecido', () => {
    const suggestion = suggestFromActivities({
      activities: ['sells_production'],
      map: MAP,
      templates: TEMPLATES,
      regime: 'normal',
    });
    expect(packageSelectionProblem([], suggestion)).toBe('empty');
    expect(packageSelectionProblem(['venda-soja'], suggestion)).toBeNull();
    expect(packageSelectionProblem(['compra-insumo'], suggestion)).toBe('not_offered');
    expect(firstPackageSelectionMessage([], suggestion, TEXTS)).toBe(TEXTS.selection.empty);
    // Reaplicar com tudo já criado: nada a marcar, e o pacote já está aceito.
    const existing = suggestFromActivities({
      activities: ['buys_inputs'],
      map: MAP,
      templates: TEMPLATES,
      regime: 'normal',
    });
    expect(packageSelectionProblem([], existing)).toBeNull();
  });
});
