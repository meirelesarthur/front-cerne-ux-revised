// src/pages/Administrativo/Cotacoes/prototype/quotationEntity.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 4) — a COTAÇÃO como
// entidade própria: tipos, caminhos e chamadas. Chama rotas
// `/prototype/quotations*` e `/request-purchases/{uuid}/prototype/accept-and-quote`,
// que só existem nos dados de demonstração (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`).
// Regras puras em `quotationEntityRules.ts` e `quotationAward.ts` (com teste).
// Decisão do dono (02/12/2026): a Cotação é a ETAPA Cotação do objeto único de
// compra (`OrdensCompra/prototype/purchaseStage.ts`): o mesmo uuid e o mesmo
// código da Solicitação (0022) e, depois de finalizar, da Ordem. ~~COT-xxxx e o
// registro de apoio (`support_uuid`)~~: a aba de cotações, o mapa e o envio
// trabalham pelo uuid do próprio objeto.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { AutoApprovalRule } from '../../Solicitacao/prototype/autoApprovalWindow';
import type { GeneratedOrder } from '../../Solicitacao/prototype/generateOrders';
import type { PurchaseOrderFlowProfile } from '../../Solicitacao/prototype/purchaseOrderSteps';
import type { FinishRoute } from '../../OrdensCompra/parametrizacoes/purchaseParameters';
import type { CostLineView } from '../../OrdensCompra/prototype/costApportionment';
import type { PurchaseStage, StageEntry } from '../../OrdensCompra/prototype/purchaseStage';
import { PURCHASE_ORDERS_PATH } from '../../OrdensCompra/purchaseOrderViews';

import type { AwardOrder } from './quotationAward';
import type { QuotationEntityStatus, QuotationListRow } from './quotationEntityRules';

/** Lista, nova e detalhe da Cotação (ao lado da lista das Ordens, no mesmo módulo). */
export const QUOTATION_ENTITY_PATH = `${PURCHASE_ORDERS_PATH}/cotacoes`;
export const QUOTATION_NEW_PATH = `${QUOTATION_ENTITY_PATH}/nova`;
export const quotationEntityPath = (uuid: string) => `${QUOTATION_ENTITY_PATH}/${uuid}`;

/** Aba Cotações da Solicitação (para o link "Solicitação de origem"). */
export const requestViewPath = (uuid: string) => `/administrativo/solicitacao/${uuid}/visualizar`;

export interface QuotationEntitySummary extends QuotationListRow {
  uuid: string;
  status: QuotationEntityStatus;
  /** 02/12/2026: a etapa em que o objeto está agora (a lista só traz a Cotação; o detalhe pode ser Ordem). */
  stage: PurchaseStage;
  /**
   * A etapa Solicitação do mesmo objeto (o passo anterior), quando ele nasceu nela: data do pedido e
   * solicitante. `null` = Cotação direta (nasceu na Cotação).
   */
  origin: {
    uuid: string;
    code: string;
    description: string;
    date?: string | null;
    requester?: { uuid: string; name: string } | null;
  } | null;
  /**
   * 08/12/2026: esta Cotação é uma NOVA RODADA — o pedido de onde vieram os itens que nenhuma proposta
   * aprovada cobriu. `null` nas demais.
   */
  round_of?: { uuid: string; code: string } | null;
  farm: { uuid: string; description: string };
  buyer: { uuid: string; name: string } | null;
  /** Operação (a mesma da Onda 2), obrigatória na Cotação. */
  operation: { uuid: string; name: string } | null;
  date: string;
  /** Prazo de resposta dos fornecedores. */
  deadline: string | null;
  /** Fornecedores convidados e quantos responderam. */
  invited: number;
  answered: number;
  /** Menor valor final entre as respostas (com o fornecedor). */
  lowest: { value: number; provider: string } | null;
  orders_count: number;
  flow_profile: PurchaseOrderFlowProfile;
}

export interface QuotationEntityItem {
  uuid: string;
  product: string | null;
  description: string;
  quantity: number;
}

/**
 * Ordem gerada pela Cotação (a Cotação mostra as Ordens; a Ordem mostra a Cotação). Mesmo formato
 * do antigo `GeneratedOrder` da Solicitação, para reaproveitar `itemCoverage`.
 */
export interface QuotationGeneratedOrder extends GeneratedOrder {
  status: number;
  total: number;
}

export interface QuotationEntity extends QuotationEntitySummary {
  // ~~`support_uuid` (registro de apoio com os itens e as respostas, Onda 4)~~ — 02/12/2026: o objeto é
  // um só; a aba de cotações, o mapa e o envio (Onda 3) trabalham pelo `uuid` dele.
  finished_at: string | null;
  /** 02/12/2026: o histórico das etapas do objeto (quem moveu e quando). */
  stage_history?: StageEntry[];
  /** Onda 5 (02/12/2026): "Cancelar cotação" (só enquanto não finalizada), com a justificativa. */
  cancelled_at?: string | null;
  cancel_note?: string | null;
  items: QuotationEntityItem[];
  orders: QuotationGeneratedOrder[];
  /**
   * 08/12/2026: as novas rodadas de cotação que nasceram desta (itens sem cobertura), com a etapa em que
   * estão (Cotação ou, depois de finalizada, Ordem).
   */
  next_rounds?: { uuid: string; code: string; stage: PurchaseStage; items_count: number }[];
  /** Onda 6 (02/12/2026): faixa de cotação e alçada que valem para esta Cotação. */
  parameters?: QuotationParameters;
  /**
   * Onda 6: rodada de aprovação ("Aguardando aprovação"). Desde a fusão com Autorizadores (02/12/2026)
   * ela já existe na "Aguardando ciência" (a alçada que vem depois), mas só se aprova depois da ciência.
   */
  approval?: QuotationApprovalRound | null;
  /** 02/12/2026: etapa de ciência do encarregado do solicitante ("Aguardando ciência", perfil Completo). */
  science?: QuotationScienceStage | null;
  /** 02/12/2026: Completo sem encarregado do solicitante — a ciência foi pulada (some da linha de etapas). */
  science_skipped?: boolean;
  /** Onda 6: todas as decisões (de todas as rodadas); desde 02/12, também ciência e devolução. */
  approval_log?: QuotationApprovalEntry[];
  /**
   * Leva 2 (decisões do dono de 02/12/2026): enquanto há rodada, os itens escolhidos com o RATEIO do custo
   * (só item sem armazém e serviço). O ordenador de despesas na vez ajusta antes de aprovar; o ajuste segue
   * para a Ordem.
   */
  cost_lines?: CostLineView[];
  /**
   * 08/12/2026 (dono): o que está sendo aprovado — as propostas escolhidas ao finalizar, com os valores. Só enquanto
   * há rodada (ciência ou aprovação); vazio nas demais situações.
   */
  awarded?: QuotationAward[];
}

/** Uma proposta escolhida ao finalizar (vira uma Ordem quando a alçada aprova). */
export interface QuotationAward {
  provider: { uuid: string; name: string };
  items: {
    item_uuid: string;
    product: string | null;
    description: string;
    quantity: number;
    unit_price: number;
    total: number;
  }[];
  items_total: number;
  freight: number;
  discount: number;
  total: number;
  payment: string | null;
  delivery_days: number | null;
  accepts_partial: boolean;
}

type NamedRef = { uuid: string; name: string };
type PersonRef = NamedRef;
type BandRef = { from: number | null; to: number | null };

/** Onda 6: o que a Cotação mostra das parametrizações (Faixas de cotação, Alçadas e aprovação automática). */
export interface QuotationParameters {
  /** Valor da Cotação: o melhor preço de cada item (a sugestão do "Finalizar e gerar ordens"). */
  value: number;
  quote: { required: number; missing: number; band: BandRef | null };
  approval: {
    route: FinishRoute;
    operation_type: NamedRef | null;
    band: BandRef | null;
    required: number;
    /** Aprovadores da faixa que valem na fazenda da Cotação (ativos e que controlam a fazenda). */
    approvers: PersonRef[];
    /** 02/12/2026: aprovadores da faixa que não valem aqui (outra fazenda ou inativos). */
    excluded: PersonRef[];
  };
  /**
   * 02/12/2026: ciência do encarregado — o solicitante (na Cotação direta, quem a criou), os encarregados
   * dele e se a Cotação passa pela ciência (perfil Completo com encarregado).
   */
  science: { required: boolean; requester: PersonRef | null; supervisors: PersonRef[] };
  auto: AutoApprovalRule & { used: number };
}

export interface QuotationApprovalEntry {
  user_uuid: string;
  user: PersonRef;
  /** Aprovou, recusou e, desde 02/12/2026, deu ciência ou devolveu (encarregado). */
  decision: 'approved' | 'rejected' | 'acknowledged' | 'returned';
  at: string;
  note?: string | null;
  /**
   * A aprovação veio da ciência do encarregado. Desde a decisão do dono de 02/12/2026 a ciência não conta
   * como aprovação (`SCIENCE_COUNTS_AS_APPROVAL` desligada): não acontece com a regra vigente.
   */
  via_science?: boolean;
}

export interface QuotationApprovalRound {
  requested_at: string;
  value: number;
  operation_type: NamedRef | null;
  band: BandRef;
  required: number;
  approvers: PersonRef[];
  /** 02/12/2026: aprovadores da faixa que não valem na fazenda da Cotação. */
  excluded?: PersonRef[];
  /** Só aprovações e recusas desta rodada (ciência e devolução ficam no histórico). */
  decisions: (Omit<QuotationApprovalEntry, 'decision'> & { decision: 'approved' | 'rejected' })[];
  approved: number;
}

/** 02/12/2026: "Aguardando ciência" — o solicitante e quem pode dar a ciência (a ciência não aprova). */
export interface QuotationScienceStage {
  requested_at: string;
  /** Solicitante (na Cotação direta, quem criou a Cotação). */
  requester: PersonRef;
  /** Encarregados do solicitante (vínculo "É encarregado de" do cadastro de Aprovadores). */
  supervisors: PersonRef[];
}

export const quotationEntityQueryKey = {
  list: ['prototype-quotations'] as const,
  detail: (uuid: string) => ['prototype-quotations', uuid] as const,
};

// Resposta no envelope de sempre da API: `{ data: ... }`.
export async function fetchQuotations(): Promise<QuotationEntitySummary[]> {
  const { data } = await api.V2.get<{ data: QuotationEntitySummary[] }>('/prototype/quotations');
  return data.data ?? [];
}

export async function fetchQuotation(uuid: string): Promise<QuotationEntity> {
  const { data } = await api.V2.get<{ data: QuotationEntity }>(`/prototype/quotations/${uuid}`);
  return data.data;
}

export interface DirectQuotationPayload {
  description: string;
  farm_uuid: string;
  operation_uuid: string;
  deadline: string | null;
  provider_uuids: string[];
  items: { description: string; quantity: number }[];
}

/** Cotação direta (sem Solicitação, fluxo 2 da reunião). */
export async function createDirectQuotation(
  payload: DirectQuotationPayload
): Promise<QuotationEntity> {
  const { data } = await api.V2.post<{ data: QuotationEntity }>('/prototype/quotations', payload);
  return data.data;
}

/**
 * "Finalizar e gerar ordens": ~~uma Ordem por fornecedor escolhido em cada item~~ desde 08/12/2026, uma Ordem
 * por PROPOSTA aprovada, com os itens, o preço, o frete e a condição cotados. O que nenhuma proposta aprovada
 * cobre vai para uma nova rodada de cotação (o servidor cria).
 */
export async function finishQuotation(
  uuid: string,
  orders: AwardOrder[]
): Promise<QuotationEntity> {
  const { data } = await api.V2.post<{ data: QuotationEntity }>(
    `/prototype/quotations/${uuid}/finish`,
    {
      orders: orders.map((order) => ({ quotation_uuid: order.proposalUuid, items: order.items })),
    }
  );
  return data.data;
}

/**
 * 08/12/2026: "Aceita fornecimento parcial" é campo da proposta — o fornecedor responde no link público ou o
 * comprador marca aqui. Só de proposta que aceita um item em conflito pode sair.
 */
export async function setProposalAcceptsPartial(
  uuid: string,
  quotationUuid: string,
  acceptsPartial: boolean
): Promise<void> {
  await api.V2.post(`/request-purchases/${uuid}/prototype/quotation-partial`, {
    quotation_uuid: quotationUuid,
    accepts_partial: acceptsPartial,
  });
}

/** "Cancelar cotação" (Onda 5, sobra da Onda 4): a Cotação fica Cancelada e deixa de receber respostas. */
export async function cancelQuotation(uuid: string, justify: string): Promise<QuotationEntity> {
  const { data } = await api.V2.post<{ data: QuotationEntity }>(
    `/prototype/quotations/${uuid}/cancel`,
    { justify }
  );
  return data.data;
}

/**
 * Onda 6 (02/12/2026): aprovar ou recusar a Cotação que aguarda a alçada. No protótipo, quem decide é
 * escolhido na tela ("Aprovar como <pessoa>"); na API, é quem está logado.
 */
export async function decideQuotationApproval(
  uuid: string,
  action: 'approve' | 'reject',
  approverUuid: string,
  note?: string
): Promise<QuotationEntity> {
  const { data } = await api.V2.post<{ data: QuotationEntity }>(
    `/prototype/quotations/${uuid}/${action}`,
    {
      approver_uuid: approverUuid,
      note: note ?? null,
    }
  );
  return data.data;
}

/**
 * 02/12/2026 (fusão com Autorizadores): o encarregado do solicitante dá ciência (a Cotação segue para
 * "Aguardando aprovação") ou devolve com motivo (volta para "Em análise"). No protótipo, quem age é
 * escolhido na tela ("Dar ciência como <pessoa>"); na API, é quem está logado.
 */
export async function decideQuotationScience(
  uuid: string,
  action: 'acknowledge' | 'return',
  supervisorUuid: string,
  note?: string
): Promise<QuotationEntity> {
  const { data } = await api.V2.post<{ data: QuotationEntity }>(
    `/prototype/quotations/${uuid}/${action}`,
    {
      supervisor_uuid: supervisorUuid,
      note: note ?? null,
    }
  );
  return data.data;
}

/**
 * 02/12/2026: a Cotação herda a Operação da Solicitação e pode trocar enquanto Aberta (ou Em análise —
 * por baixo, as duas são "aberta"; premissa). O tipo legado acompanha a Operação nova.
 */
export async function changeQuotationOperation(
  uuid: string,
  operationUuid: string
): Promise<QuotationEntity> {
  const { data } = await api.V2.post<{ data: QuotationEntity }>(
    `/prototype/quotations/${uuid}/operation`,
    {
      operation_uuid: operationUuid,
    }
  );
  return data.data;
}

export interface AcceptAndQuotePayload {
  provider_uuids: string[];
  operation_uuid: string;
  deadline: string | null;
  /**
   * 08/12/2026 (perfil Simples): os itens agrupados por fornecedor — cada grupo vira uma Ordem. A Operação do
   * grupo só vai quando a da Solicitação não aceita algum item dele.
   */
  groups?: { provider_uuid: string; operation_uuid?: string | null; item_uuids: string[] }[];
}

/**
 * Solicitação → "Aceitar e cotar" (02/12/2026, objeto único): o MESMO objeto muda para a etapa Cotação,
 * com o mesmo código (no Simples, já finaliza e vira Ordem). Devolve o detalhe no formato da Solicitação,
 * com a etapa nova. ~~Nascia a Cotação COT-xxxx e a Solicitação ficava "Convertida em cotação"~~.
 */
export async function acceptAndQuote(
  requestUuid: string,
  payload: AcceptAndQuotePayload
): Promise<{ uuid: string; code: string; stage: PurchaseStage }> {
  const { data } = await api.V2.post<{
    data: { uuid: string; code: string; stage: PurchaseStage };
  }>(`/request-purchases/${requestUuid}/prototype/accept-and-quote`, payload);
  return data.data;
}
