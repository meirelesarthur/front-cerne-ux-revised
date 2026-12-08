import { describe, expect, it } from 'vitest';

import permissionsCatalog from '@/config/v2/permissionsCatalog.json';
import { permissionsForProfile } from '@/services/v2/Auth/dev-demo-profiles';

import {
  compareProfiles,
  grantMissing,
  isAdminProfile,
  leavesNoAdmin,
  PROFILE_TASKS,
  PROFILE_TEMPLATE_KEYS,
  profileSummary,
  READ_ACTIONS,
  setTask,
  splitPermission,
  taskByKey,
  taskPermissions,
  taskState,
  tasksOfPermissions,
  templatePermissions,
} from './profileTasks';

const catalog = permissionsCatalog as string[];
const keys = (tasks: { key: string }[]) => tasks.map((t) => t.key);

describe('tarefas (ESP-05, regra 2)', () => {
  it('toda tarefa tem permissões do catálogo, e o nível "ver" só tem leitura (regra 4)', () => {
    for (const t of PROFILE_TASKS) {
      const own = taskPermissions(t, catalog);
      expect(own.length, t.key).toBeGreaterThan(0);
      if (t.level === 'view')
        expect(
          own.every((p) => READ_ACTIONS.includes(splitPermission(p).action)),
          t.key
        ).toBe(true);
    }
  });

  it('marcar operar marca o "ver" da área; desmarcar o "ver" desmarca a área', () => {
    const on = setTask([], 'fiscal.issue', true, catalog);
    const set = new Set(on);
    expect(taskState(taskByKey('fiscal.issue')!, set, catalog)).toBe('on');
    expect(taskState(taskByKey('fiscal.view')!, set, catalog)).toBe('on');
    expect(on).toContain('nfe_create');
    const off = setTask(on, 'fiscal.view', false, catalog);
    expect(off).toEqual([]);
  });

  it('desmarcar uma tarefa não mexe nas outras marcadas', () => {
    const both = setTask(setTask([], 'fiscal.view', true, catalog), 'admin.view', true, catalog);
    const left = setTask(both, 'fiscal.view', false, catalog);
    expect(left).not.toContain('nfe_view');
    expect(taskState(taskByKey('admin.view')!, new Set(left), catalog)).toBe('on');
  });

  it('nenhum modelo nasce com tarefa "em parte" (a mesma permissão não fica em duas tarefas de ver)', () => {
    for (const key of PROFILE_TEMPLATE_KEYS) {
      expect(
        profileSummary(templatePermissions(key, catalog), catalog).partial.map((t) => t.key),
        key
      ).toEqual([]);
    }
  });

  it('ajuste fino no modo avançado deixa a tarefa "em parte"', () => {
    const partial = setTask([], 'fiscal.issue', true, catalog).filter((p) => p !== 'nfe_delete');
    expect(taskState(taskByKey('fiscal.issue')!, new Set(partial), catalog)).toBe('partial');
  });
});

describe('modelos (T-19; ESP-05, regra 1) e o resumo (regra 3)', () => {
  it('são os 9 modelos', () => {
    expect(PROFILE_TEMPLATE_KEYS).toHaveLength(9);
    for (const key of PROFILE_TEMPLATE_KEYS)
      expect(templatePermissions(key, catalog).length, key).toBeGreaterThan(0);
  });

  it('Faturista emite nota e não altera Operação; o login de demonstração tem o mesmo (aceite 1)', () => {
    const faturista = templatePermissions('faturista', catalog);
    expect(faturista).toContain('nfe_create');
    // Presunção 14 (04/12/2026): cancelar e carta de correção pedem `nfe_edit`; a inutilização segue com `issue_edit`.
    expect(faturista).toContain('nfe_edit');
    expect(faturista).not.toContain('issue_edit');
    expect(faturista).not.toContain('natop_edit');
    const login = new Set(permissionsForProfile('faturista', catalog));
    expect(faturista.every((p) => login.has(p))).toBe(true);
    const summary = profileSummary(faturista, catalog);
    expect(keys(summary.can)).toContain('fiscal.issue');
    expect(keys(summary.cannot)).toContain('fiscal.configure');
  });

  it('"Alterar tributação na nota" é tarefa própria: dos modelos, só Responsável fiscal e Administrador (07/12/2026)', () => {
    expect(taskPermissions(taskByKey('fiscal.tax_adjust')!, catalog)).toEqual(['nfe_tax_edit']);
    const withTask = PROFILE_TEMPLATE_KEYS.filter((key) =>
      templatePermissions(key, catalog).includes('nfe_tax_edit')
    );
    expect(withTask).toEqual(['administrador', 'responsavel_fiscal']);
    // Quem emite (Faturista) segue sem ela; e ela não depende de alterar Operações (`natop_edit`).
    const summary = profileSummary(templatePermissions('faturista', catalog), catalog);
    expect(keys(summary.cannot)).toContain('fiscal.tax_adjust');
    const only = setTask([], 'fiscal.tax_adjust', true, catalog);
    expect(only).toContain('nfe_tax_edit');
    expect(only).not.toContain('natop_edit');
  });

  it('Contador só consulta: nenhuma permissão de gravação (aceite 3; regra 5)', () => {
    const contador = templatePermissions('contador', catalog);
    expect(contador.every((p) => READ_ACTIONS.includes(splitPermission(p).action))).toBe(true);
    expect(contador).toContain('natop_view');
    expect(contador).toContain('recent-activities_view');
    const login = new Set(permissionsForProfile('contador', catalog));
    expect(contador.every((p) => login.has(p))).toBe(true);
    expect(profileSummary(contador, catalog).can.every((t) => t.level === 'view')).toBe(true);
  });

  it('o resumo lista as áreas que o perfil não vê', () => {
    expect(profileSummary(templatePermissions('apontador', catalog), catalog).hiddenAreas).toEqual([
      'fiscal',
      'purchases',
      'finance',
      'admin',
    ]);
  });

  it('comparar perfis mostra tarefa a tarefa', () => {
    const rows = compareProfiles(
      templatePermissions('faturista', catalog),
      templatePermissions('responsavel_fiscal', catalog),
      catalog
    );
    const configure = rows.find((r) => r.task.key === 'fiscal.configure');
    expect(configure).toMatchObject({ a: 'off', b: 'on' });
  });
});

describe('conceder e último administrador (regra 6; aceite 4)', () => {
  it('não concede o que quem concede não tem', () => {
    const gerente = templatePermissions('gerente', catalog);
    const fiscal = templatePermissions('responsavel_fiscal', catalog);
    const missing = grantMissing(fiscal, gerente);
    expect(missing).toContain('natop_edit');
    expect(keys(tasksOfPermissions(missing, catalog))).toContain('fiscal.configure');
    expect(grantMissing(templatePermissions('faturista', catalog), catalog)).toEqual([]);
  });

  it('o perfil de administrador é o que gerencia usuários e perfis', () => {
    expect(isAdminProfile(templatePermissions('administrador', catalog), catalog)).toBe(true);
    expect(isAdminProfile(templatePermissions('faturista', catalog), catalog)).toBe(false);
  });

  it('o último administrador ativo não sai nem é rebaixado', () => {
    const admins = new Set(['p-admin']);
    const users = [
      { uuid: 'u1', active: true, profile_uuid: 'p-admin' },
      { uuid: 'u2', active: true, profile_uuid: 'p-fiscal' },
      { uuid: 'u3', active: false, profile_uuid: 'p-admin' },
    ];
    expect(leavesNoAdmin(users, admins, 'u1', 'p-fiscal')).toBe(true);
    expect(leavesNoAdmin(users, admins, 'u1', null)).toBe(true);
    expect(leavesNoAdmin(users, admins, 'u1', 'p-admin')).toBe(false);
    expect(leavesNoAdmin(users, admins, 'u2', 'p-admin')).toBe(false);
    expect(
      leavesNoAdmin(
        [...users, { uuid: 'u4', active: true, profile_uuid: 'p-admin' }],
        admins,
        'u1',
        'p-fiscal'
      )
    ).toBe(false);
  });
});
