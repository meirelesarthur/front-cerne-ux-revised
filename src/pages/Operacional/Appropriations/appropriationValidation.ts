// src/pages/Operacional/Appropriations/appropriationValidation.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (07/12/2026; não portar enquanto a API não tiver as situações e as rotas) — validação, no escritório,
// do Apontamento executado no app. Regras PURAS (sem React e sem API), lidas pela visualização, pelo modal de
// revisão e pelo simulador.
//
// Decisões do dono de 07/12/2026, todas "pela recomendação" do Atlas:
//   D1 permissão própria `appropriations_validate` (no protótipo a tela aceita também `appropriations_edit`);
//   D2 além de Pedir correção, existe Recusar — as duas com motivo obrigatório;
//   D3 o estoque só baixa na validação (o simulador só troca a situação);
//   D4 o previsto é a cópia dos lançamentos planejados ao despachar; a tela mostra previsto × realizado;
//   D5 parâmetro próprio "Exige validação" (`requires_validation`) no Tipo de serviço;
//   D6 na validação, nota de 1 a 5 e comentário são opcionais;
//   D7 só o que vem do app (origem `app`) passa pela validação; o criado no web segue como hoje;
//   D8 prazo e aviso de atraso: fora do escopo.
// Caminho: Aberto → Executado (E) → Validado (F) → Apropriado (A); ou E → Correção pedida (C) → E de novo
// (reenvio pelo app); ou E → Recusado (R, encerra sem efeito no estoque).
// -----------------------------------------------------------------------------

import type { AppropriationMovement, AppropriationStatusValue } from '@/@types/v2/Appropriations';

import type { ServiceTypeParams } from '@/pages/CadastrosBase/TiposServico/serviceTypeParams';

import { APPROPRIATION_STATUS_META } from './appropriationStatus';
import type {
  AppropriationReviewDecision,
  PrototypeAppropriationPlanned,
  PrototypeAppropriationReview,
} from './appropriationServiceTypeLayout';

export type AppropriationOrigin = 'app' | 'web';

/** D5 + D7: passa pela validação só o que vem do app E cujo Tipo de serviço tem "Exige validação". */
export function needsValidation(
  origin: AppropriationOrigin | null | undefined,
  params: Pick<ServiceTypeParams, 'requires_validation'> | null | undefined
): boolean {
  return origin === 'app' && !!params?.requires_validation;
}

// ---- ações por situação --------------------------------------------------------------------------------

export type AppropriationAction =
  | 'delete'
  | 'revertStatus'
  | 'appropriate'
  | 'edit'
  | 'reject'
  | 'requestCorrection'
  | 'validate';

export interface AppropriationPermissions {
  canEdit: boolean;
  canDelete: boolean;
  /** D1: `appropriations_validate` (no protótipo, também quem tem `appropriations_edit`). */
  canValidate: boolean;
}

/**
 * Ações do rodapé, na ordem da tela (secundárias antes da primária). `E` → recusar, pedir correção, validar;
 * `C` → nenhuma no web (aguarda o reenvio do app); as demais situações seguem as regras de hoje.
 */
export function availableAppropriationActions(
  status: AppropriationStatusValue | null | undefined,
  perms: AppropriationPermissions
): AppropriationAction[] {
  if (!status) return [];
  if (status === 'E') return perms.canValidate ? ['reject', 'requestCorrection', 'validate'] : [];
  // Interrompido (28/12/2026): o escritório age na ocorrência (`appropriationOccurrence.ts`), não no apontamento.
  if (status === 'C' || status === 'I') return [];
  const actions: AppropriationAction[] = [];
  if (perms.canDelete) actions.push('delete');
  if (perms.canEdit && APPROPRIATION_STATUS_META[status].nextStatusOnRevert) actions.push('revertStatus');
  if (perms.canEdit && status === 'F') actions.push('appropriate');
  if (perms.canEdit && status === 'O') actions.push('edit');
  return actions;
}

// ---- previsto × realizado (D4) ---------------------------------------------------------------------------

export interface QuantityEntry {
  uuid: string | null | undefined;
  quantity: number | null | undefined;
}

export interface PlannedComparison {
  uuid: string;
  planned: number | null;
  realized: number | null;
  /** Diferença do realizado sobre o previsto, em % com uma casa (null sem previsto ou sem realizado). */
  diffPct: number | null;
}

function sumByUuid(rows: QuantityEntry[]): Map<string, number> {
  const map = new Map<string, number>();
  rows.forEach((row) => {
    if (!row.uuid) return;
    map.set(row.uuid, (map.get(row.uuid) ?? 0) + Number(row.quantity ?? 0));
  });
  return map;
}

/**
 * Casa previsto e realizado pelo uuid (pessoa, máquina ou produto). Ordem: a do realizado e, depois, o previsto que
 * não foi realizado. Lançamento repetido soma.
 */
export function plannedVsRealized(
  planned: QuantityEntry[] | null | undefined,
  realized: QuantityEntry[] | null | undefined
): PlannedComparison[] {
  const plannedMap = sumByUuid(planned ?? []);
  const realizedMap = sumByUuid(realized ?? []);
  const keys = [...realizedMap.keys(), ...[...plannedMap.keys()].filter((k) => !realizedMap.has(k))];
  return keys.map((uuid) => {
    const p = plannedMap.has(uuid) ? (plannedMap.get(uuid) as number) : null;
    const r = realizedMap.has(uuid) ? (realizedMap.get(uuid) as number) : null;
    const diffPct = p !== null && r !== null && p > 0 ? Math.round(((r - p) / p) * 1000) / 10 : null;
    return { uuid, planned: p, realized: r, diffPct };
  });
}

/** O previsto de cada grupo no formato de `plannedVsRealized`. */
export function plannedEntries(planned: PrototypeAppropriationPlanned | null | undefined) {
  return {
    labor: (planned?.labor ?? []).map((p) => ({ uuid: p.person_uuid, quantity: p.quantity })),
    equipment: (planned?.equipment ?? []).map((p) => ({ uuid: p.equipment_uuid, quantity: p.quantity })),
    stock: (planned?.stock ?? []).map((p) => ({ uuid: p.product_uuid, quantity: p.quantity })),
  };
}

/** "+20%", "−16,7%", "0%". */
export function formatVariancePct(pct: number): string {
  const abs = Math.abs(pct).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  if (pct > 0) return `+${abs}%`;
  if (pct < 0) return `−${abs}%`;
  return '0%';
}

// ---- formulário de revisão (D2, D6) -------------------------------------------------------------------

export type ReviewMode = 'validate' | 'correction' | 'reject';

export const REVIEW_MODE_DECISION: Record<ReviewMode, AppropriationReviewDecision> = {
  validate: 'validated',
  correction: 'correction',
  reject: 'rejected',
};

/** Situação que cada decisão produz. */
export const REVIEW_DECISION_STATUS: Record<AppropriationReviewDecision, AppropriationStatusValue> = {
  validated: 'F',
  correction: 'C',
  rejected: 'R',
};

export interface ReviewFormValues {
  grade: number | null;
  comment: string;
  reason: string;
  items: string[];
}

export type ReviewFormError = 'reasonRequired' | 'gradeOutOfRange';

export const REVIEW_GRADES = [1, 2, 3, 4, 5] as const;

export function validateReviewForm(mode: ReviewMode, values: ReviewFormValues): ReviewFormError[] {
  const errors: ReviewFormError[] = [];
  if (mode === 'validate') {
    const g = values.grade;
    if (g !== null && (!Number.isInteger(g) || g < 1 || g > 5)) errors.push('gradeOutOfRange');
    return errors;
  }
  if (!values.reason.trim()) errors.push('reasonRequired');
  return errors;
}

export type ReviewPayload =
  | { grade: number | null; comment: string | null }
  | { reason: string; items: string[] }
  | { reason: string };

/** Corpo de cada rota (`validate`, `request-correction`, `reject`). */
export function reviewPayload(mode: ReviewMode, values: ReviewFormValues): ReviewPayload {
  if (mode === 'validate') return { grade: values.grade, comment: values.comment.trim() || null };
  if (mode === 'correction') return { reason: values.reason.trim(), items: values.items };
  return { reason: values.reason.trim() };
}

export type ReviewItemKind = 'header' | 'execution' | 'labor' | 'equipment' | 'stock' | 'fieldRecord';

/** Chave de um lançamento marcado na correção: `labor:<uuid da pessoa>`, `stock:<uuid do produto>`, `fieldRecord`… */
export function reviewItemKey(kind: ReviewItemKind, uuid?: string | null): string {
  return uuid ? `${kind}:${uuid}` : kind;
}

// ---- execução e histórico -----------------------------------------------------------------------------

/** Minutos entre o início e o fim (null se faltar um dos dois ou o fim vier antes). */
export function executionDurationMinutes(startedAt: string | null | undefined, endedAt: string | null | undefined): number | null {
  if (!startedAt || !endedAt) return null;
  const diff = Date.parse(endedAt) - Date.parse(startedAt);
  return Number.isNaN(diff) || diff < 0 ? null : Math.round(diff / 60000);
}

/** Última revisão (pela rodada e, no empate, pela data), opcionalmente de uma decisão. */
export function latestReview(
  reviews: PrototypeAppropriationReview[] | null | undefined,
  decision?: AppropriationReviewDecision
): PrototypeAppropriationReview | null {
  const rows = (reviews ?? []).filter((r) => !decision || r.decision === decision);
  if (!rows.length) return null;
  return [...rows].sort((a, b) => b.round - a.round || Date.parse(b.at) - Date.parse(a.at))[0];
}

export interface AppropriationHistoryEntry {
  key: string;
  at: string;
  movement?: AppropriationMovement;
  review?: PrototypeAppropriationReview;
}

const sameInstant = (a: string, b: string) => a.slice(0, 19) === b.slice(0, 19);

/**
 * Movimentos e revisões numa linha do tempo só, mais novo primeiro. A revisão gravada junto com a troca de situação
 * (mesmo instante) vai no mesmo evento; a que não tiver movimento vira evento próprio.
 */
export function appropriationHistory(
  movements: AppropriationMovement[] | null | undefined,
  reviews: PrototypeAppropriationReview[] | null | undefined
): AppropriationHistoryEntry[] {
  const pending = [...(reviews ?? [])];
  const entries: AppropriationHistoryEntry[] = (movements ?? []).map((movement, index) => {
    const at = pending.findIndex((r) => sameInstant(r.at, movement.created_at));
    const review = at >= 0 ? pending.splice(at, 1)[0] : undefined;
    return { key: `m-${index}-${movement.created_at}`, at: movement.created_at, movement, review };
  });
  pending.forEach((review) => entries.push({ key: `r-${review.round}-${review.at}`, at: review.at, review }));
  return entries.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
