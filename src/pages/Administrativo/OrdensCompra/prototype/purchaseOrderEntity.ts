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
// Novidades do front oficial (29/12/2026): total a pagar com IBS e CBS estimados e
// recálculo; forma de pagamento por parcela e "Editar parcelas"; "Editar entrega"
// com a previsão original; saldo cancelado por linha; tipo da linha (produto,
// serviço, frete), saldo por documento e "Vincular CT-e"; safra; responsável;
// lista com filtro lateral e página. ~~Trocar a Operação da linha na Ordem
// (`setPurchaseOrderLineOperation`)~~ saiu: na Ordem a linha só mostra a Operação.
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
import type { OrderLineGroup } from './orderGroups';
import type { PurchaseHarvest } from './purchaseHarvest';
import { cancelledQuantity, lineBalance } from './purchaseOrderLines';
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
  /** 29/12/2026 (front oficial): total a pagar, com despesas, IBS/CBS e sem o saldo cancelado (coluna "Total"). */
  order_total?: number;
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
  /** 29/12/2026: quanto do saldo foi cancelado (coluna "Cancelado"). */
  cancelled_quantity?: number;
  /** 29/12/2026: tipo da linha pelo Tipo da operação dela (produto · NF-e, serviço · NFS-e, frete · CT-e). */
  group?: OrderLineGroup;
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

/** Imposto estimado de uma linha (do motor; no simulador, o cálculo de demonstração). */
export interface OrderTaxLine {
  item_uuid: string;
  name: string;
  /** Bonificação: o imposto é só informativo. */
  bonus: boolean;
  status: 'calculated' | 'no_product' | 'no_estimate';
  ibs: number | null;
  cbs: number | null;
  /** IBS + CBS da quantidade pedida; `null` = sem estimativa (nunca zero). */
  total: number | null;
  /** Pendências do cálculo, em frase. */
  pendencies: string[];
}

export interface OrderTaxes {
  /** Quando foi calculado. */
  at: string;
  lines: OrderTaxLine[];
}

/** Entrega da Ordem: sem tipo de frete combinado, `null`; a primeira previsão fica guardada. */
export type PurchaseOrderEntityDelivery = Omit<PurchaseOrderDelivery, 'freight_type'> & { freight_type: 'CIF' | 'FOB' | null };

/** CT-e que baixou as linhas de frete da Ordem, por valor. */
export interface PurchaseOrderCte {
  uuid: string;
  number: string;
  series: string;
  carrier: string;
  issued_at: string;
  value: number;
  /** Quanto baixou do frete (nunca passa do saldo). */
  linked_value: number;
  linked_at: string;
}

/** CT-e recebido que ainda não baixou nenhuma ordem. */
export interface OrderCteOption {
  uuid: string;
  key: string;
  number: string;
  series: string;
  carrier: string;
  carrier_document: string;
  issued_at: string;
  value: number;
}

/** Título a pagar da Ordem com o que já foi pago de cada parcela. */
export type PurchaseOrderPayable = PayableRef & {
  label: string;
  installments?: { seq: number; due_date: string; value: number; balance: number }[];
};

/** Entrega, pagamento, NFs e recebimento são da ORDEM (fornecedor único), 26/11. */
export interface PurchaseOrderEntity extends PurchaseOrderSummary {
  /** 29/12/2026 (front oficial): safra da compra (opcional). */
  harvest?: { uuid: string; description: string } | null;
  /** 29/12/2026: quem cuida da compra; `null` = ninguém assumiu ("Assumir compra"). */
  responsible?: { uuid: string; name: string } | null;
  /** 29/12/2026: a primeira previsão de entrega, quando a atual foi trocada. */
  original_forecast?: string | null;
  /** 29/12/2026: impostos estimados; `null` = ainda não calculados. */
  taxes?: OrderTaxes | null;
  /** 29/12/2026: valor do saldo cancelado (sai do total a pagar) e IBS/CBS que somam nele. */
  canceled_total?: number;
  payable_taxes?: number;
  bonus_total?: number;
  /** 29/12/2026: CT-e vinculados às linhas de frete. */
  ctes?: PurchaseOrderCte[];
  /**
   * 08/12/2026: as Ordens que o mesmo pedido gerou (o pai e os filhos por fornecedor), para o aviso "Esta
   * solicitação gerou N ordens" com o link de cada uma; `null` quando é uma só.
   */
  sibling_orders?: { born: PurchaseStage; orders: { uuid: string; code: string; provider: string }[] } | null;
  provider_contact: { email: string; phone: string };
  delivery: PurchaseOrderEntityDelivery | null;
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
  payables?: PurchaseOrderPayable[];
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
  items: {
    item_uuid: string;
    name: string;
    quantity: number;
    concluded: boolean;
    /** 29/12/2026: o saldo da linha antes desta conferência (a diferença aparece na lista). */
    balance_before?: number | null;
  }[];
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
  /** Pessoas (usadas pelas telas da Cotação). ~~"Conferido por" da conferência física~~: 29/12/2026, é do sistema. */
  people?: { uuid: string; name: string }[];
  /** 29/12/2026: safras cadastradas; o campo mostra só as ativas na data da compra. */
  harvests?: PurchaseHarvest[];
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

/** As ações da Ordem devolvem o detalhe atualizado. */
async function orderAction(uuid: string, action: string, payload: object = {}): Promise<PurchaseOrderEntity> {
  const { data } = await api.V2.post<{ data: PurchaseOrderEntity }>(`/prototype/purchase-orders/${uuid}/${action}`, payload);
  return data.data;
}

/** "Editar entrega" (29/12/2026): a previsão, o destino e o combinado. ~~"Alterar previsão", só a data~~. */
export interface OrderDeliveryPayload {
  delivery_forecast: string | null;
  place: string;
  carrier: string | null;
  needs_unloading: boolean;
  note: string | null;
}

export const updatePurchaseOrderDelivery = (uuid: string, payload: OrderDeliveryPayload) => orderAction(uuid, 'delivery', payload);

/** "Editar parcelas" (29/12/2026): vencimento, forma e valor; a soma tem de fechar com o total a pagar. */
export const updatePurchaseOrderInstallments = (
  uuid: string,
  installments: { due_date: string | null; value: number | null; payment_method: number | null }[]
) => orderAction(uuid, 'installments', { installments });

/** "Calcular estimativa" / "Recalcular" (29/12/2026): refaz o IBS e a CBS e ajusta as parcelas na mesma proporção. */
export const recalculatePurchaseOrderTaxes = (uuid: string) => orderAction(uuid, 'tax-estimates');

/** CT-e recebidos que ainda não baixaram ordem nenhuma. */
export async function fetchOrderCtes(uuid: string, search: string): Promise<OrderCteOption[]> {
  const { data } = await api.V2.get<{ data: OrderCteOption[] }>(`/prototype/purchase-orders/${uuid}/ctes`, { search });
  return data.data ?? [];
}

/** "Vincular CT-e" (29/12/2026): o valor baixa as linhas de frete; acima do saldo, exige `accept`. */
export const linkPurchaseOrderCte = (uuid: string, cteUuid: string, accept: boolean) =>
  orderAction(uuid, 'link-cte', { cte_uuid: cteUuid, accept });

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

/**
 * "Conferência física" (02/12/2026): registra a chegada; só o serviço marcado "Dar baixa sem nota" baixa o saldo.
 * 29/12/2026: quem conferiu e a hora são do sistema (não vão no envio).
 */
export interface ConferencePayload {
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
    cancelled_quantity: item.cancelled_quantity,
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

/** "Cancelar saldo" (29/12/2026): a quantidade de cada linha e a justificativa. ~~O saldo inteiro da Ordem~~. */
export const cancelPurchaseOrderBalance = (
  uuid: string,
  payload: { lines: { item_uuid: string; quantity: number }[]; justification: string }
) => orderAction(uuid, 'cancel-balance', payload);

/** Quantidade cancelada do item (coluna "Cancelado"). */
export const purchaseOrderItemCancelled = (item: PurchaseOrderEntityItem): number => cancelledQuantity(item);

/** Uma das ordens que a avulsa gera (29/12/2026: produto + serviço viram duas). */
export interface StandaloneOrderPart {
  group: 'product' | 'service';
  /** Posições dos itens no envio. */
  item_indexes: number[];
  payable: number;
}

/** Prévia da avulsa (29/12/2026): IBS e CBS estimados, o total a pagar e as ordens que ela gera. */
export interface StandaloneOrderPreview {
  taxes: OrderTaxes;
  payable_taxes: number;
  order_total: number;
  orders: StandaloneOrderPart[];
}

export async function fetchStandaloneOrderPreview(payload: {
  operation_uuid: string;
  items: StandaloneOrderPayload['items'];
  expenses: StandaloneOrderPayload['payment']['expenses'];
}): Promise<StandaloneOrderPreview> {
  const { data } = await api.V2.post<{ data: StandaloneOrderPreview }>('/prototype/purchase-orders/standalone-preview', payload);
  return data.data;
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

/** Filtro lateral da lista (29/12/2026, front oficial). A busca e a origem ficam na barra. */
export interface PurchaseOrderListFilter {
  provider_uuid?: string | null;
  /** O nome da situação ("Parcialmente recebida" é uma situação própria na lista). */
  status_label?: string | null;
  farm_uuid?: string | null;
  operation_uuid?: string | null;
  date_from?: string | null;
  date_to?: string | null;
}

/** Quantos filtros estão aplicados: o período conta como um. */
export function countPurchaseOrderFilters(filter: PurchaseOrderListFilter): number {
  const { date_from, date_to, ...fields } = filter;
  return Object.values(fields).filter(Boolean).length + (date_from || date_to ? 1 : 0);
}

export function matchesPurchaseOrderFilter(order: PurchaseOrderSummary, filter: PurchaseOrderListFilter): boolean {
  const date = order.date.slice(0, 10);
  return (
    (!filter.provider_uuid || order.provider.uuid === filter.provider_uuid) &&
    (!filter.status_label || order.status_label === filter.status_label) &&
    (!filter.farm_uuid || order.farm.uuid === filter.farm_uuid) &&
    (!filter.operation_uuid || order.operation?.uuid === filter.operation_uuid) &&
    (!filter.date_from || date >= filter.date_from) &&
    (!filter.date_to || date <= filter.date_to)
  );
}

/** Ordens por página da lista. */
export const PURCHASE_ORDER_PAGE_SIZE = 10;

/** A página pedida (a partir de 1), presa ao que existe, e o total de páginas. */
export function paginateOrders<T>(rows: T[], page: number, size = PURCHASE_ORDER_PAGE_SIZE): { rows: T[]; page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(Math.max(1, page), pages);
  return { rows: rows.slice((current - 1) * size, current * size), page: current, pages };
}

export function filterPurchaseOrders(
  orders: PurchaseOrderSummary[],
  {
    view,
    origin,
    search,
    filter = {},
  }: { view: PurchaseOrderEntityView; origin: PurchaseOrderOrigin; search: string; filter?: PurchaseOrderListFilter }
): PurchaseOrderSummary[] {
  const term = search.trim().toLocaleLowerCase('pt-BR');
  return orders.filter((order) => {
    if (view !== 'todas' && !VIEW_STATUS[view].includes(order.status)) return false;
    if (!matchesPurchaseOrderFilter(order, filter)) return false;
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
