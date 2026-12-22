// src/pages/Fiscal/prototype/issuerService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — Emissores NFe (T-04, ESP-12;
// T-24 absorvida): lista com ambiente, certificado e série padrão; detalhe com "Vai emitir nota?", regime, séries,
// inscrições, fazendas, contador, horário de captura, ICMS desonerado e emissor padrão; ativar produção e voltar
// para homologação por emissor (Q-12); impacto da troca de regime (C-03). Só existe no simulador
// (`mocks/dev-api/handlers/issuersDemo.ts`), com `FISCAL_PROTOTYPE`. O certificado é só simulado (nome e
// validade). O "Novo emissor" continua o de produção (o assistente é da onda F9).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { IssuerEnvironment, IssuerSeries } from '@/utils/issuerActivation';

import type { Response, ResponsePagination } from '@/@types/response-api';

export const ISSUERS_ROUTE = '/cadastros-base/emissores';
const BASE = '/prototype/issuers';

export const issuerQueryKey = {
  list: 'prototype-issuers',
  detail: 'prototype-issuer',
  options: 'prototype-issuer-options',
  impact: 'prototype-issuer-regime-impact',
  defaultIssuer: 'prototype-issuer-default',
} as const;

export type IssuerRegime = 'simples' | 'normal';

export interface IssuerSeriesView extends IssuerSeries {
  /** Já usada em nota emitida: o número da série não muda e ela não sai da lista. */
  in_use: boolean;
}

export interface IssuerRef {
  uuid: string;
  name: string;
}

export interface IssuerAccountant extends IssuerRef {
  email: string;
}

/** Certificado simulado: nome e validade (nunca arquivo). */
export interface IssuerCertificate {
  name: string;
  valid_until: string;
}

export interface IssuerTestInvoice {
  number: number;
  /** AAAA-MM-DD */
  authorized_at: string;
}

/** O que a tela edita (e o simulador confere). */
export interface IssuerEditable {
  name: string;
  trade_name: string;
  document: string;
  issues_invoice: boolean;
  regime: IssuerRegime | null;
  series: IssuerSeriesView[];
  state_registrations: string[];
  farm_uuids: string[];
  accountant_uuid: string | null;
  /** HH:MM */
  capture_time: string;
  icms_relief: boolean;
  default_farm_uuids: string[];
  default_user_uuids: string[];
  is_enabled: boolean;
  /**
   * Ajustes fiscais de 18–21/12/2026 (decisão do dono de 21/12, como o ERP e o front oficial): alíquotas padrão de
   * PIS e de COFINS (%) usadas no cálculo das notas; só com "Vai emitir nota?" = Sim. `null` = não informada.
   */
  perc_pis_padrao: number | null;
  perc_cofins_padrao: number | null;
}

export interface IssuerDetailView extends IssuerEditable {
  uuid: string;
  uf: string | null;
  city: string | null;
  environment: IssuerEnvironment;
  certificate: IssuerCertificate | null;
  test_invoice: IssuerTestInvoice | null;
  /** Notas em digitação deste emissor (impacto, C-03). */
  draft_invoices: number;
}

export interface IssuerRow {
  uuid: string;
  name: string;
  trade_name: string;
  document: string;
  uf: string | null;
  regime: IssuerRegime | null;
  environment: IssuerEnvironment;
  issues_invoice: boolean;
  certificate_valid_until: string | null;
  default_series: number | null;
  is_enabled: boolean;
}

export type IssuerView = 'homologation' | 'attention';

export interface IssuerFilter {
  search?: string;
  view?: IssuerView;
}

export interface IssuerOptions {
  farms: IssuerRef[];
  users: IssuerRef[];
  accountants: IssuerAccountant[];
}

export interface IssuerRegimeImpact {
  operations: number;
  products: number;
  drafts: number;
}

export interface IssuerSavePayload {
  issuer: IssuerEditable;
  reason: string | null;
  effective_from: string | null;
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

export async function listIssuerRows(params: { page?: number; per_page?: number } & IssuerFilter) {
  const { data } = await api.V2.get<ListEnvelope<IssuerRow>>(BASE, {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
    view: params.view,
  });
  return toGrid(data);
}

export async function getIssuer(uuid: string): Promise<IssuerDetailView> {
  const { data } = await api.V2.get<Response<IssuerDetailView>>(`${BASE}/${uuid}`);
  return data.data;
}

export async function saveIssuer(uuid: string, payload: IssuerSavePayload): Promise<IssuerDetailView> {
  const { data } = await api.V2.put<Response<IssuerDetailView>>(`${BASE}/${uuid}`, payload);
  return data.data;
}

export async function getIssuerOptions(): Promise<IssuerOptions> {
  const { data } = await api.V2.get<Response<IssuerOptions>>(`${BASE}/options`);
  return data.data;
}

/** O que muda ao trocar o regime (ESP-12, regra 4 e aceite 3). */
export async function getIssuerRegimeImpact(uuid: string, regime: IssuerRegime): Promise<IssuerRegimeImpact> {
  const { data } = await api.V2.get<Response<IssuerRegimeImpact>>(`${BASE}/${uuid}/regime-impact`, { regime });
  return data.data;
}

/** Ativar produção (ESP-12, regra 3; Q-12): o simulador recusa com a mesma frase da tela. */
export async function activateIssuerProduction(uuid: string, reason: string): Promise<IssuerDetailView> {
  const { data } = await api.V2.post<Response<IssuerDetailView>>(`${BASE}/${uuid}/activate-production`, { reason });
  return data.data;
}

export async function backIssuerToHomologation(uuid: string, reason: string): Promise<IssuerDetailView> {
  const { data } = await api.V2.post<Response<IssuerDetailView>>(`${BASE}/${uuid}/back-to-homologation`, { reason });
  return data.data;
}

/** O emissor padrão de quem está usando (ou o primeiro que emite nota); `null` sem emissor. */
export async function getDefaultIssuer(): Promise<{ uuid: string } | null> {
  const { data } = await api.V2.get<Response<{ uuid: string } | null>>(`${BASE}/default`);
  return data.data ?? null;
}
