// src/mocks/dev-api/handlers/taxExceptionsDemo.ts
// -----------------------------------------------------------------------------
// DEV ONLY (não portar) — PROTÓTIPO FISCAL, onda F5 (03/12/2026): Regras Fiscais como CAMADA DE EXCEÇÃO (T-07
// alternativa A, ESP-10; recomendação D-03 aplicada). Ligado por `FISCAL_PROTOTYPE`. Tudo em memória (recarregar a
// página volta ao início). Nomes fictícios; códigos oficiais com a descrição oficial.
//
// Exceções de demonstração (situação em relação a hoje):
//   - "Diferimento do ICMS — soja em grão (TO)": ATIVA; soja em grão, UF TO, todas as Operações, CST 51 (é a que a
//     Operação mostra na prévia do item, "Da exceção");
//   - "Isenção de PIS e COFINS — venda de milho (safra 25/26)": ENCERRADA (fim em 31/07/2026);
//   - "Redução de base do ICMS — adubo NPK (TO)": AGENDADA (começa daqui a 4 semanas);
//   - "Isenção do ICMS — ração para cães (GO)": DESATIVADA;
//   - "Alíquota zero de PIS e COFINS — insumos agrícolas": AGENDADA (começa daqui a 2 semanas), pelo GRUPO de
//     produto "Insumos agrícolas" (escopo por grupo, 07/12/2026).
// O universo do escopo vem das fontes únicas: produtos (`productFiscalDemo`), grupos de produto
// (`productGroupsDemoStore`), Operações ativas (`fiscalOperationsDemo`) e UFs dos emissores (`issuersDemo`).
//
// 07/12/2026 (decisões do dono): a exceção em vigor passa a valer na nota e vence a regra da Operação por UF, que
// vence o produto e o grupo (`taxPrecedence.ts`; a nota e a prévia da Operação leem `demoTaxExceptions`); o escopo
// aceita grupo de produto; o conflito só existe quando os campos de tributação se sobrepõem.
//
// Recusa o mesmo que a tela, com a mesma frase (critério geral 11; `taxExceptionForm.ts`): nome vazio ou repetido,
// nenhum valor, código fora da lista ou do contexto (C-02), fim antes do início ou no passado, conflito de escopo
// (ESP-10, regra 3) e, pelo registro de alterações, motivo vazio e vigência passada (ESP-04, regras 2 e 3).
// Na criação, o início da exceção é o "Vale a partir de" do diálogo (premissa PF5-30); na edição, a mudança vale na
// hora e a vigência escolhida fica no histórico (premissa PF5-31, como na F4).
//
// Rotas:
//   GET  /prototype/tax-exceptions                 (search, status=active|scheduled|ended|inactive)
//   GET  /prototype/tax-exceptions/options
//   POST /prototype/tax-exceptions/preview         { uuid?, scope, values?, is_enabled, valid_from, valid_until }
//   GET  /prototype/tax-exceptions/:uuid
//   POST /prototype/tax-exceptions                 { exception, reason, effective_from }
//   PUT  /prototype/tax-exceptions/:uuid           { exception, reason, effective_from }
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { languageFiscalKit } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageFiscalOperations } from '@/constants/languages/languagePtBr/languageFiscalOperations';
import { languageTaxExceptions } from '@/constants/languages/languagePtBr/languageTaxExceptions';

import {
  conflictMessage,
  exceptionTaxFields,
  firstTaxExceptionMessage,
  sanitizeExceptionValues,
  scopeDirection,
  scopeRegimes,
  TAX_FIELD_KIND,
  taxExceptionFormErrors,
  type TaxExceptionFormErrors,
} from '@/pages/BaseRegistrations/TaxRules/prototype/taxExceptionForm';
import { FISCAL_PRODUCT_TYPES, type FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import type {
  TaxExceptionDetail,
  TaxExceptionEditable,
  TaxExceptionOptions,
  TaxExceptionPreview,
  TaxExceptionRow,
  TaxExceptionStatus,
} from '@/pages/Fiscal/prototype/taxExceptionService';
import { type ChangeLogEntry, type ChangeValue, diffFields } from '@/utils/changeLogRules';
import { type FiscalCodeEntry, fiscalCodeLabel, todayYmd } from '@/utils/fiscalCodeRules';
import { addDaysYmd } from '@/utils/issuerActivation';
import {
  affectedItems,
  EMPTY_EXCEPTION_SCOPE,
  exceptionConflicts,
  exceptionStatus,
  scopeGroups,
  type ScopeUniverse,
  type TaxExceptionLike,
  type TaxExceptionScope,
} from '@/utils/taxExceptionScope';
import { TAX_FIELDS, type TaxField, type TaxValues } from '@/utils/taxPrecedence';

import { DEMO_CHANGE_AUTHOR, recordDemoChange, seedDemoChanges } from './changeLogDemo';
import { DEMO_FISCAL_CATALOGS } from './fiscalCatalogsDemo';
import { demoOperations, demoOperationTypeByUuid } from './fiscalOperationsDemo';
import { demoFiscalIssuers, demoIssuerUfs } from './issuersDemo';
import { demoFiscalProducts } from './productFiscalDemo';
import { DEMO_GROUP_UUIDS, demoProductGroups } from './productGroupsDemoStore';

const PT = languageTaxExceptions;
const TEXTS = { exc: languageTaxExceptions, kit: languageFiscalKit };
const PRODUCT_TYPE_LABEL = languageFiscalOperations.options.productType;

interface DemoTaxException extends TaxExceptionLike {
  description: string | null;
}

const exceptionUuid = (n: number) => `0f5e0000-0000-4000-8000-${String(n).padStart(12, '0')}`;
/** Produtos de `productFiscalDemo.ts` (mesmo formato de uuid). */
const productUuid = (n: number) => `0f4d0000-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** Uuids das exceções de demonstração (testes e conferência no navegador). */
export const DEMO_TAX_EXCEPTION = {
  sojaTo: exceptionUuid(1),
  milhoEnded: exceptionUuid(2),
  npkScheduled: exceptionUuid(3),
  racaoInactive: exceptionUuid(4),
  insumosGroup: exceptionUuid(5),
} as const;

const scope = (over: Partial<TaxExceptionScope>): TaxExceptionScope => ({ ...EMPTY_EXCEPTION_SCOPE, ...over });

function initial(): DemoTaxException[] {
  const today = todayYmd();
  return [
    {
      uuid: DEMO_TAX_EXCEPTION.sojaTo,
      name: 'Diferimento do ICMS — soja em grão (TO)',
      description: 'Soja em grão produzida nas fazendas do Tocantins.',
      is_enabled: true,
      scope: scope({ product_uuids: [productUuid(1)], ufs: ['TO'] }),
      valid_from: '2026-11-20',
      valid_until: null,
      values: { icms_cst: '51' },
    },
    {
      uuid: DEMO_TAX_EXCEPTION.milhoEnded,
      name: 'Isenção de PIS e COFINS — venda de milho (safra 25/26)',
      description: null,
      is_enabled: true,
      scope: scope({ product_uuids: [productUuid(2)], operation_uuids: ['demo-op-015'] }),
      valid_from: '2026-02-01',
      valid_until: '2026-07-31',
      values: { pis_cst: '07', cofins_cst: '07' },
    },
    {
      uuid: DEMO_TAX_EXCEPTION.npkScheduled,
      name: 'Redução de base do ICMS — adubo NPK (TO)',
      description: null,
      is_enabled: true,
      scope: scope({ product_uuids: [productUuid(8)], ufs: ['TO'] }),
      valid_from: addDaysYmd(today, 28),
      valid_until: null,
      values: { icms_cst: '20', icms_rate: 12 },
    },
    {
      uuid: DEMO_TAX_EXCEPTION.racaoInactive,
      name: 'Isenção do ICMS — ração para cães (GO)',
      description: null,
      is_enabled: false,
      scope: scope({ product_uuids: [productUuid(9)], ufs: ['GO'] }),
      valid_from: '2026-09-01',
      valid_until: null,
      values: { icms_csosn: '400' },
    },
    {
      uuid: DEMO_TAX_EXCEPTION.insumosGroup,
      name: 'Alíquota zero de PIS e COFINS — insumos agrícolas',
      description: 'Vale para todo produto do grupo Insumos agrícolas.',
      is_enabled: true,
      scope: scope({ product_group_uuids: [DEMO_GROUP_UUIDS.insumos] }),
      valid_from: addDaysYmd(today, 14),
      valid_until: null,
      values: { pis_cst: '06', cofins_cst: '06' },
    },
  ];
}

let exceptions: DemoTaxException[] = initial();
let counter = exceptions.length;
let seeded = false;

const clone = (e: DemoTaxException): DemoTaxException => ({
  ...e,
  scope: {
    product_uuids: [...e.scope.product_uuids],
    product_types: [...e.scope.product_types],
    product_group_uuids: [...scopeGroups(e.scope)],
    operation_uuids: [...e.scope.operation_uuids],
    ufs: [...e.scope.ufs],
  },
  values: { ...e.values },
});

const find = (uuid: string) => exceptions.find((e) => e.uuid === uuid);
const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name, 'pt-BR');

// ---- universo do escopo (fontes únicas) -------------------------------------------------------------------------

function operationRefs(): { uuid: string; name: string; direction: 'entrada' | 'saida' | null }[] {
  return demoOperations()
    .filter((o) => o.is_enabled)
    .map((o) => ({ uuid: o.uuid, name: o.name, direction: demoOperationTypeByUuid(o.operation_type_uuid)?.direction ?? null }))
    .sort(byName);
}

function universe(): ScopeUniverse {
  return {
    products: demoFiscalProducts().map((p) => ({ uuid: p.uuid, name: p.name, product_type: p.product_type, group_uuid: p.group_uuid ?? null })),
    operations: operationRefs().map(({ uuid, name }) => ({ uuid, name })),
    ufs: demoIssuerUfs().map((u) => u.uf),
  };
}

const allEntries = (): FiscalCodeEntry[] => Object.values(DEMO_FISCAL_CATALOGS).flat();

/** Notas em digitação dos emissores das UFs afetadas (impacto, C-03; premissa PF5-33). */
const draftsIn = (ufs: readonly string[]) => demoFiscalIssuers().filter((i) => ufs.includes(i.uf)).reduce((sum, i) => sum + i.draft_invoices, 0);

// ---- leitura -----------------------------------------------------------------------------------------------------

const status = (e: DemoTaxException, today = todayYmd()): TaxExceptionStatus => exceptionStatus(e, today);

function toRow(e: DemoTaxException): TaxExceptionRow {
  const affected = affectedItems(e.scope, universe());
  return {
    uuid: e.uuid,
    name: e.name,
    scope: clone(e).scope,
    affected: { products: affected.products.length, operations: affected.operations.length, ufs: affected.ufs.length },
    valid_from: e.valid_from,
    valid_until: e.valid_until,
    status: status(e),
    values: { ...e.values },
  };
}

function toDetail(e: DemoTaxException): TaxExceptionDetail {
  const copy = clone(e);
  const affected = affectedItems(e.scope, universe());
  return {
    uuid: copy.uuid,
    name: copy.name,
    description: copy.description,
    scope: copy.scope,
    values: copy.values,
    valid_from: copy.valid_from,
    valid_until: copy.valid_until,
    is_enabled: copy.is_enabled,
    status: status(e),
    affected,
    draft_invoices: draftsIn(affected.ufs),
  };
}

// ---- histórico (valores legíveis) --------------------------------------------------------------------------------

const HISTORY_FIELDS = [
  'name',
  'description',
  'products',
  'product_groups',
  'product_types',
  'operations',
  'ufs',
  ...TAX_FIELDS,
  'valid_from',
  'valid_until',
  'is_enabled',
];

const ymdToBr = (ymd: string) => ymd.split('-').reverse().join('/');

function codeText(field: TaxField, value: TaxValues[TaxField]): ChangeValue {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  if (field === 'icms_rate') return PT.detail.rateValue.replace('{rate}', Number(value).toLocaleString('pt-BR'));
  const kind = TAX_FIELD_KIND[field];
  const entry = DEMO_FISCAL_CATALOGS[kind]?.find((c) => c.code === String(value));
  return entry ? fiscalCodeLabel(entry) : String(value);
}

function readable(e: Pick<DemoTaxException, 'name' | 'description' | 'scope' | 'values' | 'valid_from' | 'valid_until' | 'is_enabled'>) {
  const u = universe();
  const products = e.scope.product_uuids.map((uuid) => u.products.find((p) => p.uuid === uuid)?.name ?? uuid);
  const types = e.scope.product_types.map((type) => PRODUCT_TYPE_LABEL[type]);
  const groups = scopeGroups(e.scope).map((uuid) => demoProductGroups().find((g) => g.uuid === uuid)?.description ?? uuid);
  const noProductFilter = !products.length && !types.length && !groups.length;
  const operations = e.scope.operation_uuids.map((uuid) => operationName(uuid));
  const out: Record<string, ChangeValue> = {
    name: e.name,
    description: e.description,
    products: products.length ? products.join(', ') : noProductFilter ? PT.summary.allProducts : null,
    product_groups: groups.length ? groups.join(', ') : null,
    product_types: types.length ? types.join(', ') : noProductFilter ? PT.summary.allProductTypes : null,
    operations: operations.length ? operations.join(', ') : PT.summary.allOperations,
    ufs: e.scope.ufs.length ? [...e.scope.ufs].sort().join(', ') : PT.summary.allUfs,
    valid_from: ymdToBr(e.valid_from),
    valid_until: e.valid_until ? ymdToBr(e.valid_until) : PT.detail.noEnd,
    is_enabled: e.is_enabled ? PT.historyValues.enabled : PT.historyValues.disabled,
  };
  for (const field of TAX_FIELDS) out[field] = codeText(field, e.values[field]);
  return out;
}

/** Nome da Operação (também as desativadas, para o histórico continuar legível). */
function operationName(uuid: string): string {
  return demoOperations().find((o) => o.uuid === uuid)?.name ?? uuid;
}

const historyEntry = (
  e: DemoTaxException,
  before: Record<string, ChangeValue>,
  after: Record<string, ChangeValue>,
  at: string,
  reason: string
): Omit<ChangeLogEntry, 'uuid'> => ({
  area: 'tax_rule',
  record_uuid: e.uuid,
  record_label: e.name,
  changes: diffFields(before, after, HISTORY_FIELDS),
  author: DEMO_CHANGE_AUTHOR,
  at,
  effective_from: at.slice(0, 10),
  reason,
});

/** Histórico inicial: criação da exceção ativa e uma edição, criação da encerrada e a desativação. */
function seedHistory() {
  if (seeded) return;
  seeded = true;
  const soja = find(DEMO_TAX_EXCEPTION.sojaTo);
  const milho = find(DEMO_TAX_EXCEPTION.milhoEnded);
  const racao = find(DEMO_TAX_EXCEPTION.racaoInactive);
  const entries: Omit<ChangeLogEntry, 'uuid'>[] = [];
  if (soja) {
    const created = readable({ ...soja, description: null });
    entries.push(historyEntry(soja, {}, created, '2026-11-20T12:10:00.000Z', 'Diferimento da soja em grão nas saídas do Tocantins, conferido com o contador.'));
    entries.push(historyEntry(soja, created, readable(soja), '2026-11-27T15:45:00.000Z', 'Descrição pedida pelo contador.'));
  }
  if (milho) {
    entries.push(historyEntry(milho, {}, readable(milho), '2026-01-28T10:00:00.000Z', 'Isenção da safra 25/26, até o fim do embarque.'));
  }
  if (racao) {
    const active = readable({ ...racao, is_enabled: true });
    entries.push(historyEntry(racao, {}, active, '2026-08-25T09:30:00.000Z', 'Ração vendida na loja da fazenda em Goiás.'));
    entries.push(historyEntry(racao, active, readable(racao), '2026-10-02T16:20:00.000Z', 'A loja deixou de vender ração.'));
  }
  seedDemoChanges(entries);
}

// ---- escrita -----------------------------------------------------------------------------------------------------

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

const MISSING = { status: 404, body: null, asError: true, message: PT.errors.notFound };
const refuse = (message: string, errors: Record<string, string[]> | null = null) => ({ status: 422, body: null, asError: true, message, errors });

const strings = (value: unknown) => (Array.isArray(value) ? [...new Set(value.map((v) => String(v ?? '').trim()).filter(Boolean))] : []);

function readScope(raw: unknown): TaxExceptionScope {
  const body = (raw ?? {}) as Record<string, unknown>;
  return {
    product_uuids: strings(body.product_uuids),
    product_types: strings(body.product_types).filter((t): t is FiscalProductType => (FISCAL_PRODUCT_TYPES as string[]).includes(t)),
    product_group_uuids: strings(body.product_group_uuids),
    operation_uuids: strings(body.operation_uuids),
    ufs: strings(body.ufs).map((uf) => uf.toUpperCase()),
  };
}

const ymd = (value: unknown): string | null => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null);

/** O que a tela mandou, só com as chaves editáveis; valores só dos campos que valem para o escopo. */
function readEditable(raw: unknown): TaxExceptionEditable {
  const body = (raw ?? {}) as Record<string, any>;
  const parsedScope = readScope(body.scope);
  const fields = fieldsFor(parsedScope);
  return {
    name: String(body.name ?? '').trim(),
    description: String(body.description ?? '').trim() || null,
    scope: parsedScope,
    values: sanitizeExceptionValues((body.values ?? {}) as TaxValues, fields),
    valid_until: ymd(body.valid_until),
    is_enabled: body.is_enabled !== false,
  };
}

function fieldsFor(target: TaxExceptionScope): TaxField[] {
  return exceptionTaxFields(scopeRegimes(target.ufs, demoIssuerUfs()), scopeDirection(target.operation_uuids, operationRefs()));
}

/** Recusa do formulário ou do conflito (a mesma frase da tela); `null` = pode gravar. */
function problemOf(next: TaxExceptionEditable, ctx: { uuid: string | null; valid_from: string; until_changed: boolean }) {
  const target = { ...next.scope };
  const errors: TaxExceptionFormErrors = taxExceptionFormErrors(
    {
      name: next.name,
      values: next.values,
      fields: fieldsFor(target),
      direction: scopeDirection(target.operation_uuids, operationRefs()),
      valid_from: ctx.valid_from,
      valid_until: next.valid_until,
      until_changed: ctx.until_changed,
      other_names: exceptions.filter((e) => e.uuid !== ctx.uuid).map((e) => e.name),
      entries: allEntries(),
      today: todayYmd(),
    },
    TEXTS
  );
  const message = firstTaxExceptionMessage(errors);
  if (message) {
    const fields: Record<string, string[]> = {};
    for (const [key, value] of Object.entries(errors)) if (value) fields[key] = [value];
    return refuse(message, fields);
  }
  const conflicts = exceptionConflicts(
    // Com os valores: só conflita quando as duas mexem no mesmo campo (07/12/2026).
    { uuid: ctx.uuid ?? '', is_enabled: next.is_enabled, scope: next.scope, values: next.values, valid_from: ctx.valid_from, valid_until: next.valid_until },
    exceptions,
    universe()
  );
  if (conflicts.length) return refuse(conflictMessage(conflicts[0], PT.errors.conflict), { scope: [PT.conflict.reason] });
  return null;
}

// ---- acesso para a Operação completa (`operationFiscalDemo.ts`) -------------------------------------------------

/** Todas as exceções (ativas e inativas), no formato da regra pura, para a ordem da tributação. */
export function demoTaxExceptions(): TaxExceptionLike[] {
  seedHistory();
  return exceptions.map(clone);
}

/** As exceções cujo escopo inclui a Operação (explícita ou "todas"), em ordem de nome, com a situação de hoje. */
export function demoExceptionsCoveringOperation(
  operationUuid: string
): { uuid: string; name: string; status: 'active' | 'scheduled' | 'ended' | 'inactive' }[] {
  return exceptions
    .filter((e) => !e.scope.operation_uuids.length || e.scope.operation_uuids.includes(operationUuid))
    .map((e) => ({ uuid: e.uuid, name: e.name, status: status(e) }))
    .sort(byName);
}

/** Volta ao começo (testes). */
export function resetTaxExceptionsDemo(): void {
  exceptions = initial();
  counter = exceptions.length;
}

// ---- rotas ---------------------------------------------------------------------------------------------------------

const UUID = '([0-9a-f-]{36})';

export const taxExceptionsDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/tax-exceptions$/,
    handler: ({ params }) => {
      seedHistory();
      const search = norm(params.search);
      const wanted = params.status as TaxExceptionStatus | undefined;
      const rows = exceptions
        .filter((e) => !search || norm(`${e.name} ${e.description ?? ''}`).includes(search))
        .map(toRow)
        .filter((row) => !wanted || row.status === wanted)
        .sort(byName);
      return { body: rows };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/tax-exceptions\/options$/,
    handler: () => {
      const options: TaxExceptionOptions = {
        products: demoFiscalProducts().map((p) => ({ uuid: p.uuid, name: p.name, product_type: p.product_type })),
        product_groups: demoProductGroups().map((g) => ({ uuid: g.uuid, name: g.description })),
        operations: operationRefs(),
        ufs: demoIssuerUfs().map((u) => u.uf),
        uf_regimes: demoIssuerUfs(),
        exception_names: exceptions.map((e) => ({ uuid: e.uuid, name: e.name })).sort(byName),
      };
      return { body: options };
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/tax-exceptions\/preview$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const target = readScope(input.scope);
      const affected = affectedItems(target, universe());
      const preview: TaxExceptionPreview = {
        affected,
        conflicts: exceptionConflicts(
          {
            uuid: String(input.uuid ?? ''),
            is_enabled: input.is_enabled !== false,
            scope: target,
            // A tela manda os valores do rascunho: sem campo em comum, não há conflito.
            ...(input.values && typeof input.values === 'object' ? { values: input.values as TaxValues } : {}),
            valid_from: ymd(input.valid_from) ?? todayYmd(),
            valid_until: ymd(input.valid_until),
          },
          exceptions,
          universe()
        ),
        draft_invoices: draftsIn(affected.ufs),
      };
      return { body: preview };
    },
  },
  {
    method: 'get',
    pattern: new RegExp(`^\\/prototype\\/tax-exceptions\\/${UUID}$`),
    handler: ({ match }) => {
      seedHistory();
      const found = find(match[1]);
      return found ? { body: toDetail(found) } : MISSING;
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/tax-exceptions$/,
    handler: ({ body }) => {
      seedHistory();
      const input = parseBody(body);
      const next = readEditable(input.exception);
      const validFrom = ymd(input.effective_from) ?? todayYmd();
      const refused = problemOf(next, { uuid: null, valid_from: validFrom, until_changed: true });
      if (refused) return refused;
      counter += 1;
      const created: DemoTaxException = { uuid: exceptionUuid(counter), ...next, valid_from: validFrom };
      const recorded = recordDemoChange({
        area: 'tax_rule',
        record_uuid: created.uuid,
        record_label: created.name,
        before: {},
        after: readable(created),
        fields: HISTORY_FIELDS,
        reason: input.reason ?? null,
        effective_from: validFrom,
      });
      if ('error' in recorded) {
        counter -= 1;
        return refuse(recorded.error);
      }
      exceptions = [...exceptions, created];
      return { status: 201, body: toDetail(created) };
    },
  },
  {
    method: 'put',
    pattern: new RegExp(`^\\/prototype\\/tax-exceptions\\/${UUID}$`),
    handler: ({ match, body }) => {
      seedHistory();
      const current = find(match[1]);
      if (!current) return MISSING;
      const input = parseBody(body);
      const next = readEditable(input.exception);
      const refused = problemOf(next, { uuid: current.uuid, valid_from: current.valid_from, until_changed: next.valid_until !== current.valid_until });
      if (refused) return refused;
      const updated: DemoTaxException = { ...current, ...next, valid_from: current.valid_from };
      const recorded = recordDemoChange({
        area: 'tax_rule',
        record_uuid: current.uuid,
        record_label: updated.name,
        before: readable(current),
        after: readable(updated),
        fields: HISTORY_FIELDS,
        reason: input.reason ?? null,
        effective_from: input.effective_from ?? todayYmd(),
      });
      if ('error' in recorded) return refuse(recorded.error);
      exceptions = exceptions.map((e) => (e.uuid === current.uuid ? updated : e));
      return { body: toDetail(updated) };
    },
  },
];
