// src/pages/Fiscal/prototype/operationFiscalService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — a Operação completa (T-05, T-06,
// ESP-08, ESP-13): lista por intenção (uso em 90 dias, situação, completude, parecidas), detalhe com CFOP do
// cenário, efeitos, tributação por regime e regras por UF, mensagens, onde é usada; gravar com motivo e vigência;
// comparar com o modelo e restaurar o padrão; desativar cópias; pacote padrão ("Usar modelos"); prévia de um item
// (CFOP pelo destino e tributação com a origem de cada valor). Só existe no simulador
// (`mocks/dev-api/handlers/operationFiscalDemo.ts`), com `FISCAL_PROTOTYPE`. A lista de Operações continua sendo a
// de `operationService.ts` (fonte única).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { FinancialCategoryOption } from '@/pages/CadastrosBase/OperacoesFiscais/financialCategories';
import type {
  IntentGroup,
  OperationMissing,
  OperationOriginKind,
  TemplateReadiness,
  UnsupportedReason,
} from '@/pages/CadastrosBase/OperacoesFiscais/operationFiscalRules';
import type { OperationDirection } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import type { OperationTypeLinkView, OperationTypeOption } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import type { ChangeLogEntry } from '@/utils/changeLogRules';
import type { CfopScenario } from '@/utils/cfopScenario';
import type { FiscalScope, TaxRegime } from '@/utils/fiscalCodeRules';
import type { ResolvedTaxField, TaxField, TaxValues } from '@/utils/taxPrecedence';

import type { Response } from '@/@types/response-api';

const BASE = '/prototype/fiscal-operations';

export const operationFiscalQueryKey = {
  intentList: 'prototype-operations-by-intent',
  detail: 'prototype-operation-fiscal',
  impact: 'prototype-operation-impact',
  compare: 'prototype-operation-compare',
  package: 'prototype-operation-package',
  preview: 'prototype-operation-preview',
} as const;

export interface Ref {
  uuid: string;
  name: string;
}

export interface OperationValidation {
  name: string;
  /** AAAA-MM-DD */
  at: string;
}

/** Linha da lista por intenção (T-05). */
export interface OperationIntentRow {
  uuid: string;
  name: string;
  description: string | null;
  template_name: string | null;
  origin_kind: OperationOriginKind;
  intent_group: IntentGroup;
  direction: OperationDirection | null;
  operation_type: Ref | null;
  /** CFOP do cenário principal. */
  cfop: string | null;
  usage_90d: number;
  is_enabled: boolean;
  missing: OperationMissing[];
  /** Chave do grupo de Operações parecidas (tipo + direção + CFOP); `null` = nenhuma parecida ativa. */
  similar_key: string | null;
  unsupported: UnsupportedReason | null;
  /** Última alteração (07/12/2026): quando e por quem (ISO; `null` = sem registro de autor). */
  updated_at?: string | null;
  updated_by?: string | null;
}

export interface OperationIntentFilter {
  search?: string;
  direction?: OperationDirection | null;
  group?: IntentGroup | null;
  status?: 'active' | 'inactive' | null;
  incomplete?: boolean;
  unused?: boolean;
}

/** Regra da Operação para uma UF de emissão, com a origem de cada valor (C-01). */
export interface OperationUfRuleView {
  uf: string;
  regime: TaxRegime;
  /** Emissores da UF (nome), para a aba "Regras por UF". */
  issuers: string[];
  /** `null` = a UF ainda não tem regra (vale o produto). */
  values: TaxValues | null;
  origins: Partial<Record<TaxField, 'package' | 'changed'>>;
  /** Quem alterou cada valor e quando (dica da etiqueta "Alterado por você"). */
  changed_by: Partial<Record<TaxField, { name: string; at: string }>>;
  complete: boolean;
}

export interface OperationMessageRef {
  uuid: string;
  title: string;
  excerpt: string;
  is_enabled: boolean;
  uf: string | null;
  product: string | null;
}

export interface OperationExceptionRef {
  uuid: string;
  name: string;
  status: 'active' | 'scheduled' | 'ended' | 'inactive';
}

/** Detalhe da Operação completa (T-06, seções na ordem). */
export interface OperationFiscalDetail {
  uuid: string;
  name: string;
  description: string | null;
  is_enabled: boolean;
  template: (Ref & { usage: string; example: string; validated_by: OperationValidation | null }) | null;
  origin_kind: OperationOriginKind;
  operation_type: OperationTypeOption | null;
  type_description: string | null;
  type_links: OperationTypeLinkView[];
  intent_group: IntentGroup;
  direction: OperationDirection | null;
  /** "Gera financeiro" DA OPERAÇÃO (decisão 2-B, 19/12/2026: o Tipo não tem mais). */
  generates_financial: boolean;
  finality: string | null;
  cfop: CfopScenario;
  financial_category: FinancialCategoryOption | null;
  requires_purchase_order: boolean;
  /** Padrão por regime, vindo do modelo (ponto de partida das regras por UF). */
  regime_defaults: Partial<Record<TaxRegime, TaxValues | null>>;
  uf_rules: OperationUfRuleView[];
  messages: OperationMessageRef[];
  exceptions: OperationExceptionRef[];
  usage_90d: number;
  draft_invoices: number;
  missing: OperationMissing[];
  similar: Ref[];
  unsupported: UnsupportedReason | null;
  /**
   * Onda F10 (03/12/2026): só na resposta do Salvar com "Exigir segunda checagem" ligada — a alteração que ficou
   * aguardando aprovação (a Operação devolvida continua como estava).
   */
  pending_change?: ChangeLogEntry | null;
}

/** O que a tela edita (o simulador confere e recusa com a mesma frase). */
export interface OperationFiscalEditable {
  name: string;
  description: string | null;
  is_enabled: boolean;
  /** 19/12/2026 (decisão 22): Entrada/Saída da Operação, obrigatória e editável. */
  direction?: OperationDirection;
  /** 19/12/2026: o Tipo se troca na ficha, sem filtro por direção. */
  operation_type_uuid?: string;
  finality: string | null;
  cfop: CfopScenario;
  financial_category_uuid: string | null;
  requires_purchase_order: boolean;
  /** Uma entrada por UF com regra (UF sem entrada = sem regra, vale o produto). */
  uf_rules: { uf: string; values: TaxValues }[];
  message_uuids: string[];
}

export interface OperationImpact {
  drafts: number;
  exceptions: number;
  messages: number;
  /** Notas em digitação, para o link do painel de impacto. */
  draft_link: string | null;
}

/** Uma linha da comparação com o modelo (valores já legíveis). */
export interface OperationCompareRow {
  /**
   * 'finality', 'cfop_inside', 'cfop_outside', 'cfop_export' (só com a exportação ligada) ou o campo de imposto
   * (`TaxField`), este com `uf` preenchida. Os rótulos vêm de `operationFiscal.historyFields` e `taxFields`.
   */
  field: string;
  /** UF da regra (só nos campos de tributação). */
  uf: string | null;
  current: string | null;
  template: string | null;
  differs: boolean;
}

export interface OperationPackageItem {
  uuid: string;
  name: string;
  intent_group: IntentGroup;
  operation_type: Ref;
  direction: OperationDirection;
  usage: string;
  example: string;
  cfop: CfopScenario;
  validated_by: OperationValidation | null;
  unsupported: UnsupportedReason | null;
  /** Prontidão por regime dos emissores do cliente (ESP-13, regra 4). */
  readiness: { regime: TaxRegime; status: TemplateReadiness }[];
  /** Já existe Operação deste modelo: "Usar modelos" não cria de novo (ESP-13, aceite 3). */
  in_use: boolean;
}

export interface OperationItemPreviewInput {
  issuer_uuid: string;
  product_uuid: string;
  /** UF do destinatário (`EX` = exterior). */
  destination_uf: string;
  /** AAAA-MM-DD */
  on: string;
}

export interface OperationItemPreview {
  scope: FiscalScope;
  cfop: string | null;
  regime: TaxRegime;
  issuer_uf: string;
  taxes: ResolvedTaxField[];
  messages: string[];
  message_length: number;
  message_over_limit: boolean;
  /** O produto não é aceito pelo tipo da Operação (ESP-03, regra 4). */
  product_not_accepted: boolean;
  /**
   * Ajustes fiscais de 18–21/12/2026: alíquotas de PIS/COFINS que vêm do emissor ("Do emissor"); `null` no Simples
   * (a linha do Simples zera PIS/COFINS).
   */
  issuer_rates?: { pis_rate: number | null; cofins_rate: number | null } | null;
  /** Pendências do item, por código (ex.: `issuer_pis_cofins_rate_missing`). */
  pendencies?: string[];
}

export interface OperationFiscalOptions {
  issuers: (Ref & { uf: string; regime: TaxRegime })[];
  products: Ref[];
  ufs: string[];
  messages: (Ref & { is_enabled: boolean })[];
}

// ---- chamadas --------------------------------------------------------------------------------------------------

export async function listOperationsByIntent(filter: OperationIntentFilter): Promise<OperationIntentRow[]> {
  const { data } = await api.V2.get<Response<OperationIntentRow[]>>(`${BASE}/by-intent`, {
    search: filter.search || undefined,
    direction: filter.direction || undefined,
    group: filter.group || undefined,
    status: filter.status || undefined,
    incomplete: filter.incomplete ? 'true' : undefined,
    unused: filter.unused ? 'true' : undefined,
  });
  return data.data ?? [];
}

export async function getOperationFiscal(uuid: string): Promise<OperationFiscalDetail> {
  const { data } = await api.V2.get<Response<OperationFiscalDetail>>(`${BASE}/${uuid}/fiscal`);
  return data.data;
}

export async function getOperationFiscalOptions(): Promise<OperationFiscalOptions> {
  const { data } = await api.V2.get<Response<OperationFiscalOptions>>(`${BASE}/fiscal-options`);
  return data.data;
}

export async function saveOperationFiscal(
  uuid: string,
  payload: { operation: OperationFiscalEditable; reason: string | null; effective_from: string }
): Promise<OperationFiscalDetail> {
  const { data } = await api.V2.put<Response<OperationFiscalDetail>>(`${BASE}/${uuid}/fiscal`, payload);
  return data.data;
}

export async function getOperationImpact(uuid: string): Promise<OperationImpact> {
  const { data } = await api.V2.get<Response<OperationImpact>>(`${BASE}/${uuid}/impact`);
  return data.data;
}

export async function compareOperationWithTemplate(uuid: string): Promise<OperationCompareRow[]> {
  const { data } = await api.V2.get<Response<OperationCompareRow[]>>(`${BASE}/${uuid}/compare`);
  return data.data ?? [];
}

/** Restaurar o padrão do modelo (CFOP, finalidade e tributação por UF); o nome e os vínculos ficam. */
export async function restoreOperationDefaults(uuid: string, payload: { reason: string | null; effective_from: string }): Promise<OperationFiscalDetail> {
  const { data } = await api.V2.post<Response<OperationFiscalDetail>>(`${BASE}/${uuid}/restore`, payload);
  return data.data;
}

/** "Desativar cópias": fica a escolhida; as outras do grupo são desativadas. */
export async function deactivateOperationCopies(payload: {
  keep_uuid: string;
  deactivate_uuids: string[];
  reason: string | null;
  effective_from: string;
}): Promise<{ deactivated: number }> {
  const { data } = await api.V2.post<Response<{ deactivated: number }>>(`${BASE}/deactivate-copies`, payload);
  return data.data;
}

export async function getOperationPackage(): Promise<OperationPackageItem[]> {
  const { data } = await api.V2.get<Response<OperationPackageItem[]>>(`${BASE}/package`);
  return data.data ?? [];
}

/** "Usar modelos": cria só o que ainda não existe; nunca duplica nem sobrescreve (ESP-13, aceite 3). */
export async function applyOperationPackage(templateUuids: string[]): Promise<{ created: Ref[]; skipped: number }> {
  const { data } = await api.V2.post<Response<{ created: Ref[]; skipped: number }>>(`${BASE}/package/apply`, { template_uuids: templateUuids });
  return data.data;
}

export async function previewOperationItem(uuid: string, input: OperationItemPreviewInput): Promise<OperationItemPreview> {
  const { data } = await api.V2.post<Response<OperationItemPreview>>(`${BASE}/${uuid}/preview`, input);
  return data.data;
}

/** Excluir só Operação sem uso; com uso, o simulador recusa e a tela oferece desativar (ESP-08, regra 11). */
export async function deleteOperationFiscal(uuid: string): Promise<void> {
  await api.V2.delete(`${BASE}/${uuid}/fiscal`);
}
