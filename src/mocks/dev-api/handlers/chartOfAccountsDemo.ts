// -----------------------------------------------------------------------------
// DEV MOCKS — Plano de contas de DEMONSTRAÇÃO (onda F3 da fila fiscal, 02/12/2026; não portar).
//
// O catálogo padrão do Cerne (as 341 linhas do esboço 0.2, `chartOfAccountsCatalogData.ts`) e o plano de cada
// contratante, copiado dele (ESP-32, T-30 e T-31), em memória (recarregar a página volta ao início):
//   - Agropecuária Santa Rita (o contratante de quem entra; dono das categorias de `managementStructureDemo.ts`):
//     duas contas personalizadas (4.1.3.02.001 e 4.2.2.01.004), uma excluída (4.2.7.01.002), uma conta própria
//     que ocupa o código 4.1.3.03.005 e, por isso, o aviso do "Seguro rural" da publicação nº 1;
//   - Fazenda Nova Esperança: contratante novo (01/12), com a cópia intacta (aceite 1);
//   - Agro Três Irmãos, Fazenda Serra Azul e Fazenda Rio Claro: para o alcance (código ocupado, personalizada,
//     excluída); Sítio Bela Vista: plano próprio, sem ligação com o catálogo (Q-24);
//   - rascunho do catálogo com três alterações (alcance esperado: 5 contratantes e 9 contas) e uma publicação
//     anterior (nº 1, 27/11).
// As categorias financeiras continuam em `managementStructureDemo.ts` (fonte única): ele lê as contas daqui
// (`demoAccountRef`, `demoAccountOptions`) e registra quais categorias usam cada conta (`registerDemoAccountLinks`),
// sem ciclo de import. Recusa o mesmo que a tela, com a mesma mensagem (critério geral 11): `chartOfAccountsSync`,
// `accountImportPreview`, `changeLogRules`. Grava o histórico em `changeLogDemo.ts` (área `chart_of_accounts`);
// a atualização que vem do catálogo entra com o autor "Catálogo do Cerne". Só com `FISCAL_PROTOTYPE`. Nomes e
// números fictícios.
//
// Infra de dev: `localStorage.setItem('dev-demo-tenant', 'nova-esperanca')` faz o plano de contas responder
// pelo contratante novo (para conferir o aceite 1 na tela); sem a chave, Santa Rita.
//
// Caminhos (contratante):
//   GET  /prototype/chart-of-accounts?search=&origin=catalog|custom    (plana por código, paginada)
//   GET  /prototype/chart-of-accounts/notices ; POST /prototype/chart-of-accounts/notices/:uuid/dismiss
//   GET  /prototype/chart-of-accounts/next-code?parent_uuid=&notice=
//   POST /prototype/chart-of-accounts/import/preview { text } ; POST /prototype/chart-of-accounts/import
//        { text, acknowledged_deletions }
//   GET|PUT|DELETE /prototype/chart-of-accounts/:uuid ; POST /prototype/chart-of-accounts
//   POST /prototype/chart-of-accounts/:uuid/status { active } ; POST /prototype/chart-of-accounts/:uuid/revert
// Caminhos (plataforma, papel `Gestor_Plataf`):
//   GET  /prototype/chart-of-accounts-catalog?search=   ; /next-code?parent_id=
//   GET  /prototype/chart-of-accounts-catalog/draft     (alterações, prévia do alcance e impressão digital)
//   POST /prototype/chart-of-accounts-catalog/draft/accounts ; PUT .../draft/accounts/:id ;
//   POST .../draft/accounts/:id/retire ; DELETE .../draft/changes/:id ; DELETE .../draft
//   POST /prototype/chart-of-accounts-catalog/publish { fingerprint, note } ; GET .../publications
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';
import { languageChartOfAccounts } from '@/constants/languages/languagePtBr/languageChartOfAccounts';
import { type CurrentAccount, importIsEmpty, importNeedsReinforced, importPreview, parseAccountSheet } from '@/utils/accountImportPreview';
import {
  ACCOUNT_NATURES,
  accountClassOf,
  accountRemovalMode,
  accountStanding,
  type AccountNature,
  applyCatalogChanges,
  type AppliedHistory,
  type CatalogAccount,
  catalogAfter,
  type CatalogChange,
  type CatalogNotice,
  changeAccountId,
  codeLevel,
  copyCatalogForTenant,
  draftFingerprint,
  editedAccount,
  isCatalogDefault,
  nextChildCode,
  parentCodeOf,
  previewReach,
  type ReachTenant,
  revertToCatalog,
  type TenantAccount,
  type TenantPlan,
} from '@/utils/chartOfAccountsSync';
import type { ChangeAuthor, ChangeValue } from '@/utils/changeLogRules';

import type {
  AccountDetail,
  AccountNoticeView,
  AccountOrigin,
  AccountRow,
  CatalogPublication,
  CatalogRow,
  CodeName,
  DraftChangeView,
  DraftValues,
  NextAccountCode,
} from '@/pages/Fiscal/prototype/chartOfAccountsService';
import type { AccountRef } from '@/pages/Fiscal/prototype/managementStructureService';

import { recordDemoChange, seedDemoChanges } from './changeLogDemo';
import { CATALOG_SKETCH_ROWS } from './chartOfAccountsCatalogData';

const PT = languageChartOfAccounts;
const PLAN_ERR = PT.plan.errors;
const CAT_ERR = PT.catalog.errors;

/** Chave de dev (não portar) para responder por outro contratante. */
export const DEMO_CHART_TENANT_STORAGE_KEY = 'dev-demo-tenant';

/** Quem publica o catálogo (a usuária de demonstração da plataforma). */
const PLATFORM_AUTHOR: ChangeAuthor = { uuid: 'demo-user-platform', name: 'Renata Lobo' };
/** Autor da atualização que chega do catálogo no histórico da conta. */
const CATALOG_AUTHOR: ChangeAuthor = { uuid: null, name: PT.plan.history.catalogAuthor };

// ---- Catálogo --------------------------------------------------------------------------------------------

const catalogIdOf = (code: string) => `cat-${code}`;

const sketchCatalog = (): CatalogAccount[] =>
  CATALOG_SKETCH_ROWS.map(([code, name, nature]) => ({
    id: catalogIdOf(code),
    code,
    name,
    nature: nature === 'D' ? 'debit' : 'credit',
    active: true,
  }));

// ---- Contratantes ----------------------------------------------------------------------------------------

interface DemoNotice extends CatalogNotice {
  uuid: string;
  publication: number;
  at: string;
}

interface DemoTenant {
  key: string;
  uuid: string;
  name: string;
  plan: TenantPlan;
  notices: DemoNotice[];
  /** Lançamentos por conta (uuid). */
  entries: Record<string, number>;
}

const accountUuid = (tenantKey: string, code: string) => `demo-acc-${tenantKey}-${code}`;

/** Mexidas de semente no plano (antes de existir o histórico desta sessão). */
const seedOps = {
  rename(plan: TenantPlan, code: string, name: string) {
    plan.accounts = plan.accounts.map((a) => (a.code === code ? { ...a, name, customized: true } : a));
  },
  remove(plan: TenantPlan, code: string) {
    const account = plan.accounts.find((a) => a.code === code);
    plan.accounts = plan.accounts.filter((a) => a.code !== code);
    if (account?.origin_id) plan.deleted_origin_ids = [...plan.deleted_origin_ids, account.origin_id];
  },
  /** A conta nova do catálogo que não chegou (código ocupado). */
  drop(plan: TenantPlan, code: string) {
    plan.accounts = plan.accounts.filter((a) => a.code !== code);
  },
  own(plan: TenantPlan, tenantKey: string, code: string, name: string, nature: AccountNature) {
    plan.accounts = [...plan.accounts, { uuid: accountUuid(tenantKey, code), code, name, nature, active: true, origin_id: null, customized: false }];
  },
};

function linkedTenant(key: string, name: string, catalog: CatalogAccount[], shape?: (plan: TenantPlan) => void): DemoTenant {
  const plan = copyCatalogForTenant(catalog, (a) => accountUuid(key, a.code));
  shape?.(plan);
  return { key, uuid: `demo-tenant-${key}`, name, plan, notices: [], entries: {} };
}

/** Plano próprio, sem ligação com o catálogo (Q-24). */
function ownPlanTenant(key: string, name: string, rows: [string, string, AccountNature][]): DemoTenant {
  return {
    key,
    uuid: `demo-tenant-${key}`,
    name,
    plan: {
      own_plan: true,
      deleted_origin_ids: [],
      accounts: rows.map(([code, accountName, nature]) => ({
        uuid: accountUuid(key, code),
        code,
        name: accountName,
        nature,
        active: true,
        origin_id: null,
        customized: false,
      })),
    },
    notices: [],
    entries: {},
  };
}

const SANTA_RITA = 'santa-rita';

/** Lançamentos fictícios da Santa Rita (contas em uso, além das ligadas a categorias). */
const SANTA_RITA_ENTRIES: Record<string, number> = {
  '1.1.1.01.001': 18,
  '1.1.1.01.002': 46,
  '1.1.1.01.003': 3,
  '1.1.2.01.001': 22,
  '2.1.1.01.001': 31,
  '2.1.4.01.001': 4,
  '4.1.3.02.001': 12,
  '4.1.3.03.005': 2,
  '4.2.2.01.004': 5,
  '4.2.5.01.002': 9,
};

interface DemoState {
  catalog: CatalogAccount[];
  tenants: DemoTenant[];
  draft: CatalogChange[];
  publications: CatalogPublication[];
  counter: number;
}

const values = (a: { name: string; nature: AccountNature; active: boolean }): DraftValues => ({ name: a.name, nature: a.nature, active: a.active });

function buildState(): DemoState {
  const catalog = sketchCatalog();
  const published = (code: string) => catalog.find((a) => a.code === code) as CatalogAccount;

  const santaRita = linkedTenant(SANTA_RITA, 'Agropecuária Santa Rita', catalog, (plan) => {
    seedOps.rename(plan, '4.1.3.02.001', 'Diesel e lubrificantes da frota');
    seedOps.rename(plan, '4.2.2.01.004', 'Telefonia, internet e rastreamento');
    seedOps.remove(plan, '4.2.7.01.002');
    // Criada em 22/11, antes da publicação nº 1, que trouxe o "Seguro rural" no mesmo código.
    seedOps.drop(plan, '4.1.3.03.005');
    seedOps.own(plan, SANTA_RITA, '4.1.3.03.005', 'Seguro das lavouras', 'debit');
  });
  santaRita.notices = [
    {
      uuid: 'demo-chart-notice-001',
      catalog_id: catalogIdOf('4.1.3.03.005'),
      code: '4.1.3.03.005',
      name: 'Seguro rural',
      nature: 'debit',
      reason: 'code_taken',
      occupant: { code: '4.1.3.03.005', name: 'Seguro das lavouras' },
      publication: 1,
      at: '2026-11-27T10:00:00.000Z',
    },
  ];
  santaRita.entries = Object.fromEntries(Object.entries(SANTA_RITA_ENTRIES).map(([code, count]) => [accountUuid(SANTA_RITA, code), count]));

  const tenants: DemoTenant[] = [
    santaRita,
    // Contratante novo (01/12/2026): a cópia intacta do catálogo (ESP-32, regra 2; aceite 1).
    linkedTenant('nova-esperanca', 'Fazenda Nova Esperança', catalog),
    linkedTenant('tres-irmaos', 'Agro Três Irmãos', catalog, (plan) => {
      seedOps.own(plan, 'tres-irmaos', '4.1.1.01.005', 'Inoculantes', 'debit');
    }),
    linkedTenant('serra-azul', 'Fazenda Serra Azul', catalog, (plan) => {
      seedOps.rename(plan, '4.1.3.02.001', 'Combustível da frota');
      seedOps.remove(plan, '4.2.7.01.002');
    }),
    linkedTenant('rio-claro', 'Fazenda Rio Claro', catalog, (plan) => {
      seedOps.remove(plan, '4.1.3.02.001');
    }),
    ownPlanTenant('bela-vista', 'Sítio Bela Vista', [
      ['1', 'ATIVO', 'debit'],
      ['1.1', 'Circulante', 'debit'],
      ['1.1.1', 'Caixa e bancos', 'debit'],
      ['1.1.1.01', 'Bancos', 'debit'],
      ['1.1.1.01.001', 'Conta movimento', 'debit'],
      ['4', 'DESPESAS', 'debit'],
      ['4.1', 'Operacionais', 'debit'],
      ['4.1.1', 'Lavoura', 'debit'],
      ['4.1.1.01', 'Insumos', 'debit'],
      ['4.1.1.01.001', 'Adubos e sementes', 'debit'],
    ]),
  ];

  // Rascunho com três alterações (alcance: 5 contratantes e 9 contas).
  const draft: CatalogChange[] = [
    { kind: 'change', before: published('4.1.3.02.001'), after: { ...published('4.1.3.02.001'), name: 'Combustíveis, lubrificantes e graxas' } },
    {
      kind: 'new',
      account: { id: catalogIdOf('4.1.1.01.005'), code: '4.1.1.01.005', name: 'Inoculantes e biológicos', nature: 'debit', active: true },
    },
    {
      kind: 'change',
      before: published('4.2.7.01.002'),
      after: { ...published('4.2.7.01.002'), name: 'Imposto de renda e contribuição social da pessoa jurídica (IRPJ e CSLL)' },
    },
  ];

  // Publicação anterior (27/11): quatro contratantes ligados na época (a Nova Esperança veio depois).
  const publications: CatalogPublication[] = [
    {
      number: 1,
      at: '2026-11-27T10:00:00.000Z',
      author: PLATFORM_AUTHOR,
      note: 'Seguro rural entra no catálogo; a conta de software ganha um nome mais claro.',
      changes: [
        {
          account_id: catalogIdOf('4.1.3.03.005'),
          kind: 'new',
          code: '4.1.3.03.005',
          name: 'Seguro rural',
          before: null,
          after: { name: 'Seguro rural', nature: 'debit', active: true },
        },
        {
          account_id: catalogIdOf('4.2.2.01.003'),
          kind: 'change',
          code: '4.2.2.01.003',
          name: 'Mensalidades de software',
          before: { name: 'Software e sistemas', nature: 'debit', active: true },
          after: { name: 'Mensalidades de software', nature: 'debit', active: true },
        },
      ],
      tenants_reached: 4,
      accounts_reached: 7,
      tenants_linked: 4,
      notices: 1,
    },
  ];

  return { catalog, tenants, draft, publications, counter: 0 };
}

let state = buildState();

/** Volta ao início (testes). */
export function resetChartOfAccountsDemo(): void {
  state = buildState();
}

const tenantByKey = (key: string) => state.tenants.find((t) => t.key === key) as DemoTenant;

/** O contratante de quem entra (Santa Rita; a chave de dev troca). */
function currentTenant(): DemoTenant {
  try {
    const key = globalThis.localStorage?.getItem(DEMO_CHART_TENANT_STORAGE_KEY);
    const tenant = key ? state.tenants.find((t) => t.key === key || t.uuid === key) : undefined;
    if (tenant) return tenant;
  } catch {
    // sem localStorage: o padrão
  }
  return tenantByKey(SANTA_RITA);
}

// ---- Ligação com as categorias (fonte: managementStructureDemo.ts) --------------------------------------

let accountLinks: (code: string) => CodeName[] = () => [];

/** As categorias financeiras que usam cada conta; quem registra é `managementStructureDemo.ts`. */
export function registerDemoAccountLinks(fn: (code: string) => CodeName[]): void {
  accountLinks = fn;
}

/** Conta analítica do plano da Santa Rita (a dona das categorias), ativa ou não. */
export function demoAccountRef(code: string | null | undefined): AccountRef | null {
  if (!code) return null;
  const account = tenantByKey(SANTA_RITA).plan.accounts.find((a) => a.code === code);
  return account && accountClassOf(account.code) === 'analytic' ? { code: account.code, name: account.name } : null;
}

/** Contas analíticas ativas da Santa Rita, por código (as opções da categoria). */
export function demoAccountOptions(): AccountRef[] {
  return tenantByKey(SANTA_RITA)
    .plan.accounts.filter((a) => a.active && accountClassOf(a.code) === 'analytic')
    .sort(byCode)
    .map((a) => ({ code: a.code, name: a.name }));
}

// ---- Vistas ---------------------------------------------------------------------------------------------

const byCode = (a: { code: string }, b: { code: string }) => a.code.localeCompare(b.code, 'pt-BR', { numeric: true });

const originOf = (a: TenantAccount): AccountOrigin => (a.origin_id ? (a.customized ? 'customized' : 'catalog') : 'own');

const categoriesOf = (tenant: DemoTenant, a: TenantAccount): CodeName[] =>
  tenant.key === SANTA_RITA && accountClassOf(a.code) === 'analytic' ? accountLinks(a.code) : [];

const entriesOf = (tenant: DemoTenant, a: TenantAccount) => tenant.entries[a.uuid] ?? 0;

const childrenOf = (plan: TenantPlan, code: string) => plan.accounts.filter((x) => parentCodeOf(x.code) === code);

const usageCount = (tenant: DemoTenant, a: TenantAccount) => categoriesOf(tenant, a).length + entriesOf(tenant, a);

const codeName = (a: { uuid: string; code: string; name: string }): CodeName => ({ uuid: a.uuid, code: a.code, name: a.name });

function accountRow(tenant: DemoTenant, a: TenantAccount): AccountRow {
  const categories = categoriesOf(tenant, a);
  return {
    uuid: a.uuid,
    code: a.code,
    name: a.name,
    depth: codeLevel(a.code) - 1,
    class: accountClassOf(a.code),
    nature: a.nature,
    active: a.active,
    origin: originOf(a),
    categories,
    usage_count: categories.length + entriesOf(tenant, a),
    children_count: childrenOf(tenant.plan, a.code).length,
  };
}

const publishedCatalogAccount = (id: string | null) => (id ? state.catalog.find((c) => c.id === id) : undefined);

function accountDetail(tenant: DemoTenant, a: TenantAccount): AccountDetail {
  const row = accountRow(tenant, a);
  const parentCode = parentCodeOf(a.code);
  const parent = parentCode ? tenant.plan.accounts.find((x) => x.code === parentCode) : undefined;
  const fromCatalog = publishedCatalogAccount(a.origin_id);
  const standard = fromCatalog && !fromCatalog.retired ? fromCatalog : null;
  const revert = revertToCatalog(a, standard, tenant.plan);
  return {
    ...row,
    parent: parent ? codeName(parent) : null,
    catalog_values:
      a.customized && standard ? { code: standard.code, name: standard.name, nature: standard.nature, active: standard.active } : null,
    revert_problem: 'problem' in revert ? revert.problem : null,
    usage: { categories: row.categories, entries: entriesOf(tenant, a), children: row.children_count },
  };
}

/** Grupo onde criar à mão a conta do aviso: o grupo dela ou o mais próximo que ainda existe. */
function noticeParent(tenant: DemoTenant, code: string): TenantAccount | null {
  let parent = parentCodeOf(code);
  while (parent) {
    const found = tenant.plan.accounts.find((a) => a.code === parent);
    if (found) return found;
    parent = parentCodeOf(parent);
  }
  return null;
}

const noticeView = (tenant: DemoTenant, n: DemoNotice): AccountNoticeView => ({
  ...n,
  create_parent_uuid: noticeParent(tenant, n.code)?.uuid ?? null,
});

// ---- Histórico ------------------------------------------------------------------------------------------

const HISTORY_FIELDS = ['code', 'name', 'nature', 'active', 'origin'];

function snapshot(a: Pick<TenantAccount, 'code' | 'name' | 'nature' | 'active'>, catalogDefault: boolean): Record<string, ChangeValue> {
  return {
    code: a.code,
    name: a.name,
    nature: PT.common.natures[a.nature],
    active: a.active ? PT.common.active : PT.common.inactive,
    origin: catalogDefault ? PT.common.catalogBadge : PT.common.customBadge,
  };
}

/** Grava no histórico; devolve a recusa (motivo, vigência, nada mudou) ou `null`. */
function logAccount(
  before: TenantAccount | null,
  after: TenantAccount,
  input: { reason?: unknown; effective_from?: unknown },
  author?: ChangeAuthor
): string | null {
  const result = recordDemoChange({
    area: 'chart_of_accounts',
    record_uuid: after.uuid,
    record_label: after.name,
    before: before ? snapshot(before, isCatalogDefault(before)) : {},
    after: snapshot(after, isCatalogDefault(after)),
    fields: HISTORY_FIELDS,
    reason: typeof input.reason === 'string' ? input.reason : null,
    effective_from: typeof input.effective_from === 'string' ? input.effective_from : null,
    author,
  });
  return 'error' in result ? result.error : null;
}

function logCatalogUpdate(entry: AppliedHistory, publication: number): void {
  recordDemoChange({
    area: 'chart_of_accounts',
    record_uuid: entry.account_uuid,
    record_label: entry.label,
    before: entry.before ? snapshot(entry.before, true) : {},
    after: snapshot(entry.after, true),
    fields: HISTORY_FIELDS,
    reason: PT.plan.history.catalogReason.replace('{number}', String(publication)),
    effective_from: null,
    author: CATALOG_AUTHOR,
  });
}

/** Histórico inicial da Santa Rita (gravações passadas, com data e autor próprios). */
if (FISCAL_PROTOTYPE) {
  const sr = (code: string) => accountUuid(SANTA_RITA, code);
  const origin = { field: 'origin', before: PT.common.catalogBadge, after: PT.common.customBadge };
  seedDemoChanges([
    {
      area: 'chart_of_accounts',
      record_uuid: sr('4.1.3.03.005'),
      record_label: 'Seguro das lavouras',
      changes: [
        { field: 'code', before: null, after: '4.1.3.03.005' },
        { field: 'name', before: null, after: 'Seguro das lavouras' },
        { field: 'nature', before: null, after: PT.common.natures.debit },
        { field: 'active', before: null, after: PT.common.active },
        { field: 'origin', before: null, after: PT.common.customBadge },
      ],
      author: { uuid: 'demo-user-marina', name: 'Marina Duarte' },
      at: '2026-11-22T11:05:00.000Z',
      effective_from: '2026-11-22',
      reason: 'Seguro agrícola contratado para a safra 26/27.',
    },
    {
      area: 'chart_of_accounts',
      record_uuid: sr('4.1.3.02.001'),
      record_label: 'Diesel e lubrificantes da frota',
      changes: [{ field: 'name', before: 'Combustíveis e lubrificantes', after: 'Diesel e lubrificantes da frota' }, origin],
      author: { uuid: 'demo-user-marina', name: 'Marina Duarte' },
      at: '2026-11-24T09:40:00.000Z',
      effective_from: '2026-11-24',
      reason: 'A conta recebe só o diesel e o lubrificante da frota própria.',
    },
    {
      area: 'chart_of_accounts',
      record_uuid: sr('4.2.2.01.004'),
      record_label: 'Telefonia, internet e rastreamento',
      changes: [{ field: 'name', before: 'Telefone e internet', after: 'Telefonia, internet e rastreamento' }, origin],
      author: { uuid: 'demo-user-fiscal', name: 'Helena Prado' },
      at: '2026-11-25T15:20:00.000Z',
      effective_from: '2026-11-25',
      reason: 'O rastreamento das máquinas entra junto.',
    },
    {
      area: 'chart_of_accounts',
      record_uuid: sr('4.2.2.01.003'),
      record_label: 'Mensalidades de software',
      changes: [{ field: 'name', before: 'Software e sistemas', after: 'Mensalidades de software' }],
      author: CATALOG_AUTHOR,
      at: '2026-11-27T10:00:00.000Z',
      effective_from: '2026-11-27',
      reason: PT.plan.history.catalogReason.replace('{number}', '1'),
    },
  ]);
}

// ---- Utilidades ---------------------------------------------------------------------------------------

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

const norm = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

function paginate<T>(rows: T[], params: Record<string, any>) {
  const perPage = Number(params.per_page) || 25;
  const page = Number(params.page) || 1;
  const start = (page - 1) * perPage;
  return {
    body: rows.slice(start, start + perPage),
    meta: { current_page: page, last_page: Math.max(1, Math.ceil(rows.length / perPage)), per_page: perPage, total: rows.length },
  };
}

const MISSING = { status: 404, body: null };
const refuse = (message: string) => ({ status: 422, body: null, asError: true, message });

const natureOk = (value: unknown): value is AccountNature => ACCOUNT_NATURES.includes(value as AccountNature);

const findAccount = (tenant: DemoTenant, uuid: string) => tenant.plan.accounts.find((a) => a.uuid === uuid);

function newAccountUuid(tenant: DemoTenant): string {
  state.counter += 1;
  return `demo-acc-${tenant.key}-n${String(state.counter).padStart(3, '0')}`;
}

/** Códigos que a conta nova não pode tomar: os do plano e os das contas do catálogo que a empresa excluiu. */
function usedCodes(tenant: DemoTenant): string[] {
  const deleted = tenant.plan.deleted_origin_ids.flatMap((id) => publishedCatalogAccount(id)?.code ?? []);
  return [...tenant.plan.accounts.map((a) => a.code), ...deleted];
}

function replaceAccount(tenant: DemoTenant, next: TenantAccount) {
  tenant.plan.accounts = tenant.plan.accounts.map((a) => (a.uuid === next.uuid ? next : a));
}

function removeAccount(tenant: DemoTenant, account: TenantAccount) {
  tenant.plan.accounts = tenant.plan.accounts.filter((a) => a.uuid !== account.uuid);
  if (account.origin_id && !tenant.plan.deleted_origin_ids.includes(account.origin_id)) {
    tenant.plan.deleted_origin_ids = [...tenant.plan.deleted_origin_ids, account.origin_id];
  }
}

/** Grupo e código da conta nova (ou a recusa, com a frase da tela). */
function newCodeFor(tenant: DemoTenant, parentUuid: unknown): { parent: TenantAccount; code: string } | string {
  const parent = typeof parentUuid === 'string' ? findAccount(tenant, parentUuid) : undefined;
  if (!parent) return PLAN_ERR.parentMissing;
  if (accountClassOf(parent.code) === 'analytic') return PLAN_ERR.parentAnalytic;
  const code = nextChildCode(parent.code, usedCodes(tenant));
  if (!code) return PLAN_ERR.codeFull.replace('{code}', parent.code);
  return { parent, code };
}

const currentForImport = (tenant: DemoTenant): CurrentAccount[] =>
  tenant.plan.accounts.map((a) => ({
    uuid: a.uuid,
    code: a.code,
    name: a.name,
    nature: a.nature,
    active: a.active,
    catalog_default: isCatalogDefault(a),
    from_catalog: !!a.origin_id,
    usage_count: usageCount(tenant, a),
  }));

function previewOf(tenant: DemoTenant, text: unknown) {
  const { rows, problems } = parseAccountSheet(String(text ?? ''));
  return importPreview(rows, currentForImport(tenant), problems);
}

// ---- Rotas: plano do contratante ----------------------------------------------------------------------

const planRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/chart-of-accounts$/,
    handler: ({ params }) => {
      const tenant = currentTenant();
      const search = norm(params.search).trim();
      const origin = params.origin === 'catalog' || params.origin === 'custom' ? params.origin : null;
      const rows = [...tenant.plan.accounts]
        .filter((a) => !search || norm(a.code).includes(search) || norm(a.name).includes(search))
        .filter((a) => !origin || (origin === 'catalog' ? isCatalogDefault(a) : !isCatalogDefault(a)))
        .sort(byCode);
      const page = paginate(rows, params);
      return { body: page.body.map((a) => accountRow(tenant, a)), meta: page.meta };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/chart-of-accounts\/notices$/,
    handler: () => {
      const tenant = currentTenant();
      return { body: tenant.notices.map((n) => noticeView(tenant, n)) };
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/chart-of-accounts\/notices\/([^/]+)\/dismiss$/,
    handler: ({ match }) => {
      const tenant = currentTenant();
      const notice = tenant.notices.find((n) => n.uuid === match[1]);
      if (!notice) return refuse(PLAN_ERR.noticeMissing);
      tenant.notices = tenant.notices.filter((n) => n.uuid !== notice.uuid);
      return { status: 204, body: null };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/chart-of-accounts\/next-code$/,
    handler: ({ params }): ReturnType<MockRoute['handler']> => {
      const tenant = currentTenant();
      const result = newCodeFor(tenant, params.parent_uuid);
      if (typeof result === 'string') return refuse(result);
      const notice = params.notice ? tenant.notices.find((n) => n.uuid === params.notice) : undefined;
      if (params.notice && !notice) return refuse(PLAN_ERR.noticeMissing);
      const body: NextAccountCode = {
        parent: codeName(result.parent),
        code: result.code,
        class: accountClassOf(result.code),
        notice: notice ? { uuid: notice.uuid, code: notice.code, name: notice.name, nature: notice.nature } : null,
      };
      return { body };
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/chart-of-accounts\/import\/preview$/,
    handler: ({ body }) => ({ body: previewOf(currentTenant(), parseBody(body).text) }),
  },
  {
    method: 'post',
    pattern: /^\/prototype\/chart-of-accounts\/import$/,
    handler: ({ body }) => {
      const tenant = currentTenant();
      const input = parseBody(body);
      const preview = previewOf(tenant, input.text);
      if (preview.problems.length > 0) return refuse(PT.plan.importDialog.problemsTitle);
      if (importIsEmpty(preview)) return refuse(PT.plan.importDialog.empty);
      if (importNeedsReinforced(preview) && input.acknowledged_deletions !== true) return refuse(PLAN_ERR.deletionsNotAcknowledged);
      const reason = { reason: PT.plan.history.importReason };
      for (const row of preview.create) {
        const created: TenantAccount = {
          uuid: newAccountUuid(tenant),
          code: row.code,
          name: row.name,
          nature: row.nature,
          active: row.active,
          origin_id: null,
          customized: false,
        };
        tenant.plan.accounts = [...tenant.plan.accounts, created];
        logAccount(null, created, reason);
      }
      for (const row of preview.update) {
        const account = findAccount(tenant, row.uuid);
        if (!account) continue;
        const next = editedAccount(account, row.after);
        replaceAccount(tenant, next);
        logAccount(account, next, reason);
      }
      for (const row of preview.deactivate) {
        const account = findAccount(tenant, row.uuid);
        if (!account) continue;
        const next = editedAccount(account, { active: false });
        replaceAccount(tenant, next);
        logAccount(account, next, reason);
      }
      for (const row of preview.delete) {
        const account = findAccount(tenant, row.uuid);
        if (account) removeAccount(tenant, account);
      }
      return {
        body: {
          created: preview.create.length,
          updated: preview.update.length,
          deleted: preview.delete.length,
          deactivated: preview.deactivate.length,
        },
      };
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/chart-of-accounts\/([^/]+)\/status$/,
    handler: ({ match, body }) => {
      const tenant = currentTenant();
      const account = findAccount(tenant, match[1]);
      if (!account) return MISSING;
      const next = editedAccount(account, { active: !!parseBody(body).active });
      const problem = logAccount(account, next, {});
      if (problem) return refuse(problem);
      replaceAccount(tenant, next);
      return { body: accountDetail(tenant, next) };
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/chart-of-accounts\/([^/]+)\/revert$/,
    handler: ({ match }) => {
      const tenant = currentTenant();
      const account = findAccount(tenant, match[1]);
      if (!account) return MISSING;
      const standard = publishedCatalogAccount(account.origin_id);
      const result = revertToCatalog(account, standard && !standard.retired ? standard : null, tenant.plan);
      if ('problem' in result) return refuse(PLAN_ERR.revert[result.problem]);
      const problem = logAccount(account, result.account, {});
      if (problem) return refuse(problem);
      replaceAccount(tenant, result.account);
      return { body: accountDetail(tenant, result.account) };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/chart-of-accounts\/([^/]+)$/,
    handler: ({ match }) => {
      const tenant = currentTenant();
      const account = findAccount(tenant, match[1]);
      return account ? { body: accountDetail(tenant, account) } : MISSING;
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/chart-of-accounts$/,
    handler: ({ body }) => {
      const tenant = currentTenant();
      const input = parseBody(body);
      const target = newCodeFor(tenant, input.parent_uuid);
      if (typeof target === 'string') return refuse(target);
      const name = String(input.name ?? '').trim();
      if (!name) return refuse(PLAN_ERR.nameRequired);
      if (!natureOk(input.nature)) return refuse(PLAN_ERR.natureRequired);
      const notice = input.from_notice ? tenant.notices.find((n) => n.uuid === input.from_notice) : undefined;
      if (input.from_notice && !notice) return refuse(PLAN_ERR.noticeMissing);
      const created: TenantAccount = {
        uuid: newAccountUuid(tenant),
        code: target.code,
        name,
        nature: input.nature,
        active: true,
        origin_id: null,
        customized: false,
      };
      const reason =
        typeof input.reason === 'string' && input.reason.trim()
          ? input.reason
          : notice
            ? PT.plan.history.noticeReason.replace('{code}', notice.code).replace('{name}', notice.name)
            : null;
      const problem = logAccount(null, created, { reason, effective_from: input.effective_from });
      if (problem) return refuse(problem);
      tenant.plan.accounts = [...tenant.plan.accounts, created];
      if (notice) tenant.notices = tenant.notices.filter((n) => n.uuid !== notice.uuid);
      return { status: 201, body: accountDetail(tenant, created) };
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/chart-of-accounts\/([^/]+)$/,
    handler: ({ match, body }) => {
      const tenant = currentTenant();
      const account = findAccount(tenant, match[1]);
      if (!account) return MISSING;
      const input = parseBody(body);
      if (input.name !== undefined && !String(input.name ?? '').trim()) return refuse(PLAN_ERR.nameRequired);
      if (input.nature !== undefined && !natureOk(input.nature)) return refuse(PLAN_ERR.natureRequired);
      const next = editedAccount(account, {
        name: input.name !== undefined ? String(input.name) : undefined,
        nature: input.nature,
      });
      const problem = logAccount(account, next, input);
      if (problem) return refuse(problem);
      replaceAccount(tenant, next);
      return { body: accountDetail(tenant, next) };
    },
  },
  {
    method: 'delete',
    pattern: /^\/prototype\/chart-of-accounts\/([^/]+)$/,
    handler: ({ match }) => {
      const tenant = currentTenant();
      const account = findAccount(tenant, match[1]);
      if (!account) return MISSING;
      const mode = accountRemovalMode({ usage_count: usageCount(tenant, account), children_count: childrenOf(tenant.plan, account.code).length });
      if (mode === 'has_children') return refuse(PLAN_ERR.hasChildren);
      if (mode === 'deactivate') return refuse(PLAN_ERR.inUse);
      removeAccount(tenant, account);
      return { status: 204, body: null };
    },
  },
];

// ---- Rotas: catálogo da plataforma --------------------------------------------------------------------

const linkedTenants = () => state.tenants.filter((t) => !t.plan.own_plan);

const reachTenants = (): ReachTenant[] => state.tenants.map((t) => ({ uuid: t.uuid, name: t.name, plan: t.plan }));

const draftChangeOf = (id: string) => state.draft.find((c) => changeAccountId(c) === id);

function changeView(change: CatalogChange): DraftChangeView {
  if (change.kind === 'new') {
    return { account_id: change.account.id, kind: 'new', code: change.account.code, name: change.account.name, before: null, after: values(change.account) };
  }
  if (change.kind === 'change') {
    return { account_id: change.after.id, kind: 'change', code: change.after.code, name: change.after.name, before: values(change.before), after: values(change.after) };
  }
  return { account_id: change.account.id, kind: 'retire', code: change.account.code, name: change.account.name, before: values(change.account), after: null };
}

/** O catálogo como a tela mostra: o publicado com o rascunho por cima (marcado). */
function catalogRows(): CatalogRow[] {
  const effective = catalogAfter(state.catalog, state.draft);
  const linked = linkedTenants();
  return effective.sort(byCode).map((a) => {
    const draft = draftChangeOf(a.id)?.kind ?? null;
    const standing = { same: 0, customized: 0, deleted: 0 };
    if (draft !== 'new') {
      for (const tenant of linked) {
        const status = accountStanding(a.id, tenant.plan);
        if (status === 'same' || status === 'customized' || status === 'deleted') standing[status] += 1;
      }
    }
    return {
      id: a.id,
      code: a.code,
      name: a.name,
      depth: codeLevel(a.code) - 1,
      class: accountClassOf(a.code),
      nature: a.nature,
      active: a.active,
      retired: !!publishedCatalogAccount(a.id)?.retired,
      draft,
      standing,
      children_count: effective.filter((x) => parentCodeOf(x.code) === a.code).length,
    };
  });
}

/** Conta do catálogo com o rascunho por cima (publicada ou nova no rascunho). */
const effectiveAccount = (id: string) => catalogAfter(state.catalog, state.draft).find((a) => a.id === id);

function catalogNewCode(parentId: unknown): { parent: CatalogAccount; code: string } | string {
  const parent = typeof parentId === 'string' ? effectiveAccount(parentId) : undefined;
  if (!parent) return CAT_ERR.parentMissing;
  if (accountClassOf(parent.code) === 'analytic') return CAT_ERR.parentAnalytic;
  const used = catalogAfter(state.catalog, state.draft).map((a) => a.code);
  const code = nextChildCode(parent.code, used);
  if (!code) return CAT_ERR.codeFull.replace('{code}', parent.code);
  return { parent, code };
}

const sameValues = (a: DraftValues, b: DraftValues) => a.name === b.name && a.nature === b.nature && a.active === b.active;

function draftPayload() {
  return {
    changes: state.draft.map(changeView),
    preview: previewReach(state.draft, reachTenants()),
    fingerprint: draftFingerprint(state.draft),
  };
}

function tenantNewUuid(tenant: DemoTenant) {
  return (account: CatalogAccount) => {
    const base = accountUuid(tenant.key, account.code);
    return tenant.plan.accounts.some((a) => a.uuid === base) ? newAccountUuid(tenant) : base;
  };
}

const catalogRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/chart-of-accounts-catalog$/,
    handler: ({ params }) => {
      const search = norm(params.search).trim();
      const rows = catalogRows().filter((r) => !search || norm(r.code).includes(search) || norm(r.name).includes(search));
      return paginate(rows, params);
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/chart-of-accounts-catalog\/next-code$/,
    handler: ({ params }) => {
      const result = catalogNewCode(params.parent_id);
      if (typeof result === 'string') return refuse(result);
      return {
        body: {
          parent: { uuid: result.parent.id, code: result.parent.code, name: result.parent.name },
          code: result.code,
          class: accountClassOf(result.code),
          notice: null,
        } satisfies NextAccountCode,
      };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/chart-of-accounts-catalog\/draft$/,
    handler: () => ({ body: draftPayload() }),
  },
  {
    method: 'post',
    pattern: /^\/prototype\/chart-of-accounts-catalog\/draft\/accounts$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const target = catalogNewCode(input.parent_id);
      if (typeof target === 'string') return refuse(target);
      const name = String(input.name ?? '').trim();
      if (!name) return refuse(CAT_ERR.nameRequired);
      if (!natureOk(input.nature)) return refuse(CAT_ERR.natureRequired);
      const change: CatalogChange = {
        kind: 'new',
        account: { id: catalogIdOf(target.code), code: target.code, name, nature: input.nature, active: input.active !== false },
      };
      state.draft = [...state.draft, change];
      return { status: 201, body: changeView(change) };
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/chart-of-accounts-catalog\/draft\/accounts\/([^/]+)$/,
    handler: ({ match, body }) => {
      const id = match[1];
      const input = parseBody(body);
      const name = input.name !== undefined ? String(input.name ?? '').trim() : undefined;
      if (name !== undefined && !name) return refuse(CAT_ERR.nameRequired);
      if (input.nature !== undefined && !natureOk(input.nature)) return refuse(CAT_ERR.natureRequired);
      const existing = draftChangeOf(id);
      if (existing?.kind === 'new') {
        const account = { ...existing.account, name: name ?? existing.account.name, nature: input.nature ?? existing.account.nature, active: input.active ?? existing.account.active };
        if (sameValues(values(account), values(existing.account))) return refuse(CAT_ERR.noChange);
        const next: CatalogChange = { kind: 'new', account };
        state.draft = state.draft.map((c) => (c === existing ? next : c));
        return { body: changeView(next) };
      }
      const published = publishedCatalogAccount(id);
      if (!published) return refuse(CAT_ERR.accountMissing);
      if (published.retired) return refuse(CAT_ERR.alreadyRetired);
      const current = existing?.kind === 'change' ? existing.after : published;
      const after: CatalogAccount = { ...current, name: name ?? current.name, nature: input.nature ?? current.nature, active: input.active ?? current.active };
      if (sameValues(values(after), values(current))) return refuse(CAT_ERR.noChange);
      const others = state.draft.filter((c) => changeAccountId(c) !== id);
      // Voltou ao publicado: a alteração sai do rascunho.
      if (sameValues(values(after), values(published))) {
        state.draft = others;
        return { body: null };
      }
      const change: CatalogChange = { kind: 'change', before: published, after };
      state.draft = existing ? state.draft.map((c) => (c === existing ? change : c)) : [...others, change];
      return { body: changeView(change) };
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/chart-of-accounts-catalog\/draft\/accounts\/([^/]+)\/retire$/,
    handler: ({ match }) => {
      const id = match[1];
      const existing = draftChangeOf(id);
      if (existing?.kind === 'new') {
        // Conta que só existe no rascunho: retirar é desfazer a criação.
        state.draft = state.draft.filter((c) => c !== existing);
        return { body: null };
      }
      const published = publishedCatalogAccount(id);
      if (!published) return refuse(CAT_ERR.accountMissing);
      if (published.retired || existing?.kind === 'retire') return refuse(CAT_ERR.alreadyRetired);
      if (accountClassOf(published.code) !== 'analytic') return refuse(CAT_ERR.retireAnalyticOnly);
      const change: CatalogChange = { kind: 'retire', account: published };
      state.draft = existing ? state.draft.map((c) => (c === existing ? change : c)) : [...state.draft, change];
      return { body: changeView(change) };
    },
  },
  {
    method: 'delete',
    pattern: /^\/prototype\/chart-of-accounts-catalog\/draft\/changes\/([^/]+)$/,
    handler: ({ match }) => {
      const existing = draftChangeOf(match[1]);
      if (!existing) return refuse(CAT_ERR.changeMissing);
      state.draft = state.draft.filter((c) => c !== existing);
      return { status: 204, body: null };
    },
  },
  {
    method: 'delete',
    pattern: /^\/prototype\/chart-of-accounts-catalog\/draft$/,
    handler: () => {
      state.draft = [];
      return { status: 204, body: null };
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/chart-of-accounts-catalog\/publish$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      if (state.draft.length === 0) return refuse(CAT_ERR.emptyDraft);
      // "Publicar" só conclui com a prévia do mesmo rascunho (T-31).
      if (input.fingerprint !== draftFingerprint(state.draft)) return refuse(CAT_ERR.fingerprint);
      const preview = previewReach(state.draft, reachTenants());
      const number = state.publications.length + 1;
      const at = new Date().toISOString();
      let notices = 0;
      for (const tenant of linkedTenants()) {
        const result = applyCatalogChanges(tenant.plan, state.draft, tenantNewUuid(tenant));
        tenant.plan = result.plan;
        result.history.forEach((entry) => logCatalogUpdate(entry, number));
        notices += result.notices.length;
        tenant.notices = [
          ...tenant.notices,
          ...result.notices.map((n, index) => ({ ...n, uuid: `demo-chart-notice-p${number}-${tenant.key}-${index + 1}`, publication: number, at })),
        ];
      }
      const publication: CatalogPublication = {
        number,
        at,
        author: PLATFORM_AUTHOR,
        note: typeof input.note === 'string' && input.note.trim() ? input.note.trim() : null,
        changes: state.draft.map(changeView),
        tenants_reached: preview.tenants_reached,
        accounts_reached: preview.accounts_reached,
        tenants_linked: preview.tenants_linked,
        notices,
      };
      state.catalog = catalogAfter(state.catalog, state.draft);
      state.publications = [...state.publications, publication];
      state.draft = [];
      return { status: 201, body: publication };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/chart-of-accounts-catalog\/publications$/,
    handler: () => ({ body: [...state.publications].sort((a, b) => b.number - a.number) }),
  },
];

export const chartOfAccountsDemoRoutes: MockRoute[] = [...catalogRoutes, ...planRoutes];
