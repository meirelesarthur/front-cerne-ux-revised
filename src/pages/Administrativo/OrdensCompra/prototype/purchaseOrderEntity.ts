// src/pages/Administrativo/OrdensCompra/prototype/purchaseOrderEntity.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (26/11/2026) — a ORDEM DE COMPRA como entidade própria: de UM
// fornecedor. Desde a Onda 4 (01/12/2026) nasce de uma COTAÇÃO ("Finalizar e
// gerar ordens") ou é avulsa; ~~nasce de uma Solicitação ("Gerar ordens")~~.
// Previsão de entrega é uma só, da ordem. Chama rotas `/prototype/purchase-orders*` que só existem nos dados
// de demonstração (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`).
// Decisão do dono (02/12/2026): a avulsa acima da aprovação automática passa
// pela alçada (mesma regra da Cotação) — nasce "Aguardando aprovação" (3) e só
// fica ativa (6) quando aprovada; recusada (5) com motivo. Prévia do caminho na
// criação (`fetchStandaloneApprovalPreview`) e "Aprovar como"/"Recusar".
// Decisões do dono (02/12/2026, leva 2 da Ordem): cada linha diz onde nasce o
// custo (`cost_mode`) e traz o RATEIO (só item sem armazém e serviço); "Vincular
// nota" (`linkPurchaseOrderInvoice`) é o único que baixa o saldo — com divergência
// de preço, a Ordem vai para a alçada (`approval.reason = 'invoice'`); a
// "Conferência física" (`registerPurchaseOrderConference`) registra a chegada sem
// mexer no saldo (só conclui serviço sem nota). ~~`registerPurchaseOrderReceipt`~~.
// Tipos, chamadas e regras puras (testadas).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { PayableRef } from '@/pages/Financeiro/ContasAPagar/prototype/payablesService';

import type { AutoApprovalRule } from '../../Solicitacao/prototype/autoApprovalWindow';

import type { StandaloneOrderPayload } from './standaloneOrder';
import type {
  PurchaseOrderDelivery,
  PurchaseOrderInvoice,
  PurchaseOrderPayment,
} from '../../Solicitacao/prototype/prototypeFields';
import type { PurchaseOrderFlowProfile } from '../../Solicitacao/prototype/purchaseOrderSteps';
import type {
  ApprovalLogEntryView,
  ApprovalRoundView,
  FinishRoute,
  PersonRef,
} from '../parametrizacoes/purchaseParameters';
import { PURCHASE_ORDERS_PATH } from '../purchaseOrderViews';

import type { ApportionmentRow, CostLineView, LineCostMode } from './costApportionment';
import { lineBalance } from './purchaseOrderLines';
import type { ReceivingLine } from './purchaseOrderReceiving';
import type { PurchaseStage, StageEntry } from './purchaseStage';

/** Lista e detalhe da Ordem de compra (a lista de Solicitações segue em `PURCHASE_ORDERS_PATH`). */
export const PURCHASE_ORDER_ENTITY_PATH = `${PURCHASE_ORDERS_PATH}/ordens`;

export const purchaseOrderEntityPath = (uuid: string) => `${PURCHASE_ORDER_ENTITY_PATH}/${uuid}`;

export interface PurchaseOrderSummary {
  uuid: string;
  code: string;
  provider: { uuid: string; name: string };
  status: number;
  status_label: string;
  date: string;
  farm: { uuid: string; description: string };
  delivery_forecast: string | null;
  /**
   * A etapa anterior: a Cotação (reunião de 01/12/2026, Onda 4: a Ordem nasce de uma Cotação ou é avulsa,
   * nunca direto da Solicitação; mostra só o passo anterior). Decisão do dono de 02/12/2026 (objeto
   * único): é a etapa Cotação do MESMO objeto — mesmo uuid e mesmo código. `null` na avulsa e no filho por
   * fornecedor (o filho mostra o pai). ~~`request` (Solicitação de origem, 26/11)~~.
   */
  quotation: {
    uuid: string;
    code: string;
    /** Onda 5 (02/12/2026): data e comprador da Cotação, para a aba "Origem" da Ordem. */
    date?: string | null;
    buyer?: { uuid: string; name: string } | null;
  } | null;
  /**
   * 02/12/2026: o pai do objeto-filho por fornecedor ("0022-2" mostra a "0022"). Premissa: ao finalizar
   * com mais de um fornecedor, o objeto fica com o de maior valor e os outros nascem filhos na etapa Ordem.
   */
  parent?: { uuid: string; code: string } | null;
  /** 02/12/2026: a etapa atual (a lista só traz a Ordem) e onde o objeto nasceu. */
  stage?: PurchaseStage;
  born?: PurchaseStage;
  /** Perfil do fluxo da Cotação de origem (etapas no topo); avulsa = Padrão. */
  flow_profile?: PurchaseOrderFlowProfile;
  /**
   * Operação (cadastro de Operações, de entrada), no lugar da categoria e da marcação (reunião de
   * Suprimentos de 01/12/2026, Ondas 1 e 2). Na API virá de `operation_uuid`.
   */
  operation: { uuid: string; name: string } | null;
  items_count: number;
  /** Total FINANCEIRO: só as linhas cuja Operação gera financeiro (Onda 5; a bonificação fica fora). */
  total: number;
  /** Linhas que ainda têm saldo (coluna "Saldo" da lista; relatório de Ordens com saldo é backend). */
  pending_lines?: number;
}

export interface PurchaseOrderEntityItem {
  uuid: string;
  description: string;
  product: string | null;
  quantity: number;
  unit_price: number;
  /** Quantidade × unitário. Na linha de bonificação o valor é só informativo. */
  total: number;
  received_quantity: number;
  cancelled: boolean;
  request_item_uuid: string | null;
  /**
   * Onda 5 (reunião de 01/12/2026): a Operação da LINHA (padrão = a da Ordem). O mesmo produto pode
   * vir em duas linhas, uma em compra e outra em bonificação; cada uma com o seu saldo.
   */
  operation?: { uuid: string; name: string } | null;
  /** O Tipo da operação da linha gera financeiro? `false` = bonificação (fora do total e das parcelas). */
  generates_financial?: boolean;
  /**
   * Decisão do dono (02/12/2026): onde nasce o custo — na compra (item sem armazém ou serviço, com
   * rateio), na saída do estoque (item de armazém) ou nenhum (bonificação).
   */
  cost_mode?: LineCostMode;
  /** Rateio da linha (só item sem armazém e serviço): categoria, centro de custo, percentual e origem. */
  apportionment?: ApportionmentRow[];
  /** Ajustado pelo ordenador de despesas na aprovação (quem e quando). */
  apportionment_adjusted?: { by: { uuid: string; name: string }; at: string } | null;
}

/**
 * Rodada de aprovação da avulsa (decisão do dono de 02/12/2026), no mesmo formato da rodada da Cotação:
 * a alçada (tipo de operação + faixa do total financeiro), quem pode aprovar e as decisões.
 */
export interface PurchaseOrderApprovalRound extends ApprovalRoundView {
  /**
   * Por que a Ordem espera a alçada: a avulsa acima da aprovação automática (`creation`) ou, desde a
   * leva 2 de 02/12/2026, a nota vinculada com preço acima da tolerância (`invoice`).
   */
  reason?: 'creation' | 'invoice';
  requested_at: string;
  value: number;
  operation_type: { uuid: string; name: string } | null;
  band: { from: number | null; to: number | null };
  approved: number;
}

/** Entrega, pagamento, NFs e recebimento são da ORDEM (fornecedor único), 26/11. */
export interface PurchaseOrderEntity extends PurchaseOrderSummary {
  /**
   * 08/12/2026: as Ordens que o mesmo pedido gerou (o pai e os filhos por fornecedor), para o aviso "Esta
   * solicitação gerou N ordens" com o link de cada uma; `null` quando é uma só.
   */
  sibling_orders?: { born: PurchaseStage; orders: { uuid: string; code: string; provider: string }[] } | null;
  provider_contact: { email: string; phone: string };
  delivery: PurchaseOrderDelivery | null;
  payment: PurchaseOrderPayment | null;
  invoices: PurchaseOrderInvoice[];
  items: PurchaseOrderEntityItem[];
  /** 02/12/2026: rodada de aprovação da avulsa ("Aguardando aprovação"); `null` fora dela. */
  approval?: PurchaseOrderApprovalRound | null;
  /** 02/12/2026: aprovações e recusas da avulsa (com quem, quando e o parecer). */
  approval_log?: ApprovalLogEntryView[];
  /** 02/12/2026: motivo da recusa (avulsa recusada). */
  rejection_note?: string | null;
  /** 02/12/2026 (objeto único): o histórico das etapas (quem moveu e quando). */
  stage_history?: StageEntry[];
  /**
   * Leva 2 (02/12/2026): a nota que espera a alçada por divergência de preço — o saldo só baixa quando
   * aprovada; recusada, a nota não é vinculada.
   */
  pending_invoice?: PendingInvoice | null;
  /** Leva 2 (02/12/2026): conferências físicas (chegada), que não mexem no saldo. */
  conferences?: PurchaseOrderConference[];
  /**
   * Onda F7b da fila fiscal (03/12/2026): os títulos a pagar da Ordem — os das notas vinculadas e o do "Gerar
   * financeiro" (ordem sem nota). Um título só por documento.
   */
  payables?: (PayableRef & { label: string })[];
}

/** Nota com divergência de preço esperando a alçada. */
export interface PendingInvoice {
  number: string;
  series: string;
  issued_at: string;
  value: number;
  /** As linhas com preço acima da tolerância. */
  divergences: { item_uuid: string; name: string; order_price: number; invoice_price: number; diff_percent: number }[];
}

/** Conferência física (o antigo recebimento): quem, quando, observação e as quantidades. */
export interface PurchaseOrderConference {
  uuid: string;
  checked_at: string;
  checked_by: { uuid: string; name: string };
  note: string | null;
  items: { item_uuid: string; name: string; quantity: number; concluded: boolean }[];
}

/**
 * Prévia do caminho da avulsa na criação (decisão do dono de 02/12/2026): pelo total financeiro, a
 * mesma decisão da Cotação (`finishDecision`) — direto (Simples), dentro da aprovação automática, para
 * a alçada, ou bloqueada (sem alçada para o tipo / sem aprovador da faixa na fazenda).
 */
export interface StandaloneApprovalPreview {
  route: FinishRoute;
  value: number;
  profile: PurchaseOrderFlowProfile;
  auto: AutoApprovalRule & { used: number };
  operation_type: { uuid: string; name: string } | null;
  band: { from: number | null; to: number | null } | null;
  required: number;
  approvers: PersonRef[];
  excluded: PersonRef[];
}

/** Saldo do item: o que falta receber (0 quando cancelado). Regra em `purchaseOrderLines.ts`. */
export function purchaseOrderItemBalance(item: PurchaseOrderEntityItem): number {
  return lineBalance(item);
}

/** Ainda há o que receber? (para "Vincular nota", "Conferência física" e "Cancelar saldo"). */
export function purchaseOrderHasBalance(order: Pick<PurchaseOrderEntity, 'items' | 'status'>): boolean {
  return [6, 7].includes(order.status) && order.items.some((item) => purchaseOrderItemBalance(item) > 0);
}

export const purchaseOrderEntityQueryKey = {
  list: ['prototype-purchase-orders'] as const,
  detail: (uuid: string) => ['prototype-purchase-orders', uuid] as const,
};

// Resposta no envelope de sempre da API: `{ data: ... }`.
export async function fetchPurchaseOrders(): Promise<PurchaseOrderSummary[]> {
  const { data } = await api.V2.get<{ data: PurchaseOrderSummary[] }>('/prototype/purchase-orders');
  return data.data ?? [];
}

export async function fetchPurchaseOrder(uuid: string): Promise<PurchaseOrderEntity> {
  const { data } = await api.V2.get<{ data: PurchaseOrderEntity }>(`/prototype/purchase-orders/${uuid}`);
  return data.data;
}

export interface StandaloneOrderOptions {
  providers: { uuid: string; name: string }[];
  farms: { uuid: string; description: string }[];
  /** Leva 2 (02/12/2026): pessoas para o "Conferido por" da conferência física. */
  people?: { uuid: string; name: string }[];
}

export async function fetchStandaloneOrderOptions(): Promise<StandaloneOrderOptions> {
  const { data } = await api.V2.get<{ data: StandaloneOrderOptions }>('/prototype/purchase-orders/options');
  return data.data;
}

/** Cria a Ordem avulsa (sem Solicitação) e devolve o detalhe dela. */
export async function createStandaloneOrder(payload: StandaloneOrderPayload): Promise<PurchaseOrderEntity> {
  const { data } = await api.V2.post<{ data: PurchaseOrderEntity }>('/prototype/purchase-orders', payload);
  return data.data;
}

export const PURCHASE_ORDER_NEW_PATH = `${PURCHASE_ORDER_ENTITY_PATH}/nova`;

export function setPurchaseOrderForecast(uuid: string, date: string) {
  return api.V2.post(`/prototype/purchase-orders/${uuid}/forecast`, { date });
}

// ~~`registerPurchaseOrderReceipt` ("Registrar recebimento", que baixava o saldo)~~ — decisão do dono de
// 02/12/2026: o saldo só baixa pela nota vinculada; a chegada física virou a conferência.

/** "Vincular nota" (02/12/2026): a nota e os itens dela; o servidor casa de novo e decide. */
export interface LinkInvoicePayload {
  invoice: { number: string; series: string; issued_at: string; provider_uuid: string };
  items: { product: string; operation_uuid: string | null; quantity: number; unit_price: number }[];
}

export async function linkPurchaseOrderInvoice(uuid: string, payload: LinkInvoicePayload): Promise<PurchaseOrderEntity> {
  const { data } = await api.V2.post<{ data: PurchaseOrderEntity }>(`/prototype/purchase-orders/${uuid}/link-invoice`, payload);
  return data.data;
}

/** "Conferência física" (02/12/2026): registra a chegada; só o serviço marcado "concluir" baixa o saldo. */
export interface ConferencePayload {
  checked_by_uuid: string;
  checked_at: string;
  note: string | null;
  items: { item_uuid: string; quantity: number; concludes: boolean }[];
}

export async function registerPurchaseOrderConference(uuid: string, payload: ConferencePayload): Promise<PurchaseOrderEntity> {
  const { data } = await api.V2.post<{ data: PurchaseOrderEntity }>(`/prototype/purchase-orders/${uuid}/conference`, payload);
  return data.data;
}

/** Linhas da Ordem como a conferência da nota lê (operação da linha já resolvida). */
export function purchaseOrderReceivingLines(order: Pick<PurchaseOrderEntity, 'items' | 'operation'>): ReceivingLine[] {
  return order.items.map((item) => ({
    uuid: item.uuid,
    product: item.product ?? item.description,
    operation_uuid: item.operation?.uuid ?? order.operation?.uuid ?? null,
    quantity: item.quantity,
    received_quantity: item.received_quantity,
    cancelled: item.cancelled,
    unit_price: item.unit_price,
    generates_financial: item.generates_financial,
  }));
}

/** Linhas da Ordem para o rateio (aba Itens e aprovação). */
export function purchaseOrderCostLines(order: Pick<PurchaseOrderEntity, 'items' | 'operation'>): CostLineView[] {
  return order.items.map((item) => ({
    uuid: item.uuid,
    name: item.product ?? item.description,
    operation: item.operation ?? order.operation ?? null,
    total: item.total,
    cost_mode: item.cost_mode ?? 'purchase',
    apportionment: item.apportionment ?? [],
    adjusted: item.apportionment_adjusted ?? null,
  }));
}

/**
 * Onda F7b da fila fiscal (03/12/2026): Operação da linha na Ordem gerada pela Cotação (como na avulsa).
 * `operationUuid = null` volta à Operação da Ordem. Regra em `lineOperation.ts`.
 */
export async function setPurchaseOrderLineOperation(uuid: string, itemUuid: string, operationUuid: string | null): Promise<PurchaseOrderEntity> {
  const { data } = await api.V2.post<{ data: PurchaseOrderEntity }>(`/prototype/purchase-orders/${uuid}/line-operation`, {
    item_uuid: itemUuid,
    operation_uuid: operationUuid,
  });
  return data.data;
}

export function cancelPurchaseOrderBalance(uuid: string, justify: string) {
  return api.V2.post(`/prototype/purchase-orders/${uuid}/cancel-balance`, { justify });
}

/** Prévia do caminho da avulsa (direto ou alçada) pelo total financeiro, a fazenda e a operação. */
export async function fetchStandaloneApprovalPreview(params: {
  value: number;
  operation_uuid: string;
  farm_uuid: string;
}): Promise<StandaloneApprovalPreview> {
  const { data } = await api.V2.get<{ data: StandaloneApprovalPreview }>(
    '/prototype/purchase-orders/approval-preview',
    params
  );
  return data.data;
}

/**
 * Aprovar ou recusar a avulsa que aguarda a alçada (02/12/2026). No protótipo, quem decide é escolhido
 * na tela ("Aprovar como <pessoa>"); na API, é quem está logado.
 */
export async function decidePurchaseOrderApproval(
  uuid: string,
  action: 'approve' | 'reject',
  approverUuid: string,
  note?: string
): Promise<PurchaseOrderEntity> {
  const { data } = await api.V2.post<{ data: PurchaseOrderEntity }>(`/prototype/purchase-orders/${uuid}/${action}`, {
    approver_uuid: approverUuid,
    note: note ?? null,
  });
  return data.data;
}

/**
 * Visões da lista: abertas (aguardando ou compra efetuada), em aprovação (avulsa acima da aprovação
 * automática, 02/12/2026), recebidas e todas. A recusada só aparece em "Todas".
 */
export type PurchaseOrderEntityView = 'abertas' | 'aprovacao' | 'recebidas' | 'todas';

const VIEW_STATUS: Record<Exclude<PurchaseOrderEntityView, 'todas'>, number[]> = {
  abertas: [6, 7],
  aprovacao: [3],
  recebidas: [8, 9],
};

/** Origem: só as que nasceram de Cotação (Onda 4), só as avulsas, ou as duas. */
export type PurchaseOrderOrigin = 'todas' | 'cotacao' | 'avulsa';

/**
 * De onde a Ordem veio (02/12/2026, objeto único): da etapa Cotação do mesmo objeto, da DIVISÃO por
 * fornecedor (o filho "0022-2", que também saiu de uma Cotação) ou avulsa (nasceu na etapa Ordem).
 */
export type PurchaseOrderOriginKind = 'cotacao' | 'divisao' | 'avulsa';

export function purchaseOrderOriginOf(
  order: Pick<PurchaseOrderSummary, 'quotation' | 'parent'>
): PurchaseOrderOriginKind {
  if (order.parent) return 'divisao';
  return order.quotation ? 'cotacao' : 'avulsa';
}

export function filterPurchaseOrders(
  orders: PurchaseOrderSummary[],
  { view, origin, search }: { view: PurchaseOrderEntityView; origin: PurchaseOrderOrigin; search: string }
): PurchaseOrderSummary[] {
  const term = search.trim().toLocaleLowerCase('pt-BR');
  return orders.filter((order) => {
    if (view !== 'todas' && !VIEW_STATUS[view].includes(order.status)) return false;
    // "Da cotação" inclui os filhos por fornecedor (saíram da mesma Cotação).
    const kind = purchaseOrderOriginOf(order);
    if (origin === 'cotacao' && kind === 'avulsa') return false;
    if (origin === 'avulsa' && kind !== 'avulsa') return false;
    if (!term) return true;
    return [
      order.code,
      order.provider.name,
      order.parent?.code ?? '',
      order.farm.description,
      order.operation?.name ?? '',
    ].some((value) =>
      value.toLocaleLowerCase('pt-BR').includes(term)
    );
  });
}

/** Quantas ordens em cada visão (para o seletor). */
export function countPurchaseOrderViews(orders: PurchaseOrderSummary[]): Record<PurchaseOrderEntityView, number> {
  return {
    abertas: orders.filter((o) => VIEW_STATUS.abertas.includes(o.status)).length,
    aprovacao: orders.filter((o) => VIEW_STATUS.aprovacao.includes(o.status)).length,
    recebidas: orders.filter((o) => VIEW_STATUS.recebidas.includes(o.status)).length,
    todas: orders.length,
  };
}

/**
 * Cor da situação (tokens do tema). 02/12/2026: "Aguardando aprovação" (3) na mesma cor da Cotação que
 * aguarda a alçada; recusada (5) em vermelho.
 */
export function purchaseOrderStatusColor(status: number): string {
  if (status === 8 || status === 9) return 'green.700';
  if (status === 7) return 'blue.600';
  if (status === 3) return 'purple.600';
  if (status === 5) return 'red.600';
  return 'orange.600';
}
