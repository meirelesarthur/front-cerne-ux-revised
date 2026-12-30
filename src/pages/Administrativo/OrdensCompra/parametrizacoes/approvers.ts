// src/pages/Administrativo/OrdensCompra/parametrizacoes/approvers.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (fusão de Autorizadores com as Parametrizações, decisões do dono de
// 02/12/2026) — o cadastro de APROVADORES (Suprimentos › Parametrizações ›
// Aprovadores), que substitui Cadastros Base › Pessoas › Autorizadores.
// Regras puras (sem React), testadas; usadas pelas telas e pelos dados de
// demonstração (`mocks/dev-api/handlers/purchaseParametersDemo.ts` e
// `purchaseOrdersDemo.ts`).
//
// Ficha enxuta: pessoa, ativo, fazendas que controla, ordenador de despesas e
// "É encarregado de" (as pessoas cuja solicitação ele recebe para dar ciência;
// é o `boss_user` de hoje visto pelo outro lado). Um aprovador por pessoa.
// ~~Alçada máxima, nível, mínimo de cotações, condicional e regras~~ saíram da
// ficha (02/12): valor e quantos aprovam → Alçadas de aprovação; mínimo de
// cotações → Faixas de cotação; condicional → tipo de operação da alçada.
// "Onde aprova" (as faixas em que a pessoa aparece) é lido das Alçadas:
// `approverPlaces`, em `purchaseParameters.ts`.
// -----------------------------------------------------------------------------

/** Aprovador: a pessoa e onde ela vale. A faixa e a quantidade moram nas Alçadas. */
export interface Approver {
  /** A pessoa (usuário). No protótipo é também a chave do aprovador: um aprovador por pessoa. */
  user_uuid: string;
  name: string;
  active: boolean;
  /** Fazendas que controla: o aprovador só vale nelas (alçada e ciência). */
  farm_uuids: string[];
  /** Ordenador de despesas: libera o rateio na aprovação (não é alçada). */
  expense_organizer: boolean;
  /** "É encarregado de": pessoas (solicitantes) cuja solicitação ele recebe para dar ciência. */
  supervises: string[];
}

export type ApproverErrorCode = 'person' | 'duplicate' | 'farms' | 'self';

/**
 * Ficha válida: pessoa escolhida, sem repetir (um aprovador por pessoa), ao menos uma fazenda (sem
 * fazenda o aprovador nunca vale — achado do levantamento: o autorizador padrão de cliente novo nasce
 * sem fazenda) e sem ser encarregado de si mesmo.
 */
export function validateApprover(
  draft: Pick<Approver, 'user_uuid' | 'farm_uuids' | 'supervises'>,
  others: Pick<Approver, 'user_uuid'>[]
): ApproverErrorCode | null {
  if (!draft.user_uuid) return 'person';
  if (others.some((other) => other.user_uuid === draft.user_uuid)) return 'duplicate';
  if (draft.farm_uuids.length === 0) return 'farms';
  if (draft.supervises.includes(draft.user_uuid)) return 'self';
  return null;
}

/**
 * Encarregados do solicitante: os aprovadores ATIVOS que têm o solicitante em "É encarregado de".
 * Sem nenhum, a Cotação pula a ciência.
 */
export function supervisorsOf(approvers: Approver[], requesterUuid: string | null | undefined): Approver[] {
  if (!requesterUuid) return [];
  return approvers.filter((a) => a.active && a.supervises.includes(requesterUuid));
}

/**
 * A pessoa tem, acima dela, uma cadeia de `levels` encarregados ativos (sem repetir ninguém). Regra
 * vigente de 02/12/2026: na dupla aprovação, a 2ª é do encarregado de quem aprovou primeiro; com N
 * aprovações, sobe N − 1 níveis. Vale o vínculo "É encarregado de" de qualquer aprovador ativo, mesmo
 * fora da faixa.
 */
export function hasSupervisorChain(
  approvers: Approver[],
  userUuid: string,
  levels: number,
  seen: ReadonlySet<string> = new Set()
): boolean {
  if (levels <= 0) return true;
  const path = new Set([...seen, userUuid]);
  return supervisorsOf(approvers, userUuid).some(
    (boss) => !path.has(boss.user_uuid) && hasSupervisorChain(approvers, boss.user_uuid, levels - 1, path)
  );
}

/** Pessoas que têm ao menos um encarregado ativo. */
function supervised(approvers: Approver[]): Set<string> {
  return new Set(approvers.filter((a) => a.active).flatMap((a) => a.supervises));
}

/**
 * Quem fica SEM encarregado com a mudança: tinha ao menos um encarregado ativo antes e não tem
 * nenhum depois (tirou da lista, desativou ou excluiu o aprovador). Serve para o aviso da ficha; não
 * bloqueia (as solicitações dessas pessoas pulam a ciência).
 */
export function requestersLeftWithoutSupervisor(before: Approver[], after: Approver[]): string[] {
  const now = supervised(after);
  return [...supervised(before)].filter((uuid) => !now.has(uuid));
}

/** O aprovador vale na fazenda: está ativo e controla a fazenda. */
export function approverValidAt(approver: Approver | undefined, farmUuid: string | null | undefined): boolean {
  return !!approver && approver.active && !!farmUuid && approver.farm_uuids.includes(farmUuid);
}

/**
 * Aprovadores da faixa que valem na fazenda da Cotação (ativos e que controlam a fazenda), na ordem
 * da faixa; e os que ficaram de fora (outra fazenda, inativo ou fora do cadastro).
 */
export function eligibleApprovers(
  tierApproverUuids: string[],
  approvers: Approver[],
  farmUuid: string | null | undefined
): { eligible: string[]; excluded: string[] } {
  const byUuid = new Map(approvers.map((a) => [a.user_uuid, a]));
  const eligible: string[] = [];
  const excluded: string[] = [];
  tierApproverUuids.forEach((uuid) => {
    (approverValidAt(byUuid.get(uuid), farmUuid) ? eligible : excluded).push(uuid);
  });
  return { eligible, excluded };
}

/**
 * Por que um aprovador da faixa fica de fora (front oficial, 29/12/2026): inativo (ou fora do cadastro), não controla
 * a fazenda, ou é quem pede a compra (não aprova a própria compra na 1ª aprovação — `finishDecision`).
 */
export type ExcludedApproverReason = 'inactive' | 'other_farm' | 'requester';

/** O motivo de um aprovador não valer na fazenda; `null` quando ele vale. */
export function exclusionReason(
  approver: Approver | undefined,
  farmUuid: string | null | undefined
): Exclude<ExcludedApproverReason, 'requester'> | null {
  if (!approver || !approver.active) return 'inactive';
  return approverValidAt(approver, farmUuid) ? null : 'other_farm';
}

/** Busca da lista: pela pessoa e pelos nomes das fazendas. */
export function filterApprovers<T extends { name: string; farm_names: string[] }>(rows: T[], search: string): T[] {
  const term = search.trim().toLocaleLowerCase('pt-BR');
  if (!term) return rows;
  return rows.filter((row) =>
    [row.name, ...row.farm_names].some((value) => value.toLocaleLowerCase('pt-BR').includes(term))
  );
}
