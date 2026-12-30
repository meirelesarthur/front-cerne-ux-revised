// src/pages/Fiscal/prototype/issuerService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — Emissores NFe (T-04, ESP-12;
// T-24 absorvida): lista com ambiente, certificado e série padrão; detalhe com "Emite nota?", regime, séries,
// inscrições, fazendas, contador, horário de captura e ICMS desonerado; ativar produção e voltar
// para homologação por emissor (Q-12); impacto da troca de regime (C-03). Só existe no simulador
// (`mocks/dev-api/handlers/issuersDemo.ts`), com `FISCAL_PROTOTYPE`. O certificado é só simulado (nome e
// validade). O "Novo emissor" continua o de produção (o assistente é da onda F9).
//
// 29/12/2026 (igual ao front oficial): endereço e contato do emitente, CNAE, perfil SPED, autorização XML, venda a
// consumidor final, numeração de CT-e e MDF-e, o próximo número em produção ao ativar e a condição IBS/CBS. O emissor
// padrão saiu da ficha: é da fazenda (`farmIssuerDefaultsService.ts`).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { IssuerEnvironment, IssuerSeries } from '@/utils/issuerActivation';
import type { IbsCbsConditionInput, IbsCbsConditionRow, IssuerIbsCbsCondition } from '@/utils/issuerIbsCbsCondition';

import type { Response, ResponsePagination } from '@/@types/response-api';

export const ISSUERS_ROUTE = '/cadastros-base/emissores';
const BASE = '/prototype/issuers';

export const issuerQueryKey = {
  list: 'prototype-issuers',
  detail: 'prototype-issuer',
  options: 'prototype-issuer-options',
  impact: 'prototype-issuer-regime-impact',
  defaultIssuer: 'prototype-issuer-default',
  ibsCbs: 'prototype-issuer-ibs-cbs',
} as const;

export type IssuerRegime = 'simples' | 'normal';

export type IssuerSpedProfile = 'A' | 'B' | 'C';
export type IssuerTaxBurdenSource = 'ibpt' | 'own';

export interface IssuerSeriesView extends IssuerSeries {
  /** Já usada em nota emitida: o número da série não muda e ela não sai da lista. */
  in_use: boolean;
  /** O último número usado em PRODUÇÃO; vazio = a numeração de produção desta série ainda não começou. */
  production_last?: number | null;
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
  is_enabled: boolean;
  /**
   * Ajustes fiscais de 18–21/12/2026 (decisão do dono de 21/12, como o ERP e o front oficial): alíquotas padrão de
   * PIS e de COFINS (%) usadas no cálculo das notas; só com "Emite nota?" = Sim. `null` = não informada.
   */
  perc_pis_padrao: number | null;
  perc_cofins_padrao: number | null;
  /** 29/12/2026: contato e endereço do emitente (a nota exige o endereço). */
  email: string;
  phone: string;
  zip_code: string;
  street: string;
  street_number: string;
  district: string;
  city: string | null;
  uf: string | null;
  cnae: string;
  sped_profile: IssuerSpedProfile | null;
  /** CPF ou CNPJ que também baixa o XML das notas deste emissor. */
  aut_xml: string;
  sells_to_final_consumer: boolean;
  /** Só com a venda a consumidor final: de onde sai o tributo aproximado da nota. */
  tax_burden_source: IssuerTaxBurdenSource | null;
  cte_series: number | null;
  cte_last_number: number | null;
  mdfe_series: number | null;
  mdfe_last_number: number | null;
}

export interface IssuerDetailView extends IssuerEditable {
  uuid: string;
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

/** A fazenda com a inscrição estadual dela (o passo 1 da implantação preenche a do emissor). */
export interface IssuerFarmOption extends IssuerRef {
  state_registration: string | null;
}

export interface IssuerOptions {
  farms: IssuerFarmOption[];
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

/**
 * Ativar produção (ESP-12, regra 3; Q-12): o simulador recusa com a mesma frase da tela. `nextNumber` só quando a
 * numeração de produção da série padrão ainda não começou (29/12/2026).
 */
export async function activateIssuerProduction(uuid: string, reason: string, nextNumber?: number): Promise<IssuerDetailView> {
  const { data } = await api.V2.post<Response<IssuerDetailView>>(`${BASE}/${uuid}/activate-production`, {
    reason,
    ...(nextNumber === undefined ? {} : { production_next_number: nextNumber }),
  });
  return data.data;
}

export async function backIssuerToHomologation(uuid: string, reason: string): Promise<IssuerDetailView> {
  const { data } = await api.V2.post<Response<IssuerDetailView>>(`${BASE}/${uuid}/back-to-homologation`, { reason });
  return data.data;
}

/** A condição IBS/CBS do emissor (29/12/2026): em vigor, agendada, registros e o que falta. */
export interface IssuerIbsCbsState {
  /** `source: 'default'` = nada registrado: vale o contribuinte do regime regular. */
  current: { source: 'default' | 'issuer'; condition: IssuerIbsCbsCondition; row: IbsCbsConditionRow | null };
  scheduled: IbsCbsConditionRow | null;
  timeline: IbsCbsConditionRow[];
  requires_declaration: boolean;
  /** Notas já autorizadas desde a data pedida. */
  authorized_invoices_since: number;
  /** O IBS/CBS já é obrigatório para este emissor. */
  mandatory: boolean;
}

export async function getIssuerIbsCbs(uuid: string, since?: string | null): Promise<IssuerIbsCbsState> {
  const { data } = await api.V2.get<Response<IssuerIbsCbsState>>(`${BASE}/${uuid}/ibs-cbs-condition`, { since: since || undefined });
  return data.data;
}

export async function saveIssuerIbsCbs(uuid: string, payload: IbsCbsConditionInput): Promise<IssuerIbsCbsState> {
  const { data } = await api.V2.put<Response<IssuerIbsCbsState>>(`${BASE}/${uuid}/ibs-cbs-condition`, payload);
  return data.data;
}

/** O emissor padrão de quem está usando (ou o primeiro que emite nota); `null` sem emissor. */
export async function getDefaultIssuer(): Promise<{ uuid: string } | null> {
  const { data } = await api.V2.get<Response<{ uuid: string } | null>>(`${BASE}/default`);
  return data.data ?? null;
}
