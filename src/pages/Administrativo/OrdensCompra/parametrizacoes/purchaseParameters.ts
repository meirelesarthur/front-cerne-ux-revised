// src/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParameters.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 6) — as três
// PARAMETRIZAÇÕES de compra, separadas para não misturar:
//   1. Fluxo de compra: perfil (Simples, Padrão, Completo) e aprovação
//      automática (valor + prazo + contagem, `autoApprovalWindow.ts`);
//   2. Faixas de cotação: faixas livres de valor e o MÍNIMO de cotações
//      respondidas em cada uma ("sem o mínimo, a compra não avança");
//   3. Alçadas de aprovação: por TIPO de operação, faixas de valor, quem
//      aprova cada faixa e QUANTOS aprovadores são necessários (2 = dupla
//      ciência).
// Regras puras (sem React), testadas; usadas pelas telas e pelos dados de
// demonstração (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`).
//
// Faixas sem buraco nem sobreposição por construção: cada faixa guarda só o
// limite de cima ("até X", inclusive); a de baixo começa onde a anterior
// termina e a última é sempre aberta ("acima de"). Adicionar parte a última
// faixa fechada; remover junta com a vizinha.
// -----------------------------------------------------------------------------

import { type AutoApprovalRule, canAutoApprove } from '../../Solicitacao/prototype/autoApprovalWindow';
import type { PurchaseOrderFlowProfile } from '../../Solicitacao/prototype/purchaseOrderSteps';

/** Faixa de valor: só o limite de cima ("até", inclusive); `null` = a última, aberta. */
export interface ValueBand {
  up_to: number | null;
}

/** Faixa de cotação: o mínimo de cotações RESPONDIDAS para a compra avançar. */
export interface QuoteBand extends ValueBand {
  min_quotes: number | null;
}

/** Faixa de alçada: quem pode aprovar e quantos precisam aprovar (2 = dupla ciência). */
export interface ApprovalTier extends ValueBand {
  approver_uuids: string[];
  required: number | null;
}

/** Alçada de um tipo de operação (os tipos de entrada do cadastro). */
export interface ApprovalRule {
  operation_type_uuid: string;
  tiers: ApprovalTier[];
}

// ---- faixas de valor --------------------------------------------------------

/** De onde a faixa começa (exclusive; `null` = do zero) e até onde vai (`null` = sem teto). */
export function bandRange(bands: ValueBand[], index: number): { from: number | null; to: number | null } {
  return {
    from: index > 0 ? bands[index - 1]?.up_to ?? null : null,
    to: bands[index]?.up_to ?? null,
  };
}

/** Faixa de um valor: a primeira cujo "até" cobre o valor (o limite é inclusive); -1 sem faixas. */
export function bandIndexFor(bands: ValueBand[], value: number): number {
  return bands.findIndex((band, index) => index === bands.length - 1 || band.up_to === null || value <= band.up_to);
}

export type BandErrorCode = 'empty' | 'limit' | 'order';

export interface BandError {
  index: number;
  code: BandErrorCode;
}

/**
 * Valida as faixas: ao menos uma; cada faixa fechada com limite maior que zero e maior que o da
 * anterior. A última é sempre aberta (`normalizeBands`), então não há buraco nem sobreposição.
 */
export function validateBands(bands: ValueBand[]): BandError | null {
  if (bands.length === 0) return { index: 0, code: 'empty' };
  for (let index = 0; index < bands.length - 1; index += 1) {
    const limit = bands[index].up_to;
    if (limit === null || !(limit > 0)) return { index, code: 'limit' };
    const previous = index > 0 ? bands[index - 1].up_to : null;
    if (previous !== null && limit <= previous) return { index, code: 'order' };
  }
  return null;
}

/** Garante a última faixa aberta ("acima de"). */
export function normalizeBands<T extends ValueBand>(bands: T[]): T[] {
  if (bands.length === 0) return bands;
  const last = bands[bands.length - 1];
  return last.up_to === null ? bands : [...bands.slice(0, -1), { ...last, up_to: null }];
}

/**
 * Nova faixa: entra antes da última (aberta), com o dobro do último limite (ou 1.000, se não houver),
 * copiando os demais campos da última faixa. Sem faixas, nasce uma aberta a partir de `seed`.
 */
export function addBand<T extends ValueBand>(bands: T[], seed: T): T[] {
  if (bands.length === 0) return [{ ...seed, up_to: null }];
  const closed = bands.slice(0, -1);
  const last = bands[bands.length - 1];
  const previous = closed.length ? closed[closed.length - 1].up_to ?? 0 : 0;
  const limit = previous > 0 ? previous * 2 : 1000;
  return [...closed, { ...last, up_to: limit }, last];
}

/** Remove a faixa; a vizinha de cima passa a começar onde a removida começava. A única faixa fica. */
export function removeBand<T extends ValueBand>(bands: T[], index: number): T[] {
  if (bands.length <= 1 || index < 0 || index >= bands.length) return bands;
  return normalizeBands(bands.filter((_band, i) => i !== index));
}

/** Troca o limite de cima de uma faixa fechada. */
export function setBandLimit<T extends ValueBand>(bands: T[], index: number, value: number | null): T[] {
  if (index >= bands.length - 1) return bands;
  return bands.map((band, i) => (i === index ? { ...band, up_to: value } : band));
}

// ---- faixas de cotação -----------------------------------------------------

export type QuoteBandErrorCode = BandErrorCode | 'minQuotes';

export interface QuoteBandError {
  index: number;
  code: QuoteBandErrorCode;
}

/** Faixas válidas e, em cada uma, um mínimo inteiro de pelo menos 1 cotação respondida. */
export function validateQuoteBands(bands: QuoteBand[]): QuoteBandError | null {
  const bandError = validateBands(bands);
  if (bandError) return bandError;
  const index = bands.findIndex((band) => !Number.isInteger(band.min_quotes) || (band.min_quotes ?? 0) < 1);
  return index >= 0 ? { index, code: 'minQuotes' } : null;
}

export interface QuoteRequirement {
  /** Mínimo de cotações respondidas (0 = sem mínimo). */
  required: number;
  /** Quantas faltam para atingir o mínimo. */
  missing: number;
  /** Faixa do valor (-1 = sem faixa ou perfil Simples). */
  bandIndex: number;
}

/**
 * Quantas cotações respondidas o valor exige e quantas faltam. Perfil Simples: sem mínimo (a cotação
 * é automática, premissa P4-5).
 */
export function quoteRequirement(
  bands: QuoteBand[],
  value: number,
  answered: number,
  profile: PurchaseOrderFlowProfile
): QuoteRequirement {
  if (profile === 'simples') return { required: 0, missing: 0, bandIndex: -1 };
  const bandIndex = bandIndexFor(bands, value);
  const required = bandIndex >= 0 ? bands[bandIndex].min_quotes ?? 0 : 0;
  return { required, missing: Math.max(0, required - answered), bandIndex };
}

// ---- alçadas de aprovação --------------------------------------------------

export type ApprovalRuleErrorCode = 'type' | 'duplicate' | BandErrorCode | 'approvers' | 'required';

export interface ApprovalRuleError {
  rule: number;
  tier: number;
  code: ApprovalRuleErrorCode;
}

/**
 * Cada alçada: um tipo de operação (sem repetir), faixas válidas e, em cada faixa, ao menos um
 * aprovador e a quantidade necessária entre 1 e o nº de aprovadores.
 */
export function validateApprovalRules(rules: ApprovalRule[]): ApprovalRuleError | null {
  for (let rule = 0; rule < rules.length; rule += 1) {
    const current = rules[rule];
    if (!current.operation_type_uuid) return { rule, tier: 0, code: 'type' };
    if (rules.findIndex((other) => other.operation_type_uuid === current.operation_type_uuid) !== rule) {
      return { rule, tier: 0, code: 'duplicate' };
    }
    const bandError = validateBands(current.tiers);
    if (bandError) return { rule, tier: bandError.index, code: bandError.code };
    for (let tier = 0; tier < current.tiers.length; tier += 1) {
      const { approver_uuids: approvers, required } = current.tiers[tier];
      if (approvers.length === 0) return { rule, tier, code: 'approvers' };
      if (!Number.isInteger(required) || (required ?? 0) < 1 || (required ?? 0) > approvers.length) {
        return { rule, tier, code: 'required' };
      }
    }
  }
  return null;
}

/** Alçada que aprova um valor de um tipo de operação; `null` quando o tipo não tem alçada. */
export function approvalTierFor(
  rules: ApprovalRule[],
  operationTypeUuid: string | null | undefined,
  value: number
): { tierIndex: number; tier: ApprovalTier } | null {
  const rule = operationTypeUuid ? rules.find((r) => r.operation_type_uuid === operationTypeUuid) : undefined;
  if (!rule) return null;
  const tierIndex = bandIndexFor(rule.tiers, value);
  return tierIndex >= 0 ? { tierIndex, tier: rule.tiers[tierIndex] } : null;
}

/**
 * Quantos precisam aprovar. Perfil Completo = dupla ciência (premissa P6-4): pelo menos 2, quando a
 * faixa tem 2 ou mais aprovadores.
 */
export function requiredApprovers(tier: ApprovalTier, profile: PurchaseOrderFlowProfile): number {
  const base = Math.max(1, tier.required ?? 1);
  const doubleScience = profile === 'completo' ? Math.min(2, tier.approver_uuids.length) : 0;
  return Math.max(base, doubleScience);
}

/** Caminho ao finalizar a Cotação. */
export type FinishRoute = 'direct' | 'auto' | 'approval' | 'noRule';

export interface FinishDecision {
  route: FinishRoute;
  /** Faixa da alçada (só em `approval`). */
  tierIndex: number;
  required: number;
  approver_uuids: string[];
}

/**
 * O que acontece ao finalizar: Simples gera direto (sem aprovação no perfil); dentro da aprovação
 * automática (valor somado no prazo) também; acima dela, vai para a alçada do tipo de operação e da
 * faixa do valor; sem alçada para o tipo, não finaliza (`noRule`).
 */
export function finishDecision(input: {
  profile: PurchaseOrderFlowProfile;
  value: number;
  approvedInWindow: number;
  auto: AutoApprovalRule;
  rules: ApprovalRule[];
  operationTypeUuid: string | null | undefined;
}): FinishDecision {
  const none = { tierIndex: -1, required: 0, approver_uuids: [] as string[] };
  if (input.profile === 'simples') return { route: 'direct', ...none };
  if (canAutoApprove(input.value, input.approvedInWindow, input.auto)) return { route: 'auto', ...none };
  const found = approvalTierFor(input.rules, input.operationTypeUuid, input.value);
  if (!found) return { route: 'noRule', ...none };
  return {
    route: 'approval',
    tierIndex: found.tierIndex,
    required: requiredApprovers(found.tier, input.profile),
    approver_uuids: found.tier.approver_uuids,
  };
}

// ---- aprovação da Cotação -----------------------------------------------------

export interface ApprovalDecision {
  user_uuid: string;
  decision: 'approved' | 'rejected';
  at: string;
  note?: string | null;
}

/** Aprovações dadas, se alguém recusou e se já atingiu o número necessário. */
export function approvalProgress(
  decisions: ApprovalDecision[],
  required: number
): { approved: number; rejected: boolean; complete: boolean } {
  const approved = decisions.filter((d) => d.decision === 'approved').length;
  const rejected = decisions.some((d) => d.decision === 'rejected');
  return { approved, rejected, complete: !rejected && approved >= required };
}

/** A pessoa pode decidir: está entre os aprovadores da faixa e ainda não decidiu nesta rodada. */
export function canDecideApproval(approverUuids: string[], decisions: ApprovalDecision[], userUuid: string): boolean {
  return approverUuids.includes(userUuid) && !decisions.some((d) => d.user_uuid === userUuid);
}
