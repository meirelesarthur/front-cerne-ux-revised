// -----------------------------------------------------------------------------
// DEV MOCKS — Registro de alterações de DEMONSTRAÇÃO (base da ESP-04; onda F1 da fila fiscal, 02/12/2026; não
// portar).
//
// Em memória (recarregar a página volta ao início): cada gravação de configuração guarda área, registro, campo,
// antes, depois, autor, data e hora, vigência e motivo (ESP-04, regra 1). Só acrescenta: não há rota de editar
// nem de apagar (regra 6). Recusa o mesmo que a tela, com a mesma mensagem (critério geral 11): motivo vazio em
// parâmetro fiscal (regra 2), vigência no passado (regra 3) e gravação sem mudança (`validateChange`).
//
// As telas que gravam configuração registram aqui (F2: categorias e centros; F3: plano de contas; F4: produto e
// emissor; F5: Operação, mensagem e exceção; F10: faixas de cotação, alçadas e perfis). Os outros mocks gravam por
// `recordDemoChange`.
//
// Onda F10 (03/12/2026) — histórico geral (T-21):
//   - "Exigir segunda checagem" (ESP-04, regra 7; D-08, alternativa a): desligada por padrão. Ligada, a alteração
//     de parâmetro fiscal fica na fila "Aguardando aprovação" (`queueDemoChange`) e só vale quando outra pessoa que
//     pode editar o registro aprova; quem alterou não aprova (`reviewProblem`, a mesma regra da tela). Premissa
//     PF10-2: no protótipo, só a Operação passa pela fila;
//   - restaurar uma versão (regra 6, aceite 5): grava uma versão nova com o conteúdo antigo, pelo "restaurador" que
//     cada área registra (`registerDemoRestorer`: Operação, faixas de cotação, alçadas e perfis). A versão inteira
//     vem do retrato guardado na gravação (`rememberDemoSnapshot`); sem retrato, a área decide;
//   - quem grava: o login de demonstração por perfil (`demoChangeAuthor`); o usuário de dev grava como a
//     Responsável fiscal, como antes.
//
// Caminhos:
//   GET  /prototype/change-log?area=&record_uuid=&author=&from=&to=   (mais novo primeiro)
//   POST /prototype/change-log  { area, record_uuid, record_label, before, after, fields?, reason,
//                                 effective_from, author? }
//   GET|PUT /prototype/change-log/settings                 { second_check } (+ restorable_areas na leitura)
//   GET  /prototype/change-log/pending                      fila "Aguardando aprovação"
//   POST /prototype/change-log/pending/{uuid}/approve|reject
//   POST /prototype/change-log/restore  { area, record_uuid, version, reason, effective_from }
// Só com `FISCAL_PROTOTYPE`. Pessoas fictícias (as mesmas dos usuários de demonstração por perfil).
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { languageFiscalKit } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageGovernance } from '@/constants/languages/languagePtBr/languageGovernance';
import {
  canEditArea,
  type ChangeArea,
  type ChangeAuthor,
  type ChangeLogEntry,
  type ChangeLogSettings,
  changeProblemMessage,
  type ChangeValue,
  DEFAULT_CHANGE_LOG_SETTINGS,
  diffFields,
  filterChangeLog,
  recordVersions,
  type RecordVersion,
  type RestorePlan,
  restorePlan,
  reviewProblem,
  validateChange,
} from '@/utils/changeLogRules';
import { todayYmd } from '@/utils/fiscalCodeRules';

import { currentDemoActor } from './demoTenant';

/** Quem grava quando a tela não diz (o usuário de demonstração Responsável fiscal). */
export const DEMO_CHANGE_AUTHOR: ChangeAuthor = { uuid: 'demo-user-fiscal', name: 'Helena Prado' };

const PT = languageFiscalKit;
const GOV = languageGovernance.history;
const PROBLEM_TEXTS = {
  none: PT.changeLog.errors.none,
  reason: PT.changeLog.errors.reason,
  past: PT.effectiveDate.errors.past,
  invalid: PT.effectiveDate.errors.invalid,
};

let counter = 0;
const nextUuid = () => `demo-cl-${String((counter += 1)).padStart(3, '0')}`;

const seed = (
  over: Omit<ChangeLogEntry, 'uuid'>
): ChangeLogEntry => ({ uuid: nextUuid(), ...over });

/**
 * Histórico inicial de demonstração: a Operação "Compra de defensivos" (duas gravações) e a "Venda de soja" com
 * uma mudança que só vale no futuro (vigência).
 */
let entries: ChangeLogEntry[] = [
  seed({
    area: 'operation',
    record_uuid: 'demo-op-002',
    record_label: 'Compra de defensivos',
    changes: [{ field: 'requires_purchase_order', before: false, after: true }],
    author: DEMO_CHANGE_AUTHOR,
    at: '2026-11-18T13:20:00.000Z',
    effective_from: '2026-11-18',
    reason: 'Defensivos só entram com ordem de compra aprovada (decisão da diretoria).',
  }),
  seed({
    area: 'operation',
    record_uuid: 'demo-op-002',
    record_label: 'Compra de defensivos',
    changes: [
      { field: 'description', before: null, after: 'Herbicidas, inseticidas e fungicidas.' },
      { field: 'financial_category', before: 'Material de consumo', after: 'Insumos agrícolas' },
    ],
    author: DEMO_CHANGE_AUTHOR,
    at: '2026-11-25T17:05:00.000Z',
    effective_from: '2026-11-25',
    reason: 'Categoria corrigida a pedido do contador.',
  }),
  seed({
    area: 'operation',
    record_uuid: 'demo-op-009',
    record_label: 'Venda de soja',
    changes: [{ field: 'description', before: null, after: 'Soja em grão da safra 26/27.' }],
    author: DEMO_CHANGE_AUTHOR,
    at: '2026-12-01T11:40:00.000Z',
    effective_from: '2026-12-15',
    reason: 'Texto da safra nova, a partir do início do embarque.',
  }),
  // ~~Alçada "Compra de insumos" (registro `demo-al-002`, campo `required_approvals`)~~: desde a F10, a semente da
  // alçada vem de `purchaseParametersDemo.ts`, no formato que a tela de Alçadas grava (registro "Alçadas de
  // aprovação", um campo por tipo de operação).
];

export interface DemoChangeInput {
  area: ChangeArea;
  record_uuid: string;
  record_label: string;
  before: Record<string, ChangeValue | undefined>;
  after: Record<string, ChangeValue | undefined>;
  fields?: string[];
  reason?: string | null;
  effective_from?: string | null;
  author?: ChangeAuthor;
  /** F10: segunda checagem aprovada por (só quando a opção estava ligada). */
  approved_by?: ChangeAuthor | null;
  /** F10: a versão que esta gravação restaura. */
  restored_version?: number | null;
}

/** A gravação conferida (a mesma conferência da tela), ainda sem entrar no histórico. */
function checkedEntry(input: DemoChangeInput): { entry: ChangeLogEntry } | { error: string } {
  const changes = diffFields(input.before, input.after, input.fields);
  const today = todayYmd();
  const effectiveFrom = input.effective_from ?? today;
  const error = changeProblemMessage(
    validateChange({ area: input.area, changes, reason: input.reason, effective_from: effectiveFrom }, today),
    PROBLEM_TEXTS
  );
  if (error) return { error };
  const entry: ChangeLogEntry = {
    uuid: nextUuid(),
    area: input.area,
    record_uuid: input.record_uuid,
    record_label: input.record_label,
    changes,
    author: input.author ?? DEMO_CHANGE_AUTHOR,
    at: new Date().toISOString(),
    effective_from: effectiveFrom,
    reason: input.reason?.trim() || null,
    ...(input.approved_by ? { approved_by: input.approved_by } : {}),
    ...(input.restored_version !== undefined && input.restored_version !== null
      ? { restored_version: input.restored_version }
      : {}),
  };
  return { entry };
}

/**
 * Grava uma alteração (outros mocks e a rota POST). Devolve a entrada gravada ou a mensagem da recusa, a mesma
 * da tela.
 */
export function recordDemoChange(input: DemoChangeInput): { entry: ChangeLogEntry } | { error: string } {
  const result = checkedEntry(input);
  if ('error' in result) return result;
  entries = [...entries, result.entry];
  return result;
}

/**
 * Onda F2 (02/12/2026): histórico inicial vindo de outro mock (gravações passadas, com data e autor
 * próprios), sem passar pela conferência de vigência. Só para a semente de demonstração.
 */
export function seedDemoChanges(seeds: Omit<ChangeLogEntry, 'uuid'>[]): ChangeLogEntry[] {
  const seeded = seeds.map(seed);
  entries = [...entries, ...seeded];
  return seeded;
}

/** O histórico de um registro (mais novo primeiro). */
export function demoChangesOf(area: ChangeArea, recordUuid: string): ChangeLogEntry[] {
  return filterChangeLog(entries, { area, record_uuid: recordUuid });
}

// ---- Última alteração (07/12/2026): coluna das listas de Operações e de Tipos de operação ------------------------

/** Quando nasceram os registros de demonstração que nunca foram alterados nem criados na sessão. */
export const DEMO_RECORDS_BORN_AT = '2026-11-20T12:00:00.000Z';

/** Quem criou e quando (a criação não entra no histórico de alterações). Chave `area:uuid`. */
const createdAt = new Map<string, { at: string; by: string }>();

/** Guarda a criação de um registro novo (para a "Última alteração" de quem ainda não foi alterado). */
export function markDemoCreated(area: ChangeArea, recordUuid: string): void {
  createdAt.set(`${area}:${recordUuid}`, { at: new Date().toISOString(), by: demoChangeAuthor().name });
}

/**
 * A última alteração de um registro: a gravação mais nova do histórico; sem ela, a criação na sessão; sem as duas, a
 * data em que os dados de demonstração nasceram (sem autor).
 */
export function demoLastChange(area: ChangeArea, recordUuid: string): { updated_at: string; updated_by: string | null } {
  const last = demoChangesOf(area, recordUuid)[0];
  if (last) return { updated_at: last.at, updated_by: last.author.name };
  const created = createdAt.get(`${area}:${recordUuid}`);
  return created ? { updated_at: created.at, updated_by: created.by } : { updated_at: DEMO_RECORDS_BORN_AT, updated_by: null };
}

// ---- Onda F10 (03/12/2026): quem grava, segunda checagem, retratos e restaurar ----------------------------------

/** Quem grava: o login de demonstração por perfil; o usuário de dev grava como a Responsável fiscal (como antes). */
export function demoChangeAuthor(): ChangeAuthor {
  const actor = currentDemoActor();
  return actor.profile ? { uuid: actor.uuid, name: actor.name } : DEMO_CHANGE_AUTHOR;
}

let settings: ChangeLogSettings = { ...DEFAULT_CHANGE_LOG_SETTINGS };

/** As opções do histórico (segunda checagem desligada por padrão). */
export const demoChangeLogSettings = (): ChangeLogSettings => settings;

interface PendingDemoChange {
  entry: ChangeLogEntry;
  /** Aplica a alteração aprovada (a área grava no histórico e muda o registro). */
  commit: (approvedBy: ChangeAuthor) => { entry: ChangeLogEntry } | { error: string };
}

let pending: PendingDemoChange[] = [];

/**
 * Segunda checagem: confere como a gravação (a mesma recusa da tela) e guarda na fila "Aguardando aprovação". O
 * registro não muda até alguém aprovar (`commit`).
 */
export function queueDemoChange(
  input: DemoChangeInput,
  commit: PendingDemoChange['commit']
): { entry: ChangeLogEntry } | { error: string } {
  const result = checkedEntry(input);
  if ('error' in result) return result;
  pending = [...pending, { entry: result.entry, commit }];
  return result;
}

/** A fila "Aguardando aprovação" (mais nova primeiro). */
export const demoPendingChanges = (): ChangeLogEntry[] => [...pending.map((p) => p.entry)].sort((a, b) => b.at.localeCompare(a.at));

/** Retratos inteiros do registro por gravação (para restaurar a versão inteira). */
const snapshots = new Map<string, { before: unknown; after: unknown }>();

export function rememberDemoSnapshot(entryUuid: string, before: unknown, after: unknown): void {
  snapshots.set(entryUuid, { before, after });
}

/**
 * O retrato inteiro do registro numa versão, quando a gravação guardou: o "depois" da gravação daquela versão ou o
 * "antes" da gravação seguinte.
 */
export function demoSnapshotOfVersion<T>(versions: RecordVersion[], number: number): T | undefined {
  const own = versions[number]?.entry;
  const ownSnapshot = own ? snapshots.get(own.uuid) : undefined;
  if (ownSnapshot) return ownSnapshot.after as T;
  const next = versions[number + 1]?.entry;
  const nextSnapshot = next ? snapshots.get(next.uuid) : undefined;
  return nextSnapshot ? (nextSnapshot.before as T) : undefined;
}

export interface DemoRestoreInput {
  record_uuid: string;
  versions: RecordVersion[];
  plan: RestorePlan;
  reason: string | null;
  effective_from: string;
  author: ChangeAuthor;
}

type DemoRestorer = (input: DemoRestoreInput) => { entry: ChangeLogEntry; pending?: boolean } | { error: string };

const restorers = new Map<ChangeArea, DemoRestorer>();

/** Cada área que restaura pelo histórico registra como (as outras abrem o registro). */
export function registerDemoRestorer(area: ChangeArea, restorer: DemoRestorer): void {
  restorers.set(area, restorer);
}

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

const refuse = (status: number, message: string) => ({ status, body: null, asError: true, message });

/** Permissão de ligar a segunda checagem: alterar os parâmetros da empresa (premissa PF10-3). */
export const SECOND_CHECK_SETTING_PERMISSION = 'config_edit';

function reviewRoute(decision: 'approve' | 'reject'): MockRoute {
  return {
    method: 'post',
    pattern: new RegExp(`^\\/prototype\\/change-log\\/pending\\/([^/]+)\\/${decision}$`),
    handler: ({ match }) => {
      const found = pending.find((p) => p.entry.uuid === match[1]);
      if (!found) return refuse(404, GOV.pending.errors.missing);
      // Quem aprova é quem está logado (o mesmo uuid que a tela confere), inclusive o usuário de dev.
      const actor = currentDemoActor();
      const reviewer: ChangeAuthor = { uuid: actor.uuid, name: actor.name };
      const problem = reviewProblem(found.entry, { uuid: reviewer.uuid, permissions: actor.permissions });
      if (problem) return refuse(403, GOV.pending.errors[problem]);
      pending = pending.filter((p) => p !== found);
      if (decision === 'reject') return { body: found.entry };
      const result = found.commit(reviewer);
      if ('error' in result) {
        pending = [...pending, found];
        return refuse(422, result.error);
      }
      return { body: result.entry };
    },
  };
}

export const changeLogDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/change-log$/,
    handler: ({ params }) => ({
      body: filterChangeLog(entries, {
        area: params.area ?? null,
        record_uuid: params.record_uuid ?? null,
        author: params.author ?? null,
        from: params.from ?? null,
        to: params.to ?? null,
      }),
    }),
  },
  {
    method: 'post',
    pattern: /^\/prototype\/change-log$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const result = recordDemoChange({
        area: input.area,
        record_uuid: String(input.record_uuid ?? ''),
        record_label: String(input.record_label ?? ''),
        before: input.before ?? {},
        after: input.after ?? {},
        fields: Array.isArray(input.fields) ? input.fields : undefined,
        reason: input.reason ?? null,
        effective_from: input.effective_from ?? null,
        author: input.author,
      });
      return 'error' in result
        ? { status: 422, body: null, asError: true, message: result.error }
        : { status: 201, body: result.entry };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/change-log\/settings$/,
    handler: () => ({ body: { ...settings, restorable_areas: [...restorers.keys()] } }),
  },
  {
    method: 'put',
    pattern: /^\/prototype\/change-log\/settings$/,
    handler: ({ body }) => {
      if (!currentDemoActor().permissions.includes(SECOND_CHECK_SETTING_PERMISSION)) {
        return refuse(403, GOV.settings.errors.permission);
      }
      const input = parseBody(body);
      settings = { ...settings, second_check: input.second_check === true };
      return { body: { ...settings, restorable_areas: [...restorers.keys()] } };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/change-log\/pending$/,
    handler: () => ({ body: demoPendingChanges() }),
  },
  reviewRoute('approve'),
  reviewRoute('reject'),
  {
    method: 'post',
    pattern: /^\/prototype\/change-log\/restore$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const area = input.area as ChangeArea;
      const restorer = restorers.get(area);
      if (!restorer) return refuse(422, GOV.errors.restoreArea);
      if (!canEditArea(currentDemoActor().permissions, area)) return refuse(403, GOV.errors.restorePermission);
      const recordUuid = String(input.record_uuid ?? '');
      const versions = recordVersions(entries.filter((e) => e.area === area && e.record_uuid === recordUuid));
      const plan = restorePlan(versions, Number(input.version));
      if (!plan || versions.length < 2) return refuse(404, GOV.errors.restoreMissing);
      if (plan.changes.length === 0) return refuse(422, PROBLEM_TEXTS.none);
      const result = restorer({
        record_uuid: recordUuid,
        versions,
        plan,
        reason: typeof input.reason === 'string' ? input.reason : null,
        effective_from: typeof input.effective_from === 'string' && input.effective_from ? input.effective_from : todayYmd(),
        author: demoChangeAuthor(),
      });
      return 'error' in result ? refuse(422, result.error) : { status: 201, body: { ...result.entry, pending: !!result.pending } };
    },
  },
];

/** Volta ao começo o que a F10 guarda (testes). */
export function resetChangeLogDemoF10(): void {
  settings = { ...DEFAULT_CHANGE_LOG_SETTINGS };
  pending = [];
}
