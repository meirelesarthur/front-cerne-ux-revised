// src/pages/Administrativo/OrdensCompra/prototype/purchaseStage.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (decisão do dono de 02/12/2026) — Solicitação, Cotação e Ordem de
// compra são ETAPAS DE UM MESMO OBJETO (no banco, um registro só: hoje
// `request_purchases`, cujo `status` já percorre Solicitação → Cotação →
// aprovação/ciência → compra → recebimento). No front as três telas continuam
// separadas, mas funcionam como FILTROS POR ETAPA: ao mudar de etapa o objeto
// "anda" de uma tela para a outra, com o MESMO código (0022 é Solicitação,
// depois Cotação, depois Ordem).
//
//   - "Aceitar e cotar": Solicitação → Cotação; "Finalizar e gerar ordens":
//     Cotação → Ordem (`nextStage`).
//   - Três pontos de partida: a Solicitação nasce na etapa Solicitação, a
//     Cotação direta nasce na etapa Cotação e a Ordem avulsa na etapa Ordem.
//   - Mais de um fornecedor ao finalizar (PREMISSA): o objeto vira a Ordem do
//     fornecedor de MAIOR VALOR e mantém o código; cada outro fornecedor vira
//     um objeto-filho já na etapa Ordem, "0022-2", "0022-3"…, do maior para o
//     menor valor, com vínculo com o pai (`parent_uuid`, como a sub-solicitação
//     de hoje) — `splitOrdersBySupplier` e `childCode`.
//   - Mapa etapa × situação da API atual (PROPOSTA, `STAGE_API_STATUSES`): a
//     situação sozinha não diz a etapa (a 4 e as finais 5, 9 e 10 aparecem em
//     mais de uma), por isso a API precisa da etapa explícita.
// Regra pura (sem tela), testada; usada pelas telas e pelos dados de
// demonstração (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`).
// -----------------------------------------------------------------------------

import { PURCHASE_ORDERS_PATH } from '../purchaseOrderViews';

/** A etapa do objeto de compra; cada tela lista só os objetos da sua. */
export type PurchaseStage = 'solicitacao' | 'cotacao' | 'ordem';

/** Na ordem do processo. */
export const PURCHASE_STAGES: readonly PurchaseStage[] = ['solicitacao', 'cotacao', 'ordem'];

/** O que faz o objeto mudar de etapa. */
export type StageMove = 'acceptAndQuote' | 'finish';

const MOVES: Record<StageMove, { from: PurchaseStage; to: PurchaseStage }> = {
  acceptAndQuote: { from: 'solicitacao', to: 'cotacao' },
  finish: { from: 'cotacao', to: 'ordem' },
};

/**
 * Próxima etapa: "Aceitar e cotar" leva a Solicitação para a Cotação; "Finalizar e gerar ordens" leva a
 * Cotação para a Ordem. Fora disso (ex.: aceitar uma Cotação, finalizar uma Ordem), `null` — não anda.
 */
export function nextStage(stage: PurchaseStage, move: StageMove): PurchaseStage | null {
  return MOVES[move].from === stage ? MOVES[move].to : null;
}

/** Só os objetos da etapa (cada tela é um filtro por etapa). */
export function inStage<T extends { stage: PurchaseStage }>(rows: T[], stage: PurchaseStage): T[] {
  return rows.filter((row) => row.stage === stage);
}

/** Uma passagem de etapa no histórico do objeto: para qual etapa, quando e quem moveu. */
export interface StageEntry {
  stage: PurchaseStage;
  at: string;
  user: { uuid: string; name: string } | null;
}

/**
 * "Cada um mostra só o passo anterior": a passagem da etapa logo antes de `current` no histórico (a
 * Cotação mostra a Solicitação, a Ordem mostra a Cotação); `null` quando o objeto nasceu em `current`.
 */
export function previousStageEntry(history: StageEntry[], current: PurchaseStage): StageEntry | null {
  const index = history.findIndex((entry) => entry.stage === current);
  return index > 0 ? history[index - 1] : null;
}

/**
 * Divisão por fornecedor ao finalizar (premissa de 02/12/2026): o objeto fica com a Ordem de MAIOR valor
 * (empate: a primeira); as outras viram filhos, do maior para o menor valor, numerados a partir de 2.
 */
export function splitOrdersBySupplier<T extends { total: number }>(
  orders: T[]
): { main: T | null; children: { order: T; seq: number }[] } {
  const ranked = orders
    .map((order, index) => ({ order, index }))
    .sort((a, b) => b.order.total - a.order.total || a.index - b.index)
    .map(({ order }) => order);
  const [main = null, ...rest] = ranked;
  return { main, children: rest.map((order, index) => ({ order, seq: index + 2 })) };
}

/** Código do objeto-filho: o do pai com o número do fornecedor ("0022-2"). */
export function childCode(parentCode: string, seq: number): string {
  return `${parentCode}-${seq}`;
}

/** Próximo número de filho do pai (o 1 é o próprio pai): 2 sem filhos; depois o maior + 1. */
export function nextChildSeq(parentCode: string, codes: string[]): number {
  const prefix = `${parentCode}-`;
  const used = codes
    .filter((code) => code.startsWith(prefix))
    .map((code) => Number(code.slice(prefix.length)))
    .filter((seq) => Number.isInteger(seq) && seq > 1);
  return used.length ? Math.max(...used) + 1 : 2;
}

/** Tela de cada etapa (o mesmo uuid em todas: o objeto é um só). */
export function stagePath(stage: PurchaseStage, uuid: string): string {
  if (stage === 'cotacao') return `${PURCHASE_ORDERS_PATH}/cotacoes/${uuid}`;
  if (stage === 'ordem') return `${PURCHASE_ORDERS_PATH}/ordens/${uuid}`;
  return `/administrativo/solicitacao/${uuid}/visualizar`;
}

/**
 * Mapa etapa × situação da API atual (PROPOSTA de 02/12/2026, decisão do dono): Solicitação = 1 (e a
 * ciência antes da cotação, 4, nos dados antigos); Cotação = 2, 3, 4 e 11; Ordem = 6, 7 e 8. As finais (5
 * não aprovado, 9 finalizado, 10 cancelado) valem em qualquer etapa. No protótipo a Ordem avulsa usa
 * ainda 3 (aguardando aprovação) e 5 (recusada) — mais um motivo para a etapa explícita na API.
 */
export const STAGE_API_STATUSES: Record<PurchaseStage, readonly number[]> = {
  solicitacao: [1, 4],
  cotacao: [2, 3, 4, 11],
  ordem: [6, 7, 8],
};

export const FINAL_API_STATUSES: readonly number[] = [5, 9, 10];

/** Em que etapa(s) uma situação da API pode estar; mais de uma = a situação sozinha não decide. */
export function stagesOfApiStatus(status: number): PurchaseStage[] {
  if (FINAL_API_STATUSES.includes(status)) return [...PURCHASE_STAGES];
  return PURCHASE_STAGES.filter((stage) => STAGE_API_STATUSES[stage].includes(status));
}
