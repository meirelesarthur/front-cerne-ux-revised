// src/pages/Fiscal/prototype/nfeService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F6, 03/12/2026; não portar enquanto a API não existir) — NFe Emitidas: emissão (T-10,
// ESP-15) e eventos fiscais (T-11, ESP-17). Só existe no simulador (`mocks/dev-api/handlers/nfeDemo.ts`), com
// `FISCAL_PROTOTYPE`; nenhuma chamada à SEFAZ. A nota em digitação é um RASCUNHO (`NfeDraft`); o simulador
// resolve o rascunho (`/resolve`: emissor padrão, cenário pelo destino, CFOP e tributação de cada item com a
// origem, mensagens por item, totais e financeiro) e a tela confere com a MESMA regra pura de pré-validação
// (`utils/nfePreValidation.ts`, montada por `nfeCheck.ts`) que o simulador usa para recusar a transmissão.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { ApportionmentOrigin } from '@/utils/apportionmentRules';
import type { CfopScenario } from '@/utils/cfopScenario';
import type { FiscalScope, TaxRegime } from '@/utils/fiscalCodeRules';
import type {
  FiscalOverrides,
  FiscalValueOverride,
  OverridableField,
} from '@/utils/fiscalValueOverride';
import type {
  FinancialEffect,
  FinancialOverride,
  NfeInstallment,
} from '@/utils/nfeFinancialEffect';
import type { NfePreValidationInput, NfeUnsupportedReason } from '@/utils/nfePreValidation';
import type { ProductFiscalField } from '@/utils/productFiscalCompleteness';
import type { TaxField, TaxValue } from '@/utils/taxPrecedence';
import type { UsedNumber } from '@/utils/voidNumberingRange';

import type { Response, ResponsePagination } from '@/@types/response-api';
import type { ComplementaryMode, ComplementarySavedLine } from '@/@types/v2/ComplementaryNfe';

export const NFE_ROUTE = '/fiscal/nfe-emitidas';
const BASE = '/prototype/nfe';

export const nfeQueryKey = {
  list: 'prototype-nfe-list',
  detail: 'prototype-nfe',
  options: 'prototype-nfe-options',
  resolve: 'prototype-nfe-resolve',
  voids: 'prototype-nfe-voids',
} as const;

export type NfeStatus = 'draft' | 'processing' | 'authorized' | 'rejected' | 'cancelled';
export type NfeFreight = 'none' | 'issuer' | 'recipient' | 'third_party';
export const NFE_FREIGHTS: readonly NfeFreight[] = ['none', 'issuer', 'recipient', 'third_party'];

/** Linha do rateio da receita (C-18), com a origem (C-01). */
export interface NfeApportionmentRow {
  category: { uuid: string; name: string } | null;
  center: { uuid: string; name: string } | null;
  value: number;
  percent: number;
  origin: ApportionmentOrigin | null;
}

export interface NfeDraftItem {
  key: string;
  product_uuid: string;
  quantity: number;
  unit_price: number;
  /** Valores fiscais alterados à mão neste item (permissão e motivo; ESP-15, regra 6). */
  overrides: FiscalOverrides;
}

/** As 4 origens que abrem a nota já preenchida (29/12/2026, front oficial). */
export type NfeSourceKind = 'sale' | 'movement_sale' | 'stock_writeoff' | 'module_weighing';

/** De onde a nota veio; fica gravado na nota. */
export interface NfeSourceRef {
  kind: NfeSourceKind;
  uuid: string;
  code: string | null;
  /** A origem já gerou financeiro: a nota nasce sem financeiro e travada. */
  financial_locked: boolean;
}

/** A nota em digitação, como a tela edita e o simulador guarda. */
export interface NfeDraft {
  /** 29/12/2026 (front oficial): forma de pagamento, placa, pesos, guia, vínculos, tipo da nota e origem. */
  payment_type?: string | null;
  vehicle_plate?: string | null;
  gross_weight?: number | null;
  net_weight?: number | null;
  type_guide?: string | null;
  uf_guide?: string | null;
  number_guide?: string | null;
  serie_guide?: string | null;
  gta?: string | null;
  /** Chave da nota de origem (44 dígitos). */
  ref_nfe?: string | null;
  order_number?: string | null;
  /** Tipo da nota de débito (finalidade 6) ou de crédito (finalidade 5). */
  note_type?: string | null;
  source?: NfeSourceRef | null;
  operation_uuid: string | null;
  recipient_uuid: string | null;
  /** `null` = o emissor padrão (ESP-15, regra 9). */
  issuer_uuid: string | null;
  harvest: string | null;
  departure_date: string | null;
  freight: NfeFreight;
  items: NfeDraftItem[];
  complement: string;
  financial: {
    override: FinancialOverride | null;
    /** `null` = as parcelas nascem do total (uma, em 30 dias). */
    installments: NfeInstallment[] | null;
    /** `null` = o rateio nasce dos padrões. */
    apportionment: NfeApportionmentRow[] | null;
  };
}

export const EMPTY_NFE_DRAFT: NfeDraft = {
  payment_type: null,
  vehicle_plate: null,
  gross_weight: null,
  net_weight: null,
  type_guide: null,
  uf_guide: null,
  number_guide: null,
  serie_guide: null,
  gta: null,
  ref_nfe: null,
  order_number: null,
  note_type: null,
  source: null,
  operation_uuid: null,
  recipient_uuid: null,
  issuer_uuid: null,
  harvest: null,
  departure_date: null,
  freight: 'none',
  items: [],
  complement: '',
  financial: { override: null, installments: null, apportionment: null },
};

// ---- opções ---------------------------------------------------------------------------------------------------

export interface NfeOperationOption {
  uuid: string;
  name: string;
  intent_group: string;
  usage: string;
  example: string;
  generates_financial: boolean;
  moves_stock: boolean;
  unsupported: NfeUnsupportedReason | null;
  accepted_product_types: string[];
  cfop: CfopScenario;
}

export interface NfeRecipientOption {
  uuid: string;
  name: string;
  /** CPF ou CNPJ; `null` no exterior. */
  document: string | null;
  uf: string;
  city: string;
  country: string;
  foreign: boolean;
  contributor: boolean;
  state_registration: string | null;
  email: string | null;
}

export interface NfeProductOption {
  uuid: string;
  code: string;
  name: string;
  product_type: string | null;
  issues_invoice: boolean;
  unit: string | null;
  /** Preço de referência (último preço de venda), para começar o item. */
  price: number | null;
}

export interface NfeSeriesOption {
  number: number;
  last_number: number;
  is_default: boolean;
  is_active: boolean;
}

export interface NfeIssuerOption {
  uuid: string;
  name: string;
  legal_name: string;
  document: string;
  uf: string | null;
  city: string | null;
  regime: TaxRegime | null;
  environment: 'producao' | 'homologacao';
  state_registration: string | null;
  series: NfeSeriesOption[];
  farm_uuid: string | null;
}

export interface NfeOptions {
  operations: NfeOperationOption[];
  recipients: NfeRecipientOption[];
  products: NfeProductOption[];
  issuers: NfeIssuerOption[];
  harvests: string[];
  default_issuer_uuid: string | null;
}

// ---- nota resolvida ---------------------------------------------------------------------------------------------

/**
 * Origem de um valor fiscal do item (C-01): a Operação por UF vence o produto, que vence o grupo. Desde 29/12/2026
 * (front oficial) a exceção fiscal não entra mais na nota.
 */
export type NfeValueOrigin =
  | 'operation'
  | 'product'
  | 'group'
  | 'changed'
  // 22/12/2026 (ajustes fiscais de 18 a 21/12): na NF-e de devolução, o CST vem da Operação de devolução.
  | 'return_operation';

/** Situação do IBS/CBS do item (motor de tributação; mesmo contrato do front oficial). */
export type NfeIbsCbsStatus = 'calculated' | 'not_applicable' | 'missing_parameter';

/** Um grupo do IBS/CBS (CBS, IBS estadual, IBS municipal): alíquota efetiva e valor. */
export interface NfeIbsCbsGroup {
  effective_rate: number;
  value: number;
}

/** IBS/CBS do item (só leitura; calculado pelo motor). Fonte: `operation_rule`, `cfop_rule`, `tenant_default`… */
export interface NfeItemIbsCbs {
  status: NfeIbsCbsStatus;
  /** Falso: seção recolhida com o selo "Ainda não obrigatório para você" (decisão da API). */
  mandatory: boolean;
  cst: string | null;
  classification: string | null;
  level: number | null;
  source: string | null;
  rule_origin: string | null;
  rates_year: number | null;
  base: number;
  cbs: NfeIbsCbsGroup | null;
  ibs_state: NfeIbsCbsGroup | null;
  ibs_municipal: NfeIbsCbsGroup | null;
}

/** Pendência do motor no item (só aviso; nunca impede emitir). A frase vem de `taxEngineWarningText`. */
export interface NfeTaxPendency {
  code: string;
  message: string;
  context: Record<string, unknown>;
}

/**
 * Alíquotas de PIS/COFINS do item: vêm do emissor (decisão do dono de 21/12/2026). `null` = não tributa. Na regra de
 * 2027 (29/12/2026, front oficial) vão a zero, com a origem "Reforma 2027".
 */
export interface NfeItemPisCofinsRates {
  pis: number | null;
  cofins: number | null;
  origin: 'issuer' | 'reform_2027';
}

export interface NfeResolvedValue {
  field: OverridableField;
  /** Valor que vai na nota (o alterado, quando houver). */
  value: TaxValue;
  /** Valor da ordem da tributação (o que "Restaurar" devolve). */
  resolved: TaxValue;
  origin: NfeValueOrigin;
  /** Origem do valor da ordem (antes da alteração). */
  resolved_origin: Exclude<NfeValueOrigin, 'changed'>;
  /** UF da regra da Operação (etiqueta "Da Operação · TO"). */
  uf: string | null;
  /** Quem alterou na Operação (regra por UF) ou na nota. */
  changed_by: { name: string; at: string } | null;
  override: FiscalValueOverride | null;
}

export interface NfeResolvedItem {
  key: string;
  position: number;
  product_uuid: string;
  product_code: string;
  product_name: string;
  product_type: string | null;
  quantity: number;
  unit_price: number;
  total: number;
  accepted: boolean;
  issues_invoice: boolean;
  fiscal: { ncm: string | null; origin: string | null; tax_unit: string | null };
  fiscal_missing_fields: ProductFiscalField[];
  cfop: NfeResolvedValue;
  taxes: NfeResolvedValue[];
  tax_missing_fields: TaxField[];
  messages: string[];
  message_length: number;
  message_over_limit: boolean;
  amounts: { icms_base: number; icms: number; pis: number; cofins: number };
  /** 22/12/2026: alíquotas de PIS/COFINS ("Do emissor"). Opcional para notas gravadas antes. */
  pis_cofins_rates?: NfeItemPisCofinsRates | null;
  /** 22/12/2026: IBS/CBS do item (motor de tributação). */
  ibs_cbs?: NfeItemIbsCbs | null;
  /** 22/12/2026: pendências do motor no item (avisos). */
  pendencies?: NfeTaxPendency[];
}

export interface NfeResolvedIssuer {
  uuid: string;
  name: string;
  legal_name: string;
  document: string;
  uf: string | null;
  city: string | null;
  regime: TaxRegime | null;
  environment: 'producao' | 'homologacao';
  certificate_valid_until: string | null;
  state_registration: string | null;
  series: number | null;
  next_number: number | null;
  icms_relief: boolean;
  farm_uuid: string | null;
  /** É o padrão de quem emite (ou da fazenda)? */
  is_default: boolean;
}

export interface NfeResolvedOperation {
  uuid: string;
  name: string;
  is_enabled: boolean;
  finality: string | null;
  unsupported: NfeUnsupportedReason | null;
  generates_financial: boolean;
  moves_stock: boolean;
  /** Remessa para armazém geral ou parceria rural: estoque com terceiro, não baixa o patrimônio (presunção 3). */
  stock_with_third_party?: boolean;
  cfop: CfopScenario;
  /** 29/12/2026 (front oficial): vínculos que a Operação exige na nota. */
  requires?: { invoice: boolean; order: boolean; vehicle: boolean };
  /** 29/12/2026: tipo de nota de débito ou de crédito que a Operação traz (finalidades 6 e 5). */
  note_type?: string | null;
  /** 22/12/2026: grupo de intenção, para a Operação gravada e hoje inativa continuar na lista do campo. */
  intent_group?: string;
}

export interface NfeTotals {
  products: number;
  icms_base: number;
  icms: number;
  pis: number;
  cofins: number;
  /** 29/12/2026 (front oficial): IPI, IBS e CBS na conferência. */
  ipi: number;
  ibs: number;
  cbs: number;
  total: number;
  /** Total a receber: igual ao total da nota, ou maior quando a regra do ano soma IBS e CBS. */
  payable: number;
}

/** Nota complementar (finalidade 2): a origem, o modo e as linhas com o valor a mais. */
export interface NfeComplementInfo {
  source_uuid: string;
  source_number: number | null;
  source_series: number | null;
  source_key: string | null;
  mode: ComplementaryMode;
  lines: ComplementarySavedLine[];
}

export interface NfeResolved {
  /** 29/12/2026: só na nota complementar. */
  complement?: NfeComplementInfo | null;
  /** 29/12/2026: vínculos, tipo da nota, forma de pagamento e guia, para a conferência. */
  links?: NfePreValidationInput['links'];
  issuer: NfeResolvedIssuer | null;
  operation: NfeResolvedOperation | null;
  recipient: NfeRecipientOption | null;
  scope: FiscalScope | null;
  /** CFOP da Operação para o destino. */
  operation_cfop: string | null;
  items: NfeResolvedItem[];
  totals: NfeTotals;
  financial: FinancialEffect & {
    operation_generates: boolean;
    installments: NfeInstallment[];
    apportionment: NfeApportionmentRow[];
    /** Recusa do rateio (C-18), em frase de PT-BR do simulador; a tela confere de novo com o próprio texto. */
    apportionment_problem: string | null;
  };
  /** Data de referência da emissão (mensagens e certificado). */
  on: string;
}

// ---- nota gravada ------------------------------------------------------------------------------------------------

export type NfeEventKind = 'authorization' | 'cancellation' | 'correction' | 'voiding';

export interface NfeEvent {
  uuid: string;
  kind: NfeEventKind;
  at: string;
  protocol: string;
  /** Código e texto da SEFAZ (ficam em "detalhes"). */
  sefaz: { code: string; text: string };
  /** Motivo do cancelamento ou texto da carta de correção. */
  text: string | null;
  sequence: number | null;
  author: string;
}

export type NfeHistoryKind =
  | 'created'
  | 'duplicated'
  | 'saved'
  | 'operation_changed'
  | 'value_changed'
  | 'value_restored'
  | 'financial_changed'
  | 'origin_fixed'
  | 'transmitted'
  | 'unavailable'
  | 'rejected'
  | 'authorized'
  | 'cancelled'
  | 'correction';

export interface NfeHistoryEntry {
  uuid: string;
  kind: NfeHistoryKind;
  at: string;
  author: string;
  params: Record<string, string>;
  reason: string | null;
}

/** Causa da rejeição, para a explicação e para "Ir para o campo" e "Corrigir na origem" (ESP-15, regra 12). */
export interface NfeRejection {
  code: string;
  text: string;
  /** Chave da explicação (`rejection.reasons`); `null` = sem explicação conhecida. */
  reason: string | null;
  params: Record<string, string>;
  target:
    | { kind: 'product'; item_key: string; product_uuid: string }
    | { kind: 'field'; field: 'recipient' | 'state_registration' }
    | { kind: 'operation'; operation_uuid: string }
    | null;
  at: string;
}

/** O que a nota autorizada guarda (não muda depois: ESP-09, aceite 5). */
export interface NfeAuthorization {
  number: number;
  series: number;
  access_key: string;
  protocol: string;
  authorized_at: string;
  environment: 'producao' | 'homologacao';
}

export interface NfeDetail {
  uuid: string;
  status: NfeStatus;
  /** Etapa do envio (só em `processing`). */
  transmission: 'sending' | 'waiting' | null;
  number: number | null;
  series: number | null;
  draft: NfeDraft;
  /** Nota resolvida: viva em digitação; congelada na autorização. */
  resolved: NfeResolved;
  authorization: NfeAuthorization | null;
  rejection: NfeRejection | null;
  /** Último envio com SEFAZ fora do ar (a nota ficou salva). */
  unavailable: { at: string; code: string; text: string } | null;
  receivable: { installments: NfeInstallment[]; total: number; cancelled: boolean } | null;
  events: NfeEvent[];
  history: NfeHistoryEntry[];
  duplicated_from: number | null;
  created_at: string;
  updated_at: string;
  /** Onda F8 (ESP-16): a nota autorizada cuja Operação tem devolução, com saldo, oferece "Devolver". */
  returnable?: boolean;
  /** 29/12/2026: a nota autorizada (e que não é complementar) oferece "Emitir complementar". */
  complementable?: boolean;
}

export interface NfeRow {
  uuid: string;
  status: NfeStatus;
  number: number | null;
  series: number | null;
  recipient: string | null;
  operation: string | null;
  issuer: string | null;
  total: number;
  date: string;
  environment: 'producao' | 'homologacao' | null;
  /** Onda F8: a devolução (e, desde 29/12/2026, a complementar) emitida a partir de nota abre na própria tela. */
  return_path?: string | null;
}

export type NfeListFilter = 'all' | 'draft' | 'authorized' | 'rejected' | 'cancelled';

export interface NfeVoidRange {
  uuid: string;
  issuer_uuid: string;
  issuer: string;
  series: number;
  start: number;
  end: number;
  justification: string;
  protocol: string;
  at: string;
  author: string;
  sefaz: { code: string; text: string };
}

export interface NfeVoidContext {
  issuers: NfeIssuerOption[];
  /** Números já usados por emissor e série (a faixa não pode incluí-los; ESP-17, regra 4). */
  used: Record<string, Record<number, UsedNumber[]>>;
  voids: NfeVoidRange[];
}

// ---- chamadas ------------------------------------------------------------------------------------------------------

type ListEnvelope<T> = {
  success: boolean;
  message: string;
  data: T[];
  meta?: { total: number; per_page: number; current_page: number; last_page: number };
};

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

/** Quem está fazendo (vai para o histórico da nota). */
export interface NfeAuthor {
  name: string;
}

export async function listNfeRows(params: {
  page?: number;
  per_page?: number;
  search?: string;
  status?: NfeListFilter;
}) {
  const { data } = await api.V2.get<ListEnvelope<NfeRow>>(BASE, {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
    status: params.status && params.status !== 'all' ? params.status : undefined,
  });
  return toGrid(data);
}

export async function getNfeOptions(): Promise<NfeOptions> {
  const { data } = await api.V2.get<Response<NfeOptions>>(`${BASE}/options`);
  return data.data;
}

export async function resolveNfe(draft: NfeDraft, nfeUuid?: string | null): Promise<NfeResolved> {
  const { data } = await api.V2.post<Response<NfeResolved>>(`${BASE}/resolve`, {
    draft,
    nfe_uuid: nfeUuid ?? null,
  });
  return data.data;
}

export async function getNfe(uuid: string): Promise<NfeDetail> {
  const { data } = await api.V2.get<Response<NfeDetail>>(`${BASE}/${uuid}`);
  return data.data;
}

export async function createNfe(draft: NfeDraft, author: NfeAuthor): Promise<NfeDetail> {
  const { data } = await api.V2.post<Response<NfeDetail>>(BASE, { draft, author });
  return data.data;
}

export async function saveNfe(
  uuid: string,
  draft: NfeDraft,
  author: NfeAuthor
): Promise<NfeDetail> {
  const { data } = await api.V2.put<Response<NfeDetail>>(`${BASE}/${uuid}`, { draft, author });
  return data.data;
}

export async function duplicateNfe(uuid: string, author: NfeAuthor): Promise<NfeDetail> {
  const { data } = await api.V2.post<Response<NfeDetail>>(`${BASE}/${uuid}/duplicate`, { author });
  return data.data;
}

/** Envia à SEFAZ (simulada): grava o rascunho, confere de novo e responde já em `processing`. */
export async function transmitNfe(
  uuid: string,
  draft: NfeDraft,
  author: NfeAuthor
): Promise<NfeDetail> {
  const { data } = await api.V2.post<Response<NfeDetail>>(`${BASE}/${uuid}/transmit`, {
    draft,
    author,
  });
  return data.data;
}

export async function cancelNfe(
  uuid: string,
  reason: string,
  author: NfeAuthor
): Promise<NfeDetail> {
  const { data } = await api.V2.post<Response<NfeDetail>>(`${BASE}/${uuid}/cancel`, {
    reason,
    author,
  });
  return data.data;
}

export async function correctNfe(
  uuid: string,
  text: string,
  author: NfeAuthor
): Promise<NfeDetail> {
  const { data } = await api.V2.post<Response<NfeDetail>>(`${BASE}/${uuid}/correction`, {
    text,
    author,
  });
  return data.data;
}

/** Registra na nota que o produto foi corrigido na origem (ESP-15, regra 12; ESP-04). */
export async function recordNfeOriginFix(
  uuid: string,
  productUuid: string,
  reason: string,
  author: NfeAuthor
): Promise<NfeDetail> {
  const { data } = await api.V2.post<Response<NfeDetail>>(`${BASE}/${uuid}/origin-fixed`, {
    product_uuid: productUuid,
    reason,
    author,
  });
  return data.data;
}

export async function getNfeVoidContext(): Promise<NfeVoidContext> {
  const { data } = await api.V2.get<Response<NfeVoidContext>>(`${BASE}/voids`);
  return data.data;
}

export async function voidNfeRange(
  input: { issuer_uuid: string; series: number; start: number; end: number; justification: string },
  author: NfeAuthor
): Promise<NfeVoidRange> {
  const { data } = await api.V2.post<Response<NfeVoidRange>>(`${BASE}/void-range`, {
    ...input,
    author,
  });
  return data.data;
}
