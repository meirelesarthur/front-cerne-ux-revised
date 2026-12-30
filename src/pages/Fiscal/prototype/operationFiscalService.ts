// src/pages/Fiscal/prototype/operationFiscalService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; ficha igual à do front oficial em 29/12/2026; não portar enquanto a API não
// existir) — a Operação: lista por intenção (uso em 90 dias, situação, completude, parecidas), ficha de oito abas
// (`operationRecordRules.ts`), criar e gravar com motivo;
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
import type { OperationRecordFields } from '@/pages/CadastrosBase/OperacoesFiscais/operationRecordRules';
import type { OperationDirection } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import type { OperationTypeLinkView, OperationTypeOption } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import type { ChangeLogEntry } from '@/utils/changeLogRules';
import type { CfopScenario } from '@/utils/cfopScenario';
import type { FiscalScope, TaxRegime } from '@/utils/fiscalCodeRules';
import type { ResolvedTaxField } from '@/utils/taxPrecedence';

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

/** Documentos dos últimos 90 dias por tipo (aba "Onde é usada"; 29/12/2026, igual ao front oficial). */
export interface OperationUsageByKind {
  nfe: number;
  cte: number;
  transfer_nfe: number;
  return: number;
  total: number;
}

/** Detalhe da Operação (29/12/2026: a ficha do front oficial, com as oito abas). */
export interface OperationFiscalDetail extends OperationRecordFields {
  uuid: string;
  /** Id que a pessoa vê (gerado ao salvar). */
  code: string;
  /** "Descrição" na tela. */
  name: string;
  is_enabled: boolean;
  template: (Ref & { usage: string; example: string; validated_by: OperationValidation | null }) | null;
  origin_kind: OperationOriginKind;
  operation_type: OperationTypeOption | null;
  type_description: string | null;
  type_links: OperationTypeLinkView[];
  intent_group: IntentGroup;
  direction: OperationDirection | null;
  /** Gera contas a pagar ou a receber (`financial_tax`); fica para quem só quer saber se há financeiro. */
  generates_financial: boolean;
  finality: string | null;
  /** O CFOP do cenário (derivado de `cfops` e da linha de Exportação), para a prévia e a comparação. */
  cfop: CfopScenario;
  financial_category: FinancialCategoryOption | null;
  requires_purchase_order: boolean;
  usage_90d: number;
  usage_by_kind: OperationUsageByKind;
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
export interface OperationFiscalEditable extends OperationRecordFields {
  name: string;
  is_enabled: boolean;
  /** 19/12/2026 (decisão 22): Entrada/Saída da Operação, obrigatória e editável. */
  direction?: OperationDirection;
  /** 19/12/2026: o Tipo se troca na ficha, sem filtro por direção. */
  operation_type_uuid?: string;
  finality: string | null;
  financial_category_uuid: string | null;
  requires_purchase_order: boolean;
}

export interface OperationImpact {
  drafts: number;
  messages: number;
  /** Notas em digitação, para o link do painel de impacto. */
  draft_link: string | null;
}

/** Uma linha da comparação com o modelo (valores já legíveis). */
export interface OperationCompareRow {
  /**
   * 'finality', 'cfop_<campo>' (os quatro CFOPs), 'tax_default.<regime>.<campo>' (padrão do regime) ou o campo de
   * imposto (`TaxField`), este com `uf` preenchida. Rótulos em `operationFiscal.historyFields` e `taxFields`.
   */
  field: string;
  /** UF da regra (só nas regras por UF). */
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
  /** Fazendas da coluna "Fazenda" da aba Mensagens. */
  farms: Ref[];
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

/** "Nova Operação": cria pela ficha inteira (29/12/2026), com motivo. */
export async function createOperationFiscal(payload: {
  operation: OperationFiscalEditable;
  reason: string | null;
  effective_from: string;
}): Promise<OperationFiscalDetail> {
  const { data } = await api.V2.post<Response<OperationFiscalDetail>>(BASE, payload);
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
