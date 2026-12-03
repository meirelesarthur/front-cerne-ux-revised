import { describe, expect, it } from 'vitest';

import {
  addVersion,
  canEditArea,
  type ChangeLogEntry,
  changeProblemMessage,
  compareVersions,
  DEFAULT_CHANGE_LOG_SETTINGS,
  diffFields,
  effectiveFromProblem,
  filterChangeLog,
  hasChangeProblems,
  reasonRequired,
  recordVersions,
  restorePlan,
  reviewProblem,
  scheduledVersions,
  secondCheckApplies,
  toCsv,
  validateChange,
  valueOn,
  versionInForce,
} from './changeLogRules';

const entry = (over: Partial<ChangeLogEntry>): ChangeLogEntry => ({
  uuid: 'e1',
  area: 'operation',
  record_uuid: 'op-1',
  record_label: 'Venda de soja',
  changes: [],
  author: { name: 'Helena Prado' },
  at: '2026-12-01T10:00:00.000Z',
  effective_from: '2026-12-01',
  reason: 'Ajuste pedido pelo contador',
  ...over,
});

describe('diffFields (ESP-04, regra 1)', () => {
  it('traz só o que mudou, com antes e depois', () => {
    const changes = diffFields(
      { name: 'Venda de soja', description: null, is_enabled: true },
      { name: 'Venda de soja em grão', description: '', is_enabled: true }
    );
    expect(changes).toEqual([{ field: 'name', before: 'Venda de soja', after: 'Venda de soja em grão' }]);
  });

  it('vazio, espaço e ausente são o mesmo "sem valor"', () => {
    expect(diffFields({ note: '' }, { note: '   ' })).toEqual([]);
    expect(diffFields({ note: undefined }, { note: null })).toEqual([]);
    expect(diffFields({ note: null }, { note: ' texto ' })).toEqual([{ field: 'note', before: null, after: 'texto' }]);
  });

  it('respeita a ordem dos campos pedida e enxerga campo que só existe no antes', () => {
    const changes = diffFields({ a: 1, b: 2, c: 3 }, { a: 9, b: 8 }, ['b', 'a', 'c']);
    expect(changes.map((c) => c.field)).toEqual(['b', 'a', 'c']);
    expect(changes[2]).toEqual({ field: 'c', before: 3, after: null });
  });
});

describe('motivo e vigência (ESP-04, regras 2 e 3)', () => {
  const today = '2026-12-02';
  const changes = [{ field: 'name', before: 'A', after: 'B' }];

  it('motivo obrigatório só em parâmetro fiscal', () => {
    expect(reasonRequired('operation')).toBe(true);
    expect(reasonRequired('issuer')).toBe(true);
    expect(reasonRequired('product_fiscal')).toBe(true);
    expect(reasonRequired('approval_tier')).toBe(false);
    expect(reasonRequired('cost_center')).toBe(false);
  });

  it('salvar parâmetro fiscal sem motivo é impedido no campo do motivo', () => {
    expect(validateChange({ area: 'operation', changes, reason: '  ', effective_from: today }, today)).toEqual({
      reason: 'required',
    });
    expect(validateChange({ area: 'approval_tier', changes, reason: '', effective_from: today }, today)).toEqual({});
  });

  it('vigência: hoje e futuro valem; passado e formato errado não', () => {
    expect(effectiveFromProblem('2026-12-02', today)).toBeNull();
    expect(effectiveFromProblem('2026-12-03', today)).toBeNull();
    expect(effectiveFromProblem('2026-12-01', today)).toBe('past');
    expect(effectiveFromProblem('02/12/2026', today)).toBe('invalid');
    expect(effectiveFromProblem(null, today)).toBe('invalid');
  });

  it('a primeira recusa vira frase, na ordem: nada mudou, motivo, vigência', () => {
    const texts = { none: 'nada', reason: 'motivo', past: 'passado', invalid: 'inválida' };
    expect(changeProblemMessage({ changes: 'none', reason: 'required' }, texts)).toBe('nada');
    expect(changeProblemMessage({ reason: 'required', effective_from: 'past' }, texts)).toBe('motivo');
    expect(changeProblemMessage({ effective_from: 'past' }, texts)).toBe('passado');
    expect(changeProblemMessage({ effective_from: 'invalid' }, texts)).toBe('inválida');
    expect(changeProblemMessage({}, texts)).toBeNull();
  });

  it('sem mudança, não há o que gravar', () => {
    const problems = validateChange({ area: 'operation', changes: [], reason: 'x', effective_from: today }, today);
    expect(problems).toEqual({ changes: 'none' });
    expect(hasChangeProblems(problems)).toBe(true);
    expect(hasChangeProblems({})).toBe(false);
  });
});

describe('valueOn (ESP-04, aceite 1)', () => {
  it('mensagem alterada com vigência para amanhã: hoje sai o texto antigo; amanhã, o novo', () => {
    const entries = [
      entry({
        effective_from: '2026-12-03',
        at: '2026-12-02T14:00:00.000Z',
        changes: [{ field: 'message', before: 'Texto antigo', after: 'Texto novo' }],
      }),
    ];
    expect(valueOn('Texto antigo', entries, 'message', '2026-12-02')).toBe('Texto antigo');
    expect(valueOn('Texto antigo', entries, 'message', '2026-12-03')).toBe('Texto novo');
  });

  it('aplica em ordem de vigência e, no mesmo dia, de gravação', () => {
    const entries = [
      entry({ uuid: 'b', effective_from: '2026-12-05', at: '2026-12-02T09:00:00.000Z', changes: [{ field: 'x', before: '1', after: '3' }] }),
      entry({ uuid: 'a', effective_from: '2026-12-05', at: '2026-12-02T08:00:00.000Z', changes: [{ field: 'x', before: '0', after: '1' }] }),
      entry({ uuid: 'c', effective_from: '2026-12-04', at: '2026-12-02T10:00:00.000Z', changes: [{ field: 'y', before: null, after: 'z' }] }),
    ];
    expect(valueOn('0', entries, 'x', '2026-12-04')).toBe('0');
    expect(valueOn('0', entries, 'x', '2026-12-05')).toBe('3');
  });
});

describe('filterChangeLog', () => {
  const entries = [
    entry({ uuid: '1', at: '2026-11-20T10:00:00.000Z', author: { name: 'Helena Prado' } }),
    entry({ uuid: '2', at: '2026-12-01T10:00:00.000Z', author: { name: 'Sérgio Bastos' }, area: 'approval_tier', record_uuid: 'al-1' }),
    entry({ uuid: '3', at: '2026-12-02T10:00:00.000Z', author: { name: 'Helena Prado' } }),
  ];

  it('filtra por registro, área, pessoa (sem acento) e período; mais novo primeiro', () => {
    expect(filterChangeLog(entries, { record_uuid: 'op-1' }).map((e) => e.uuid)).toEqual(['3', '1']);
    expect(filterChangeLog(entries, { area: 'approval_tier' }).map((e) => e.uuid)).toEqual(['2']);
    expect(filterChangeLog(entries, { author: 'sergio' }).map((e) => e.uuid)).toEqual(['2']);
    expect(filterChangeLog(entries, { from: '2026-12-01', to: '2026-12-01' }).map((e) => e.uuid)).toEqual(['2']);
    expect(filterChangeLog(entries).map((e) => e.uuid)).toEqual(['3', '2', '1']);
  });
});

// ---- Onda F10 (03/12/2026) -----------------------------------------------------------------------------------

describe('segunda checagem (ESP-04, regra 7; D-08 alternativa a)', () => {
  it('vem desligada e só vale para parâmetro fiscal', () => {
    expect(DEFAULT_CHANGE_LOG_SETTINGS.second_check).toBe(false);
    expect(secondCheckApplies(DEFAULT_CHANGE_LOG_SETTINGS, 'operation')).toBe(false);
    expect(secondCheckApplies({ second_check: true }, 'operation')).toBe(true);
    expect(secondCheckApplies({ second_check: true }, 'approval_tier')).toBe(false);
  });

  it('quem alterou não aprova a própria mudança; sem a permissão de editar, também não', () => {
    const change = { area: 'operation' as const, author: { uuid: 'u-helena', name: 'Helena Prado' } };
    expect(reviewProblem(change, { uuid: 'u-helena', permissions: ['natop_edit'] })).toBe('own');
    expect(reviewProblem(change, { uuid: 'u-renata', permissions: ['natop_view'] })).toBe('permission');
    expect(reviewProblem(change, { uuid: 'u-renata', permissions: ['natop_edit'] })).toBeNull();
    expect(canEditArea(['tenant-parameters_edit'], 'approval_tier')).toBe(true);
  });
});

describe('versões, comparar e restaurar (ESP-04, regra 6 e aceite 5)', () => {
  const first = entry({
    uuid: 'a',
    at: '2026-11-18T10:00:00.000Z',
    changes: [{ field: 'description', before: null, after: 'Texto 1' }],
  });
  const second = entry({
    uuid: 'b',
    at: '2026-11-25T10:00:00.000Z',
    changes: [
      { field: 'description', before: 'Texto 1', after: 'Texto 2' },
      { field: 'requires_purchase_order', before: 'Não', after: 'Sim' },
    ],
  });

  it('monta a versão 0 (antes de tudo) e uma por gravação, na ordem da gravação', () => {
    const versions = recordVersions([second, first]);
    expect(versions.map((v) => v.number)).toEqual([0, 1, 2]);
    expect(versions[0].values).toEqual({ description: null, requires_purchase_order: 'Não' });
    expect(versions[1].values).toEqual({ description: 'Texto 1', requires_purchase_order: 'Não' });
    expect(versions[2].values).toEqual({ description: 'Texto 2', requires_purchase_order: 'Sim' });
  });

  it('compara duas versões campo a campo', () => {
    const [v0, , v2] = recordVersions([first, second]);
    expect(compareVersions(v0, v2)).toEqual([
      { field: 'description', before: null, after: 'Texto 2' },
      { field: 'requires_purchase_order', before: 'Não', after: 'Sim' },
    ]);
  });

  it('restaurar a versão anterior grava do atual para o antigo; a versão atual não tem o que restaurar', () => {
    const versions = recordVersions([first, second]);
    expect(restorePlan(versions, 1)?.changes).toEqual([
      { field: 'description', before: 'Texto 2', after: 'Texto 1' },
      { field: 'requires_purchase_order', before: 'Sim', after: 'Não' },
    ]);
    expect(restorePlan(versions, 2)?.changes).toEqual([]);
    expect(restorePlan(versions, 9)).toBeNull();
  });
});

describe('exportar (T-21)', () => {
  it('separa por ponto e vírgula e põe aspas quando o texto pede', () => {
    expect(toCsv([['Campo', 'Motivo'], ['Descrição', 'Pedido do "contador"; urgente'], ['Nome', null]])).toBe(
      'Campo;Motivo\r\nDescrição;"Pedido do ""contador""; urgente"\r\nNome;'
    );
  });
});

describe('vigência de uma configuração inteira (C-15; ESP-24, regra 8)', () => {
  const v = (effective_from: string, at: string, value: string) => ({ effective_from, at, value });

  it('a data escolhe a versão; o que valia antes continua até a nova data', () => {
    const versions = [v('2026-01-01', '2026-01-01T00:00:00.000Z', 'A'), v('2026-12-15', '2026-12-03T10:00:00.000Z', 'B')];
    expect(versionInForce(versions, '2026-12-03')?.value).toBe('A');
    expect(versionInForce(versions, '2026-12-15')?.value).toBe('B');
    expect(versionInForce(versions, '2025-12-31')).toBeNull();
    expect(scheduledVersions(versions, '2026-12-03').map((x) => x.value)).toEqual(['B']);
  });

  it('a versão nova substitui as agendadas para a mesma data ou depois, sem mexer no passado', () => {
    const versions = [v('2026-01-01', '2026-01-01T00:00:00.000Z', 'A'), v('2026-12-15', '2026-12-03T10:00:00.000Z', 'B')];
    const next = addVersion(versions, v('2026-12-10', '2026-12-03T11:00:00.000Z', 'C'));
    expect(next.map((x) => x.value)).toEqual(['A', 'C']);
    expect(versionInForce(next, '2026-12-09')?.value).toBe('A');
  });
});
