// -----------------------------------------------------------------------------
// DEV MOCKS — PERFIS DE ACESSO POR FUNÇÃO de demonstração (ESP-05, T-19). Onda F10 da fila fiscal (03/12/2026; não
// portar). Só com `FISCAL_PROTOTYPE`.
//
// Em memória (recarregar a página volta ao início):
//   - os 9 modelos "Padrão Cerne" (regra 1): o cliente não altera, cria uma cópia; e os perfis da empresa
//     ("Faturista da Boa Vista" e "Comprador sênior"), com histórico de várias pessoas e datas;
//   - pessoas fictícias (e-mails `.test`), cada uma com um perfil; só o "Rodrigo Albuquerque" é administrador ativo
//     (há um administrador inativo, que não conta);
//   - criar a partir de um modelo ou de outro perfil, alterar (nome e tarefas) e trocar o perfil de uma pessoa;
//   - recusa o mesmo que a tela, com a mesma frase (critério geral 11; `utils/profileTasks.ts`): nome vazio ou
//     repetido, nenhuma tarefa, modelo Padrão Cerne, conceder o que quem concede não tem (regra 6), deixar a empresa
//     sem administrador ativo (regra 6, aceite 4) e quem não cuida de pessoas e perfis;
//   - cada gravação entra no histórico geral (área "Perfil de acesso"; campos `name`, `task.<tarefa>` e, quando só
//     o modo avançado mudou, `permissions`) e pode ser restaurada pelo histórico (versão nova, ESP-04 regra 6).
//
// Premissas (docs/ux/funcionalidades/perfis-de-acesso.md): PF10-6 (o mapa tarefa → permissões é de demonstração;
// o de verdade é da UT-05); PF10-7 (trocar o perfil de alguém aqui não muda o login de demonstração dessa pessoa,
// que segue `services/v2/Auth/dev-demo-profiles.ts`; e a troca de perfil de pessoa não entra no histórico geral);
// PF10-8 (perfil não tem vigência futura: vale agora).
//
// Caminhos:
//   GET  /prototype/profiles                         perfis (com o número de pessoas)
//   GET  /prototype/profiles/catalog                 { catalog } — as permissões técnicas
//   GET  /prototype/profiles/{uuid}                  perfil com as pessoas
//   POST /prototype/profiles                         { name, template, permissions }
//   PUT  /prototype/profiles/{uuid}                  { name, permissions, reason }
//   PUT  /prototype/profiles/users/{userUuid}        { profile_uuid }
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';
import permissionsCatalog from '@/config/v2/permissionsCatalog.json';
import { languageGovernance } from '@/constants/languages/languagePtBr/languageGovernance';
import type {
  ChangeAuthor,
  ChangeLogEntry,
  ChangeValue,
  RestorePlan,
} from '@/utils/changeLogRules';
import { todayYmd } from '@/utils/fiscalCodeRules';
import {
  grantMissing,
  isAdminProfile,
  leavesNoAdmin,
  PROFILE_TASKS,
  PROFILE_TEMPLATE_KEYS,
  type ProfileTemplateKey,
  setTask,
  type TaskState,
  taskState,
  tasksOfPermissions,
  templatePermissions,
} from '@/utils/profileTasks';

import {
  demoChangeAuthor,
  demoSnapshotOfVersion,
  recordDemoChange,
  registerDemoRestorer,
  rememberDemoSnapshot,
  seedDemoChanges,
} from './changeLogDemo';
import { currentDemoActor, DEMO_DEV_USER_UUID, demoProfileUuid } from './demoTenant';
import { DEMO_PEOPLE } from './purchaseParametersDemo';

const CATALOG = permissionsCatalog as string[];
const GOV = languageGovernance.profiles;

/** Permissões de cada ação (a mesma conferência da tela). */
export const PROFILE_PERMISSION = {
  create: 'roles_tenant_create',
  edit: 'roles_tenant_edit',
  assign: 'users_edit',
} as const;

export interface DemoAccessProfile {
  uuid: string;
  name: string;
  /** Modelo de origem (`null` = sem modelo). */
  template: ProfileTemplateKey | null;
  /** Modelo "Padrão Cerne": o cliente não altera (regra 1). */
  standard: boolean;
  permissions: string[];
}

export interface DemoAccessUser {
  uuid: string;
  name: string;
  email: string;
  active: boolean;
  profile_uuid: string;
}

interface ProfileSnapshot {
  name: string;
  permissions: string[];
}

export const standardProfileUuid = (key: ProfileTemplateKey) => `profile-std-${key}`;

const FATURISTA_BV = 'profile-faturista-bv';
const COMPRADOR_SENIOR = 'profile-comprador-senior';

const faturistaFull = () => templatePermissions('faturista', CATALOG);
const faturistaBv = () => setTask(faturistaFull(), 'fiscal.receive', false, CATALOG);
const compradorSenior = () =>
  setTask(templatePermissions('comprador', CATALOG), 'purchases.approve', true, CATALOG);

function initialProfiles(): DemoAccessProfile[] {
  return [
    ...PROFILE_TEMPLATE_KEYS.map((key) => ({
      uuid: standardProfileUuid(key),
      name: GOV.templates[key].name,
      template: key,
      standard: true,
      permissions: templatePermissions(key, CATALOG),
    })),
    {
      uuid: FATURISTA_BV,
      name: 'Faturista da Boa Vista',
      template: 'faturista',
      standard: false,
      permissions: faturistaBv(),
    },
    {
      uuid: COMPRADOR_SENIOR,
      name: 'Comprador sênior',
      template: 'comprador',
      standard: false,
      permissions: compradorSenior(),
    },
  ];
}

const { ANA, JOAO, CARLOS, MARINA, BEATRIZ, RAFAEL, PAULO } = DEMO_PEOPLE;

function initialUsers(): DemoAccessUser[] {
  const std = standardProfileUuid;
  return [
    {
      uuid: DEMO_DEV_USER_UUID,
      name: 'Rodrigo Albuquerque',
      email: 'ux.dev@cerne-demo.test',
      active: true,
      profile_uuid: std('administrador'),
    },
    {
      uuid: 'demo-user-otavio',
      name: 'Otávio Reis',
      email: 'otavio.reis@cerne-demo.test',
      active: false,
      profile_uuid: std('administrador'),
    },
    {
      uuid: demoProfileUuid('responsavel_fiscal'),
      name: 'Helena Prado',
      email: 'responsavel.fiscal@cerne-demo.test',
      active: true,
      profile_uuid: std('responsavel_fiscal'),
    },
    {
      uuid: demoProfileUuid('faturista'),
      name: 'Caio Nunes',
      email: 'faturista@cerne-demo.test',
      active: true,
      profile_uuid: std('faturista'),
    },
    {
      uuid: demoProfileUuid('contador'),
      name: 'Sérgio Bastos',
      email: 'contador@cerne-demo.test',
      active: true,
      profile_uuid: std('contador'),
    },
    {
      uuid: ANA.uuid,
      name: ANA.name,
      email: 'ana.ribeiro@cerne-demo.test',
      active: true,
      profile_uuid: std('gerente'),
    },
    {
      uuid: JOAO.uuid,
      name: JOAO.name,
      email: 'joao.lima@cerne-demo.test',
      active: true,
      profile_uuid: std('gerente'),
    },
    {
      uuid: CARLOS.uuid,
      name: CARLOS.name,
      email: 'carlos.menezes@cerne-demo.test',
      active: true,
      profile_uuid: COMPRADOR_SENIOR,
    },
    {
      uuid: MARINA.uuid,
      name: MARINA.name,
      email: 'marina.duarte@cerne-demo.test',
      active: true,
      profile_uuid: std('financeiro'),
    },
    {
      uuid: BEATRIZ.uuid,
      name: BEATRIZ.name,
      email: 'beatriz.lemos@cerne-demo.test',
      active: true,
      profile_uuid: std('almoxarife'),
    },
    {
      uuid: PAULO.uuid,
      name: PAULO.name,
      email: 'paulo.souza@cerne-demo.test',
      active: true,
      profile_uuid: std('apontador'),
    },
    {
      uuid: RAFAEL.uuid,
      name: RAFAEL.name,
      email: 'rafael.nogueira@cerne-demo.test',
      active: true,
      profile_uuid: FATURISTA_BV,
    },
  ];
}

let profiles = initialProfiles();
let users = initialUsers();
let counter = 0;

const findProfile = (uuid: string) => profiles.find((p) => p.uuid === uuid);

// ---- valores do histórico ---------------------------------------------------------------------------------------

const STATE_TEXT: Record<TaskState, string> = GOV.historyValues;
const TEXT_STATE = new Map<string, TaskState>(
  Object.entries(STATE_TEXT).map(([state, text]) => [text, state as TaskState])
);
const taskField = (key: string) => `task.${key}`;
const TASK_FIELDS = PROFILE_TASKS.map((t) => taskField(t.key));

/** Os campos do histórico de um perfil: o nome e o estado de cada tarefa (e o total de permissões, se pedido). */
function historyValues(snapshot: ProfileSnapshot, withCount: boolean): Record<string, ChangeValue> {
  const set = new Set(snapshot.permissions);
  const values: Record<string, ChangeValue> = { name: snapshot.name };
  for (const t of PROFILE_TASKS) values[taskField(t.key)] = STATE_TEXT[taskState(t, set, CATALOG)];
  if (withCount) values.permissions = snapshot.permissions.length;
  return values;
}

const sameSet = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((p) => b.includes(p));

// ---- semente do histórico (várias pessoas e datas) --------------------------------------------------------------

const snapshotOf = (profile: DemoAccessProfile): ProfileSnapshot => ({
  name: profile.name,
  permissions: [...profile.permissions],
});

function seedHistory(): void {
  const seeds: {
    before: ProfileSnapshot;
    after: ProfileSnapshot;
    entry: Omit<ChangeLogEntry, 'uuid' | 'changes'>;
  }[] = [
    {
      before: { name: 'Faturista Boa Vista', permissions: faturistaFull() },
      after: { name: 'Faturista Boa Vista', permissions: faturistaBv() },
      entry: {
        area: 'profile',
        record_uuid: FATURISTA_BV,
        record_label: 'Faturista Boa Vista',
        author: { uuid: ANA.uuid, name: ANA.name },
        at: '2026-10-14T12:30:00.000Z',
        effective_from: '2026-10-14',
        reason: 'O escritório de contabilidade passa a lançar as notas recebidas da Boa Vista.',
      },
    },
    {
      before: { name: 'Faturista Boa Vista', permissions: faturistaBv() },
      after: { name: 'Faturista da Boa Vista', permissions: faturistaBv() },
      entry: {
        area: 'profile',
        record_uuid: FATURISTA_BV,
        record_label: 'Faturista da Boa Vista',
        author: { uuid: demoProfileUuid('responsavel_fiscal'), name: 'Helena Prado' },
        at: '2026-11-20T18:45:00.000Z',
        effective_from: '2026-11-20',
        reason: null,
      },
    },
    {
      before: { name: 'Comprador sênior', permissions: templatePermissions('comprador', CATALOG) },
      after: { name: 'Comprador sênior', permissions: compradorSenior() },
      entry: {
        area: 'profile',
        record_uuid: COMPRADOR_SENIOR,
        record_label: 'Comprador sênior',
        author: { uuid: JOAO.uuid, name: JOAO.name },
        at: '2026-11-05T13:00:00.000Z',
        effective_from: '2026-11-05',
        reason: 'Carlos passa a aprovar as compras de insumos da Boa Vista.',
      },
    },
  ];
  const seeded = seedDemoChanges(
    seeds.map(({ before, after, entry }) => {
      const b = historyValues(before, false);
      const a = historyValues(after, false);
      const changes = Object.keys(a).flatMap((field) =>
        b[field] === a[field] ? [] : [{ field, before: b[field], after: a[field] }]
      );
      return { ...entry, changes };
    })
  );
  seeded.forEach((entry, index) =>
    rememberDemoSnapshot(entry.uuid, seeds[index].before, seeds[index].after)
  );
}

// ---- conferências (as mesmas da tela) ---------------------------------------------------------------------------

const fold = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

function nameProblem(name: string, ownUuid: string | null): string | null {
  if (!name.trim()) return GOV.errors.name;
  if (profiles.some((p) => p.uuid !== ownUuid && fold(p.name) === fold(name)))
    return GOV.errors.nameTaken;
  return null;
}

/** A frase da recusa de conceder o que não tem (regra 6), com as tarefas. */
export function grantRefusal(missing: readonly string[]): string {
  const tasks = tasksOfPermissions(missing, CATALOG).map(
    (t) => GOV.tasks[t.key as keyof typeof GOV.tasks]
  );
  return GOV.errors.grant.replace('{tasks}', tasks.join('; '));
}

/** Os perfis de administrador (gerenciam pessoas e perfis), com um perfil trocado pelo seu novo conteúdo. */
function adminProfileUuids(override?: {
  uuid: string;
  permissions: readonly string[];
}): Set<string> {
  return new Set(
    profiles
      .filter((p) =>
        isAdminProfile(
          override && override.uuid === p.uuid ? override.permissions : p.permissions,
          CATALOG
        )
      )
      .map((p) => p.uuid)
  );
}

const hasActiveAdmin = (admins: ReadonlySet<string>) =>
  users.some((u) => u.active && admins.has(u.profile_uuid));

const refuse = (status: number, message: string) => ({
  status,
  body: null,
  asError: true,
  message,
});

const parseBody = (body: unknown): Record<string, any> => {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, any>;
    } catch {
      return {};
    }
  }
  return (body as Record<string, any>) ?? {};
};

const cleanPermissions = (value: unknown): string[] => {
  const requested = new Set(Array.isArray(value) ? value.map(String) : []);
  return CATALOG.filter((p) => requested.has(p));
};

// ---- gravar -----------------------------------------------------------------------------------------------------

interface SaveMeta {
  reason: string | null;
  author: ChangeAuthor;
  restored_version?: number | null;
}

/**
 * Grava o novo conteúdo de um perfil da empresa (alterar e restaurar): confere, registra no histórico e aplica. Vale
 * agora (premissa PF10-8).
 */
function saveProfile(
  profile: DemoAccessProfile,
  next: ProfileSnapshot,
  meta: SaveMeta
): { entry: ChangeLogEntry } | { error: string } {
  if (profile.standard) return { error: GOV.errors.standard };
  const name = next.name.trim();
  const problem = nameProblem(name, profile.uuid);
  if (problem) return { error: problem };
  if (next.permissions.length === 0) return { error: GOV.errors.none };
  const added = next.permissions.filter((p) => !profile.permissions.includes(p));
  const missing = grantMissing(added, currentDemoActor().permissions);
  if (missing.length > 0) return { error: grantRefusal(missing) };
  if (!hasActiveAdmin(adminProfileUuids({ uuid: profile.uuid, permissions: next.permissions }))) {
    return { error: GOV.errors.lastAdmin };
  }
  const before = snapshotOf(profile);
  const after: ProfileSnapshot = { name, permissions: next.permissions };
  const beforeValues = historyValues(before, false);
  const afterValues = historyValues(after, false);
  // Só o modo avançado mudou (nenhuma tarefa mudou de estado): registra o total de permissões técnicas.
  const onlyAdvanced =
    TASK_FIELDS.every((field) => beforeValues[field] === afterValues[field]) &&
    !sameSet(before.permissions, after.permissions);
  const result = recordDemoChange({
    area: 'profile',
    record_uuid: profile.uuid,
    record_label: name,
    before: onlyAdvanced ? historyValues(before, true) : beforeValues,
    after: onlyAdvanced ? historyValues(after, true) : afterValues,
    reason: meta.reason,
    effective_from: todayYmd(),
    author: meta.author,
    restored_version: meta.restored_version ?? null,
  });
  if ('error' in result) return result;
  rememberDemoSnapshot(result.entry.uuid, before, after);
  profiles = profiles.map((p) =>
    p.uuid === profile.uuid ? { ...p, name, permissions: [...after.permissions] } : p
  );
  return result;
}

/** Restaurar sem retrato guardado: o nome e as tarefas marcadas ou desmarcadas da versão (em parte não volta). */
function snapshotFromPlan(profile: DemoAccessProfile, plan: RestorePlan): ProfileSnapshot | null {
  let permissions = [...profile.permissions];
  let name = profile.name;
  for (const change of plan.changes) {
    if (change.field === 'name') {
      // Antes da criação o perfil não tinha nome: essa versão não volta.
      if (change.after === null) return null;
      name = String(change.after);
      continue;
    }
    if (!change.field.startsWith('task.')) return null;
    const state = TEXT_STATE.get(String(change.after ?? ''));
    if (state === 'on' || state === 'off')
      permissions = setTask(permissions, change.field.slice(5), state === 'on', CATALOG);
    else return null;
  }
  return { name, permissions };
}

if (FISCAL_PROTOTYPE) {
  seedHistory();
  registerDemoRestorer('profile', ({ record_uuid, versions, plan, reason, author }) => {
    const profile = findProfile(record_uuid);
    if (!profile) return { error: GOV.errors.missing };
    const snapshot =
      demoSnapshotOfVersion<ProfileSnapshot>(versions, plan.version) ??
      snapshotFromPlan(profile, plan);
    if (!snapshot) return { error: languageGovernance.history.errors.restoreSnapshot };
    return saveProfile(profile, snapshot, { reason, author, restored_version: plan.version });
  });
}

// ---- leitura ----------------------------------------------------------------------------------------------------

export interface DemoAccessProfileView extends DemoAccessProfile {
  users_count: number;
}

const viewOf = (profile: DemoAccessProfile): DemoAccessProfileView => ({
  ...profile,
  permissions: [...profile.permissions],
  users_count: users.filter((u) => u.profile_uuid === profile.uuid).length,
});

export const demoAccessProfiles = (): DemoAccessProfileView[] => profiles.map(viewOf);
export const demoAccessUsers = (): DemoAccessUser[] => users.map((u) => ({ ...u }));

/** Volta ao começo (testes). */
export function resetRolesDemo(): void {
  profiles = initialProfiles();
  users = initialUsers();
  counter = 0;
}

// ---- caminhos ---------------------------------------------------------------------------------------------------

export const rolesDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/profiles$/,
    handler: () => ({ body: demoAccessProfiles() }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/profiles\/catalog$/,
    handler: () => ({ body: { catalog: CATALOG } }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/profiles\/([^/]+)$/,
    handler: ({ match }) => {
      const profile = findProfile(match[1]);
      if (!profile) return refuse(404, GOV.errors.missing);
      return {
        body: {
          ...viewOf(profile),
          users: users
            .filter((u) => u.profile_uuid === profile.uuid)
            .map(({ profile_uuid: _ignored, ...user }) => user),
        },
      };
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/profiles$/,
    handler: ({ body }) => {
      const actor = currentDemoActor();
      if (!actor.permissions.includes(PROFILE_PERMISSION.create))
        return refuse(403, GOV.errors.permission);
      const input = parseBody(body);
      const name = String(input.name ?? '').trim();
      const problem = nameProblem(name, null);
      if (problem) return refuse(422, problem);
      const permissions = cleanPermissions(input.permissions);
      if (permissions.length === 0) return refuse(422, GOV.errors.none);
      const missing = grantMissing(permissions, actor.permissions);
      if (missing.length > 0) return refuse(422, grantRefusal(missing));
      const template = PROFILE_TEMPLATE_KEYS.includes(input.template)
        ? (input.template as ProfileTemplateKey)
        : null;
      counter += 1;
      const profile: DemoAccessProfile = {
        uuid: `profile-new-${counter}`,
        name,
        template,
        standard: false,
        permissions,
      };
      // A criação entra no histórico: do nada ao nome e às tarefas marcadas.
      const after = historyValues({ name, permissions }, false);
      const fields = ['name', ...TASK_FIELDS.filter((field) => after[field] !== STATE_TEXT.off)];
      const recorded = recordDemoChange({
        area: 'profile',
        record_uuid: profile.uuid,
        record_label: name,
        before: {},
        after,
        fields,
        reason: null,
        effective_from: todayYmd(),
        author: demoChangeAuthor(),
      });
      if ('error' in recorded) return refuse(422, recorded.error);
      rememberDemoSnapshot(recorded.entry.uuid, null, { name, permissions });
      profiles = [...profiles, profile];
      return { status: 201, body: viewOf(profile) };
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/profiles\/users\/([^/]+)$/,
    handler: ({ match, body }) => {
      const actor = currentDemoActor();
      if (!actor.permissions.includes(PROFILE_PERMISSION.assign))
        return refuse(403, GOV.errors.permission);
      const user = users.find((u) => u.uuid === match[1]);
      const input = parseBody(body);
      const target = findProfile(String(input.profile_uuid ?? ''));
      if (!user || !target) return refuse(404, GOV.errors.missing);
      if (user.profile_uuid === target.uuid) return { body: { ...user } };
      if (leavesNoAdmin(users, adminProfileUuids(), user.uuid, target.uuid))
        return refuse(422, GOV.errors.lastAdmin);
      const current = findProfile(user.profile_uuid)?.permissions ?? [];
      const missing = grantMissing(
        target.permissions.filter((p) => !current.includes(p)),
        actor.permissions
      );
      if (missing.length > 0) return refuse(422, grantRefusal(missing));
      users = users.map((u) => (u.uuid === user.uuid ? { ...u, profile_uuid: target.uuid } : u));
      return { body: { ...user, profile_uuid: target.uuid } };
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/profiles\/([^/]+)$/,
    handler: ({ match, body }) => {
      if (!currentDemoActor().permissions.includes(PROFILE_PERMISSION.edit))
        return refuse(403, GOV.errors.permission);
      const profile = findProfile(match[1]);
      if (!profile) return refuse(404, GOV.errors.missing);
      const input = parseBody(body);
      const result = saveProfile(
        profile,
        {
          name: String(input.name ?? profile.name),
          permissions: cleanPermissions(input.permissions),
        },
        {
          reason: typeof input.reason === 'string' ? input.reason : null,
          author: demoChangeAuthor(),
        }
      );
      if ('error' in result) return refuse(422, result.error);
      return { body: viewOf(findProfile(profile.uuid) ?? profile) };
    },
  },
];
