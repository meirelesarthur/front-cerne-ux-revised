// src/pages/Fiscal/prototype/chartOfAccountsService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F3, 02/12/2026; não portar enquanto a API não existir) — chamadas do plano de contas:
// o Plano de Contas do contratante (T-30) e o Catálogo do plano de contas da plataforma (T-31), ESP-32. Só
// existem no simulador (`mocks/dev-api/handlers/chartOfAccountsDemo.ts`), com `FISCAL_PROTOTYPE`. Na API de
// verdade: `/plan-accounts` com a origem de cada conta (conta do catálogo de que veio e a marca de mexida), os
// avisos do catálogo, "voltar ao padrão" e a importação com prévia; e a área da plataforma para o catálogo, com
// rascunho, prévia do alcance, publicação e histórico (API-38).
// -----------------------------------------------------------------------------

import { useQuery } from '@tanstack/react-query';

import api from '@/services/api';

import type { ImportPreview } from '@/utils/accountImportPreview';
import type { AccountClass, AccountNature, CatalogNotice, ReachPreview, RevertProblem } from '@/utils/chartOfAccountsSync';

import type { Response, ResponsePagination } from '@/@types/response-api';

export const PLAN_ACCOUNTS_ROUTE = '/cadastros-base/plano-de-contas';
export const CATALOG_ROUTE = '/configuracoes/catalogo-plano-de-contas';

const BASE = '/prototype/chart-of-accounts';
const CATALOG_BASE = '/prototype/chart-of-accounts-catalog';

export const chartQueryKey = {
  accounts: 'prototype-chart-accounts',
  account: 'prototype-chart-account',
  notices: 'prototype-chart-notices',
  nextCode: 'prototype-chart-next-code',
  catalog: 'prototype-chart-catalog',
  draft: 'prototype-chart-catalog-draft',
  publications: 'prototype-chart-catalog-publications',
} as const;

/** De onde vem a conta: do catálogo sem mexida ("Padrão Cerne"), do catálogo mexida, ou criada pela empresa. */
export type AccountOrigin = 'catalog' | 'customized' | 'own';

export interface CodeName {
  uuid: string;
  code: string;
  name: string;
}

export interface AccountValues {
  code: string;
  name: string;
  nature: AccountNature;
  active: boolean;
}

export interface AccountRow {
  uuid: string;
  code: string;
  name: string;
  depth: number;
  class: AccountClass;
  nature: AccountNature;
  active: boolean;
  origin: AccountOrigin;
  /** Categorias financeiras ligadas (só analítica). */
  categories: CodeName[];
  /** Categorias ligadas + lançamentos: em uso, só desativa (ESP-32, regra 4). */
  usage_count: number;
  children_count: number;
}

export interface AccountDetail extends AccountRow {
  parent: CodeName | null;
  /** Os dados do catálogo, quando a conta veio dele e foi mexida (para "Voltar ao padrão"). */
  catalog_values: AccountValues | null;
  /** Por que não pode voltar ao padrão; `null` = pode. */
  revert_problem: RevertProblem | null;
  usage: { categories: CodeName[]; entries: number; children: number };
}

export interface AccountNoticeView extends CatalogNotice {
  uuid: string;
  publication: number;
  at: string;
  /** Grupo onde criar à mão (o grupo da conta ou o mais próximo que existe). */
  create_parent_uuid: string | null;
}

export interface AccountFilter {
  search?: string;
  origin?: 'catalog' | 'custom';
}

export interface AccountSavePayload {
  name?: string;
  nature?: AccountNature;
  reason: string | null;
  effective_from: string;
}

export interface AccountCreatePayload {
  parent_uuid: string;
  name: string;
  nature: AccountNature | null;
  /** Aviso do catálogo que a conta criada à mão resolve. */
  from_notice?: string | null;
  reason: string | null;
  effective_from: string;
}

export interface NextAccountCode {
  parent: CodeName;
  code: string;
  class: AccountClass;
  notice: { uuid: string; code: string; name: string; nature: AccountNature } | null;
}

export interface ImportResult {
  created: number;
  updated: number;
  deleted: number;
  deactivated: number;
}

type ListEnvelope<T> = { success: boolean; message: string; data: T[]; meta?: { total: number; per_page: number; current_page: number; last_page: number } };

function toGrid<T>(data: ListEnvelope<T>): ResponsePagination<T[]> {
  return {
    success: data.success,
    message: data.message,
    data: {
      items: data.data,
      pagination: {
        total: data.meta?.total ?? data.data.length,
        count: data.data.length,
        per_page: data.meta?.per_page ?? data.data.length,
        current_page: data.meta?.current_page ?? 1,
        total_pages: data.meta?.last_page ?? 1,
      },
    },
  };
}

// ---- Plano do contratante (T-30) ---------------------------------------------------------------------

export async function listAccounts(params: { page?: number; per_page?: number } & AccountFilter) {
  const { data } = await api.V2.get<ListEnvelope<AccountRow>>(BASE, {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
    origin: params.origin || undefined,
  });
  return toGrid(data);
}

export async function getAccount(uuid: string): Promise<AccountDetail> {
  const { data } = await api.V2.get<Response<AccountDetail>>(`${BASE}/${uuid}`);
  return data.data;
}

export async function createAccount(payload: AccountCreatePayload): Promise<AccountDetail> {
  const { data } = await api.V2.post<Response<AccountDetail>>(BASE, payload);
  return data.data;
}

export async function updateAccount(uuid: string, payload: AccountSavePayload): Promise<AccountDetail> {
  const { data } = await api.V2.put<Response<AccountDetail>>(`${BASE}/${uuid}`, payload);
  return data.data;
}

export async function setAccountActive(uuid: string, active: boolean): Promise<AccountDetail> {
  const { data } = await api.V2.post<Response<AccountDetail>>(`${BASE}/${uuid}/status`, { active });
  return data.data;
}

export async function deleteAccount(uuid: string): Promise<void> {
  await api.V2.delete(`${BASE}/${uuid}`);
}

/** "Voltar ao padrão" (ESP-32, regra 9). */
export async function revertAccount(uuid: string): Promise<AccountDetail> {
  const { data } = await api.V2.post<Response<AccountDetail>>(`${BASE}/${uuid}/revert`, {});
  return data.data;
}

/** Código e classe que o sistema dá à conta nova debaixo do grupo (e o aviso que ela resolve). */
export async function nextAccountCode(parentUuid: string, noticeUuid?: string | null): Promise<NextAccountCode> {
  const { data } = await api.V2.get<Response<NextAccountCode>>(`${BASE}/next-code`, {
    parent_uuid: parentUuid,
    notice: noticeUuid || undefined,
  });
  return data.data;
}

export async function listAccountNotices(): Promise<AccountNoticeView[]> {
  const { data } = await api.V2.get<Response<AccountNoticeView[]>>(`${BASE}/notices`);
  return data.data ?? [];
}

export function useAccountNotices(enabled = true) {
  return useQuery({ queryKey: [chartQueryKey.notices], queryFn: listAccountNotices, enabled, refetchOnWindowFocus: false });
}

export async function dismissAccountNotice(uuid: string): Promise<void> {
  await api.V2.post(`${BASE}/notices/${uuid}/dismiss`, {});
}

/** Prévia da importação (ESP-32, regra 18). */
export async function previewAccountImport(text: string): Promise<ImportPreview> {
  const { data } = await api.V2.post<Response<ImportPreview>>(`${BASE}/import/preview`, { text });
  return data.data;
}

export async function importAccounts(text: string, acknowledgedDeletions: boolean): Promise<ImportResult> {
  const { data } = await api.V2.post<Response<ImportResult>>(`${BASE}/import`, { text, acknowledged_deletions: acknowledgedDeletions });
  return data.data;
}

// ---- Catálogo da plataforma (T-31) ---------------------------------------------------------------------

export type DraftKind = 'new' | 'change' | 'retire';

export interface CatalogRow {
  id: string;
  code: string;
  name: string;
  depth: number;
  class: AccountClass;
  nature: AccountNature;
  active: boolean;
  retired: boolean;
  /** Alteração do rascunho nesta conta (destacada do que já foi publicado). */
  draft: DraftKind | null;
  /** Nas empresas ligadas ao catálogo: igual, personalizada ou excluída (T-31). */
  standing: { same: number; customized: number; deleted: number };
  children_count: number;
}

export interface DraftValues {
  name: string;
  nature: AccountNature;
  active: boolean;
}

export interface DraftChangeView {
  account_id: string;
  kind: DraftKind;
  code: string;
  name: string;
  before: DraftValues | null;
  after: DraftValues | null;
}

export interface CatalogDraft {
  changes: DraftChangeView[];
  preview: ReachPreview;
  /** A publicação só conclui com a prévia deste mesmo rascunho. */
  fingerprint: string;
}

export interface CatalogPublication {
  number: number;
  at: string;
  author: { uuid?: string | null; name: string };
  note: string | null;
  changes: DraftChangeView[];
  tenants_reached: number;
  accounts_reached: number;
  tenants_linked: number;
  notices: number;
}

export interface CatalogAccountPayload {
  name: string;
  nature: AccountNature | null;
  active?: boolean;
}

export async function listCatalog(params: { page?: number; per_page?: number; search?: string }) {
  const { data } = await api.V2.get<ListEnvelope<CatalogRow>>(CATALOG_BASE, {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
  });
  return toGrid(data);
}

export async function getCatalogDraft(): Promise<CatalogDraft> {
  const { data } = await api.V2.get<Response<CatalogDraft>>(`${CATALOG_BASE}/draft`);
  return data.data;
}

export function useCatalogDraft() {
  return useQuery({ queryKey: [chartQueryKey.draft], queryFn: getCatalogDraft, refetchOnWindowFocus: false });
}

/** Código e classe que o sistema dá à conta nova do catálogo debaixo do grupo (ESP-32, regra 19). */
export async function catalogNextCode(parentId: string): Promise<NextAccountCode> {
  const { data } = await api.V2.get<Response<NextAccountCode>>(`${CATALOG_BASE}/next-code`, { parent_id: parentId });
  return data.data;
}

export async function draftNewAccount(parentId: string, payload: CatalogAccountPayload): Promise<DraftChangeView> {
  const { data } = await api.V2.post<Response<DraftChangeView>>(`${CATALOG_BASE}/draft/accounts`, { parent_id: parentId, ...payload });
  return data.data;
}

/** Edição no rascunho; `null` quando a conta voltou ao publicado e a alteração saiu do rascunho. */
export async function draftEditAccount(id: string, payload: CatalogAccountPayload): Promise<DraftChangeView | null> {
  const { data } = await api.V2.put<Response<DraftChangeView | null>>(`${CATALOG_BASE}/draft/accounts/${id}`, payload);
  return data.data;
}

export async function draftRetireAccount(id: string): Promise<DraftChangeView | null> {
  const { data } = await api.V2.post<Response<DraftChangeView | null>>(`${CATALOG_BASE}/draft/accounts/${id}/retire`, {});
  return data.data;
}

export async function undoDraftChange(accountId: string): Promise<void> {
  await api.V2.delete(`${CATALOG_BASE}/draft/changes/${accountId}`);
}

export async function discardDraft(): Promise<void> {
  await api.V2.delete(`${CATALOG_BASE}/draft`);
}

export async function publishCatalog(fingerprint: string, note: string | null): Promise<CatalogPublication> {
  const { data } = await api.V2.post<Response<CatalogPublication>>(`${CATALOG_BASE}/publish`, { fingerprint, note });
  return data.data;
}

export async function listPublications(): Promise<CatalogPublication[]> {
  const { data } = await api.V2.get<Response<CatalogPublication[]>>(`${CATALOG_BASE}/publications`);
  return data.data ?? [];
}
