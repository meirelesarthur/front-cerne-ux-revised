// src/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParameters.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 6) — as três
// PARAMETRIZAÇÕES de compra, separadas para não misturar:
//   1. Fluxo de compra: perfil (Simples, Padrão, Completo) e aprovação
//      automática (valor + prazo + contagem, `autoApprovalWindow.ts`);
//   2. Faixas de cotação: faixas livres de valor e o MÍNIMO de cotações
//      respondidas em cada uma ("sem o mínimo, a compra não avança");
//   3. Alçadas de aprovação: por TIPO de operação, faixas de valor, quem
//      aprova cada faixa e QUANTOS aprovadores são necessários.
// Regras puras (sem React), testadas; usadas pelas telas e pelos dados de
// demonstração (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`).
//
// Faixas sem buraco nem sobreposição por construção: cada faixa guarda só o
// limite de cima ("até X", inclusive); a de baixo começa um centavo acima de
// onde a anterior termina (07/12/2026: "até 10.000,00", "de 10.000,01 a …",
// `bandStart`) e a última é sempre aberta ("acima de"). Adicionar parte a
// última faixa fechada; remover junta com a vizinha; limite fora de ordem
// reorganiza pelo valor (`arrangeBands`). Isso vale para as FAIXAS DE COTAÇÃO.
//
// Nas ALÇADAS, desde 29/12/2026 (front oficial), o limite digitado no nível de
// cima VALE: é o TETO da alçada, e valor acima dele não tem quem aprove
// (`aboveLimit`: a compra é bloqueada). O nível sem limite é opcional.
// ~~O último nível é sempre aberto~~: substituída em 29/12/2026.
//
// Fusão com Autorizadores (decisões do dono de 02/12/2026): os aprovadores vêm
// do cadastro de Aprovadores (`approvers.ts`) e só valem nas FAZENDAS que
// controlam; a CIÊNCIA é uma etapa própria do perfil Completo, dada pelo
// encarregado do solicitante, depois da cotação. ~~"2 aprovadores = dupla
// ciência" e o Completo exigindo pelo menos 2~~: "dupla ciência" passa a ser só
// ciência do encarregado + aprovação da alçada; a quantidade é a da faixa.
// -----------------------------------------------------------------------------

import { type AutoApprovalRule, canAutoApprove } from '../../Solicitacao/prototype/autoApprovalWindow';
import type { PurchaseOrderFlowProfile } from '../../Solicitacao/prototype/purchaseOrderSteps';

import {
  type Approver,
  eligibleApprovers,
  type ExcludedApproverReason,
  exclusionReason,
  hasSupervisorChain,
  supervisorsOf,
} from './approvers';

/** Faixa de valor: só o limite de cima ("até", inclusive); `null` = a última, aberta. */
export interface ValueBand {
  up_to: number | null;
}

/** Faixa de cotação: o mínimo de cotações RESPONDIDAS para a compra avançar. */
export interface QuoteBand extends ValueBand {
  min_quotes: number | null;
}

/**
 * Faixa de alçada: quem pode aprovar (pessoas do cadastro de Aprovadores; no protótipo, o uuid da
 * pessoa — na API, `request_authorizer_id`) e quantos precisam aprovar.
 */
export interface ApprovalTier extends ValueBand {
  approver_uuids: string[];
  required: number | null;
}

/** Teto de aprovações necessárias numa faixa (o mesmo da API). */
export const MAX_REQUIRED_APPROVALS = 10;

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

/**
 * Onde a faixa começa de fato (decisão do dono, 07/12/2026): um centavo acima do "até" da anterior (a primeira vai
 * até R$ 10.000,00; a segunda começa em R$ 10.000,01). A primeira começa em zero.
 */
export function bandStart(from: number | null): number {
  return from === null ? 0 : Math.round((from + 0.01) * 100) / 100;
}

/**
 * Reorganiza as faixas pelo valor (decisão do dono, 07/12/2026): a faixa cujo "até" ficou abaixo de outra (inclusive
 * abaixo da primeira) muda de lugar e todas se recalculam, cada uma começando um centavo acima da anterior. Valor
 * repetido vira uma faixa só, com os campos da faixa `keepIndex` (a que a pessoa acabou de mudar) quando ela está
 * entre as repetidas. A última segue aberta. Com limite vazio ou zero numa faixa fechada, não mexe: quem acusa é a
 * validação.
 */
export function arrangeBands<T extends ValueBand>(bands: T[], keepIndex?: number): T[] {
  if (bands.length < 3) return bands;
  const closed = bands.slice(0, -1);
  if (closed.some((band) => band.up_to === null || !(band.up_to > 0))) return bands;
  const cents = (value: number | null) => Math.round((value ?? 0) * 100);
  const preferred = keepIndex !== undefined && keepIndex >= 0 && keepIndex < closed.length ? closed[keepIndex] : null;
  const candidates = preferred ? [preferred, ...closed.filter((_band, i) => i !== keepIndex)] : closed;
  const byLimit = new Map<number, T>();
  for (const band of candidates) {
    const key = cents(band.up_to);
    if (!byLimit.has(key)) byLimit.set(key, band);
  }
  const arranged = [...byLimit.entries()].sort((a, b) => a[0] - b[0]).map(([, band]) => band);
  return [...arranged, bands[bands.length - 1]];
}

/** As faixas mudaram de ordem ou se juntaram (para avisar a pessoa). */
export function bandsRearranged<T extends ValueBand>(before: T[], after: T[]): boolean {
  return before.length !== after.length || after.some((band, index) => band !== before[index]);
}

/** Faixa de um valor: a primeira cujo "até" cobre o valor (o limite é inclusive); -1 sem faixas. */
export function bandIndexFor(bands: ValueBand[], value: number): number {
  return bands.findIndex((band, index) => index === bands.length - 1 || band.up_to === null || value <= band.up_to);
}

/**
 * Nível da alçada que aprova um valor: o primeiro cujo "até" cobre o valor (o limite é inclusive) ou o sem limite.
 * -1 sem níveis ou quando o valor passa do TETO do último nível (29/12/2026, front oficial).
 */
export function tierIndexFor(tiers: ValueBand[], value: number): number {
  return tiers.findIndex((tier) => tier.up_to === null || value <= tier.up_to);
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

/**
 * Valida os níveis de uma alçada (29/12/2026, front oficial): como as faixas, mas o último também pode ter limite (o
 * teto), que precisa ser maior que o do nível anterior.
 */
export function validateTierLimits(tiers: ValueBand[]): BandError | null {
  if (tiers.length === 0) return { index: 0, code: 'empty' };
  const last = tiers[tiers.length - 1];
  return validateBands(last.up_to === null ? tiers : [...tiers, { up_to: null }]);
}

/** Garante a última faixa aberta ("acima de"). Só nas faixas de cotação: na alçada, o teto do último nível vale. */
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
 * aprovador e a quantidade necessária (inteiro de 1 a 10). ~~Necessários até o nº de aprovadores da
 * faixa~~: desde 02/12/2026 a 2ª aprovação em diante é do encarregado de quem aprovou (mesmo fora da
 * faixa), então uma faixa de 1 aprovador pode exigir 2 — quem confere é `tiersMissingSupervisor`.
 */
export function validateApprovalRules(rules: ApprovalRule[]): ApprovalRuleError | null {
  for (let rule = 0; rule < rules.length; rule += 1) {
    const current = rules[rule];
    if (!current.operation_type_uuid) return { rule, tier: 0, code: 'type' };
    if (rules.findIndex((other) => other.operation_type_uuid === current.operation_type_uuid) !== rule) {
      return { rule, tier: 0, code: 'duplicate' };
    }
    const bandError = validateTierLimits(current.tiers);
    if (bandError) return { rule, tier: bandError.index, code: bandError.code };
    for (let tier = 0; tier < current.tiers.length; tier += 1) {
      const { approver_uuids: approvers, required } = current.tiers[tier];
      if (approvers.length === 0) return { rule, tier, code: 'approvers' };
      if (!Number.isInteger(required) || (required ?? 0) < 1 || (required ?? 0) > MAX_REQUIRED_APPROVALS) {
        return { rule, tier, code: 'required' };
      }
    }
  }
  return null;
}

/** Aprovador de uma faixa de dupla aprovação (ou mais) sem a cadeia de encarregados que ela exige. */
export interface MissingSupervisor {
  rule: number;
  tier: number;
  user_uuid: string;
  required: number;
}

/**
 * REGRA VIGENTE (02/12/2026): numa faixa que exige 2 aprovações ou mais, TODO aprovador ativo da faixa
 * precisa ter encarregado vinculado (um aprovador ativo com ele em "É encarregado de"); com N
 * aprovações, uma cadeia de N − 1 encarregados acima dele. Sem isso, a Alçada não salva.
 */
export function tiersMissingSupervisor(rules: ApprovalRule[], approvers: Approver[]): MissingSupervisor[] {
  return rules.flatMap((rule, ruleIndex) =>
    rule.tiers.flatMap((tier, tierIndex) =>
      tierMissingSupervisor(tier, approvers).map((user_uuid) => ({
        rule: ruleIndex,
        tier: tierIndex,
        user_uuid,
        required: requiredApprovers(tier),
      }))
    )
  );
}

/**
 * Os aprovadores ativos de UMA faixa sem a cadeia de encarregados que ela exige (mesma regra de
 * `tiersMissingSupervisor`; usada também no aviso da linha da tabela de níveis, 02/12/2026).
 */
export function tierMissingSupervisor(tier: ApprovalTier, approvers: Approver[]): string[] {
  const required = requiredApprovers(tier);
  if (required < 2) return [];
  const active = new Set(approvers.filter((a) => a.active).map((a) => a.user_uuid));
  return tier.approver_uuids.filter((uuid) => active.has(uuid) && !hasSupervisorChain(approvers, uuid, required - 1));
}

/** Alçada que aprova um valor de um tipo de operação; `null` sem alçada do tipo ou acima do teto dela. */
export function approvalTierFor(
  rules: ApprovalRule[],
  operationTypeUuid: string | null | undefined,
  value: number
): { tierIndex: number; tier: ApprovalTier } | null {
  const rule = operationTypeUuid ? rules.find((r) => r.operation_type_uuid === operationTypeUuid) : undefined;
  if (!rule) return null;
  const tierIndex = tierIndexFor(rule.tiers, value);
  return tierIndex >= 0 ? { tierIndex, tier: rule.tiers[tierIndex] } : null;
}

/**
 * Quantos precisam aprovar: o número da faixa (1 ou mais), em qualquer perfil. ~~Perfil Completo =
 * dupla ciência, pelo menos 2 (premissa P6-4)~~: substituída em 02/12/2026 — a ciência do encarregado
 * virou etapa própria e "2 aprovadores" é só a quantidade da faixa.
 */
export function requiredApprovers(tier: ApprovalTier): number {
  return Math.max(1, tier.required ?? 1);
}

/** Tipos de compra sem alçada (29/12/2026, front oficial): fora do Simples, a compra deles para em `noRule`. */
export function typesWithoutRule<T extends { uuid: string }>(types: T[], rules: ApprovalRule[]): T[] {
  return types.filter(
    (type) => !rules.some((rule) => rule.operation_type_uuid === type.uuid && rule.tiers.length > 0)
  );
}

/** Uma faixa de alçada em que a pessoa aparece ("Onde aprova", só leitura na ficha do Aprovador). */
export interface ApproverPlace {
  operation_type_uuid: string;
  tierIndex: number;
  band: { from: number | null; to: number | null };
  required: number;
  approvers: number;
}

/** "Onde aprova": cada faixa de cada alçada que tem a pessoa entre os aprovadores (lido das Alçadas). */
export function approverPlaces(rules: ApprovalRule[], userUuid: string): ApproverPlace[] {
  return rules.flatMap((rule) =>
    rule.tiers.flatMap((tier, tierIndex) =>
      tier.approver_uuids.includes(userUuid)
        ? [
            {
              operation_type_uuid: rule.operation_type_uuid,
              tierIndex,
              band: bandRange(rule.tiers, tierIndex),
              required: requiredApprovers(tier),
              approvers: tier.approver_uuids.length,
            },
          ]
        : []
    )
  );
}

/** Tipos de operação (alçadas) em que a pessoa aparece, sem repetir: o resumo da lista de Aprovadores. */
export function approverRuleTypes(rules: ApprovalRule[], userUuid: string): string[] {
  return [...new Set(approverPlaces(rules, userUuid).map((place) => place.operation_type_uuid))];
}

/**
 * Caminho ao finalizar a Cotação. `noApprover` (02/12/2026): a faixa tem alçada, mas nenhum aprovador
 * dela que controla a fazenda da Cotação (e está ativo) pode começar — na dupla aprovação, precisa
 * ter a cadeia de encarregados. Não finaliza, como `noRule`. `aboveLimit` (29/12/2026, front oficial): há
 * alçada para o tipo, mas o valor passa do teto do último nível — também não segue.
 */
export type FinishRoute = 'direct' | 'auto' | 'approval' | 'noRule' | 'noApprover' | 'aboveLimit';

/** Caminhos que impedem criar ou finalizar a compra. */
export function isBlockedRoute(route: FinishRoute): boolean {
  return route === 'noRule' || route === 'noApprover' || route === 'aboveLimit';
}

export interface FinishDecision {
  route: FinishRoute;
  /** Faixa da alçada (em `approval` e `noApprover`). */
  tierIndex: number;
  required: number;
  /** Aprovadores da faixa que valem na fazenda da Cotação (ativos e que controlam a fazenda). */
  approver_uuids: string[];
  /** Aprovadores da faixa que ficaram de fora (outra fazenda, inativos ou quem pede a compra). */
  excluded_uuids: string[];
  /** O motivo de cada um de fora (29/12/2026, front oficial). */
  excluded_reasons: Record<string, ExcludedApproverReason>;
}

/** Entrada da decisão ao finalizar. */
export interface FinishDecisionInput {
  profile: PurchaseOrderFlowProfile;
  /** Regra vigente de 02/12/2026: o TOTAL DAS ESCOLHAS feitas ao finalizar (o que vira Ordem). */
  value: number;
  approvedInWindow: number;
  auto: AutoApprovalRule;
  rules: ApprovalRule[];
  operationTypeUuid: string | null | undefined;
  /** Fazenda da Cotação: o aprovador só vale nas fazendas que controla. */
  farmUuid: string | null | undefined;
  /** Cadastro de Aprovadores (ativo, fazendas e "É encarregado de"). */
  approvers: Approver[];
  /**
   * Quem pede (29/12/2026, front oficial): o solicitante da Cotação ou quem cria a Ordem avulsa. Fica fora da 1ª
   * aprovação da própria compra quando outro aprovador da faixa pode começar; se ninguém mais pode, continua.
   */
  requesterUuid?: string | null;
}

/**
 * O que acontece ao finalizar: Simples gera direto (sem aprovação no perfil); dentro da aprovação
 * automática (valor somado no prazo) também; acima dela, vai para a alçada do tipo de operação e da
 * faixa do valor, só com os aprovadores que controlam a fazenda da Cotação; sem alçada para o tipo,
 * não finaliza (`noRule`); acima do teto do último nível, também não (`aboveLimit`); sem aprovador da
 * faixa que possa começar na fazenda, também não (`noApprover`).
 */
export function finishDecision(input: FinishDecisionInput): FinishDecision {
  const none = {
    tierIndex: -1,
    required: 0,
    approver_uuids: [] as string[],
    excluded_uuids: [] as string[],
    excluded_reasons: {},
  };
  if (input.profile === 'simples') return { route: 'direct', ...none };
  if (canAutoApprove(input.value, input.approvedInWindow, input.auto)) return { route: 'auto', ...none };
  const found = approvalTierFor(input.rules, input.operationTypeUuid, input.value);
  if (!found) {
    const hasTiers = input.rules.some(
      (rule) => rule.operation_type_uuid === input.operationTypeUuid && rule.tiers.length > 0
    );
    return { route: hasTiers ? 'aboveLimit' : 'noRule', ...none };
  }
  const valid = eligibleApprovers(found.tier.approver_uuids, input.approvers, input.farmUuid);
  const required = requiredApprovers(found.tier);
  // Na dupla aprovação (ou mais), só começa quem tem a cadeia de encarregados acima (regra de 02/12).
  const someoneStarts = (uuids: string[]) =>
    uuids.some((uuid) => hasSupervisorChain(input.approvers, uuid, required - 1));
  // Quem pede não aprova a própria compra na 1ª aprovação, a não ser que ninguém mais possa começar (29/12).
  const others = valid.eligible.filter((uuid) => uuid !== input.requesterUuid);
  const requesterOut = others.length < valid.eligible.length && someoneStarts(others);
  const eligible = requesterOut ? others : valid.eligible;
  const excluded = requesterOut ? [...valid.excluded, input.requesterUuid as string] : valid.excluded;
  const canStart = someoneStarts(eligible);
  const reasonOf = (uuid: string): ExcludedApproverReason =>
    exclusionReason(
      input.approvers.find((a) => a.user_uuid === uuid),
      input.farmUuid
    ) ?? 'requester';
  return {
    route: canStart ? 'approval' : 'noApprover',
    tierIndex: found.tierIndex,
    required,
    approver_uuids: eligible,
    excluded_uuids: excluded,
    excluded_reasons: Object.fromEntries(excluded.map((uuid) => [uuid, reasonOf(uuid)])),
  };
}

/** Caminho que o "Finalizar e gerar ordens" mostra (e o servidor aplica). */
export type FinishPath =
  | 'direct'
  | 'auto'
  | 'science'
  | 'approval'
  | 'quotes'
  | 'noRule'
  | 'noApprover'
  | 'aboveLimit';

export interface FinishPlan {
  /** Total das escolhas (o valor que vale). */
  value: number;
  quote: QuoteRequirement;
  decision: FinishDecision;
  /** Vai antes para a ciência do encarregado do solicitante (perfil Completo). */
  science: boolean;
  path: FinishPath;
}

/**
 * REGRA VIGENTE (02/12/2026): o valor que define a faixa de cotação (mínimo de cotações), a alçada e a
 * aprovação automática é SEMPRE o total das escolhas feitas ao finalizar (o fornecedor escolhido para
 * cada item, o que vira Ordem). ~~O melhor preço de cada item (premissa P6-5)~~ só fica como
 * estimativa no detalhe, antes de finalizar. Sem o mínimo de cotações da faixa do total escolhido, não
 * finaliza (`quotes`); depois, a decisão da alçada e, no Completo com encarregado, a ciência antes.
 */
export function finishPlan(
  input: FinishDecisionInput & { quoteBands: QuoteBand[]; answered: number; supervisorUuids: string[] }
): FinishPlan {
  const quote = quoteRequirement(input.quoteBands, input.value, input.answered, input.profile);
  const decision = finishDecision(input);
  const science = decision.route === 'approval' && needsScience(input.profile, input.supervisorUuids);
  const path: FinishPath =
    quote.missing > 0
      ? 'quotes'
      : decision.route === 'approval'
        ? science
          ? 'science'
          : 'approval'
        : decision.route;
  return { value: input.value, quote, decision, science, path };
}

// ---- aprovação da Cotação (e, desde 02/12/2026, da Ordem avulsa) ----------------

/** Pessoa como a tela lê (uuid e nome). */
export interface PersonRef {
  uuid: string;
  name: string;
}

/** Aprovador da faixa que ficou de fora, com o motivo (29/12/2026, front oficial). */
export interface ExcludedPersonRef extends PersonRef {
  reason?: ExcludedApproverReason;
}

/**
 * Rodada de aprovação como as telas leem (Cotação e Ordem avulsa, painel comum `ApprovalRoundPanel`):
 * quem pode aprovar na faixa (que vale na fazenda), quantos precisam e as decisões da rodada.
 */
export interface ApprovalRoundView {
  required: number;
  approvers: PersonRef[];
  /** Aprovadores da faixa que ficaram de fora (outra fazenda, inativos ou quem pede a compra). */
  excluded?: ExcludedPersonRef[];
  decisions: (Omit<ApprovalDecision, 'decision'> & { decision: 'approved' | 'rejected' })[];
}

/** Linha do histórico: aprovou, recusou e (Cotação, perfil Completo) deu ciência ou devolveu. */
export interface ApprovalLogEntryView {
  user_uuid: string;
  user: PersonRef;
  decision: 'approved' | 'rejected' | 'acknowledged' | 'returned';
  at: string;
  note?: string | null;
  via_science?: boolean;
}

export interface ApprovalDecision {
  user_uuid: string;
  decision: 'approved' | 'rejected';
  at: string;
  note?: string | null;
  /** A aprovação veio da ciência do encarregado que também é aprovador da faixa (02/12/2026). */
  via_science?: boolean;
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

// ---- ordem de aprovação pela hierarquia (regra vigente de 02/12/2026) -----------

/** Vínculo "É encarregado de" de um aprovador (do cadastro de Aprovadores). */
export interface BossLink {
  user_uuid: string;
  supervises: string[];
}

/**
 * Hierarquia DENTRO da faixa: para cada aprovador da faixa, os outros aprovadores da faixa de quem ele é
 * encarregado (vínculo direto). Pessoas fora da faixa não entram (não há ordem "através" delas).
 */
function subordinatesInTier(approverUuids: string[], links: BossLink[]): Map<string, string[]> {
  const members = new Set(approverUuids);
  return new Map(
    approverUuids.map((uuid) => [
      uuid,
      (links.find((link) => link.user_uuid === uuid)?.supervises ?? []).filter(
        (other) => other !== uuid && members.has(other)
      ),
    ])
  );
}

/**
 * Hierarquia dentro da faixa (02/12/2026): degrau 1 = os aprovadores da faixa que não são encarregados
 * de nenhum outro aprovador da faixa (os "internos"); degrau seguinte = quem só é encarregado de gente
 * dos degraus anteriores; e assim por diante. Sem vínculo entre si, mesmo degrau (qualquer ordem).
 * Vínculo em ciclo (A encarregado de B e B de A): os do ciclo ficam juntos no último degrau. Define
 * quem está LIBERADO para a 1ª aprovação (`approvalTurn`); a partir da 2ª, aprova o encarregado de quem
 * aprovou por último.
 */
export function approvalStages(approverUuids: string[], links: BossLink[]): string[][] {
  const subordinates = subordinatesInTier(approverUuids, links);
  const stages: string[][] = [];
  const placed = new Set<string>();
  let remaining = [...approverUuids];
  while (remaining.length) {
    const stage = remaining.filter((uuid) => (subordinates.get(uuid) ?? []).every((sub) => placed.has(sub)));
    const next = stage.length ? stage : remaining; // ciclo: o que sobrou fica junto
    stages.push(next);
    next.forEach((uuid) => placed.add(uuid));
    remaining = remaining.filter((uuid) => !placed.has(uuid));
  }
  return stages;
}

/**
 * Quem `userUuid` ainda espera: os aprovadores da faixa de quem ele é encarregado (de degraus anteriores
 * ao dele) e que ainda não aprovaram. O encarregado só decide depois que os "internos" dele na faixa
 * aprovarem; quem não é encarregado de ninguém na faixa não espera ninguém.
 */
export function approvalWaitingFor(
  approverUuids: string[],
  links: BossLink[],
  decisions: ApprovalDecision[],
  userUuid: string
): string[] {
  const stages = approvalStages(approverUuids, links);
  const stageOf = (uuid: string) => stages.findIndex((stage) => stage.includes(uuid));
  const mine = stageOf(userUuid);
  const approved = new Set(decisions.filter((d) => d.decision === 'approved').map((d) => d.user_uuid));
  return (subordinatesInTier(approverUuids, links).get(userUuid) ?? []).filter(
    (sub) => stageOf(sub) < mine && !approved.has(sub)
  );
}

/** De quem é a vez na rodada de aprovação. */
export type ApprovalTurn =
  /** 1ª aprovação: os aprovadores da faixa liberados pela hierarquia (os "internos"). */
  | { kind: 'tier'; approvers: string[] }
  /** 2ª em diante (dupla aprovação): o(s) encarregado(s) de quem aprovou por último. */
  | { kind: 'supervisor'; of: string; approvers: string[] }
  /** Completa ou recusada. */
  | { kind: 'done' };

/**
 * REGRA VIGENTE (02/12/2026, ordem pela hierarquia e dupla aprovação):
 *   - 1ª aprovação: qualquer aprovador da faixa (que vale na fazenda) LIBERADO — o encarregado de
 *     outro aprovador da faixa espera por ele (`approvalWaitingFor`); na dupla aprovação, só quem tem
 *     a cadeia de encarregados acima;
 *   - faixa de 1 necessário: termina aí (não sobe);
 *   - 2 ou mais: a 2ª é do ENCARREGADO de quem aprovou primeiro (aprovador ativo, mesmo fora da faixa;
 *     se não controla a fazenda, a tela avisa e não bloqueia); a 3ª, do encarregado dele; e assim por
 *     diante. Com mais de um encarregado, qualquer um deles.
 * ~~Degraus da faixa até a quantidade necessária (qualquer aprovador da faixa no seu degrau)~~:
 * substituída no mesmo dia pelo refino do dono ("dupla aprovação = o aprovador + o encarregado dele").
 */
export function approvalTurn(
  round: { approver_uuids: string[]; required: number; decisions: ApprovalDecision[] },
  approvers: Approver[]
): ApprovalTurn {
  const progress = approvalProgress(round.decisions, round.required);
  if (progress.rejected || progress.complete) return { kind: 'done' };
  const decided = new Set(round.decisions.map((d) => d.user_uuid));
  const approved = round.decisions.filter((d) => d.decision === 'approved').map((d) => d.user_uuid);
  // Quantos níveis de encarregado ainda precisam existir acima de quem aprova agora.
  const levelsAbove = round.required - approved.length - 1;
  if (approved.length === 0) {
    return {
      kind: 'tier',
      approvers: round.approver_uuids.filter(
        (uuid) =>
          !decided.has(uuid) &&
          approvalWaitingFor(round.approver_uuids, approvers, round.decisions, uuid).length === 0 &&
          hasSupervisorChain(approvers, uuid, levelsAbove)
      ),
    };
  }
  const last = approved[approved.length - 1];
  return {
    kind: 'supervisor',
    of: last,
    approvers: supervisorsOf(approvers, last)
      .map((boss) => boss.user_uuid)
      .filter((uuid) => !decided.has(uuid) && hasSupervisorChain(approvers, uuid, levelsAbove, new Set(decided))),
  };
}

/** Pode decidir (aprovar ou recusar) AGORA: é a vez dele na rodada (`approvalTurn`). */
export function canDecideApprovalNow(
  round: { approver_uuids: string[]; required: number; decisions: ApprovalDecision[] },
  approvers: Approver[],
  userUuid: string
): boolean {
  const turn = approvalTurn(round, approvers);
  return turn.kind !== 'done' && turn.approvers.includes(userUuid);
}

// ---- ciência do encarregado (perfil Completo, 02/12/2026) ---------------------

/**
 * DECISÃO DO DONO (02/12/2026): a ciência NÃO conta como aprovação. Mesmo que o encarregado do
 * solicitante também seja aprovador da faixa, depois de "Dar ciência" ele clica "Aprovar" na etapa de
 * Aprovação (menos atrito: a pessoa sente que aprovou). ~~Em confirmação: a ciência do encarregado que é
 * aprovador da faixa conta como uma das aprovações (o `auto_promote` do Cerne de hoje).~~ A chave fica
 * desligada (e testada assim); `acknowledgeRound` só registra a aprovação se alguém a religar.
 */
export const SCIENCE_COUNTS_AS_APPROVAL = false;

/**
 * A Cotação passa pela ciência: perfil Completo e o solicitante tem encarregado (vínculo "É encarregado
 * de" no cadastro de Aprovadores). Sem encarregado, pula a ciência. Simples e Padrão não têm ciência.
 */
export function needsScience(profile: PurchaseOrderFlowProfile, supervisorUuids: string[]): boolean {
  return profile === 'completo' && supervisorUuids.length > 0;
}

/** A ciência de `supervisorUuid` conta como aprovação: a chave está ligada e ele é aprovador elegível da faixa. */
export function scienceCountsAsApproval(
  supervisorUuid: string,
  eligibleApproverUuids: string[],
  enabled: boolean = SCIENCE_COUNTS_AS_APPROVAL
): boolean {
  return enabled && eligibleApproverUuids.includes(supervisorUuid);
}

/** Pode dar ciência (ou devolver): é um dos encarregados do solicitante desta rodada. */
export function canAcknowledge(supervisorUuids: string[], userUuid: string): boolean {
  return supervisorUuids.includes(userUuid);
}

/**
 * Dar ciência: as decisões da rodada depois dela (com a aprovação do encarregado, quando conta) e se a
 * aprovação já ficou completa (ex.: faixa de 1 aprovador e o encarregado é o aprovador).
 */
export function acknowledgeRound(
  round: { approver_uuids: string[]; required: number; decisions: ApprovalDecision[] },
  supervisorUuid: string,
  at: string,
  enabled: boolean = SCIENCE_COUNTS_AS_APPROVAL
): { decisions: ApprovalDecision[]; counted: boolean; complete: boolean } {
  const counted =
    scienceCountsAsApproval(supervisorUuid, round.approver_uuids, enabled) &&
    !round.decisions.some((d) => d.user_uuid === supervisorUuid);
  const decisions = counted
    ? [...round.decisions, { user_uuid: supervisorUuid, decision: 'approved' as const, at, via_science: true }]
    : round.decisions;
  return { decisions, counted, complete: approvalProgress(decisions, round.required).complete };
}

// ---- situação da Cotação na aprovação ----------------------------------------

/** Situações gravadas por onde a aprovação passa ("Em análise" sai de "aberta" com respostas). */
export type ApprovalFlowStatus = 'aberta' | 'aguardando_ciencia' | 'aguardando_aprovacao' | 'finalizada';

export type ApprovalFlowEvent =
  | { type: 'finish'; route: FinishRoute; science: boolean }
  | { type: 'acknowledge'; complete: boolean }
  | { type: 'return' }
  | { type: 'approve'; complete: boolean }
  | { type: 'reject' };

/**
 * Transições da situação (`null` = não muda: a ação não vale nesta situação ou não finaliza):
 *   aberta ─finalizar→ finalizada (Simples ou aprovação automática)
 *                    → aguardando_ciencia (alçada + ciência) → aguardando_aprovacao (alçada)
 *   aguardando_ciencia ─ciência→ aguardando_aprovacao (ou finalizada, se a ciência completou)
 *                      ─devolver→ aberta (volta a "Em análise")
 *   aguardando_aprovacao ─aprovar→ aguardando_aprovacao (ou finalizada, com o número necessário)
 *                        ─recusar→ aberta
 */
export function nextApprovalStatus(current: ApprovalFlowStatus, event: ApprovalFlowEvent): ApprovalFlowStatus | null {
  switch (event.type) {
    case 'finish':
      if (current !== 'aberta') return null;
      if (event.route === 'direct' || event.route === 'auto') return 'finalizada';
      if (event.route === 'approval') return event.science ? 'aguardando_ciencia' : 'aguardando_aprovacao';
      return null;
    case 'acknowledge':
      if (current !== 'aguardando_ciencia') return null;
      return event.complete ? 'finalizada' : 'aguardando_aprovacao';
    case 'return':
      return current === 'aguardando_ciencia' ? 'aberta' : null;
    case 'approve':
      if (current !== 'aguardando_aprovacao') return null;
      return event.complete ? 'finalizada' : 'aguardando_aprovacao';
    case 'reject':
      return current === 'aguardando_aprovacao' ? 'aberta' : null;
    default:
      return null;
  }
}
