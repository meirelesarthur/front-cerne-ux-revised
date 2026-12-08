// Perfis de acesso por função no simulador (onda F10 da fila fiscal, 03/12/2026; não portar): ESP-05 e T-19, com as
// mesmas frases da tela (`utils/profileTasks.ts`). Dados e pessoas fictícios.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import permissionsCatalog from '@/config/v2/permissionsCatalog.json';
import { languageGovernance as GOV } from '@/constants/languages/languagePtBr/languageGovernance';
import { permissionsForProfile } from '@/services/v2/Auth/dev-demo-profiles';
import type { ChangeLogEntry } from '@/utils/changeLogRules';
import {
  grantMissing,
  type ProfileTask,
  setTask,
  taskByKey,
  taskPermissions,
  templatePermissions,
} from '@/utils/profileTasks';

import type { MockRequest, MockResult } from '../index';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

const CATALOG = permissionsCatalog as string[];

type RolesModule = typeof import('./rolesDemo');
type ChangeLogModule = typeof import('./changeLogDemo');
let roles: RolesModule;
let changeLog: ChangeLogModule;

/** O login de demonstração por perfil (sem perfil = o usuário de dev, com todas as permissões). */
function loginAs(profile: string | null) {
  vi.stubGlobal('localStorage', {
    getItem: (name: string) => (name === 'dev-auth-demo-profile' ? profile : null),
    setItem: () => undefined,
    removeItem: () => undefined,
  });
}

beforeEach(async () => {
  vi.resetModules();
  loginAs(null);
  changeLog = await import('./changeLogDemo');
  roles = await import('./rolesDemo');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function call(method: MockRequest['method'], path: string, body: unknown = null): MockResult {
  const route = roles.rolesDemoRoutes.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  return route.handler({
    method,
    path,
    params: {},
    body,
    match: path.match(route.pattern) as RegExpMatchArray,
    header: () => undefined,
  });
}

const BASE = '/prototype/profiles';
const profileOf = (uuid: string) => roles.demoAccessProfiles().find((p) => p.uuid === uuid);
const changeUser = (userUuid: string, profileUuid: string) =>
  call('put', `${BASE}/users/${userUuid}`, { profile_uuid: profileUuid });

describe('modelos e perfis da empresa (T-19; regra 1)', () => {
  it('os 9 modelos Padrão Cerne e os perfis da empresa, com o número de pessoas', () => {
    const list = call('get', BASE).body as {
      uuid: string;
      standard: boolean;
      users_count: number;
    }[];
    expect(list.filter((p) => p.standard)).toHaveLength(9);
    expect(list.find((p) => p.uuid === 'profile-faturista-bv')).toMatchObject({
      standard: false,
      users_count: 1,
    });
    expect(list.find((p) => p.uuid === roles.standardProfileUuid('gerente'))?.users_count).toBe(2);
  });

  it('"Alterar tributação na nota" (`nfe_tax_edit`) está no catálogo e, dos modelos, só no Responsável fiscal e no Administrador (07/12/2026)', () => {
    const catalog = (call('get', `${BASE}/catalog`).body as { catalog: string[] }).catalog;
    expect(catalog).toContain('nfe_tax_edit');
    const has = (uuid: string) => !!profileOf(uuid)?.permissions.includes('nfe_tax_edit');
    expect(has(roles.standardProfileUuid('responsavel_fiscal'))).toBe(true);
    expect(has(roles.standardProfileUuid('administrador'))).toBe(true);
    expect(has(roles.standardProfileUuid('faturista'))).toBe(false);
    expect(has(roles.standardProfileUuid('contador'))).toBe(false);
    // Os perfis da empresa copiados do Faturista e do Comprador também não têm.
    expect(has('profile-faturista-bv')).toBe(false);
    expect(has('profile-comprador-senior')).toBe(false);
  });

  it('o modelo Padrão Cerne não é alterado: a recusa pede uma cópia', () => {
    const uuid = roles.standardProfileUuid('faturista');
    const refused = call('put', `${BASE}/${uuid}`, {
      name: 'Faturista',
      permissions: templatePermissions('faturista', CATALOG),
    });
    expect(refused).toMatchObject({ status: 422, message: GOV.profiles.errors.standard });
  });

  it('o histórico já vem com várias pessoas e datas', () => {
    const authors = changeLog
      .demoChangesOf('profile', 'profile-faturista-bv')
      .map((e: ChangeLogEntry) => e.author.name);
    // Mais nova primeiro.
    expect(authors).toEqual(['Helena Prado', 'Ana Paula Ribeiro']);
  });
});

describe('criar e alterar (regras 2, 3 e 6)', () => {
  it('cria a partir do modelo e entra no histórico; nome repetido e nenhuma tarefa são recusados', () => {
    const created = call('post', BASE, {
      name: 'Faturista da Santa Rita',
      template: 'faturista',
      permissions: templatePermissions('faturista', CATALOG),
    });
    expect(created).toMatchObject({
      status: 201,
      body: { name: 'Faturista da Santa Rita', template: 'faturista', standard: false },
    });
    const uuid = (created.body as { uuid: string }).uuid;
    expect(changeLog.demoChangesOf('profile', uuid)).toHaveLength(1);

    expect(
      call('post', BASE, {
        name: 'faturista da santa rita',
        template: null,
        permissions: ['nfe_view'],
      })
    ).toMatchObject({
      status: 422,
      message: GOV.profiles.errors.nameTaken,
    });
    expect(
      call('post', BASE, { name: 'Sem tarefas', template: null, permissions: [] })
    ).toMatchObject({
      status: 422,
      message: GOV.profiles.errors.none,
    });
  });

  it('não concede o que quem concede não tem (a mesma frase da tela, com as tarefas)', () => {
    loginAs('gerente');
    const wanted = templatePermissions('responsavel_fiscal', CATALOG);
    const missing = grantMissing(wanted, permissionsForProfile('gerente', CATALOG));
    expect(missing.length).toBeGreaterThan(0);
    const refused = call('post', BASE, {
      name: 'Fiscal da Boa Vista',
      template: 'responsavel_fiscal',
      permissions: wanted,
    });
    expect(refused).toMatchObject({ status: 422, message: roles.grantRefusal(missing) });
    expect(refused.message).toContain(GOV.profiles.tasks['fiscal.issue']);
  });

  it('quem não cuida de pessoas e perfis não cria nem altera', () => {
    loginAs('contador');
    expect(
      call('post', BASE, { name: 'Novo', template: null, permissions: ['nfe_view'] })
    ).toMatchObject({
      status: 403,
      message: GOV.profiles.errors.permission,
    });
  });

  it('alterar uma tarefa grava o estado da tarefa no histórico; só o modo avançado grava o total de permissões', () => {
    const uuid = 'profile-comprador-senior';
    const before = profileOf(uuid)?.permissions ?? [];
    const next = setTask(before, 'purchases.approve', false, CATALOG);
    expect(
      call('put', `${BASE}/${uuid}`, { name: 'Comprador sênior', permissions: next, reason: null })
        .asError
    ).toBeFalsy();
    const [last] = changeLog.demoChangesOf('profile', uuid);
    expect(last.changes).toEqual([
      {
        field: 'task.purchases.approve',
        before: GOV.profiles.historyValues.on,
        after: GOV.profiles.historyValues.off,
      },
    ]);

    // Uma permissão técnica a menos numa tarefa marcada (modo avançado): a tarefa fica "em parte".
    const [first] = taskPermissions(taskByKey('purchases.buy') as ProfileTask, CATALOG);
    const trimmed = next.filter((p) => p !== first);
    expect(trimmed).toHaveLength(next.length - 1);
    expect(
      call('put', `${BASE}/${uuid}`, {
        name: 'Comprador sênior',
        permissions: trimmed,
        reason: null,
      }).asError
    ).toBeFalsy();
    const [partial] = changeLog.demoChangesOf('profile', uuid);
    expect(partial.changes).toEqual([
      {
        field: 'task.purchases.buy',
        before: GOV.profiles.historyValues.on,
        after: GOV.profiles.historyValues.partial,
      },
    ]);
  });
});

describe('último administrador ativo (regra 6, aceite 4)', () => {
  it('trocar o perfil de quem é o último administrador ativo é recusado (o inativo não conta)', () => {
    const comprador = roles.standardProfileUuid('comprador');
    expect(changeUser('demo-user-ana', comprador).asError).toBeFalsy();
    expect(changeUser('demo-user-joao', comprador).asError).toBeFalsy();
    const dev = '00000000-0000-4000-8000-0000000000aa';
    expect(changeUser(dev, roles.standardProfileUuid('contador'))).toMatchObject({
      status: 422,
      message: GOV.profiles.errors.lastAdmin,
    });
    // Para outro perfil de administrador pode.
    expect(changeUser(dev, roles.standardProfileUuid('gerente')).asError).toBeFalsy();
  });

  it('tirar "cuidar de pessoas e perfis" do único perfil de administrador em uso é recusado', () => {
    const copy = call('post', BASE, {
      name: 'Administração da empresa',
      template: 'administrador',
      permissions: templatePermissions('administrador', CATALOG),
    }).body as { uuid: string; permissions: string[] };
    const dev = '00000000-0000-4000-8000-0000000000aa';
    const comprador = roles.standardProfileUuid('comprador');
    changeUser(dev, copy.uuid);
    changeUser('demo-user-ana', comprador);
    changeUser('demo-user-joao', comprador);
    const withoutAdmin = setTask(copy.permissions, 'admin.users', false, CATALOG);
    expect(
      call('put', `${BASE}/${copy.uuid}`, {
        name: 'Administração da empresa',
        permissions: withoutAdmin,
      })
    ).toMatchObject({
      status: 422,
      message: GOV.profiles.errors.lastAdmin,
    });
  });
});
