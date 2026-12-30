// src/services/v2/TaxReform/tax-reform-service.ts
// -----------------------------------------------------------------------------
// Fatia 05-G (CONTRATO-05; FORMATO-05, seção 6) — tabelas da reforma, UM serviço para os 14 recursos. API v1, envelope
// ApiResponse; `X-Farm-Id` e Sanctum pelo client. Tudo é da empresa do contexto; o padrão da GB só vem no `diff`.
//   GET    /tax-reform/{r}                       lista paginada (filtros de 6.3)            `tax-reform_view`
//   GET    /tax-reform/{r}/{uuid}                uma linha
//   POST   /tax-reform/{r}                       criar (`reason` obrigatório)               `tax-reform_edit`
//   PUT    /tax-reform/{r}/{uuid}                alterar (`reason` obrigatório)
//   POST   /tax-reform/{r}/{uuid}/status         `{ status, reason }`
//   POST   /tax-reform/{r}/check                 confere sem gravar → `meta.warnings`
//   GET    /tax-reform/{r}/{uuid}/diff           comparar com o padrão
//   POST   /tax-reform/{r}/{uuid}/adopt-default  adotar o padrão numa linha
//   POST   /tax-reform/{r}/adopt-default         adotar o padrão em todas as avisadas
//   GET    /tax-reform/{r}/{uuid}/history        histórico da linha
//   POST   /tax-reform/classes/{uuid}/csts       liga um CST à classe (cria a regra 5090 em rascunho)
//   DELETE /tax-reform/classes/{uuid}/csts/{cst}  desliga (exclui o par) só se não estiver em uso; `{ reason }`
//   GET    /fiscal/ibs-cbs/cst-classifications   pares CST x classe do padrão GB (seletor de "Ligar CST")
//   GET    /tax-reform/summary · /tax-reform/history
//   GET    /tax-reform/choice                    05-H: o par da 5110 e as Operações com regra própria
//   GET    /tax-reform/cfop-rules/reach          05-H: alcance da regra geral por CFOP, antes de salvar
//   POST   /config-changes/{uuid}/restore        restaura uma alteração do histórico; `{ reason }`
// As recusas sobem como erro do axios; a tela lê `code`/`errors` (`taxReformErrors.ts`).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type {
  TaxReformAdoptResult,
  TaxReformCfopReach,
  TaxReformChoice,
  TaxReformChoiceParams,
  TaxReformCodeRef,
  TaxReformCopyInfo,
  TaxReformCounts,
  TaxReformDiff,
  TaxReformDiffField,
  TaxReformHistoryChange,
  TaxReformHistoryEntry,
  TaxReformHistoryPage,
  TaxReformHistoryParams,
  TaxReformListParams,
  TaxReformListResult,
  TaxReformMunicipality,
  TaxReformMunicipalityParams,
  TaxReformOperationRule,
  TaxReformPayload,
  TaxReformReachOperation,
  TaxReformReachParams,
  TaxReformResource,
  TaxReformRow,
  TaxReformSaveResult,
  TaxReformStatus,
  TaxReformSummary,
  TaxReformWarning,
} from '@/@types/v2/TaxReform';

interface Envelope<T> {
  success?: boolean;
  message?: string;
  data: T;
  errors?: Record<string, unknown> | null;
  meta?: Record<string, unknown> | null;
}

type Meta = Record<string, unknown>;

const BASE = '/tax-reform';

const asMeta = (meta: unknown): Meta =>
  meta && typeof meta === 'object' && !Array.isArray(meta) ? (meta as Meta) : {};

const asNumber = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const asStringList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

// Avisos do servidor (`meta.warnings`); qualquer item sem `code` e `message` é ignorado.
export function readWarnings(meta: unknown): TaxReformWarning[] {
  const list = asMeta(meta).warnings;
  if (!Array.isArray(list)) return [];
  return list.filter(
    (item): item is TaxReformWarning =>
      !!item &&
      typeof item === 'object' &&
      typeof (item as TaxReformWarning).code === 'string' &&
      typeof (item as TaxReformWarning).message === 'string'
  );
}

function readCopy(meta: Meta): TaxReformCopyInfo | null {
  const copy = meta.copy;
  if (!copy || typeof copy !== 'object') return null;
  return copy as TaxReformCopyInfo;
}

function readCounts(meta: Meta): TaxReformCounts | null {
  const counts = meta.counts;
  if (!counts || typeof counts !== 'object') return null;
  const source = counts as Record<string, unknown>;
  return {
    total: asNumber(source.total, 0),
    standard: asNumber(source.standard, 0),
    customized: asNumber(source.customized, 0),
    created: asNumber(source.created, 0),
    default_changed: asNumber(source.default_changed, 0),
  };
}

// Lista paginada da cópia da empresa (`meta`: paginação, cópia, contagens, campos "não usados" e "da lei").
export async function listTaxReformRows(
  resource: TaxReformResource,
  params: TaxReformListParams = {}
): Promise<TaxReformListResult> {
  const { data } = await api.V2.get<Envelope<TaxReformRow[] | null>>(`${BASE}/${resource}`, params);
  const meta = asMeta(data.meta);
  // `meta.pagination` (FORMATO-05, 6.3); a forma achatada do `ApiResponse::paginated` também é aceita.
  // A API manda `meta.pagination = {page, per_page, total}` SEM `last_page` e o `last_page` achatado em `meta`
  // (E2E da esteira 116, achado F-1): lê dos dois lugares e, faltando, calcula pelo total.
  const pagination = asMeta(meta.pagination ?? meta);
  const items = data.data ?? [];
  const total = asNumber(pagination.total ?? meta.total, items.length);
  const perPage = asNumber(pagination.per_page ?? meta.per_page, params.per_page ?? items.length);
  return {
    items,
    total,
    lastPage: asNumber(
      pagination.last_page ?? meta.last_page,
      perPage > 0 ? Math.max(1, Math.ceil(total / perPage)) : 1
    ),
    page: asNumber(
      pagination.current_page ?? pagination.page ?? meta.current_page,
      params.page ?? 1
    ),
    perPage,
    copy: readCopy(meta),
    counts: readCounts(meta),
    unusedFields: Array.isArray(meta.unused_fields) ? asStringList(meta.unused_fields) : null,
    lawFields: Array.isArray(meta.law_fields) ? asStringList(meta.law_fields) : null,
  };
}

export async function getTaxReformRow(
  resource: TaxReformResource,
  uuid: string
): Promise<TaxReformRow> {
  const { data } = await api.V2.get<Envelope<TaxReformRow>>(`${BASE}/${resource}/${uuid}`);
  return data.data;
}

function toSaveResult(body: Envelope<TaxReformRow>): TaxReformSaveResult {
  return { row: body.data, warnings: readWarnings(body.meta) };
}

export async function createTaxReformRow(
  resource: TaxReformResource,
  payload: TaxReformPayload
): Promise<TaxReformSaveResult> {
  const { data } = await api.V2.post<Envelope<TaxReformRow>>(`${BASE}/${resource}`, payload);
  return toSaveResult(data);
}

export async function updateTaxReformRow(
  resource: TaxReformResource,
  uuid: string,
  payload: TaxReformPayload
): Promise<TaxReformSaveResult> {
  const { data } = await api.V2.put<Envelope<TaxReformRow>>(`${BASE}/${resource}/${uuid}`, payload);
  return toSaveResult(data);
}

export async function setTaxReformRowStatus(
  resource: TaxReformResource,
  uuid: string,
  payload: { status: TaxReformStatus; reason: string }
): Promise<TaxReformSaveResult> {
  const { data } = await api.V2.post<Envelope<TaxReformRow>>(
    `${BASE}/${resource}/${uuid}/status`,
    payload
  );
  return toSaveResult(data);
}

// Confere sem gravar: só os avisos (empate, dado da lei, alcance do CFOP). `uuid` vai no corpo quando é alteração.
export async function checkTaxReformRow(
  resource: TaxReformResource,
  payload: TaxReformPayload,
  uuid?: string
): Promise<TaxReformWarning[]> {
  const { data } = await api.V2.post<Envelope<unknown>>(`${BASE}/${resource}/check`, {
    ...payload,
    ...(uuid ? { uuid } : {}),
  });
  return readWarnings(data.meta);
}

export async function getTaxReformDiff(
  resource: TaxReformResource,
  uuid: string
): Promise<TaxReformDiff> {
  const { data } = await api.V2.get<Envelope<Record<string, unknown>>>(
    `${BASE}/${resource}/${uuid}/diff`
  );
  const body = data.data ?? {};
  const fields = Array.isArray(body.fields) ? (body.fields as TaxReformDiffField[]) : [];
  return {
    standard: (body.standard as TaxReformRow | null) ?? null,
    mine: (body.mine as TaxReformRow | null) ?? null,
    fields,
  };
}

function toAdoptResult(body: Envelope<unknown>): TaxReformAdoptResult {
  const data = (body.data ?? {}) as Record<string, unknown>;
  const meta = asMeta(body.meta);
  const row =
    (data.row as TaxReformRow | undefined) ?? (data.uuid ? (data as TaxReformRow) : undefined);
  return {
    row,
    adopted: typeof data.adopted === 'number' ? data.adopted : undefined,
    before: (data.before ?? meta.before ?? null) as Record<string, unknown> | null,
    after: (data.after ?? meta.after ?? null) as Record<string, unknown> | null,
  };
}

export async function adoptTaxReformDefault(
  resource: TaxReformResource,
  uuid: string,
  reason: string
): Promise<TaxReformAdoptResult> {
  const { data } = await api.V2.post<Envelope<unknown>>(
    `${BASE}/${resource}/${uuid}/adopt-default`,
    { reason }
  );
  return toAdoptResult(data);
}

// Sem `uuids`, todas as linhas avisadas ("O padrão mudou") do recurso.
export async function adoptAllTaxReformDefaults(
  resource: TaxReformResource,
  reason: string,
  uuids?: string[]
): Promise<TaxReformAdoptResult> {
  const { data } = await api.V2.post<Envelope<unknown>>(`${BASE}/${resource}/adopt-default`, {
    reason,
    ...(uuids && uuids.length ? { uuids } : {}),
  });
  return toAdoptResult(data);
}

/** CST que forma par com a classe no padrão da GB (catálogo global `fiscal_ibs_cbs_cst_classifications`). */
export interface TaxReformStandardPairCst {
  code: string;
  description: string;
}

// Decisão do dono 19/12 (amarração CST x classe = A): o seletor de "Ligar CST" só oferece CST cujo par com a classe existe
// no padrão da GB. Fonte: `GET /fiscal/ibs-cbs/cst-classifications?classification_code=` (catálogo global, qualquer
// autenticado lê). `/tax-reform/options/pairs` não serve aqui: só devolve pares que JÁ têm regra ativa na empresa.
export async function listTaxReformStandardPairCsts(
  classificationCode: string
): Promise<TaxReformStandardPairCst[]> {
  const { data } = await api.V2.get<Envelope<Record<string, unknown>[] | null>>(
    '/fiscal/ibs-cbs/cst-classifications',
    { classification_code: classificationCode, per_page: 100 }
  );
  const seen = new Set<string>();
  const result: TaxReformStandardPairCst[] = [];
  (data.data ?? []).forEach((item) => {
    const cst = item?.cst as { code?: unknown; description?: unknown } | null | undefined;
    const code = cst?.code === undefined || cst?.code === null ? '' : String(cst.code);
    if (!code || seen.has(code)) return;
    seen.add(code);
    result.push({ code, description: cst?.description ? String(cst.description) : '' });
  });
  return result.sort((a, b) => a.code.localeCompare(b.code));
}

// Liga um CST à classe: cria a regra 5090 (par + vigência) em rascunho.
export async function linkTaxReformClassCst(
  classUuid: string,
  payload: { cst_code: string; valid_from: string; reason: string }
): Promise<TaxReformSaveResult> {
  const { data } = await api.V2.post<Envelope<TaxReformRow>>(
    `${BASE}/classes/${classUuid}/csts`,
    payload
  );
  return toSaveResult(data);
}

/** Resultado de "Desligar" CST da classe (`DELETE /tax-reform/classes/{uuid}/csts/{cst_code}`). */
export interface TaxReformUnlinkResult {
  cst_code: string;
  classification_code: string;
  /** Regras do par criadas pela empresa: EXCLUÍDAS. */
  deleted_rules: number;
  /** Regras do par vindas do padrão da GB: INATIVADAS (a atualização do padrão não as recria). */
  inactivated_rules: number;
}

// Decisão do dono 19/12 ("A"; Silvio 19/12, 0:49:44–0:53:03: "nunca cascade delete") + ajuste do dono 21/12: desligar
// EXCLUI as regras 5090 do par criadas pela empresa e INATIVA as que vieram do padrão da GB, só se ninguém usa o par.
// 200 "CST desligado da classe." com `{ cst_code, classification_code, deleted_rules, inactivated_rules }`. Recusas
// (422): `tax_reform.pair_in_use` com `errors.usages` (lido por `readTaxReformPairUsages`, em `taxReformErrors.ts`),
// `tax_reform.reason_required`, `tax_reform.protected_row` (par protegido, ex. 410 x 410014) e
// `tax_reform.default_pair_locked` (par padrão dos parâmetros). Motivo obrigatório no corpo.
export async function unlinkTaxReformClassCst(
  classUuid: string,
  cstCode: string,
  reason: string
): Promise<TaxReformUnlinkResult> {
  const { data } = await api.V2.delete(
    `${BASE}/classes/${classUuid}/csts/${encodeURIComponent(cstCode)}`,
    { data: { reason } }
  );
  const body = ((data as Envelope<Record<string, unknown>> | undefined)?.data ?? {}) as Record<
    string,
    unknown
  >;
  return {
    cst_code: String(body.cst_code ?? cstCode),
    classification_code: String(body.classification_code ?? ''),
    deleted_rules: asNumber(body.deleted_rules, 0),
    inactivated_rules: asNumber(body.inactivated_rules, 0),
  };
}

export async function getTaxReformSummary(): Promise<TaxReformSummary> {
  const { data } = await api.V2.get<Envelope<TaxReformSummary>>(`${BASE}/summary`);
  return data.data;
}

// Livro de alterações: a lista traz `changes` com `before/after` ou `old/new` (os dois formatos existem no projeto).
function normalizeHistoryChanges(value: unknown): TaxReformHistoryChange[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map((item) => ({
      field: String(item.field ?? ''),
      before: 'before' in item ? item.before : (item.old ?? null),
      after: 'after' in item ? item.after : (item.new ?? null),
    }));
}

function authorName(raw: Record<string, unknown>): string | null {
  const author = (raw.author ?? raw.by ?? raw.user) as
    { name?: string } | string | null | undefined;
  if (typeof author === 'string') return author;
  return author?.name ?? null;
}

export function normalizeHistoryEntry(raw: Record<string, unknown>): TaxReformHistoryEntry {
  const area = typeof raw.area === 'string' ? raw.area : null;
  const resource = (raw.resource ?? raw.table ?? null) as string | null;
  const event = typeof raw.event === 'string' ? raw.event : null;
  return {
    uuid: typeof raw.uuid === 'string' ? raw.uuid : null,
    resource,
    event,
    eventLabel: typeof raw.event_label === 'string' ? raw.event_label : null,
    changes: normalizeHistoryChanges(raw.changes),
    author: authorName(raw),
    reason: typeof raw.reason === 'string' ? raw.reason : null,
    createdAt: typeof raw.created_at === 'string' ? raw.created_at : null,
    restorable: raw.restorable === true,
    isDefaultUpdate: area === 'tax_reform_default_update' || event === 'default_update',
  };
}

function toHistoryPage(body: Envelope<Record<string, unknown>[] | null>): TaxReformHistoryPage {
  const items = (body.data ?? []).map(normalizeHistoryEntry);
  const meta = asMeta(body.meta);
  const pagination = asMeta(meta.pagination ?? meta);
  const total = asNumber(pagination.total ?? meta.total, items.length);
  const perPage = asNumber(pagination.per_page ?? meta.per_page, items.length);
  return {
    items,
    total,
    lastPage: asNumber(
      pagination.last_page ?? meta.last_page,
      perPage > 0 ? Math.max(1, Math.ceil(total / perPage)) : 1
    ),
  };
}

// Histórico de uma ou de todas as tabelas (filtro `resource`, `from`, `to`).
export async function listTaxReformHistory(
  params: TaxReformHistoryParams = {}
): Promise<TaxReformHistoryPage> {
  const { data } = await api.V2.get<Envelope<Record<string, unknown>[] | null>>(
    `${BASE}/history`,
    params
  );
  return toHistoryPage(data);
}

export async function listTaxReformRowHistory(
  resource: TaxReformResource,
  uuid: string,
  page = 1
): Promise<TaxReformHistoryPage> {
  const { data } = await api.V2.get<Envelope<Record<string, unknown>[] | null>>(
    `${BASE}/${resource}/${uuid}/history`,
    { page }
  );
  return toHistoryPage(data);
}

// Restaura uma alteração do histórico: a linha volta ao valor de antes dela (motivo obrigatório).
export async function restoreTaxReformChange(changeUuid: string, reason: string): Promise<void> {
  await api.V2.post(`/config-changes/${changeUuid}/restore`, { reason });
}

// ---------------------------------------------------------------------------- 05-H: regras de escolha (5110)

const asString = (value: unknown): string | null => (typeof value === 'string' ? value : null);

function normalizeCodeRef(value: unknown): TaxReformCodeRef | null {
  if (!value || typeof value !== 'object') return null;
  const source = value as Record<string, unknown>;
  if (source.code === undefined || source.code === null) return null;
  return {
    code: String(source.code),
    description: asString(source.description),
    name: asString(source.name),
  };
}

function normalizeOperationRule(value: unknown): TaxReformOperationRule | null {
  if (!value || typeof value !== 'object') return null;
  const source = value as Record<string, unknown>;
  const operation = source.operation as Record<string, unknown> | undefined;
  if (!operation || typeof operation.uuid !== 'string') return null;
  return {
    operation: {
      uuid: operation.uuid,
      code: String(operation.code ?? ''),
      name: String(operation.name ?? ''),
    },
    cfop: source.cfop === null || source.cfop === undefined ? null : String(source.cfop),
    active: source.active === true,
  };
}

// Tela 5110 para um par: o par com os nomes e as Operações com regra própria (só leitura). As quatro listas editáveis
// (NCM, grupo, destinatário, CFOP) vêm de `GET /tax-reform/{recurso}` com `cst_code` e `classification_code`, que
// paginam no servidor (são 3.127 linhas de NCM).
export async function getTaxReformChoice(params: TaxReformChoiceParams): Promise<TaxReformChoice> {
  const { data } = await api.V2.get<Envelope<Record<string, unknown>>>(`${BASE}/choice`, params);
  const body = data.data ?? {};
  const pair = (body.pair ?? {}) as Record<string, unknown>;
  const rules = Array.isArray(body.operation_rules) ? body.operation_rules : [];
  return {
    pair: {
      cst: normalizeCodeRef(pair.cst),
      classification: normalizeCodeRef(pair.classification),
    },
    operationRules: rules
      .map(normalizeOperationRule)
      .filter((rule): rule is TaxReformOperationRule => rule !== null),
  };
}

/**
 * Municípios do IBS municipal (5060): busca por NOME ou CÓDIGO IBGE, paginada (`tax-reform_view`/`edit`). Devolve a
 * forma que o seletor assíncrono paginado do projeto lê (`data.items`).
 * @param {TaxReformMunicipalityParams} params - `search`, `page`, `per_page`.
 * @return {Promise<{ data: { items: TaxReformMunicipality[] } }>} municípios da página.
 */
export async function listTaxReformMunicipalities(params: TaxReformMunicipalityParams = {}) {
  const { data } = await api.V2.get<Envelope<TaxReformMunicipality[] | null>>(
    `${BASE}/options/municipalities`,
    params
  );
  const items = (data.data ?? []).map((row) => ({
    ibge_code: Number(row.ibge_code),
    name: String(row.name ?? ''),
    uf: String(row.uf ?? ''),
  }));
  return { success: true, data: { items } };
}

function normalizeReachGroup(value: unknown): { total: number; items: TaxReformReachOperation[] } {
  const source = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const items = (Array.isArray(source.items) ? source.items : [])
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map((item) => ({
      uuid: String(item.uuid ?? ''),
      code: String(item.code ?? ''),
      name: String(item.name ?? ''),
    }));
  return { total: asNumber(source.total, items.length), items };
}

// Alcance da regra geral por CFOP antes de salvar: Operações alcançadas, as que têm regra própria e a venda comum.
export async function getTaxReformCfopReach(
  params: TaxReformReachParams
): Promise<TaxReformCfopReach> {
  const { data } = await api.V2.get<Envelope<Record<string, unknown>>>(
    `${BASE}/cfop-rules/reach`,
    params
  );
  const body = (data.data ?? {}) as Record<string, unknown>;
  const lists = (body.pair_has_lists ?? {}) as Record<string, unknown>;
  return {
    operationsReached: normalizeReachGroup(body.operations_reached),
    operationsWithOwnRule: normalizeReachGroup(body.operations_with_own_rule),
    isCommonSale: body.is_common_sale === true,
    pairHasLists: {
      ncm: lists.ncm === true,
      group: lists.group === true,
      recipient: lists.recipient === true,
    },
  };
}
