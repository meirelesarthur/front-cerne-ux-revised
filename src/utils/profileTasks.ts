// src/utils/profileTasks.ts
// -----------------------------------------------------------------------------
// Regras PURAS dos PERFIS DE ACESSO POR FUNÇÃO (ESP-05, T-19). Onda F10 da fila fiscal (03/12/2026; protótipo, não
// portar enquanto a API não existir). Usadas pela tela de Perfis (`pages/CadastrosBase/Perfil/prototype/**`), pelo
// simulador (`mocks/dev-api/handlers/rolesDemo.ts`, que recusa com a mesma frase) e pelos logins de demonstração
// (`services/v2/Auth/dev-demo-profiles.ts`).
//
//   - regra 2: cada TAREFA corresponde a um conjunto fixo de permissões técnicas — aqui, por recurso e ação do
//     catálogo (`permissionsCatalog.json`): marcar a tarefa marca o conjunto; o modo avançado mostra a árvore;
//   - níveis ver, operar, configurar e aprovar; "ver" só tem ações de leitura (regra 4 e critério geral 5: consulta
//     nunca libera edição) e é pré-requisito das outras tarefas da área;
//   - regra 1: os 9 MODELOS da T-19 ("Padrão Cerne": o cliente não edita, cria uma cópia);
//   - regra 3: o RESUMO em linguagem simples é gerado do que está marcado ("Pode emitir notas; não pode alterar
//     Operações");
//   - regra 6: o administrador não concede o que ele mesmo não tem; o último administrador ativo não sai.
//
// PREMISSA PF10-6 (revisável, produto): a correspondência tarefa → permissões é de demonstração; a de verdade é da
// UT-05. As tarefas cobrem as áreas de Fiscal, Compras, Estoque, Financeiro, Campo, Cadastros e Administração.
// -----------------------------------------------------------------------------

export type ProfileArea =
  'fiscal' | 'purchases' | 'stock' | 'finance' | 'field' | 'registers' | 'admin';

export const PROFILE_AREAS: readonly ProfileArea[] = [
  'fiscal',
  'purchases',
  'stock',
  'finance',
  'field',
  'registers',
  'admin',
];

export type TaskLevel = 'view' | 'operate' | 'configure' | 'approve';

/** Ações de leitura (ver, relatórios e arquivos): o nível "ver" só tem estas. */
export const READ_ACTIONS: readonly string[] = ['view', 'report', 'danfe', 'xml', 'export', 'get'];

export interface ProfileTask {
  key: string;
  area: ProfileArea;
  level: TaskLevel;
  /** Recursos do catálogo (a parte antes do último "_" da permissão). */
  resources: readonly string[];
  /** Ações (a parte depois do último "_"); `read` = as de leitura. */
  actions: 'read' | readonly string[];
}

const task = (
  key: string,
  level: TaskLevel,
  resources: readonly string[],
  actions: 'read' | readonly string[]
): ProfileTask => ({ key, area: key.split('.')[0] as ProfileArea, level, resources, actions });

const WRITE = ['create', 'edit', 'delete'] as const;

export const PROFILE_TASKS: readonly ProfileTask[] = [
  task(
    'fiscal.view',
    'view',
    [
      'nfe',
      'nfe_product',
      'nfse',
      'cte',
      'mdfe',
      'dfe',
      'dfe_fiscal',
      'invoices',
      'invoicedocument',
      'natop',
      'issue',
      'additional-info',
      'tax-rules',
      'ncms',
      'xml',
      'fiscal-difference-report',
      'export_nfs_dominio',
      'recent-activities',
    ],
    'read'
  ),
  // Emitir, corrigir e cancelar notas: desde 04/12/2026 (decisão do dono, presunção 14) cancelar e carta de correção da
  // NF-e autorizada são de quem emite (`nfe_edit`, que vem nesta tarefa), não só do responsável fiscal. O modelo
  // Faturista tem a tarefa; a inutilização de numeração segue em "Alterar ... emissores" (`issue_edit`).
  task(
    'fiscal.issue',
    'operate',
    ['nfe', 'nfse', 'cte', 'mdfe', 'invoices', 'invoicedocument'],
    [...WRITE, 'launch', 'manifest']
  ),
  // Alterar a tributação de um item na nota (07/12/2026, decisão do dono; substitui a premissa PF6-2, que pedia
  // `natop_edit`): permissão própria `nfe_tax_edit` (recurso `nfe_tax`), fora de "Emitir…" e de "Alterar Operações…".
  // Dos modelos Padrão Cerne, só o Responsável fiscal tem (o Administrador tem tudo).
  task('fiscal.tax_adjust', 'operate', ['nfe_tax'], ['edit']),
  task('fiscal.receive', 'operate', ['dfe', 'dfe_fiscal'], [...WRITE, 'launch', 'manifest']),
  task(
    'fiscal.configure',
    'configure',
    ['natop', 'tax-rules', 'additional-info', 'issue', 'issue-dfe-sync-time', 'ibpt'],
    WRITE
  ),

  task(
    'purchases.view',
    'view',
    [
      'request-purchases',
      'request-buy',
      'request-quotation',
      'quotations',
      'quotation-map',
      'orders',
      'request-receipts',
      'request-authorization',
      'request-authorizers',
      'rejected-requests',
      'request-purchase-management_report',
      'request-quotation_report',
      'request-purchase-forecast-report_report',
    ],
    'read'
  ),
  task(
    'purchases.request',
    'operate',
    ['request-purchases', 'request-buy'],
    [...WRITE, 'financial', 'transfer']
  ),
  task(
    'purchases.buy',
    'operate',
    ['request-quotation', 'quotations', 'orders', 'request-receipts'],
    WRITE
  ),
  task('purchases.configure', 'configure', ['tenant-parameters', 'request-authorizers'], WRITE),
  task('purchases.approve', 'approve', ['request-authorization'], ['create', 'edit']),

  task(
    'stock.view',
    'view',
    [
      'stocks',
      'warehouses',
      'addressings',
      'input_entries',
      'requisitions',
      'stock-writeoffs',
      'stock-corrections',
      'warehouse-transfer',
      'warehouse-transfer-farm',
      'movements',
      'separation',
      'average-cost',
      'stock_movement',
      'stocks-abc',
      'stocks-consolidated',
      'stocks-lot-provider',
      'stock_writeoffs',
    ],
    'read'
  ),
  task(
    'stock.operate',
    'operate',
    [
      'input_entries',
      'requisitions',
      'stock-writeoffs',
      'stock-corrections',
      'warehouse-transfer',
      'warehouse-transfer-farm',
      'movements',
      'separation',
    ],
    [...WRITE, 'reversal']
  ),
  task('stock.configure', 'configure', ['warehouses', 'addressings'], WRITE),

  task(
    'finance.view',
    'view',
    [
      'expenses',
      'incomes',
      'expensedocument',
      'incomedocument',
      'accounts',
      'banks',
      'cashflow',
      'cash-book',
      'payment-schedule',
      'receipt-schedule',
      'financial-movement-report',
      'financialcategories',
      'costcenters',
      'plan-accounts',
      'typetitles',
      'paymentterms',
      'transfers',
      'advances',
      'import_ofx',
      'expenses_paid',
      'incomes_paid',
    ],
    'read'
  ),
  task(
    'finance.operate',
    'operate',
    [
      'expenses',
      'incomes',
      'expensedocument',
      'incomedocument',
      'cash-book',
      'import_ofx',
      'advances',
      'transfers',
    ],
    WRITE
  ),
  task(
    'finance.configure',
    'configure',
    [
      'financialcategories',
      'costcenters',
      'plan-accounts',
      'typetitles',
      'paymentterms',
      'banks',
      'accounts',
    ],
    WRITE
  ),

  task(
    'field.view',
    'view',
    [
      'appropriations',
      'appropriation-supplies',
      'activities',
      'service-orders',
      'my-service-orders',
      'plannings',
      'harvests',
      'cultivations',
      'rainfall',
      'equipments',
      'maintenances',
      'service-types',
      'services',
    ],
    'read'
  ),
  task(
    'field.operate',
    'operate',
    [
      'appropriations',
      'appropriation-supplies',
      'service-orders',
      'my-service-orders',
      'rainfall',
      'maintenances',
    ],
    [...WRITE, 'cancel']
  ),
  task(
    'field.configure',
    'configure',
    [
      'activities',
      'harvests',
      'cultivations',
      'equipments',
      'familyequipments',
      'service-types',
      'services',
      'plannings',
    ],
    WRITE
  ),

  task(
    'registers.view',
    'view',
    [
      'products',
      'providers',
      'clients',
      'people',
      'partners',
      'farms',
      'categoryproducts',
      'groupproducts',
      'product-packages',
      'conversions',
      'kinds',
    ],
    'read'
  ),
  task(
    'registers.configure',
    'configure',
    [
      'products',
      'providers',
      'clients',
      'people',
      'partners',
      'categoryproducts',
      'groupproducts',
      'product-packages',
      'conversions',
    ],
    WRITE
  ),

  // O histórico de alterações (`recent-activities`) vem com "Consultar notas, Operações…" (fiscal.view): uma
  // permissão em duas tarefas deixaria esta "em parte" em todo perfil que consulta o fiscal.
  task('admin.view', 'view', ['users', 'roles_tenant', 'config', 'parameters'], 'read'),
  task('admin.users', 'configure', ['users', 'roles_tenant'], WRITE),
  task('admin.settings', 'configure', ['config', 'parameters'], WRITE),
];

export const taskByKey = (key: string): ProfileTask | undefined =>
  PROFILE_TASKS.find((t) => t.key === key);

/** Recurso e ação de uma permissão do catálogo (`nfe_create` → `nfe` e `create`). */
export function splitPermission(permission: string): { resource: string; action: string } {
  const at = permission.lastIndexOf('_');
  return at < 0
    ? { resource: permission, action: '' }
    : { resource: permission.slice(0, at), action: permission.slice(at + 1) };
}

/** As permissões técnicas da tarefa, tiradas do catálogo (regra 2). */
export function taskPermissions(t: ProfileTask, catalog: readonly string[]): string[] {
  return catalog.filter((permission) => {
    const { resource, action } = splitPermission(permission);
    if (!t.resources.includes(resource)) return false;
    return t.actions === 'read' ? READ_ACTIONS.includes(action) : t.actions.includes(action);
  });
}

/** Permissões de um conjunto de tarefas (sem repetir). */
export function permissionsForTasks(keys: readonly string[], catalog: readonly string[]): string[] {
  const set = new Set<string>();
  for (const key of keys) {
    const t = taskByKey(key);
    if (t) for (const permission of taskPermissions(t, catalog)) set.add(permission);
  }
  return catalog.filter((permission) => set.has(permission));
}

export type TaskState = 'on' | 'partial' | 'off';

/** A tarefa está marcada (todas as permissões dela), em parte (ajuste no modo avançado) ou desmarcada? */
export function taskState(
  t: ProfileTask,
  permissions: ReadonlySet<string>,
  catalog: readonly string[]
): TaskState {
  const own = taskPermissions(t, catalog);
  const has = own.filter((permission) => permissions.has(permission)).length;
  if (own.length === 0 || has === 0) return 'off';
  return has === own.length ? 'on' : 'partial';
}

const viewTaskOf = (area: ProfileArea) =>
  PROFILE_TASKS.find((t) => t.area === area && t.level === 'view');

/**
 * Marca ou desmarca uma tarefa. Marcar operar, configurar ou aprovar marca também o "ver" da área; desmarcar o
 * "ver" desmarca a área inteira. Ao desmarcar, ficam as permissões que outra tarefa ainda marcada usa.
 */
export function setTask(
  permissions: readonly string[],
  key: string,
  on: boolean,
  catalog: readonly string[]
): string[] {
  const t = taskByKey(key);
  if (!t) return [...permissions];
  const set = new Set(permissions);
  if (on) {
    const view = viewTaskOf(t.area);
    for (const permission of [
      ...taskPermissions(t, catalog),
      ...(view ? taskPermissions(view, catalog) : []),
    ])
      set.add(permission);
    return catalog.filter((permission) => set.has(permission));
  }
  const removed = t.level === 'view' ? PROFILE_TASKS.filter((x) => x.area === t.area) : [t];
  const removedKeys = new Set(removed.map((x) => x.key));
  const kept = new Set(
    PROFILE_TASKS.filter(
      (x) => !removedKeys.has(x.key) && taskState(x, set, catalog) === 'on'
    ).flatMap((x) => taskPermissions(x, catalog))
  );
  for (const x of removed)
    for (const permission of taskPermissions(x, catalog))
      if (!kept.has(permission)) set.delete(permission);
  return catalog.filter((permission) => set.has(permission));
}

// ---- modelos (T-19; ESP-05, regra 1) ---------------------------------------------------------------------------

export type ProfileTemplateKey =
  | 'administrador'
  | 'responsavel_fiscal'
  | 'faturista'
  | 'comprador'
  | 'almoxarife'
  | 'financeiro'
  | 'apontador'
  | 'gerente'
  | 'contador';

export const PROFILE_TEMPLATE_KEYS: readonly ProfileTemplateKey[] = [
  'administrador',
  'responsavel_fiscal',
  'faturista',
  'comprador',
  'almoxarife',
  'financeiro',
  'apontador',
  'gerente',
  'contador',
];

const VIEW_ALL = PROFILE_TASKS.filter((t) => t.level === 'view' && t.area !== 'admin').map(
  (t) => t.key
);

/** Tarefas de cada modelo "Padrão Cerne". */
export const PROFILE_TEMPLATES: Record<ProfileTemplateKey, readonly string[]> = {
  administrador: PROFILE_TASKS.map((t) => t.key),
  responsavel_fiscal: [
    ...VIEW_ALL,
    'fiscal.issue',
    'fiscal.tax_adjust',
    'fiscal.receive',
    'fiscal.configure',
    'registers.configure',
  ],
  faturista: ['fiscal.view', 'purchases.view', 'registers.view', 'fiscal.issue', 'fiscal.receive'],
  comprador: [
    'purchases.view',
    'stock.view',
    'registers.view',
    'purchases.request',
    'purchases.buy',
  ],
  almoxarife: [
    'stock.view',
    'purchases.view',
    'registers.view',
    'stock.operate',
    'stock.configure',
  ],
  financeiro: [
    'finance.view',
    'fiscal.view',
    'purchases.view',
    'registers.view',
    'finance.operate',
    'finance.configure',
  ],
  apontador: ['field.view', 'stock.view', 'registers.view', 'field.operate'],
  gerente: [...VIEW_ALL, 'admin.view', 'purchases.request', 'purchases.approve', 'admin.users'],
  // ESP-05, regra 5: vê documentos fiscais, exportações, Operações, tipos de operação e histórico; não altera nada.
  contador: ['fiscal.view', 'finance.view', 'purchases.view', 'stock.view', 'registers.view'],
};

export const templatePermissions = (
  key: ProfileTemplateKey,
  catalog: readonly string[]
): string[] => permissionsForTasks(PROFILE_TEMPLATES[key], catalog);

// ---- resumo em linguagem simples (regra 3) -----------------------------------------------------------------------

export interface ProfileSummary {
  /** Tarefas marcadas inteiras. */
  can: ProfileTask[];
  /** Tarefas marcadas em parte (ajuste no modo avançado). */
  partial: ProfileTask[];
  /** Tarefas desmarcadas das áreas que o perfil usa. */
  cannot: ProfileTask[];
  /** Áreas que o perfil não vê. */
  hiddenAreas: ProfileArea[];
}

export function profileSummary(
  permissions: readonly string[],
  catalog: readonly string[]
): ProfileSummary {
  const set = new Set(permissions);
  const states = new Map(PROFILE_TASKS.map((t) => [t.key, taskState(t, set, catalog)]));
  const usedAreas = new Set(
    PROFILE_TASKS.filter((t) => states.get(t.key) !== 'off').map((t) => t.area)
  );
  return {
    can: PROFILE_TASKS.filter((t) => states.get(t.key) === 'on'),
    partial: PROFILE_TASKS.filter((t) => states.get(t.key) === 'partial'),
    cannot: PROFILE_TASKS.filter((t) => states.get(t.key) === 'off' && usedAreas.has(t.area)),
    hiddenAreas: PROFILE_AREAS.filter((area) => !usedAreas.has(area)),
  };
}

// ---- conceder e administrador (regra 6) --------------------------------------------------------------------------

/** O que o perfil concede e quem concede não tem (bloqueado, como hoje — FE-15). */
export function grantMissing(requested: readonly string[], granter: readonly string[]): string[] {
  const own = new Set(granter);
  return requested.filter((permission) => !own.has(permission));
}

/** Tarefas que tocam permissões que quem concede não tem (para a frase da recusa). */
export function tasksOfPermissions(
  permissions: readonly string[],
  catalog: readonly string[]
): ProfileTask[] {
  const set = new Set(permissions);
  return PROFILE_TASKS.filter((t) =>
    taskPermissions(t, catalog).some((permission) => set.has(permission))
  );
}

/** É perfil de administrador? (gerencia usuários e perfis inteiro). */
export function isAdminProfile(
  permissions: readonly string[],
  catalog: readonly string[]
): boolean {
  const admin = taskByKey('admin.users');
  return !!admin && taskState(admin, new Set(permissions), catalog) === 'on';
}

export interface ProfileUserRef {
  uuid: string;
  active: boolean;
  profile_uuid: string;
}

/**
 * Trocar o perfil (ou desativar) a pessoa deixa a empresa sem administrador ativo? (`nextProfileUuid` `null` =
 * desativar). ESP-05, regra 6 e aceite 4.
 */
export function leavesNoAdmin(
  users: readonly ProfileUserRef[],
  adminProfileUuids: ReadonlySet<string>,
  userUuid: string,
  nextProfileUuid: string | null
): boolean {
  const user = users.find((u) => u.uuid === userUuid);
  if (!user || !user.active || !adminProfileUuids.has(user.profile_uuid)) return false;
  if (nextProfileUuid && adminProfileUuids.has(nextProfileUuid)) return false;
  return !users.some(
    (u) => u.uuid !== userUuid && u.active && adminProfileUuids.has(u.profile_uuid)
  );
}

/** Tarefas que mudam de um perfil para outro (comparar perfis). */
export function compareProfiles(
  a: readonly string[],
  b: readonly string[],
  catalog: readonly string[]
): { task: ProfileTask; a: TaskState; b: TaskState }[] {
  const setA = new Set(a);
  const setB = new Set(b);
  return PROFILE_TASKS.map((t) => ({
    task: t,
    a: taskState(t, setA, catalog),
    b: taskState(t, setB, catalog),
  }));
}
