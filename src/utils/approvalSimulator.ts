// src/utils/approvalSimulator.ts
// -----------------------------------------------------------------------------
// Regra PURA do SIMULADOR DE APROVAÇÃO das parametrizações de compra (ESP-24, regra 6 e aceite 2). Onda F10 da fila
// fiscal (03/12/2026; protótipo, não portar enquanto a API não existir).
//
// Não tem regra própria: dados o valor, o tipo de operação, a fazenda e a data, pega as faixas de cotação e as
// alçadas EM VIGOR NAQUELA DATA (C-15, `versionInForce`), soma o que já foi aprovado automaticamente no prazo que
// termina na data e chama a MESMA decisão que a Cotação e a Ordem avulsa usam ao enviar (`finishDecision`, em
// `purchaseParameters.ts`). Por isso o simulador responde igual ao envio. O mock da compra usa esta soma também
// (`purchaseOrdersDemo.ts`, `autoApprovedInWindow`).
//
// A ciência do encarregado de quem pediu (perfil Completo) aparece como etapa à parte e NÃO conta como aprovação
// (`SCIENCE_COUNTS_AS_APPROVAL = false`, decisão do dono).
//
// 29/12/2026 (front oficial): a simulação recebe a ORIGEM (Cotação ou Ordem avulsa; na avulsa não há mínimo de
// cotações nem ciência) e QUEM PEDE (fica fora da 1ª aprovação; a ciência só acontece se tiver encarregado ativo).
// -----------------------------------------------------------------------------

import {
  type ApprovalRule,
  bandRange,
  type FinishDecision,
  finishDecision,
  needsScience,
  type QuoteBand,
  quoteRequirement,
  SCIENCE_COUNTS_AS_APPROVAL,
} from '@/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParameters';
import { type Approver, supervisorsOf } from '@/pages/Administrativo/OrdensCompra/parametrizacoes/approvers';
import {
  approvalWindowStart,
  autoApprovalLimit,
  type AutoApprovalRule,
} from '@/pages/Administrativo/Solicitacao/prototype/autoApprovalWindow';
import type { PurchaseOrderFlowProfile } from '@/pages/Administrativo/Solicitacao/prototype/purchaseOrderSteps';

import { type EffectiveVersion, versionInForce } from './changeLogRules';

/** Uma compra aprovada sem aprovador (Cotação finalizada ou Ordem avulsa): data e hora e o valor. */
export interface AutoApprovedRow {
  at: string;
  value: number;
}

/** O prazo da aprovação automática que termina na data e a soma já usada nele (valor + prazo + contagem). */
export function approvedInWindowOn(
  rows: AutoApprovedRow[],
  on: string,
  auto: AutoApprovalRule
): { start: string; used: number } {
  const start = approvalWindowStart(on, auto.period, auto.counting);
  const used = rows.reduce((sum, row) => {
    const day = row.at.slice(0, 10);
    return day >= start && day <= on ? sum + row.value : sum;
  }, 0);
  return { start, used };
}

/** De onde a compra simulada vem. */
export type ApprovalSimulationKind = 'quotation' | 'standalone';

export interface ApprovalSimulationInput {
  /** Padrão: Cotação. */
  kind?: ApprovalSimulationKind;
  /** Quem pede (o solicitante da Cotação ou quem cria a Ordem avulsa). */
  requesterUuid?: string | null;
  value: number;
  /** A data da compra (AAAA-MM-DD). */
  on: string;
  operationTypeUuid: string | null | undefined;
  farmUuid: string | null | undefined;
  profile: PurchaseOrderFlowProfile;
  auto: AutoApprovalRule;
  approvers: Approver[];
  ruleVersions: EffectiveVersion<ApprovalRule[]>[];
  quoteBandVersions: EffectiveVersion<QuoteBand[]>[];
  approvedRows: AutoApprovedRow[];
}

export interface ApprovalSimulation {
  /** A mesma decisão do envio. */
  decision: FinishDecision;
  /** Faixa da alçada (em `approval` e `noApprover`). */
  band: { from: number | null; to: number | null } | null;
  window: { start: string; used: number; limit: number | null };
  /** Mínimo de cotações respondidas da faixa do valor (0 = sem mínimo; `null` = não se aplica à Ordem avulsa). */
  quotesRequired: number | null;
  /** Ciência do encarregado de quem pediu antes da aprovação (perfil Completo, quando há encarregado). */
  science: boolean;
  /** Quem dá a ciência (os encarregados ativos de quem pede); vazio quando ela não acontece. */
  scienceBy: string[];
  /** A ciência conta como aprovação? Não (decisão do dono). */
  scienceCountsAsApproval: boolean;
  /** "Vale a partir de" das alçadas usadas (`null` = nenhuma alçada em vigor na data). */
  rulesFrom: string | null;
}

/** O que aconteceria com a compra (ESP-24, regra 6): aprovação automática e por quê, ou quem aprovaria. */
export function simulateApproval(input: ApprovalSimulationInput): ApprovalSimulation {
  const rulesVersion = versionInForce(input.ruleVersions, input.on);
  const rules = rulesVersion?.value ?? [];
  const bands = versionInForce(input.quoteBandVersions, input.on)?.value ?? [];
  const window = approvedInWindowOn(input.approvedRows, input.on, input.auto);
  const decision = finishDecision({
    profile: input.profile,
    value: input.value,
    approvedInWindow: window.used,
    auto: input.auto,
    rules,
    operationTypeUuid: input.operationTypeUuid,
    farmUuid: input.farmUuid,
    approvers: input.approvers,
    requesterUuid: input.requesterUuid,
  });
  const standalone = input.kind === 'standalone';
  const supervisors = input.requesterUuid
    ? supervisorsOf(input.approvers, input.requesterUuid).map((a) => a.user_uuid)
    : [];
  // A avulsa não tem cotação, então não tem ciência (decisão do dono de 02/12/2026).
  const science = !standalone && decision.route === 'approval' && needsScience(input.profile, supervisors);
  const rule = rules.find((r) => r.operation_type_uuid === input.operationTypeUuid);
  return {
    decision,
    band: rule && decision.tierIndex >= 0 ? bandRange(rule.tiers, decision.tierIndex) : null,
    window: { ...window, limit: autoApprovalLimit(input.auto) },
    quotesRequired: standalone ? null : quoteRequirement(bands, input.value, 0, input.profile).required,
    science,
    scienceBy: science ? supervisors : [],
    scienceCountsAsApproval: SCIENCE_COUNTS_AS_APPROVAL,
    rulesFrom: rulesVersion?.effective_from ?? null,
  };
}
