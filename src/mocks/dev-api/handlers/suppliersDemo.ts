// src/mocks/dev-api/handlers/suppliersDemo.ts
// -----------------------------------------------------------------------------
// DEV ONLY (não portar) — rotas da FICHA DO FORNECEDOR do protótipo (decisão do dono de 08/12/2026), sobre o
// cadastro único de fornecedores (`suppliersDemoStore.ts`). Só com `FISCAL_PROTOTYPE`.
//
//   GET  /prototype/suppliers            (search, status=active|inactive|all, category, person) — a lista
//   GET  /prototype/suppliers/:uuid      — a ficha: dados, produtos fornecidos, cotações e ordens, histórico
//   POST /prototype/suppliers            — cria (recusa como a tela, com a mesma frase)
//   PUT  /prototype/suppliers/:uuid      — grava a ficha (entra no histórico)
//   PUT  /prototype/suppliers/:uuid/enabled — ativar ou desativar
//
// "Produtos fornecidos" é a visão inversa dos vínculos da ficha do produto (D-50, `productFiscalDemo.ts`) e
// "Cotações e ordens" sai dos pedidos de compra (`purchaseOrdersDemo.ts`): nada é copiado para cá.
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { languageSupplierRecord } from '@/constants/languages/languagePtBr/languageSupplierRecord';

import type {
  SupplierRecordDetail,
  SupplierRow,
} from '@/pages/CadastrosBase/Fornecedores/prototype/supplierRecordService';
import { type ChangeValue, diffFields } from '@/utils/changeLogRules';
import {
  normalizeSupplierRecord,
  type SupplierRecordData,
  supplierMainCity,
  supplierRecordProblems,
} from '@/utils/supplierRecordRules';

import { demoChangeAuthor } from './changeLogDemo';
import { demoProductsOfSupplier } from './productFiscalDemo';
import { demoSupplierPurchases } from './purchaseOrdersDemo';
import {
  demoCreateSupplier,
  demoRecordSupplierChange,
  demoSaveSupplier,
  demoSupplier,
  demoSupplierHistory,
  demoSuppliers,
  type DemoSupplierRecord,
} from './suppliersDemoStore';

const TEXT = languageSupplierRecord;

const norm = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const parseBody = (body: unknown): Record<string, any> => {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, any>;
    } catch {
      return {};
    }
  }
  return (body ?? {}) as Record<string, any>;
};

const MISSING = { status: 404, body: null, asError: true, message: TEXT.header.notFound };

function toRow(s: DemoSupplierRecord): SupplierRow {
  return {
    uuid: s.uuid,
    code: s.data.code,
    name: s.data.name,
    nickname: s.data.nickname,
    person: s.data.person,
    document: s.data.document,
    city: supplierMainCity(s.data),
    categories: s.data.categories,
    products_count: demoProductsOfSupplier(s.uuid).length,
    is_enabled: s.data.is_enabled,
  };
}

export function demoSupplierDetail(uuid: string): SupplierRecordDetail | null {
  const found = demoSupplier(uuid);
  if (!found) return null;
  return {
    uuid: found.uuid,
    data: JSON.parse(JSON.stringify(found.data)) as SupplierRecordData,
    products: demoProductsOfSupplier(uuid).map((link) => ({
      product_uuid: link.product_uuid,
      product_code: link.product_code,
      product_description: link.product_description,
      product_enabled: link.product_enabled,
      supplier_code: link.supplier_code,
      unit: link.unit,
      conversion: link.conversion,
      factor: link.factor,
      is_default: link.is_default,
    })),
    purchases: demoSupplierPurchases(uuid),
    history: demoSupplierHistory(uuid),
    updated_at: found.updated_at,
    updated_by: found.updated_by,
  };
}

/** Lista de fornecedores com os filtros da tela (padrão: só os ativos). */
export function demoSupplierRows(params: Record<string, any> = {}): SupplierRow[] {
  const search = norm(params.search);
  const digits = String(params.search ?? '').replace(/\D/g, '');
  const status = params.status ?? 'active';
  return demoSuppliers()
    .map(toRow)
    .filter((row) => {
      if (status === 'active' && !row.is_enabled) return false;
      if (status === 'inactive' && row.is_enabled) return false;
      if (params.category && !row.categories.includes(params.category)) return false;
      if (params.person && row.person !== params.person) return false;
      if (!search) return true;
      const text = norm(`${row.code} ${row.name} ${row.nickname ?? ''} ${row.city ?? ''}`);
      return text.includes(search) || (digits.length >= 3 && (row.document ?? '').replace(/\D/g, '').includes(digits));
    });
}

/** A ficha recusada: a primeira frase (a mesma da tela) e as frases por campo. */
function refusal(data: SupplierRecordData, ownUuid: string | null) {
  const problems = supplierRecordProblems(data);
  const errors: Record<string, string[]> = Object.fromEntries(
    Object.entries(problems).map(([key, problem]) => [key, [TEXT.problems[problem]]])
  );
  const digits = (data.document ?? '').replace(/\D/g, '');
  const repeated =
    !!digits &&
    demoSuppliers().some((s) => s.uuid !== ownUuid && (s.data.document ?? '').replace(/\D/g, '') === digits);
  if (repeated && !errors.document) errors.document = [TEXT.problems.duplicated_document];
  const first = Object.values(errors)[0]?.[0];
  return first ? { status: 422, body: null, asError: true, message: first, errors } : null;
}

/** O que entra no histórico: os campos simples da ficha e quantos endereços, contatos e contas há. */
const flat = (data: SupplierRecordData): Record<string, ChangeValue> => ({
  name: data.name,
  nickname: data.nickname,
  document: data.document,
  state_registration: data.state_registration_exempt ? TEXT.general.exempt : data.state_registration,
  tax_regime: data.tax_regime ? TEXT.regimes[data.tax_regime] : null,
  categories: data.categories.map((c) => TEXT.categories[c]).join(', ') || null,
  email: data.email,
  phone: data.phone,
  is_enabled: data.is_enabled,
  addresses: data.addresses.length,
  contacts: data.contacts.length,
  quotation_contact: data.contacts.find((c) => c.receives_quotation)?.name ?? null,
  'commercial.payment_terms': data.commercial.payment_terms,
  'commercial.lead_time_days': data.commercial.lead_time_days,
  'commercial.freight': data.commercial.freight,
  'commercial.minimum_order': data.commercial.minimum_order,
  'commercial.accepts_partial': data.commercial.accepts_partial,
  bank_accounts: data.bank_accounts.length,
});

function recordChange(uuid: string, before: SupplierRecordData | null, after: SupplierRecordData) {
  const changes = before
    ? diffFields(flat(before), flat(after))
    : [{ field: 'name', before: null, after: after.name }];
  if (changes.length === 0) return;
  const at = new Date().toISOString();
  demoRecordSupplierChange({
    record_uuid: uuid,
    record_label: `${demoSupplier(uuid)?.data.code ?? ''} · ${after.name}`,
    changes,
    author: demoChangeAuthor(),
    at,
    effective_from: at.slice(0, 10),
    reason: null,
  });
}

export const suppliersDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/suppliers$/,
    handler: ({ params }) => ({ body: demoSupplierRows(params) }),
  },
  {
    method: 'post',
    pattern: /^\/prototype\/suppliers$/,
    handler: ({ body }) => {
      const data = normalizeSupplierRecord(parseBody(body).data as SupplierRecordData);
      const refused = refusal(data, null);
      if (refused) return refused;
      const created = demoCreateSupplier(data, demoChangeAuthor().name);
      recordChange(created.uuid, null, created.data);
      return { status: 201, body: demoSupplierDetail(created.uuid) };
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/suppliers\/([^/]+)\/enabled$/,
    handler: ({ match, body }) => {
      const found = demoSupplier(match[1]);
      if (!found) return MISSING;
      const before = found.data;
      const next = { ...before, is_enabled: parseBody(body).is_enabled === true };
      demoSaveSupplier(found.uuid, next, demoChangeAuthor().name);
      recordChange(found.uuid, before, next);
      return { body: demoSupplierDetail(found.uuid) };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/suppliers\/([^/]+)$/,
    handler: ({ match }) => {
      const detail = demoSupplierDetail(match[1]);
      return detail ? { body: detail } : MISSING;
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/suppliers\/([^/]+)$/,
    handler: ({ match, body }) => {
      const found = demoSupplier(match[1]);
      if (!found) return MISSING;
      const data = normalizeSupplierRecord(parseBody(body).data as SupplierRecordData);
      const refused = refusal(data, found.uuid);
      if (refused) return refused;
      const before = found.data;
      demoSaveSupplier(found.uuid, data, demoChangeAuthor().name);
      recordChange(found.uuid, before, data);
      return { body: demoSupplierDetail(found.uuid) };
    },
  },
];
