// src/pages/Administrativo/OrdensCompra/parametrizacoes/approvalTierLevels.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (pedido do dono de 02/12/2026) — os NÍVEIS de uma alçada como
// cadastro + tabela: "um modelo tabela dentro de cada nível com os campos acima
// da tabela; cadastrou, cai pra tabela o valor e a pessoa (pode selecionar
// múltiplos; o sistema se resolve por trás e dá liberdade ao usuário)".
// Regras puras (sem React), testadas; usadas por `ApprovalRuleLevels.tsx`.
//
// O modelo continua o de `purchaseParameters.ts` (cada nível guarda só o
// limite de cima, "até", inclusive). O que muda é como se monta a lista:
//   - "Até" vazio = nível SEM LIMITE (o de cima); só existe um, porque valor
//     repetido junta;
//   - adicionar ordena por valor (sem limite por último) e as faixas se
//     recalculam; valor que já tem nível JUNTA os aprovadores nele (sem repetir
//     pessoa) e fica com o "necessários" informado por último;
//   - editar = tirar o nível e adicionar de novo (pode juntar com outro);
//   - remover tira da lista (pode zerar; a validação da tela acusa);
//   - o limite digitado no nível de cima VALE (29/12/2026, front oficial): acima
//     dele não há alçada e a compra é bloqueada (a tela avisa,
//     `closedTopLimit`). O nível sem limite é opcional; havendo outros abaixo
//     dele, a tela lembra que ele aprova qualquer valor acima (`openTopFrom`).
//     ~~Sem nível sem limite, o de cima continuava aberto (`ignoredTopLimit`)~~:
//     substituída em 29/12/2026.
// -----------------------------------------------------------------------------

import { type Approver } from './approvers';
import {
  type ApprovalTier,
  bandRange,
  MAX_REQUIRED_APPROVALS,
  tierMissingSupervisor,
  type ValueBand,
} from './purchaseParameters';

/** Linha de cadastro de um nível (os campos acima da tabela). `up_to` `null` = sem limite. */
export interface TierDraft {
  up_to: number | null;
  approver_uuids: string[];
  required: number | null;
}

/** Linha de cadastro vazia: sem limite, sem aprovador, 1 necessário. */
export const EMPTY_TIER_DRAFT: TierDraft = { up_to: null, approver_uuids: [], required: 1 };

export type TierDraftErrorCode = 'limit' | 'approvers' | 'required';

/** A linha de cadastro pode entrar: limite maior que zero (ou vazio), ao menos um aprovador, necessários de 1 a 10. */
export function validateTierDraft(draft: TierDraft): TierDraftErrorCode | null {
  if (draft.up_to !== null && !(draft.up_to > 0)) return 'limit';
  if (draft.approver_uuids.length === 0) return 'approvers';
  const required = draft.required ?? 0;
  if (!Number.isInteger(required) || required < 1 || required > MAX_REQUIRED_APPROVALS) return 'required';
  return null;
}

/** Ordena por limite (sem limite por último); empate mantém a ordem. */
export function sortTiers<T extends ValueBand>(tiers: T[]): T[] {
  return [...tiers].sort((a, b) => {
    if (a.up_to === b.up_to) return 0;
    if (a.up_to === null) return 1;
    if (b.up_to === null) return -1;
    return a.up_to - b.up_to;
  });
}

const unique = (uuids: string[]) => [...new Set(uuids)];

/** Resultado de adicionar/editar: a lista nova, o índice do nível que recebeu a linha e se juntou. */
export interface TierUpsert {
  tiers: ApprovalTier[];
  index: number;
  merged: boolean;
}

/**
 * Adiciona a linha de cadastro: se já há nível com o mesmo "até" (sem limite conta como valor), junta os
 * aprovadores nele (sem repetir pessoa, na ordem em que entraram) e fica com o "necessários" informado
 * agora; senão, entra como nível novo. Sempre devolve a lista ordenada por valor.
 */
export function upsertTier(tiers: ApprovalTier[], draft: TierDraft): TierUpsert {
  const existing = tiers.find((tier) => tier.up_to === draft.up_to);
  const target: ApprovalTier = existing
    ? {
        ...existing,
        approver_uuids: unique([...existing.approver_uuids, ...draft.approver_uuids]),
        required: draft.required,
      }
    : { up_to: draft.up_to, approver_uuids: unique(draft.approver_uuids), required: draft.required };
  const next = sortTiers(existing ? tiers.map((tier) => (tier === existing ? target : tier)) : [...tiers, target]);
  return { tiers: next, index: next.indexOf(target), merged: !!existing };
}

/** Remove o nível (pode ficar sem nenhum; quem acusa é a validação da tela). As faixas se recalculam. */
export function removeTier(tiers: ApprovalTier[], index: number): ApprovalTier[] {
  if (index < 0 || index >= tiers.length) return tiers;
  return tiers.filter((_tier, i) => i !== index);
}

/**
 * Salva a edição de um nível: tira o nível e adiciona a linha de novo. Mesmo valor = troca aprovadores e
 * necessários; valor de outro nível = junta com ele; valor novo = muda de lugar na ordem.
 */
export function editTier(tiers: ApprovalTier[], index: number, draft: TierDraft): TierUpsert {
  return upsertTier(removeTier(tiers, index), draft);
}

/** Carrega um nível na linha de cadastro (para editar). */
export function tierToDraft(tier: ApprovalTier): TierDraft {
  return { up_to: tier.up_to, approver_uuids: [...tier.approver_uuids], required: tier.required ?? 1 };
}

/** Faixa de cada nível, recalculada: começa onde o anterior termina (o sem limite, se houver, é aberto). */
export function tierRanges(tiers: ValueBand[]): { from: number | null; to: number | null }[] {
  return tiers.map((_tier, index) => bandRange(tiers, index));
}

/**
 * O teto da alçada quando não há nível sem limite (29/12/2026, front oficial): acima dele não há alçada e a compra é
 * bloqueada. `null` quando há nível sem limite (ou nenhum nível). Espera a lista já ordenada.
 */
export function closedTopLimit(tiers: ValueBand[]): number | null {
  return tiers.length ? tiers[tiers.length - 1].up_to : null;
}

/**
 * Onde começa o nível sem limite quando há outros abaixo dele: ele aprova qualquer valor acima do anterior (a tela
 * avisa quem quer limitar). `null` sem nível aberto ou quando ele é o único. Espera a lista já ordenada.
 */
export function openTopFrom(tiers: ValueBand[]): number | null {
  if (tiers.length < 2 || tiers[tiers.length - 1].up_to !== null) return null;
  return tiers[tiers.length - 2].up_to;
}

/** Problema de um aprovador num nível, para o aviso na linha da tabela. */
export type TierIssueCode = 'supervisor' | 'inactive' | 'noFarm';

export interface TierIssue {
  user_uuid: string;
  code: TierIssueCode;
  /** Bloqueia o salvar da tela (só a falta de encarregado na dupla aprovação, regra de 02/12/2026). */
  blocking: boolean;
}

/**
 * Avisos de um nível, na ordem dos aprovadores: inativo (não aprova enquanto estiver inativo), sem
 * fazenda (nunca vale numa cotação) e — o único que bloqueia o salvar — sem a cadeia de encarregados
 * que a dupla aprovação exige (`tierMissingSupervisor`, a mesma regra do servidor).
 */
export function tierIssues(tier: ApprovalTier, approvers: Approver[]): TierIssue[] {
  const byUuid = new Map(approvers.map((a) => [a.user_uuid, a]));
  const missing = new Set(tierMissingSupervisor(tier, approvers));
  return tier.approver_uuids.flatMap((user_uuid): TierIssue[] => {
    const approver = byUuid.get(user_uuid);
    if (!approver) return [];
    if (!approver.active) return [{ user_uuid, code: 'inactive', blocking: false }];
    const issues: TierIssue[] = [];
    if (approver.farm_uuids.length === 0) issues.push({ user_uuid, code: 'noFarm', blocking: false });
    if (missing.has(user_uuid)) issues.push({ user_uuid, code: 'supervisor', blocking: true });
    return issues;
  });
}
