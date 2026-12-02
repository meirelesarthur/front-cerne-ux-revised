// src/pages/Administrativo/Solicitacao/prototype/purchaseOrderSteps.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (ver `config/v2/purchaseOrderPrototype.ts`) — etapas do processo de
// compra para a linha do topo da SOLICITAÇÃO, da COTAÇÃO e da ORDEM, a partir
// da situação e do perfil de fluxo da fazenda (Simples, Padrão, Completo).
// Regra pura, testada.
//
// Reunião de 01/12/2026 (Onda 4): Solicitação, Cotação e Ordem são três telas;
// a Ordem nasce sempre de uma Cotação (ou é avulsa).
//   Simples   Pedido → Cotação → Ordem de compra
//             (a Cotação é automática: um fornecedor, sem link e sem mínimo —
//             premissa da pendência 1 do plano)
//   Padrão    Pedido → Cotação → Aprovação → Ordem de compra
//   Completo  Pedido → Cotação → Ciência → Aprovação → Ordem de compra
//             (dupla ciência DEPOIS da cotação: o encarregado do solicitante
//             dá ciência e a alçada aprova — decisão do dono de 02/12/2026;
//             sem encarregado, a Ciência é pulada)
// ~~27/11: Completo com a Ciência logo depois do pedido; Simples sem Cotação.~~
// Substituída em 01/12/2026 (Onda 4).
//
// Solicitação antiga (situação 1–11, sem Cotação própria): 1/11 Pedido;
// 2 Cotação; 4 Ciência (no perfil sem Ciência, conta como Aprovação); 3 e 5
// Aprovação; 6 Ordem em andamento; 7, 8 e 9 Ordem concluída; 10 parou na etapa
// em que foi cancelada. Solicitação convertida em cotação: as etapas da Cotação.
// -----------------------------------------------------------------------------

import { requestPurchaseStatus } from '@/constants/RequestPurchases/request-purchase-status';

/** Perfil de fluxo da fazenda (F2). Demais campos de protótipo: `prototypeFields.ts`. */
export type PurchaseOrderFlowProfile = 'simples' | 'padrao' | 'completo';

export type PurchaseOrderStepKey = 'pedido' | 'ciencia' | 'cotacao' | 'aprovacao' | 'compra';

/** Etapa em que uma ordem antiga foi cancelada (os dados antigos ainda citam etapas da Ordem). */
export type PurchaseOrderCancelStep = PurchaseOrderStepKey | 'recebimento' | 'encerrada';

export type PurchaseOrderStepState = 'done' | 'current' | 'todo' | 'skipped' | 'stopped';

export interface PurchaseOrderStep {
  key: PurchaseOrderStepKey;
  state: PurchaseOrderStepState;
}

/** Ordem das etapas (Onda 4): a Ciência vem depois da Cotação. */
export const PURCHASE_ORDER_STEP_KEYS: PurchaseOrderStepKey[] = ['pedido', 'cotacao', 'ciencia', 'aprovacao', 'compra'];

export const SKIPPED_BY_PROFILE: Record<PurchaseOrderFlowProfile, PurchaseOrderStepKey[]> = {
  simples: ['ciencia', 'aprovacao'],
  padrao: ['ciencia'],
  completo: [],
};

/** Como está a etapa atual: em andamento, concluída (o processo acabou nela) ou parada. */
export type StepMode = 'current' | 'done' | 'stopped';

/** Linha de etapas com a etapa `current` no estado `mode`; as anteriores feitas, as seguintes a fazer. */
export function stepsAt(
  current: PurchaseOrderStepKey,
  profile: PurchaseOrderFlowProfile = 'padrao',
  mode: StepMode = 'current'
): PurchaseOrderStep[] {
  const skipped = SKIPPED_BY_PROFILE[profile];
  const currentIndex = PURCHASE_ORDER_STEP_KEYS.indexOf(current);
  return PURCHASE_ORDER_STEP_KEYS.map((key, index) => {
    if (skipped.includes(key)) return { key, state: 'skipped' };
    if (index < currentIndex) return { key, state: 'done' };
    if (index === currentIndex) return { key, state: mode };
    return { key, state: 'todo' };
  });
}

function currentStepOf(
  status: number,
  profile: PurchaseOrderFlowProfile,
  cancelledAt?: PurchaseOrderCancelStep
): PurchaseOrderStepKey {
  switch (status) {
    case requestPurchaseStatus.aguardandoCiencia:
      return SKIPPED_BY_PROFILE[profile].includes('ciencia') ? 'aprovacao' : 'ciencia';
    case requestPurchaseStatus.cotacaoEmAndamento:
      return 'cotacao';
    case requestPurchaseStatus.aguardandoAprovacao:
    case requestPurchaseStatus.pedidoNaoAprovado:
      return 'aprovacao';
    case requestPurchaseStatus.aguardandoCompra:
    case requestPurchaseStatus.compraEfetuada:
    case requestPurchaseStatus.compraRecebida:
    case requestPurchaseStatus.pedidoFinalizado:
      return 'compra';
    case requestPurchaseStatus.pedidoCancelado:
      return cancelledAt && (PURCHASE_ORDER_STEP_KEYS as string[]).includes(cancelledAt)
        ? (cancelledAt as PurchaseOrderStepKey)
        : 'compra';
    default:
      return 'pedido';
  }
}

/** Etapas da Solicitação pela situação antiga (1–11). */
export function purchaseOrderSteps(
  status: number,
  profile: PurchaseOrderFlowProfile = 'padrao',
  cancelledAt?: PurchaseOrderCancelStep
): PurchaseOrderStep[] {
  const stopped =
    status === requestPurchaseStatus.pedidoNaoAprovado ||
    status === requestPurchaseStatus.pedidoCancelado;
  // As Ordens já saíram (compra efetuada, recebida ou encerrada): a Solicitação concluiu.
  const finished =
    status === requestPurchaseStatus.compraEfetuada ||
    status === requestPurchaseStatus.compraRecebida ||
    status === requestPurchaseStatus.pedidoFinalizado;
  return stepsAt(currentStepOf(status, profile, cancelledAt), profile, stopped ? 'stopped' : finished ? 'done' : 'current');
}

/** Situação da Cotação (Onda 4); mesma lista de `quotationEntityRules.ts`, sem importar a tela. */
export type QuotationStepStatus =
  | 'aberta'
  | 'em_analise'
  | 'aguardando_ciencia'
  | 'aguardando_aprovacao'
  | 'finalizada'
  | 'cancelada';

/**
 * Etapas da COTAÇÃO (e da Solicitação que virou cotação): aberta ou em análise
 * fica na Cotação; finalizada já gerou as Ordens (etapa da Ordem concluída para
 * ela); cancelada para na Cotação. Onda 6 (02/12/2026): aguardando aprovação
 * fica na Aprovação. Fusão com Autorizadores (02/12/2026): a Ciência é a etapa
 * de verdade entre Cotação e Aprovação — aguardando ciência fica nela; com
 * `scienceSkipped` (Completo sem encarregado do solicitante) ela some da linha.
 * ~~No Completo, aguardando aprovação ficava na Ciência até a 1ª aprovação.~~
 */
export function quotationSteps(
  status: QuotationStepStatus,
  profile: PurchaseOrderFlowProfile = 'padrao',
  options: { scienceSkipped?: boolean } = {}
): PurchaseOrderStep[] {
  const skipScience = (steps: PurchaseOrderStep[]) =>
    options.scienceSkipped
      ? steps.map((step) => (step.key === 'ciencia' ? { ...step, state: 'skipped' as const } : step))
      : steps;
  if (status === 'finalizada') return skipScience(stepsAt('compra', profile, 'done'));
  if (status === 'aguardando_ciencia') return stepsAt('ciencia', profile, 'current');
  if (status === 'aguardando_aprovacao') {
    if (profile === 'simples') return stepsAt('cotacao', profile, 'current');
    return skipScience(stepsAt('aprovacao', profile, 'current'));
  }
  return stepsAt('cotacao', profile, status === 'cancelada' ? 'stopped' : 'current');
}

/** Etapas da ORDEM de compra: em andamento até receber; recebida ou encerrada conclui; cancelada para. */
export function orderSteps(status: number, profile: PurchaseOrderFlowProfile = 'padrao'): PurchaseOrderStep[] {
  if (status === requestPurchaseStatus.pedidoCancelado) return stepsAt('compra', profile, 'stopped');
  const done = status === requestPurchaseStatus.compraRecebida || status === requestPurchaseStatus.pedidoFinalizado;
  return stepsAt('compra', profile, done ? 'done' : 'current');
}

/** O caminho do perfil, para o diagrama da tela de fluxo. */
export function profilePath(profile: PurchaseOrderFlowProfile): PurchaseOrderStepKey[] {
  return PURCHASE_ORDER_STEP_KEYS.filter((key) => !SKIPPED_BY_PROFILE[profile].includes(key));
}
