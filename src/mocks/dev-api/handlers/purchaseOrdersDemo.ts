// -----------------------------------------------------------------------------
// DEV MOCKS — OBJETOS DE COMPRA de DEMONSTRAÇÃO (protótipo visual; não portar).
//
// Decisão do dono (02/12/2026): Solicitação, Cotação e Ordem de compra são ETAPAS
// DE UM MESMO OBJETO — no banco, um registro só (hoje `request_purchases`). Aqui há
// UMA coleção (`PURCHASES`), cada objeto com a etapa (`stage`), a etapa em que
// nasceu (`born`), o histórico das etapas (`stages`: quem moveu e quando), a
// Operação, o vínculo com o pai (`parent`, os filhos por fornecedor) e os dados de
// cada etapa por onde passou (pedido; `quote` da Cotação; `order` da Ordem).
// ~~Coleções separadas `ORDERS` (Solicitações), `QUOTATIONS` (COT-xxxx) e
// `STANDALONE_ORDERS`/`generated` (OC-xxxx)~~ — um código só em todas as etapas.
//
// As rotas de cada tela são VISÕES da mesma coleção (os caminhos do protótipo
// ficaram, a fonte é uma só):
//   - Solicitação: `/request-purchases*` (listas da tela única, detalhe, aba de
//     cotações, mapa, envio, "Aceitar e cotar"); as listas trazem só a etapa
//     Solicitação, menos "Todas" e "Criadas por mim", que trazem qualquer etapa;
//   - Cotação: `/prototype/quotations*` (só a etapa Cotação na lista);
//   - Ordem: `/prototype/purchase-orders*` (só a etapa Ordem na lista).
// Regras puras das etapas em `OrdensCompra/prototype/purchaseStage.ts` (com teste).
// Tudo na memória do navegador: recarregar a página volta ao inicial. Nomes,
// documentos e contatos FICTÍCIOS. Ligado por `PURCHASE_ORDER_PROTOTYPE`.
// -----------------------------------------------------------------------------

import type { MockResult, MockRoute } from '../index';

import {
  apportionmentProblem,
  bornApportionment,
  checkApportionment as checkCommonApportionment,
} from '@/utils/apportionmentRules';
import { evaluateQuotationUnlock, onlyDigits } from '@/utils/requestQuotationPassword';

import {
  isQuotationOpen,
  legacyRequestStatusOf,
  type QuotationEntityStatus,
  quotationStatusOf,
  type QuotationStoredStatus,
} from '@/pages/Administrativo/Cotacoes/prototype/quotationEntityRules';

import {
  type ApportionmentRow,
  canAdjustApportionment,
  checkApportionment,
  costInPurchase,
  defaultApportionment,
  type LineCostMode,
  lineCostMode,
  sameApportionment,
} from '@/pages/Administrativo/OrdensCompra/prototype/costApportionment';
import {
  allocateCte,
  cteAboveBalance,
  freightBalanceOf,
  splitInstallments,
  splitStandaloneLines,
} from '@/pages/Administrativo/OrdensCompra/prototype/orderGroups';
import {
  type InstallmentRow,
  installmentsProblem,
  installmentsProblemText,
  scaleInstallments,
} from '@/pages/Administrativo/OrdensCompra/prototype/orderInstallments';
import { harvestsForDate } from '@/pages/Administrativo/OrdensCompra/prototype/purchaseHarvest';
import type { OrderTaxLine, PurchaseOrderCte } from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderEntity';
import {
  cancelBalanceProblem,
  financialTotal,
  lineBalance,
  lineIsFinancial,
  orderReceivedExtras,
  orderTotals,
  pendingLines,
  receiptState,
} from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderLines';
import {
  conferenceReceipt,
  type InvoiceBlockReason,
  matchInvoice,
  type ReceivingLine,
  validateConference,
} from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderReceiving';
import {
  childCode,
  nextChildSeq,
  nextStage,
  type PurchaseStage,
  splitOrdersBySupplier,
} from '@/pages/Administrativo/OrdensCompra/prototype/purchaseStage';
import {
  nextStandaloneOrderStatus,
  repeatedItemPosition,
  STANDALONE_ORDER_STATUS,
} from '@/pages/Administrativo/OrdensCompra/prototype/standaloneOrder';

import { hasSupervisorChain, supervisorsOf } from '@/pages/Administrativo/OrdensCompra/parametrizacoes/approvers';
import {
  acknowledgeRound,
  approvalProgress,
  approvalTurn,
  bandRange,
  canAcknowledge,
  canDecideApprovalNow,
  type FinishDecision,
  type FinishDecisionInput,
  finishDecision,
  finishPlan,
  needsScience,
  nextApprovalStatus,
  quoteRequirement,
} from '@/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParameters';

import type { PurchaseOrderFlowProfile } from '@/pages/Administrativo/Solicitacao/prototype/purchaseOrderSteps';
import { legacyTypeOfOperationKind } from '@/pages/Administrativo/Solicitacao/prototype/requestItemKind';
import { canFinishRequest } from '@/pages/Administrativo/Solicitacao/requestPurchaseViewRules';

import { proposalBrief } from '@/utils/quotationBrief';
import { itemOperationLock, topOperationAfter } from '@/utils/quotationItemOperation';
import {
  pendingProposals,
  pendingReason,
  validateClosePending,
  validateRequote,
} from '@/utils/quotationPending';
import {
  type Proposal,
  suggestLowestCost,
  validateProposalOrders,
} from '@/utils/quotationProposals';
import {
  MANUAL_DELIVERY_DAYS_MAX,
  paymentConditionText,
  quotationResponseProblem,
} from '@/utils/quotationResponse';

import type { PendingMyApprovalRow } from '@/@types/v2/RequestPurchases';
import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';
import { languageFiscalOperations } from '@/constants/languages/languagePtBr/languageFiscalOperations';
import { acceptsProductType, type FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import { productNotAcceptedText } from '@/pages/CadastrosBase/OperacoesFiscais/productFilterText';
import { languageRequestPurchases } from '@/constants/languages/languagePtBr/languageRequestPurchases';
import { languageRequestQuotations } from '@/constants/languages/languagePtBr/languageRequestQuotations';
import type { ApportionmentOrigin as CommonApportionmentOrigin } from '@/utils/apportionmentRules';
import {
  type ApprovalSimulationKind,
  approvedInWindowOn,
  type AutoApprovedRow,
  simulateApproval,
} from '@/utils/approvalSimulator';
import { todayYmd } from '@/utils/fiscalCodeRules';
import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import { defaultPayableDue, orderPayableBase } from '@/utils/payableFromPurchase';

import {
  DEMO_FINANCIAL_CATEGORY,
  DEMO_OPERATION,
  demoFinancialCategory,
  demoOperationDefaultCategory,
  demoOperationGeneratesFinancial,
  demoOperationItemKind,
  demoOperationMovesStock,
  demoOperationRef,
  demoOperationTypeOf,
  demoOperationTypeRule,
} from './fiscalOperationsDemo';
import {
  DEMO_APPORTIONMENT_ERRORS,
  demoApportionmentCategory,
  demoCategoryDefaultShares,
  demoManagementCenterOfFarm,
  demoManagementFarmDefaultCenter,
  registerDemoProductDefaults,
} from './managementStructureDemo';
// Onda F7b da fila fiscal (03/12/2026): o título a pagar do "Gerar financeiro" e os títulos da Ordem.
import { demoCreatePayable, demoPayablesOfOrder } from './payablesDemo';
// 29/12/2026 (front oficial): safras, CT-e, impostos estimados e forma de pagamento da Ordem.
import {
  DEMO_PURCHASE_HARVESTS,
  demoHarvestRef,
  demoLineGroup,
  demoOrderTaxLines,
  paymentMethodOfText,
  searchDemoCtes,
} from './purchaseOrderFlowDemo';
import {
  DEMO_FARMS,
  DEMO_PEOPLE,
  demoCostCenterOfFarm,
  demoFarmDefaultCostCenter,
  personName,
  purchaseParameters,
  purchaseParametersRoutes,
} from './purchaseParametersDemo';
// 08/12/2026 (decisão do dono): catálogo único de produtos (a ficha do produto) e cadastro único de fornecedores.
import { demoProductUuid } from './productCatalogDemoData';
import { demoCatalogProduct, demoCatalogProducts } from './productFiscalDemo';
import { DEMO_SUPPLIER_UUID, type DemoSupplierKey, demoSupplier, demoSupplierByKey } from './suppliersDemoStore';

// Onda 6 (02/12): as pessoas de demonstração moram em `purchaseParametersDemo.ts` (também são os
// aprovadores das Alçadas de aprovação). Desde a fusão com Autorizadores (02/12), as fazendas também
// (o aprovador só vale nas fazendas que controla).
const { ME, ANA, JOAO, CARLOS, MARINA } = DEMO_PEOPLE;
const { SANTA_RITA, BOA_VISTA } = DEMO_FARMS;

type Person = { uuid: string; name: string };
type Farm = { uuid: string; description: string };

interface DemoSeller {
  uuid: string;
  name: string;
  email: string | null;
  phone: string | null;
}

interface DemoProvider {
  uuid: string;
  name: string;
  email: string | null;
  cellphone: string | null;
  /** Onda 3 (01/12): CNPJ ou CPF FICTÍCIO (dígitos verificadores válidos, números
   *  inventados). Os 4 primeiros dígitos são a senha do link público. NUNCA sai
   *  nas respostas (nem na interna, nem na pública): só o "servidor" confere. */
  document: string;
  /** Onda 3: vendedores fictícios (e-mail `.test`). Há contato sem e-mail e
   *  contato sem telefone de propósito, para mostrar as regras do envio. */
  sellers: DemoSeller[];
}

/**
 * Decisão do dono (08/12/2026): UM cadastro de fornecedores (`suppliersDemoStore.ts`, o mesmo da ficha do
 * fornecedor e dos vínculos da ficha do produto). Aqui fica só a VISÃO da compra — o fornecedor lido na hora, com os
 * contatos como "vendedores" (o uuid do vendedor é a chave do contato). Editar a ficha do fornecedor muda o que a
 * Solicitação, a Cotação e a Ordem mostram.
 */
const providerView = (key: DemoSupplierKey): DemoProvider => {
  const data = () => demoSupplierByKey(key).data;
  return {
    get uuid() {
      return DEMO_SUPPLIER_UUID[key];
    },
    get name() {
      return data().name;
    },
    get email() {
      return data().email;
    },
    get cellphone() {
      return data().phone;
    },
    get document() {
      return data().document ?? '';
    },
    get sellers() {
      return data().contacts.map((c) => ({ uuid: c.key, name: c.name ?? '', email: c.email, phone: c.phone }));
    },
  };
};

// As chaves são as dos dados de demonstração da compra; a correspondência com o cadastro está à direita.
const PROVIDERS = {
  agronutri: providerView('agronutri'),
  campoforte: providerView('campoforte'),
  // Pessoa física (CPF), para mostrar a senha pelo CPF.
  cerrado: providerView('cerrado'),
  sementesbrasil: providerView('sementes'),
  postoestrada: providerView('posto'),
  tratormaq: providerView('tratormaq'),
  // Exemplo do link público `demo-22-4`: 3 vendedores, um sem e-mail e um sem telefone.
  agrovale: providerView('agrovale'),
  // 02/12/2026 (objeto único): a 0017 (frete) virou Ordem de compra e precisa do fornecedor.
  riogrande: providerView('riogrande'),
  // 08/12/2026 (cadastro único): os demais fornecedores do cadastro também entram em cotação e em ordem.
  vetcampo: providerView('vetcampo'),
  aeroagro: providerView('aeroagro'),
  labsolo: providerView('labsolo'),
  empreiteiro: providerView('empreiteiro'),
  casafazendeiro: providerView('casafazendeiro'),
  horizonte: providerView('horizonte'),
  agroconsult: providerView('agroconsult'),
} satisfies Record<string, DemoProvider>;

type ProviderKey = keyof typeof PROVIDERS;

/** Fornecedores que a compra oferece para escolher: só os ativos do cadastro (o inativo segue nos pedidos antigos). */
const activeProviders = (): DemoProvider[] =>
  Object.values(PROVIDERS).filter((p) => demoSupplier(p.uuid)?.data.is_enabled !== false);

/** Fornecedor como a API interna devolve na cotação: contatos, sem o documento. */
const providerRef = (p: DemoProvider) => ({
  uuid: p.uuid,
  name: p.name,
  email: p.email,
  cellphone: p.cellphone,
  phone: null,
  sellers: p.sellers,
});

const providerKeyOf = (uuid: unknown) =>
  (Object.keys(PROVIDERS) as ProviderKey[]).find((key) => PROVIDERS[key].uuid === uuid);

const STATUS_LABEL: Record<number, string> = {
  1: 'Solicitação',
  2: 'Cotação em Andamento',
  3: 'Aguardando Aprovação',
  4: 'Aguardando Ciência',
  5: 'Não aprovado',
  6: 'Aguardando a Compra',
  7: 'Compra Efetuada',
  8: 'Compra Recebida',
  9: 'Finalizado',
  10: 'Cancelado',
  11: 'Analisar Processo',
};

/** Situação do objeto na etapa Cotação (o rótulo da API para a lista "Criadas por mim"). */
const QUOTATION_LABEL: Record<QuotationEntityStatus, string> = {
  aberta: 'Aberta',
  em_analise: 'Em análise',
  aguardando_ciencia: 'Aguardando ciência',
  aguardando_aprovacao: 'Aguardando aprovação',
  finalizada: 'Finalizada',
  cancelada: 'Cancelada',
};

// ~~`CONVERTED_LABEL` "Convertida em cotação" (Onda 4, situação 9 por baixo)~~ — decisão do dono de
// 02/12/2026: o objeto não termina ao virar cotação; ele muda de etapa (mesmo código).

/** Texto da linha do tempo quando o objeto muda de etapa. */
const STAGE_NOTE = {
  cotacao: 'Aceita pelo comprador: seguiu para a etapa Cotação (mesmo código).',
} as const;

// Decisão do dono (02/12/2026): Reembolso (R), Adiantamento (A) e Despesa fixa (B) saem de vez da
// Solicitação. Desde o objeto único (02/12), o tipo legado sai da Operação (produto → P, serviço → S).
const TYPE_LABEL: Record<string, string> = {
  P: 'Produto',
  S: 'Serviço',
  D: 'Diária',
  C: 'Empreitada',
  F: 'Compra Efetuada',
  E: 'Frete',
  M: 'Manutenção',
  U: 'Emergencial',
};

const PRIORITY_LABEL: Record<number, string> = { 0: 'Alta', 1: 'Média', 2: 'Baixa' };

/**
 * Rateio AJUSTADO pelo ordenador de despesas na aprovação (decisões do dono de 02/12/2026): as divisões e
 * quem ajustou. Sem ele, a linha mostra o rateio que nasce dos padrões (`itemApportionment`).
 */
interface DemoApportionment {
  rows: { category_uuid: string; cost_center_uuid: string; percent: number }[];
  by: Person;
  at: string;
}

interface DemoItem {
  description: string;
  quantity: number | null;
  amount: number;
  product?: string;
  cancelled?: boolean;
  /** 02/12/2026: rateio ajustado na aprovação da Cotação (segue para a linha da Ordem). */
  apportionment?: DemoApportionment;
  /** 29/12/2026 (front oficial): Operação só deste item; sem ela, a do pedido ("Mesma da solicitação"). */
  operation_uuid?: string | null;
  /** 29/12/2026 (front oficial): observação do item da Solicitação. */
  observation?: string;
  /** 29/12/2026 (front oficial): item pendente encerrado sem compra, com a justificativa. */
  closed?: { justification: string; by: Person; at: string };
}

interface DemoPayment {
  condition: string;
  /** 29/12/2026 (front oficial): forma do cadastro; sem ela, sai do texto da condição (`paymentMethodOfText`). */
  payment_method?: number | null;
  installments: { seq: number; due_date: string; value: number; status: 'open' | 'paid'; payment_method?: number | null }[];
  expenses: { freight: number; insurance: number; other: number };
}

interface DemoInvoice {
  uuid: string;
  issuer: string;
  number: string;
  series: string;
  issued_at: string;
  entered_at: string;
  value: number;
  /** 02/12/2026 ("Vincular nota"): o vínculo nota × linha da Ordem (índice), quantidade e preço da nota. */
  items?: { index: number; quantity: number; unitPrice: number }[];
  /**
   * Onda F7a da fila fiscal (03/12/2026): o documento recebido que virou esta nota de entrada (DFe Recebidas e
   * Doc. Fiscal / Entrada, `receivedDocumentsDemo.ts`). A situação do documento é lida daqui (fonte única).
   */
  document_uuid?: string;
}

/** 02/12/2026: nota com preço acima da tolerância, esperando a alçada (o saldo só baixa se aprovada). */
interface DemoPendingInvoice {
  record: DemoInvoice;
  divergences: { index: number; orderPrice: number; invoicePrice: number; diffPercent: number }[];
}

/** 02/12/2026: conferência física (o antigo recebimento) — não mexe no saldo, salvo serviço sem nota. */
interface DemoConference {
  uuid: string;
  at: string;
  by: Person;
  note?: string;
  items: { index: number; quantity: number; concluded: boolean; balanceBefore?: number }[];
}

interface DemoDelivery {
  /** 29/12/2026: `null` = tipo de frete não combinado ("Editar entrega" não o altera). */
  freight_type: 'CIF' | 'FOB' | null;
  place: string;
  carrier?: string;
  needs_unloading: boolean;
  note?: string;
}

interface DemoMovement {
  status: number;
  user: Person;
  at: string;
  elapsed: string;
  justify?: string;
}

/** Resposta de um fornecedor (aba de cotações): preço por item, frete, desconto, prazo e condição. */
interface DemoQuotation {
  provider: ProviderKey;
  status: 1 | 2 | 3;
  total: number;
  discount?: number;
  date?: string;
  /** Mapa de cotações (27/11): preço unitário por item, na ordem dos itens; null = não cotou. */
  prices?: (number | null)[];
  freight?: number;
  deliveryDays?: number;
  payment?: string;
  /** 29/12/2026 (front oficial): todas as condições oferecidas, quando há mais de uma (escolhida ao finalizar). */
  payments?: string[];
  /**
   * Decisão do dono (08/12/2026): "Aceita fornecimento parcial" é campo da PROPOSTA — o fornecedor responde no
   * link público ou o comprador marca. Padrão: não. Só de proposta que aceita um item em conflito pode sair.
   */
  acceptsPartial?: boolean;
  /** 08/12/2026: validade da proposta (até quando o fornecedor segura o preço). */
  validUntil?: string;
  /** 29/12/2026: observação e "Exigir informações técnicas" gravadas na resposta manual. */
  note?: string | null;
  requiresFile?: boolean;
}

interface DemoApproval {
  level: number;
  label: string;
  user: Person;
  status: 'approved' | 'rejected' | 'pending';
  at?: string;
  note?: string;
}

/** Onda 6: decisão de um aprovador; 02/12: também a ciência e a devolução do encarregado. */
interface DemoApprovalEntry {
  user_uuid: string;
  decision: 'approved' | 'rejected' | 'acknowledged' | 'returned';
  at: string;
  note?: string | null;
  /** A aprovação veio da ciência do encarregado que também é aprovador da faixa. */
  via_science?: boolean;
}

/** Uma Ordem a gerar na Cotação: o fornecedor e os itens (índice no objeto) com o preço cotado. */
interface DemoAward {
  provider: ProviderKey;
  items: { index: number; quantity: number; unitPrice: number }[];
  /**
   * Decisão do dono (08/12/2026, aprovação por proposta): a Ordem leva as condições COTADAS — frete, desconto,
   * condição de pagamento e prazo de entrega da proposta aprovada.
   */
  freight?: number;
  discount?: number;
  payment?: string;
  /** 29/12/2026 (perfil Simples): a forma de pagamento escolhida; nas demais, sai do texto da condição. */
  paymentMethod?: number | null;
  deliveryDays?: number;
}

/** Onda 6: rodada de aprovação — a alçada (tipo + faixa), quem pode aprovar, quantos e as Ordens que esperam. */
interface DemoApprovalRound {
  requested_at: string;
  value: number;
  operation_type: { uuid: string; name: string } | null;
  band: { from: number | null; to: number | null };
  required: number;
  /** 02/12: só os da faixa que controlam a fazenda (e estão ativos). */
  approver_uuids: string[];
  /** 02/12: os da faixa que ficaram de fora (outra fazenda ou inativos). */
  excluded_uuids: string[];
  /** Só aprovações e recusas (`approvalProgress`); ciência e devolução ficam no histórico. */
  decisions: { user_uuid: string; decision: 'approved' | 'rejected'; at: string; note?: string | null; via_science?: boolean }[];
  orders: DemoAward[];
}

/** 02/12: "Aguardando ciência" — o solicitante e os encarregados dele (qualquer um dá a ciência). */
interface DemoScienceStage {
  requested_at: string;
  requester_uuid: string;
  supervisor_uuids: string[];
}

/** Passagem de etapa: para qual, quando e quem moveu (histórico das etapas do objeto). */
interface DemoStageEntry {
  stage: PurchaseStage;
  at: string;
  user: Person;
}

/** Dados da etapa COTAÇÃO (quem passou por ela). */
interface DemoQuoteStage {
  /** Gravado; "Em análise" sai das respostas (`quotationStatusOf`). */
  stored: QuotationStoredStatus;
  date: string;
  /** Prazo para os fornecedores responderem. */
  deadline?: string;
  buyer: Person;
  finishedAt?: string;
  /** Onda 5 (02/12): "Cancelar cotação" (só enquanto não finalizada), com a justificativa. */
  cancelledAt?: string;
  cancelNote?: string;
  /** Onda 6: rodada de aprovação (acima da aprovação automática); 02/12: nasce já na ciência. */
  approval?: DemoApprovalRound;
  /** 02/12 (fusão com Autorizadores): etapa de ciência do encarregado do solicitante (perfil Completo). */
  science?: DemoScienceStage;
  /** 02/12: Completo sem encarregado do solicitante — a ciência foi pulada. */
  scienceSkipped?: boolean;
  /** Onda 6: todas as decisões (aprovou / recusou; desde 02/12, ciência e devolução), de todas as rodadas. */
  approvalLog?: DemoApprovalEntry[];
  /** Onda 6: finalizada dentro da aprovação automática (entra na soma do prazo). */
  autoApproved?: { value: number; at: string };
  /**
   * 08/12/2026: NOVA RODADA de cotação — este objeto é filho na etapa Cotação, só com os itens que nenhuma
   * proposta aprovada do pai cobriu (`parent` aponta o pai).
   */
  roundOf?: number;
  /** 29/12/2026 (front oficial): os itens do pai (índices) que vieram para esta rodada. */
  roundItems?: number[];
  /** 29/12/2026: a rodada de aprovação é de "Seguir com fornecedor" (o pedido já é Ordem e não muda). */
  follow?: boolean;
  /** 29/12/2026: propostas recusadas pela alçada (motivo do item pendente). */
  refusals?: { provider: ProviderKey; by: string; at: string; note?: string | null }[];
}

interface DemoPurchaseOrderItem {
  description: string;
  product?: string;
  quantity: number;
  unitPrice: number;
  /** Item do pedido de onde a linha veio (na divisão por fornecedor, o item do PAI). */
  requestItemUuid?: string;
  /**
   * Onda 5 (02/12): Operação da LINHA; sem ela, a do objeto. A bonificação ("Bonificação de fornecedor",
   * tipo que não gera financeiro) fica fora do total financeiro e das parcelas.
   */
  operation_uuid?: string | null;
  /** 02/12/2026: rateio ajustado pelo ordenador de despesas na aprovação (da Cotação ou da Ordem). */
  apportionment?: DemoApportionment;
}

/** Dados da etapa ORDEM (de UM fornecedor). */
interface DemoOrderStage {
  provider: ProviderKey;
  date: string;
  /** 6 aguardando a compra, 7 compra efetuada, 8 recebida, 9 finalizada, 10 cancelada; avulsa: 3 e 5. */
  status: number;
  items: DemoPurchaseOrderItem[];
  forecast?: string;
  /** Recebido por índice do item. */
  received?: Record<number, number>;
  /** Índices dos itens cancelados. */
  cancelled?: number[];
  /** 29/12/2026 (front oficial): quantidade cancelada do saldo, por índice do item. */
  cancelledQty?: Record<number, number>;
  /** 29/12/2026: a primeira previsão, guardada quando a atual muda. */
  originalForecast?: string;
  harvest_uuid?: string | null;
  /** 29/12/2026: impostos estimados por índice do item; ausente = ainda não calculados. */
  taxes?: { at: string; lines: OrderTaxLine[] };
  /** 29/12/2026: CT-e que baixaram as linhas de frete. */
  ctes?: PurchaseOrderCte[];
  /** 29/12/2026: `null` = ninguém assumiu a compra; ausente = o responsável do objeto. */
  responsible?: Person | null;
  invoices?: DemoInvoice[];
  delivery?: DemoDelivery;
  payment?: DemoPayment;
  /**
   * Decisão do dono (02/12/2026): a avulsa acima da aprovação automática passa pela alçada — a rodada
   * (mesmo formato da Cotação, sem as Ordens), o histórico de decisões, o motivo da recusa e, dentro da
   * aprovação automática, o valor que entra na soma do prazo.
   */
  approval?: Omit<DemoApprovalRound, 'orders'> & {
    /** Por que espera a alçada: a avulsa acima da aprovação automática ou a divergência de preço da nota. */
    reason?: 'creation' | 'invoice';
  };
  approvalLog?: DemoApprovalEntry[];
  rejectionNote?: string;
  autoApproved?: { value: number; at: string };
  /** 02/12/2026: a nota que espera a alçada por divergência de preço e a situação para onde a Ordem volta. */
  pendingInvoice?: DemoPendingInvoice;
  previousStatus?: number;
  /** 02/12/2026: conferências físicas. */
  conferences?: DemoConference[];
}

/**
 * O OBJETO DE COMPRA (02/12/2026): um registro só, que anda Solicitação → Cotação → Ordem. Os dados do
 * pedido (descrição, fazenda, solicitante, itens, respostas dos fornecedores) são de todos; `quote` e
 * `order` guardam o que é de cada etapa por onde ele passou.
 */
interface DemoPurchase {
  /** Número interno (uuid); top-level = o número do código; filho = pai × 100 + nº do fornecedor. */
  n: number;
  /** Um código só em todas as etapas ("0022"); filho por fornecedor: "0022-2". */
  code: string;
  stage: PurchaseStage;
  /** Onde nasceu: Nova solicitação, Nova cotação (direta) ou Nova ordem avulsa / filho por fornecedor. */
  born: PurchaseStage;
  /** Pai (o objeto que se dividiu por fornecedor ao finalizar), como a sub-solicitação de hoje. */
  parent?: number;
  stages: DemoStageEntry[];
  /** Operação (decisão do dono de 02/12: o "tipo" da Solicitação e da Cotação). */
  operation_uuid: string | null;
  /** Tipo legado da API, derivado do Tipo de operação (produto → P, serviço → S, ambos → P). */
  type: string;
  /** Situação na etapa SOLICITAÇÃO (1; 4 ciência antes da cotação nos dados antigos; 5, 9, 10 finais). */
  requestStatus?: number;
  priority: number;
  date: string;
  description: string;
  justification: string;
  observation?: string;
  user: Person;
  responsible: Person;
  farm: Farm;
  duration: string;
  items: DemoItem[];
  movements: DemoMovement[];
  quotations?: DemoQuotation[];
  authorizer?: Person;
  authorizationDate?: string;
  finalJustification?: string;
  classification?: 'N' | 'C' | 'O';
  dueDate?: string;
  nfe?: string;
  profile?: PurchaseOrderFlowProfile;
  buyer?: Person;
  cancelledAt?: 'pedido' | 'cotacao' | 'aprovacao' | 'compra' | 'recebimento';
  ratio?: { category: string; center: string; percent: number }[];
  /** Entrega combinada no pedido; vai para a Ordem (e para os filhos). */
  delivery?: DemoDelivery;
  /** Aprovações do fluxo antigo (aprovação antes da cotação), só nos dados antigos da etapa Solicitação. */
  approvals?: DemoApproval[];
  /** 29/12/2026 (front oficial): safra da Solicitação; ausente = a de demonstração, `null` = sem safra. */
  harvest_uuid?: string | null;
  quote?: DemoQuoteStage;
  order?: DemoOrderStage;
}

const installments = (values: number[], firstDue: string, stepDays: number, paid = 0) =>
  values.map((value, index) => {
    const due = new Date(`${firstDue}T12:00:00`);
    due.setDate(due.getDate() + index * stepDays);
    return { seq: index + 1, due_date: due.toISOString().slice(0, 10), value, status: index < paid ? ('paid' as const) : ('open' as const) };
  });

const NO_EXPENSES = { freight: 0, insurance: 0, other: 0 };

const LEVEL_1 = 'Encarregado';
// 02/12 (fusão com Autorizadores): a ciência é do encarregado do solicitante (vínculo "É encarregado de").
const LEVEL_SUPERVISOR = 'Ciência do encarregado do solicitante (perfil Completo)';

const uuidOf = (n: number) => `0000d3e0-0000-4000-8000-${String(n).padStart(12, '0')}`;
const itemUuidOf = (n: number, index: number) => `${uuidOf(n)}-i${index}`;
const pad4 = (n: number) => String(n).padStart(4, '0');
const round2 = (value: number) => Math.round(value * 100) / 100;

// -----------------------------------------------------------------------------
// Decisões do dono (02/12/2026, leva 2 da Ordem): produtos de demonstração com ARMAZÉM ou não e a
// categoria financeira padrão de cada um (a 2ª origem do rateio, depois da Operação; ESP-30, regra 5).
// Defensivos, fertilizantes, sementes e os lubrificantes do estoque da oficina entram em armazém (o custo
// nasce na saída do estoque, por requisição ou apontamento); combustível consumido direto, peças trocadas na
// hora e material de escritório não (o custo nasce na compra, pelo rateio). Serviço nunca tem armazém.
// Nomes fictícios; a chave é o nome do produto como aparece nos itens.
// -----------------------------------------------------------------------------
const CAT = DEMO_FINANCIAL_CATEGORY;
// Onda F1 da fila fiscal (02/12/2026): cada produto ganhou o TIPO DE PRODUTO FISCAL (ESP-03, regra 3) — a busca
// de itens da Ordem e da Cotação só traz os aceitos pelo Tipo da Operação (ESP-08, aceite 11). Entraram um
// imobilizado, uma mercadoria para revenda e quatro serviços, para cobrir os demais tipos. Desde 04/12/2026
// (presunção 5) a mercadoria para revenda é insumo: quem diz que é revenda é a Operação.
// Onda F2 (02/12/2026; ESP-33, regra 8): produtos com CENTRO DE CUSTO padrão (`cost_center`), que alimenta o
// rateio da Ordem quando é da fazenda dela (aceite 5): o combustível e as peças da oficina da Santa Rita.
// 08/12/2026 (decisão do dono, CATÁLOGO ÚNICO): o produto é o da FICHA do produto (`productFiscalDemo.ts`). Esta
// tabela é só a CORRESPONDÊNCIA entre o nome usado nos exemplos de compra e o produto do cadastro (`ficha` = número
// da semente, de onde sai o uuid), mais o que ainda é próprio da compra (armazém, categoria e centro padrão do
// rateio). O tipo de produto fiscal e o FORNECEDOR PADRÃO (com o código no fornecedor, a embalagem e o fator, D-50)
// são lidos da ficha na hora — ~~espelho `default_provider` e `product_type` nesta tabela~~. Produto sem fornecedor
// padrão na ficha, ou item sem produto do cadastro, cai em "Sem fornecedor definido".
const DEMO_PRODUCTS: Record<
  string,
  {
    /** Produto do cadastro (número da semente em `productCatalogDemoData.ts`). */
    ficha: number;
    warehouse: boolean;
    category: string | null;
    cost_center?: string | null;
  }
> = {
  'NPK 20-05-20': { ficha: 8, warehouse: true, category: CAT.insumos },
  'Ureia 45%': { ficha: 7, warehouse: true, category: CAT.insumos },
  'Soja TMG 7063': { ficha: 18, warehouse: true, category: CAT.insumos },
  'Milho híbrido': { ficha: 19, warehouse: true, category: CAT.insumos },
  'Inoculante Azospirillum': { ficha: 39, warehouse: true, category: CAT.insumos },
  'Tratamento de sementes': { ficha: 40, warehouse: true, category: CAT.insumos },
  'NPK 08-28-16': { ficha: 41, warehouse: true, category: CAT.insumos },
  'Herbicida pré-emergente': { ficha: 42, warehouse: true, category: CAT.insumos },
  'Inseticida lagarta': { ficha: 17, warehouse: true, category: CAT.insumos },
  'Adjuvante Fixa+ 5 L': { ficha: 43, warehouse: true, category: CAT.insumos },
  'Óleo 15W-40': { ficha: 4, warehouse: true, category: CAT.combustiveis },
  'Óleo hidráulico 68': { ficha: 44, warehouse: true, category: CAT.combustiveis },
  'Graxa de lítio': { ficha: 27, warehouse: true, category: CAT.combustiveis },
  'Diesel S10': { ficha: 3, warehouse: false, category: CAT.combustiveis, cost_center: 'demo-cc-004' },
  'Rolamento 32212': { ficha: 45, warehouse: false, category: CAT.manutencaoMaquinas, cost_center: 'demo-cc-004' },
  'Retentor JD': { ficha: 46, warehouse: false, category: CAT.manutencaoMaquinas },
  'Filtro JD RE504836': { ficha: 10, warehouse: false, category: CAT.manutencaoMaquinas },
  'Filtro JD RE533026': { ficha: 47, warehouse: false, category: CAT.manutencaoMaquinas },
  'Motorredutor pivô': { ficha: 48, warehouse: false, category: CAT.manutencaoMaquinas },
  'Papel A4 (resma)': { ficha: 49, warehouse: false, category: CAT.materialConsumo },
  'Pulverizador de barras 2.000 L': { ficha: 5, warehouse: false, category: CAT.maquinasImplementos },
  'Plantadeira 9 linhas': { ficha: 50, warehouse: false, category: CAT.maquinasImplementos },
  'Ração para cães 15 kg': { ficha: 51, warehouse: true, category: null },
  'Pulverização aérea (ha)': { ficha: 6, warehouse: false, category: CAT.servicosTerceiros },
  'Revisão de máquinas (hora técnica)': { ficha: 52, warehouse: false, category: CAT.manutencaoMaquinas },
  'Frete de insumos (t)': { ficha: 37, warehouse: false, category: CAT.fretes },
  'Diária de colheita manual': { ficha: 53, warehouse: false, category: CAT.maoDeObra },
};

/** O produto como a compra usa: o do cadastro (uuid, código, tipo fiscal) e o que é próprio da compra. */
interface PurchaseProduct {
  /** O nome nos exemplos de compra (ou a descrição do cadastro, quando o produto não tem correspondência). */
  name: string;
  uuid: string;
  code: string | null;
  /** A descrição da ficha do produto. */
  description: string;
  product_type: FiscalProductType | null;
  warehouse: boolean;
  category: string | null;
  cost_center: string | null;
}

const ALIAS_BY_UUID = new Map(Object.entries(DEMO_PRODUCTS).map(([name, p]) => [demoProductUuid(p.ficha), name]));

/**
 * O produto pelo nome usado na compra: pela tabela de correspondência ou, sem ela, pela descrição do cadastro
 * (produto criado ou escolhido direto do cadastro). `undefined` = texto livre, fora do cadastro.
 */
function purchaseProduct(name: string | null | undefined): PurchaseProduct | undefined {
  if (!name) return undefined;
  const wanted = normName(name);
  const alias = Object.keys(DEMO_PRODUCTS).find((key) => normName(key) === wanted);
  if (alias) {
    const own = DEMO_PRODUCTS[alias];
    const ficha = demoCatalogProduct(demoProductUuid(own.ficha));
    return {
      name: alias,
      uuid: demoProductUuid(own.ficha),
      code: ficha?.code ?? null,
      description: ficha?.description ?? alias,
      product_type: ficha?.product_type ?? null,
      warehouse: own.warehouse,
      category: own.category,
      cost_center: own.cost_center ?? null,
    };
  }
  const ficha = demoCatalogProducts().find((p) => !ALIAS_BY_UUID.has(p.uuid) && normName(p.description) === wanted);
  if (!ficha) return undefined;
  return {
    name: ficha.description,
    uuid: ficha.uuid,
    code: ficha.code,
    description: ficha.description,
    product_type: ficha.product_type,
    warehouse: ficha.controls_stock,
    category: ficha.financial_category_uuid,
    cost_center: null,
  };
}

/**
 * Onda F1 da fila fiscal: o catálogo para a busca de itens (`GET /prototype/purchase-products`), com o tipo de
 * produto fiscal. Ordem alfabética. Desde 08/12/2026 são os produtos ATIVOS do cadastro (uuid da ficha).
 */
// Onda F2: a estrutura gerencial mostra os produtos em "Onde é usada" (categoria e centro padrão).
registerDemoProductDefaults(
  Object.entries(DEMO_PRODUCTS).map(([name, product]) => ({
    name,
    category_uuid: product.category,
    cost_center_uuid: product.cost_center ?? null,
  }))
);

/** Centro da fazenda pelo uuid: com a flag fiscal, da estrutura gerencial (fonte única); sem ela, o de antes. */
const centerOfFarm = (uuid: string | null | undefined, farmUuid: string) =>
  FISCAL_PROTOTYPE ? demoManagementCenterOfFarm(uuid, farmUuid) : demoCostCenterOfFarm(uuid, farmUuid);

export function demoPurchaseProducts(): {
  uuid: string;
  name: string;
  product_type: FiscalProductType;
  default_provider?: { uuid: string; name: string } | null;
}[] {
  return demoCatalogProducts()
    .filter((p) => p.is_enabled && !!p.product_type)
    .map((p) => {
      // 29/12/2026 (front oficial): o fornecedor padrão, para a Cotação direta do perfil Simples.
      const supplier = p.default_supplier ? demoSupplier(p.default_supplier.supplier_uuid) : null;
      return {
        uuid: p.uuid,
        name: ALIAS_BY_UUID.get(p.uuid) ?? p.description,
        product_type: p.product_type as FiscalProductType,
        default_provider: supplier?.data.is_enabled ? { uuid: supplier.uuid, name: supplier.data.name } : null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/**
 * Onda F1 da fila fiscal (ESP-03, regra 4; critério geral 11): o simulador recusa o item cujo produto não é
 * aceito pelo Tipo da Operação da linha, com a MESMA mensagem da tela (`productFilter.notAccepted`, PT-BR).
 * Item com nome fora do catálogo (texto livre de antes) passa. Só com `FISCAL_PROTOTYPE`.
 */
function productNotAcceptedMessage(items: { description: string; operation_uuid: string | null }[]): string | null {
  if (!FISCAL_PROTOTYPE) return null;
  for (const item of items) {
    const known = purchaseProduct(item.description);
    const name = known?.name;
    const type = demoOperationTypeRule(item.operation_uuid);
    const operation = demoOperationRef(item.operation_uuid);
    if (!known || !name || !known.product_type || !type || !operation) continue;
    if (!acceptsProductType(type, known.product_type)) {
      return productNotAcceptedText(languageFiscalOperations, {
        product: name,
        operation: operation.name,
        type: type.name,
        acceptedTypes: type.accepted_product_types,
      });
    }
  }
  return null;
}

const normName = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();

/** Produto do catálogo pelo nome (sem acento e sem caixa); a avulsa digitada com o nome exato casa. */
const catalogProduct = (name: string | null | undefined) => purchaseProduct(name)?.name;

/**
 * 08/12/2026 (decisão do dono): fornecedor padrão do produto, lido NA HORA do vínculo padrão da ficha do produto
 * (D-50), com o código do produto no fornecedor, a embalagem e o fator. `null` = o produto não tem fornecedor
 * padrão, o fornecedor está inativo ou o item não tem produto do cadastro.
 */
function defaultProviderOf(product: string | null | undefined): {
  uuid: string;
  name: string;
  supplier_code: string | null;
  unit: string | null;
  factor: number | null;
} | null {
  const known = purchaseProduct(product);
  const link = known ? demoCatalogProduct(known.uuid)?.default_supplier : null;
  const supplier = link ? demoSupplier(link.supplier_uuid) : null;
  if (!link || !supplier || !supplier.data.is_enabled) return null;
  return {
    uuid: supplier.uuid,
    name: supplier.data.name,
    supplier_code: link.supplier_code,
    unit: link.unit,
    factor: link.factor,
  };
}

/**
 * Fornecedor convidado para cotar ("Aguardando"). 08/12/2026: o "Aceita fornecimento parcial" da proposta nasce do
 * padrão das Condições comerciais da ficha do fornecedor (o fornecedor ou o comprador ainda podem trocar).
 */
function invitedQuotation(provider: ProviderKey): DemoQuotation {
  const acceptsPartial = demoSupplier(PROVIDERS[provider].uuid)?.data.commercial.accepts_partial ?? false;
  return { provider, status: 1, total: 0, ...(acceptsPartial ? { acceptsPartial: true } : {}) };
}

/** O nome que a compra usa para um produto do cadastro, pelo uuid (o item gravado pela tela manda o uuid). */
function purchaseNameOfProduct(uuid: string | null | undefined): string | undefined {
  if (!uuid) return undefined;
  return ALIAS_BY_UUID.get(uuid) ?? demoCatalogProduct(uuid)?.description;
}

/** O produto do item como a tela lê: o do cadastro, com o código na frente da descrição. */
function itemProductRef(product: string | null | undefined): { uuid: string; code: string | null; description: string } | null {
  const known = purchaseProduct(product);
  return known ? { uuid: known.uuid, code: known.code, description: known.description } : null;
}

/** Onde nasce o custo da linha (regra `lineCostMode`): pelo produto; sem ele, pelo Tipo da operação. */
function itemCostMode(operationUuid: string | null, product: string | null | undefined): LineCostMode {
  const known = purchaseProduct(product);
  return lineCostMode({
    generates_financial: demoOperationGeneratesFinancial(operationUuid),
    item_kind: demoOperationItemKind(operationUuid),
    product_warehouse: known ? known.warehouse : null,
    operation_moves_stock: demoOperationMovesStock(operationUuid),
  });
}

/**
 * Rateio da linha como a tela lê: o ajustado pelo ordenador (origem "Ajustado") ou o que nasce dos padrões —
 * categoria da Operação → do produto (o Serviço da linha ainda não existe na Ordem; fornecedor e categoria
 * na fazenda sem padrão no protótipo) e o centro padrão da FAZENDA. Linha que não vira custo na compra: vazio.
 */
function itemApportionment(
  mode: LineCostMode,
  operationUuid: string | null,
  product: string | null | undefined,
  farmUuid: string,
  stored: DemoApportionment | undefined
): { rows: ApportionmentRow[]; adjusted: { by: Person; at: string } | null } {
  if (!costInPurchase(mode)) return { rows: [], adjusted: null };
  if (stored) {
    return {
      rows: stored.rows.map((row) => ({
        category: demoFinancialCategory(row.category_uuid),
        cost_center: centerOfFarm(row.cost_center_uuid, farmUuid),
        percent: row.percent,
        origin: 'adjusted',
      })),
      adjusted: { by: stored.by, at: stored.at },
    };
  }
  const known = purchaseProduct(product);
  // Onda F2 (02/12/2026; ESP-30, regra 5; ESP-33, aceite 5): com a flag fiscal, o rateio nasce pela regra comum
  // da C-18 — categoria da Operação → do produto; centro do produto (da fazenda); sem ele, o rateio padrão da
  // categoria na fazenda; sem ele, o centro padrão da fazenda.
  if (FISCAL_PROTOTYPE) {
    const categoryRef = (uuid: string | null | undefined) => {
      const found = demoFinancialCategory(uuid);
      return found ? { ...found } : null;
    };
    const born = bornApportionment(
      {
        operation: categoryRef(demoOperationDefaultCategory(operationUuid)?.uuid),
        item: known
          ? {
              kind: 'product',
              category: categoryRef(known.category),
              cost_center: demoManagementCenterOfFarm(known.cost_center ?? null, farmUuid),
            }
          : null,
        categoryDefault: (categoryUuid) => demoCategoryDefaultShares(categoryUuid, farmUuid),
        farmCenter: demoManagementFarmDefaultCenter(farmUuid),
      },
      100
    );
    return {
      rows: born.map((line) => ({
        category: line.category ? (demoFinancialCategory(line.category.uuid) ?? null) : null,
        cost_center: line.cost_center,
        percent: line.percent,
        origin: line.origin === 'category' ? 'farm' : (line.origin as ApportionmentRow['origin']),
      })),
      adjusted: null,
    };
  }
  return {
    rows: defaultApportionment(
      mode,
      {
        operation: demoOperationDefaultCategory(operationUuid),
        item: known ? { kind: 'product', category: demoFinancialCategory(known.category) } : null,
      },
      demoFarmDefaultCostCenter(farmUuid)
    ),
    adjusted: null,
  };
}

/** Uma linha que recebe rateio ajustado: onde nasce o custo, o rateio atual e onde gravar. */
interface ApportionmentTarget {
  mode: LineCostMode;
  current: ApportionmentRow[];
  set: (value: DemoApportionment) => void;
}

/**
 * Grava o rateio enviado pelo ordenador (`{ item_uuid, rows: [{ category_uuid, cost_center_uuid, percent }] }`):
 * só linhas com custo na compra, categorias que existem, centros da fazenda e 100% por linha. Só marca
 * "ajustado" a linha que mudou. Devolve a mensagem de erro, ou `null`.
 */
function saveApportionmentLines(
  lines: unknown,
  farmUuid: string,
  targetOf: (itemUuid: string) => ApportionmentTarget | null,
  by: Person
): string | null {
  const parsed: { target: ApportionmentTarget; rows: DemoApportionment['rows']; view: ApportionmentRow[] }[] = [];
  for (const line of Array.isArray(lines) ? lines : []) {
    const target = targetOf(String(line?.item_uuid ?? ''));
    if (!target || !costInPurchase(target.mode)) return 'Esta linha não tem rateio na compra (item de armazém ou bonificação).';
    const rows = (Array.isArray(line.rows) ? line.rows : []).map((row: Record<string, unknown>) => ({
      category_uuid: String(row.category_uuid ?? ''),
      cost_center_uuid: String(row.cost_center_uuid ?? ''),
      percent: Number(row.percent) || 0,
    }));
    const view: ApportionmentRow[] = rows.map((row: DemoApportionment['rows'][number]) => ({
      category: demoFinancialCategory(row.category_uuid),
      cost_center: centerOfFarm(row.cost_center_uuid, farmUuid),
      percent: row.percent,
      origin: 'adjusted',
    }));
    // Onda F2 (02/12/2026): com a flag fiscal, a mesma regra e a mesma frase da peça de rateio (C-18).
    if (FISCAL_PROTOTYPE) {
      const common = checkCommonApportionment(
        view.map((row) => ({ category: row.category, cost_center: row.cost_center, percent: row.percent, value: 0 }))
      );
      const message = apportionmentProblem(common, DEMO_APPORTIONMENT_ERRORS);
      if (message) return message;
      parsed.push({ target, rows, view });
      continue;
    }
    const check = checkApportionment(view);
    if (check.error) {
      return check.error === 'sum'
        ? `O rateio de cada linha fecha 100% (a soma deu ${check.total}%).`
        : 'Cada divisão do rateio precisa de categoria, centro de custo da fazenda e percentual.';
    }
    parsed.push({ target, rows, view });
  }
  if (parsed.length === 0) return 'Nada a ajustar.';
  const at = new Date().toISOString();
  parsed.forEach(({ target, rows, view }) => {
    if (!sameApportionment(target.current, view)) target.set({ rows, by, at });
  });
  return null;
}

// -----------------------------------------------------------------------------
// Dados de demonstração (02/12/2026). Cobrem:
//   - 0012: nasceu Solicitação e já é Ordem (AgroNutri), com o filho 0012-2 (Campo Forte);
//   - 0013 e 0014: viraram Cotação (Em análise); 0023: nasceu direto na Cotação;
//   - 0015 (Simples) e 0022 (Completo, roteiro da aprovação): ainda na Solicitação;
//   - 0016, 0017 e 0020: já são Ordem (passaram pela Cotação); 0029, 0030 e 0031: Ordens avulsas;
//   - 0018 (recusada), 0019 (cancelada) e 0021 (ciência antes da cotação): dados antigos, na Solicitação;
//   - leva 2 (02/12): 0031 com linha sem armazém (rateio) e de armazém; 0024, Cotação de serviço
//     aguardando a Ana (ordenadora de despesas), para o rateio ajustado na aprovação.
// -----------------------------------------------------------------------------
// -----------------------------------------------------------------------------
// Decisão do dono (08/12/2026) — a Cotação 0025 exercita a APROVAÇÃO POR PROPOSTA: 30 itens de insumos da
// safra e 3 propostas. AgroNutri cota os 15 primeiros (não aceita fornecimento parcial); Cerrado Agro cota os
// itens 16 a 26 (aceita parcial); AgroVale cota os itens 22 a 28 (não aceita): os itens 22 a 26 ficam em
// conflito entre as duas e os itens 29 e 30 ninguém cotou (vão para a nova rodada). Preços fictícios.
// Colunas: descrição, produto, quantidade, preço AgroNutri, preço Cerrado, preço AgroVale, preço de referência.
// -----------------------------------------------------------------------------
type RoundRow = [string, string, number, number | null, number | null, number | null, number?];
const ROUND_0025: RoundRow[] = [
  ['Adubo NPK 20-05-20 (t)', 'NPK 20-05-20', 40, 3150, null, null],
  ['Adubo NPK 04-14-08 (t)', 'NPK 04-14-08', 60, 2480, null, null],
  ['Adubo NPK 08-28-16 (t)', 'NPK 08-28-16', 30, 3090, null, null],
  ['Ureia agrícola 45% N (t)', 'Ureia 45%', 25, 2960, null, null],
  ['Cloreto de potássio KCl 60% (t)', 'Cloreto de potássio', 35, 2720, null, null],
  ['MAP 11-52-00 (t)', 'MAP 11-52-00', 20, 4180, null, null],
  ['Superfosfato simples (t)', 'Superfosfato simples', 30, 1640, null, null],
  ['Sulfato de amônio (t)', 'Sulfato de amônio', 15, 1980, null, null],
  ['Calcário dolomítico (t)', 'Calcário dolomítico', 400, 148, null, null],
  ['Gesso agrícola (t)', 'Gesso agrícola', 150, 196, null, null],
  ['Boro granulado 10% (sc 25 kg)', 'Boro granulado', 40, 212, null, null],
  ['Sulfato de zinco (sc 25 kg)', 'Sulfato de zinco', 30, 268, null, null],
  ['Enxofre elementar 90% (sc 25 kg)', 'Enxofre elementar', 60, 134, null, null],
  ['Micronutrientes para sementes (L)', 'Micronutrientes para sementes', 80, 96, null, null],
  ['Fertilizante foliar de manganês (L)', 'Foliar de manganês', 200, 38.5, null, null],
  ['Herbicida glifosato WG (kg)', 'Herbicida glifosato WG', 600, null, 42, null],
  ['Herbicida pré-emergente (L)', 'Herbicida pré-emergente', 300, null, 49.5, null],
  ['Herbicida 2,4-D (L)', 'Herbicida 2,4-D', 400, null, 21.8, null],
  ['Fungicida azoxistrobina + ciproconazol (L)', 'Fungicida azoxistrobina + ciproconazol', 250, null, 168, null],
  ['Fungicida protioconazol + trifloxistrobina (L)', 'Fungicida protioconazol + trifloxistrobina', 180, null, 312, null],
  ['Inseticida clorantraniliprole (L)', 'Inseticida clorantraniliprole', 60, null, 890, null],
  ['Inseticida para percevejo (L)', 'Inseticida percevejo', 200, null, 118, 112],
  ['Inseticida para lagarta (L)', 'Inseticida lagarta', 150, null, 76, 79],
  ['Adjuvante Fixa+ (galão 5 L)', 'Adjuvante Fixa+ 5 L', 60, null, 155, 147.5],
  ['Óleo mineral agrícola (L)', 'Óleo mineral agrícola', 500, null, 14.6, 15.2],
  ['Espalhante adesivo (L)', 'Espalhante adesivo', 120, null, 27.5, 26],
  ['Inoculante Bradyrhizobium (dose)', 'Inoculante Bradyrhizobium', 900, null, null, 6.8],
  ['Tratamento industrial de sementes (L)', 'Tratamento de sementes', 120, null, null, 142],
  ['Grafite para caixa de sementes (kg)', 'Grafite para sementes', 80, null, null, null, 18.5],
  ['Regulador de crescimento (L)', 'Regulador de crescimento', 60, null, null, null, 164],
];
const roundPrices = (column: 3 | 4 | 5) => ROUND_0025.map((row) => row[column]);
const roundTotal = (column: 3 | 4 | 5) =>
  Math.round(ROUND_0025.reduce((sum, row) => sum + row[2] * (row[column] ?? 0), 0) * 100) / 100;

const PURCHASES: DemoPurchase[] = [
  {
    n: 12,
    code: '0012',
    stage: 'ordem',
    born: 'solicitacao',
    stages: [
      { stage: 'solicitacao', at: '2026-11-03T08:12:00', user: ANA },
      { stage: 'cotacao', at: '2026-11-03T10:30:00', user: CARLOS },
      { stage: 'ordem', at: '2026-11-08T16:35:00', user: MARINA },
    ],
    operation_uuid: DEMO_OPERATION.fertilizantes,
    type: 'P',
    requestStatus: 1,
    priority: 0,
    date: '2026-11-03',
    description: 'Adubação de plantio — soja safra 26/27',
    justification: 'Plantio começa em 05/12; o estoque cobre só 30% da área.',
    observation: 'Entrega em duas cargas, na sede da Santa Rita.',
    user: ANA,
    responsible: ME,
    farm: SANTA_RITA,
    duration: '22d 4h',
    items: [
      { description: 'Fertilizante NPK 20-05-20 (t)', quantity: 40, amount: 138000, product: 'NPK 20-05-20' },
      { description: 'Ureia agrícola 45% N (t)', quantity: 12, amount: 46680, product: 'Ureia 45%' },
    ],
    movements: [
      { status: 1, user: ANA, at: '2026-11-03T08:12:00', elapsed: '2h' },
      { status: 2, user: CARLOS, at: '2026-11-03T10:30:00', elapsed: '5d', justify: STAGE_NOTE.cotacao },
      {
        status: 3, user: CARLOS, at: '2026-11-08T09:00:00', elapsed: '7h',
        justify: 'Finalizada acima da aprovação automática: alçada Compra de insumos, 2 aprovações.',
      },
      {
        status: 6, user: MARINA, at: '2026-11-08T16:35:00', elapsed: '2d',
        justify: 'Aprovada: seguiu para a etapa Ordem de compra — 0012 (AgroNutri) e 0012-2 (Campo Forte).',
      },
      { status: 7, user: CARLOS, at: '2026-11-10T09:00:00', elapsed: '—', justify: 'Compra efetuada com a AgroNutri.' },
    ],
    // Preço por item: a AgroNutri ganha o NPK e a Campo Forte a ureia (duas Ordens, 0012 e 0012-2).
    quotations: [
      {
        provider: 'agronutri', status: 3, total: 189900, discount: 5220, date: '2026-11-05T11:00:00',
        prices: [3480, 4225], freight: 0, deliveryDays: 10, payment: '30/60/90 dias',
      },
      {
        provider: 'campoforte', status: 3, total: 192400, discount: 2400, date: '2026-11-06T09:20:00',
        prices: [3640, 3900], freight: 0, deliveryDays: 12, payment: '30 dias',
      },
      {
        provider: 'cerrado', status: 3, total: 197850, discount: 0, date: '2026-11-06T15:45:00',
        prices: [3720, 4087.5], freight: 0, deliveryDays: 8, payment: '30/60 dias',
      },
    ],
    authorizer: JOAO,
    authorizationDate: '2026-11-08',
    finalJustification: 'Aprovado: menor preço por item e entrega antes do plantio.',
    classification: 'O',
    dueDate: '2026-12-15',
    profile: 'padrao',
    buyer: CARLOS,
    ratio: [{ category: 'Insumos agrícolas', center: 'Soja — Santa Rita', percent: 100 }],
    delivery: {
      freight_type: 'CIF',
      place: 'Fazenda Santa Rita — armazém de insumos',
      carrier: 'Transportes Rio Grande',
      needs_unloading: true,
      note: 'Duas cargas; descarga com 2 chapas e pá carregadeira.',
    },
    quote: {
      stored: 'finalizada',
      date: '2026-11-03',
      deadline: '2026-11-06',
      buyer: CARLOS,
      finishedAt: '2026-11-08T16:35:00',
      approvalLog: [
        { user_uuid: JOAO.uuid, decision: 'approved', at: '2026-11-08T15:10:00', note: 'Menor preço por item e entrega antes do plantio.' },
        { user_uuid: MARINA.uuid, decision: 'approved', at: '2026-11-08T16:35:00', note: 'Dentro do orçamento de insumos da safra 26/27.' },
      ],
    },
    // Primeira carga recebida (20 de 40 t): "Parcialmente recebida".
    order: {
      provider: 'agronutri',
      date: '2026-11-08',
      status: 7,
      forecast: '2026-11-28',
      items: [
        { description: 'Fertilizante NPK 20-05-20 (t)', product: 'NPK 20-05-20', quantity: 40, unitPrice: 3480, requestItemUuid: itemUuidOf(12, 0) },
      ],
      received: { 0: 20 },
      invoices: [
        {
          uuid: 'demo-nf-12-1', issuer: 'AgroNutri Insumos Ltda', number: '77310', series: '1', issued_at: '2026-11-24', entered_at: '2026-11-25', value: 69600,
          items: [{ index: 0, quantity: 20, unitPrice: 3480 }],
          // Onda F7a (03/12/2026): o documento recebido que virou esta nota (DFe Recebidas, "Lançado").
          document_uuid: 'demo-rd-007',
        },
      ],
      payment: {
        condition: '30/60/90 dias da entrega',
        installments: installments([46400, 46400, 46400], '2026-12-15', 30),
        expenses: NO_EXPENSES,
      },
    },
  },
  // Filho da 0012 por fornecedor (nasceu na etapa Ordem ao finalizar a Cotação).
  {
    n: 1202,
    code: '0012-2',
    stage: 'ordem',
    born: 'ordem',
    parent: 12,
    stages: [{ stage: 'ordem', at: '2026-11-08T16:35:00', user: MARINA }],
    operation_uuid: DEMO_OPERATION.fertilizantes,
    type: 'P',
    priority: 0,
    date: '2026-11-08',
    description: 'Adubação de plantio — soja safra 26/27',
    justification: 'Plantio começa em 05/12; o estoque cobre só 30% da área.',
    user: ANA,
    responsible: ME,
    farm: SANTA_RITA,
    duration: '',
    items: [{ description: 'Ureia agrícola 45% N (t)', quantity: 12, amount: 46800, product: 'Ureia 45%' }],
    movements: [
      {
        status: 6, user: MARINA, at: '2026-11-08T16:35:00', elapsed: '—',
        justify: 'Dividida da 0012 ao finalizar a cotação: ordem da Campo Forte Fertilizantes.',
      },
    ],
    profile: 'padrao',
    buyer: CARLOS,
    order: {
      provider: 'campoforte',
      date: '2026-11-08',
      status: 6,
      forecast: '2026-12-04',
      items: [
        { description: 'Ureia agrícola 45% N (t)', product: 'Ureia 45%', quantity: 12, unitPrice: 3900, requestItemUuid: itemUuidOf(12, 1) },
      ],
      delivery: { freight_type: 'CIF', place: 'Fazenda Santa Rita — armazém de insumos', needs_unloading: true },
      payment: { condition: '30 dias da entrega', installments: installments([46800], '2026-12-30', 0), expenses: NO_EXPENSES },
    },
  },
  // Virou Cotação (Em análise, 2 respostas; R$ 108.800 exige 3 — fica bloqueada no "Finalizar").
  {
    n: 13,
    code: '0013',
    stage: 'cotacao',
    born: 'solicitacao',
    stages: [
      { stage: 'solicitacao', at: '2026-11-18T07:50:00', user: ME },
      { stage: 'cotacao', at: '2026-11-18T09:00:00', user: CARLOS },
    ],
    operation_uuid: DEMO_OPERATION.sementes,
    type: 'P',
    requestStatus: 1,
    priority: 0,
    date: '2026-11-18',
    description: 'Semente de soja — talhões 4 a 9',
    justification: 'Troca de cultivar indicada pelo agrônomo para áreas de reboleira.',
    user: ME,
    responsible: JOAO,
    farm: SANTA_RITA,
    duration: '7d 2h',
    items: [{ description: 'Semente soja TMG 7063 IPRO (sc 40 kg)', quantity: 320, amount: 108800, product: 'Soja TMG 7063' }],
    delivery: { freight_type: 'CIF', place: 'Fazenda Santa Rita — galpão de sementes', needs_unloading: true, note: 'Descarga com empilhadeira (big bags).' },
    movements: [
      { status: 1, user: ME, at: '2026-11-18T07:50:00', elapsed: '1h' },
      { status: 2, user: CARLOS, at: '2026-11-18T09:00:00', elapsed: '—', justify: STAGE_NOTE.cotacao },
    ],
    quotations: [
      { provider: 'sementesbrasil', status: 3, total: 108800, discount: 3264, date: '2026-11-20T10:00:00', prices: [340], freight: 0, deliveryDays: 6, payment: '30 dias' },
      { provider: 'cerrado', status: 3, total: 112000, discount: 0, date: '2026-11-21T16:00:00', prices: [350], freight: 0, deliveryDays: 4, payment: '30/60 dias' },
    ],
    profile: 'padrao',
    buyer: CARLOS,
    quote: { stored: 'aberta', date: '2026-11-18', deadline: '2026-11-22', buyer: CARLOS },
  },
  // Virou Cotação (Em análise, 1 de 3): roteiros de "Adicionar fornecedor" e "Cancelar cotação".
  {
    n: 14,
    code: '0014',
    stage: 'cotacao',
    born: 'solicitacao',
    stages: [
      { stage: 'solicitacao', at: '2026-11-21T13:00:00', user: ANA },
      { stage: 'cotacao', at: '2026-11-21T16:00:00', user: CARLOS },
    ],
    operation_uuid: DEMO_OPERATION.combustiveis,
    type: 'P',
    requestStatus: 1,
    priority: 1,
    date: '2026-11-21',
    description: 'Diesel S10 — abastecimento do plantio',
    justification: 'Consumo previsto de 18 mil litros entre dezembro e janeiro.',
    user: ANA,
    responsible: CARLOS,
    farm: BOA_VISTA,
    duration: '4d 6h',
    items: [{ description: 'Óleo diesel S10 (L)', quantity: 18000, amount: 112860, product: 'Diesel S10' }],
    delivery: { freight_type: 'CIF', place: 'Fazenda Boa Vista — tanque de combustível', carrier: 'Posto Estrada Real', needs_unloading: false },
    movements: [
      { status: 1, user: ANA, at: '2026-11-21T13:00:00', elapsed: '3h' },
      { status: 2, user: CARLOS, at: '2026-11-21T16:00:00', elapsed: '—', justify: STAGE_NOTE.cotacao },
    ],
    quotations: [
      { provider: 'postoestrada', status: 3, total: 112860, discount: 900, date: '2026-11-24T08:00:00', prices: [6.27], freight: 0, deliveryDays: 2, payment: '28 dias' },
      { provider: 'cerrado', status: 2, total: 0 },
      { provider: 'agronutri', status: 1, total: 0 },
    ],
    profile: 'padrao',
    buyer: CARLOS,
    quote: { stored: 'aberta', date: '2026-11-21', deadline: '2026-11-28', buyer: CARLOS },
  },
  // Perfil Simples: "Aceitar e cotar" gera a Cotação automática e o objeto já vira Ordem.
  {
    n: 15,
    code: '0015',
    stage: 'solicitacao',
    born: 'solicitacao',
    stages: [{ stage: 'solicitacao', at: '2026-11-25T07:30:00', user: ME }],
    operation_uuid: DEMO_OPERATION.pecas,
    type: 'P',
    requestStatus: 1,
    priority: 0,
    date: '2026-11-25',
    description: 'Rolamento e retentor do cubo — trator JD 6125J',
    justification: 'Trator parado na Boa Vista desde ontem; plantio em 10 dias.',
    user: ME,
    responsible: ME,
    farm: BOA_VISTA,
    duration: '5h',
    items: [
      { description: 'Rolamento do cubo dianteiro', quantity: 2, amount: 1840, product: 'Rolamento 32212' },
      { description: 'Retentor do cubo', quantity: 2, amount: 310, product: 'Retentor JD' },
    ],
    delivery: { freight_type: 'FOB', place: 'Retirada na TratorMaq (Uberlândia)', needs_unloading: false, note: 'O motorista da fazenda retira no balcão.' },
    movements: [{ status: 1, user: ME, at: '2026-11-25T07:30:00', elapsed: '5h' }],
    profile: 'simples',
  },
  // Já é Ordem: passou pela Cotação (Completo; a ciência foi pulada — Marina não tem encarregado).
  {
    n: 16,
    code: '0016',
    stage: 'ordem',
    born: 'solicitacao',
    stages: [
      { stage: 'solicitacao', at: '2026-11-10T08:00:00', user: MARINA },
      { stage: 'cotacao', at: '2026-11-11T08:00:00', user: CARLOS },
      { stage: 'ordem', at: '2026-11-20T11:00:00', user: ANA },
    ],
    operation_uuid: DEMO_OPERATION.aplicacaoTerceiros,
    type: 'S',
    requestStatus: 1,
    priority: 1,
    date: '2026-11-10',
    description: 'Aplicação aérea de dessecante — 420 ha',
    justification: 'Dessecação pré-plantio; janela de chuva fecha em 20 dias.',
    user: MARINA,
    responsible: CARLOS,
    farm: SANTA_RITA,
    duration: '15d',
    items: [{ description: 'Aplicação aérea (ha)', quantity: 420, amount: 54600 }],
    movements: [
      { status: 1, user: MARINA, at: '2026-11-10T08:00:00', elapsed: '1d' },
      { status: 2, user: CARLOS, at: '2026-11-11T08:00:00', elapsed: '6d', justify: STAGE_NOTE.cotacao },
      {
        status: 3, user: CARLOS, at: '2026-11-17T09:00:00', elapsed: '3d',
        justify: 'Finalizada acima da aprovação automática: alçada Serviço tomado. Ciência pulada: Marina Duarte (solicitante) não tem encarregado.',
      },
      {
        status: 6, user: ANA, at: '2026-11-20T11:00:00', elapsed: '—',
        justify: 'Aprovada: seguiu para a etapa Ordem de compra (Cerrado Agro Comércio).',
      },
    ],
    quotations: [
      { provider: 'cerrado', status: 3, total: 54600, discount: 1600, date: '2026-11-14T10:00:00', prices: [130] },
      { provider: 'agronutri', status: 3, total: 58800, discount: 0, date: '2026-11-15T10:00:00', prices: [140] },
    ],
    authorizer: JOAO,
    authorizationDate: '2026-11-18',
    finalJustification: 'Melhor preço por hectare e disponibilidade de aeronave.',
    profile: 'completo',
    buyer: CARLOS,
    quote: {
      stored: 'finalizada',
      date: '2026-11-11',
      deadline: '2026-11-15',
      buyer: CARLOS,
      finishedAt: '2026-11-20T11:00:00',
      scienceSkipped: true,
      approvalLog: [
        { user_uuid: ANA.uuid, decision: 'approved', at: '2026-11-20T11:00:00', note: 'Melhor preço por hectare; janela de aplicação curta.' },
      ],
    },
    order: {
      provider: 'cerrado',
      date: '2026-11-20',
      status: 6,
      forecast: '2026-11-22',
      items: [{ description: 'Aplicação aérea (ha)', quantity: 420, unitPrice: 130, requestItemUuid: itemUuidOf(16, 0) }],
      payment: { condition: '28 dias após a aplicação', installments: installments([54600], '2026-12-20', 0), expenses: NO_EXPENSES },
    },
  },
  // Já é Ordem e está encerrada (Simples: Cotação automática com um fornecedor).
  {
    n: 17,
    code: '0017',
    stage: 'ordem',
    born: 'solicitacao',
    stages: [
      { stage: 'solicitacao', at: '2026-10-02T08:00:00', user: ANA },
      { stage: 'cotacao', at: '2026-10-03T08:00:00', user: CARLOS },
      { stage: 'ordem', at: '2026-10-03T08:00:00', user: CARLOS },
    ],
    operation_uuid: DEMO_OPERATION.freteInsumos,
    type: 'S',
    requestStatus: 1,
    priority: 2,
    date: '2026-10-02',
    description: 'Frete de milho — armazém Uberlândia',
    justification: 'Venda fechada para entrega em outubro.',
    user: ANA,
    responsible: ANA,
    farm: BOA_VISTA,
    duration: '18d',
    items: [{ description: 'Frete rodoviário (t)', quantity: 600, amount: 42000 }],
    delivery: { freight_type: 'FOB', place: 'Armazém Cerrado Grãos — Uberlândia', carrier: 'Transportes Rio Grande', needs_unloading: false },
    movements: [
      { status: 1, user: ANA, at: '2026-10-02T08:00:00', elapsed: '1d' },
      {
        status: 6, user: CARLOS, at: '2026-10-03T08:00:00', elapsed: '2d',
        justify: 'Perfil Simples: cotação automática com a Transportes Rio Grande; seguiu para a etapa Ordem de compra.',
      },
      { status: 7, user: CARLOS, at: '2026-10-05T08:00:00', elapsed: '12d' },
      { status: 8, user: ANA, at: '2026-10-17T08:00:00', elapsed: '3d' },
      { status: 9, user: ANA, at: '2026-10-20T08:00:00', elapsed: '—', justify: 'Frete conferido com os tíquetes de balança.' },
    ],
    quotations: [{ provider: 'riogrande', status: 3, total: 42000, discount: 0, date: '2026-10-03T08:00:00', prices: [70] }],
    nfe: '000.482.117',
    profile: 'simples',
    buyer: CARLOS,
    quote: { stored: 'finalizada', date: '2026-10-03', buyer: CARLOS, finishedAt: '2026-10-03T08:00:00' },
    order: {
      provider: 'riogrande',
      date: '2026-10-03',
      status: 9,
      forecast: '2026-10-15',
      items: [{ description: 'Frete rodoviário (t)', quantity: 600, unitPrice: 70, requestItemUuid: itemUuidOf(17, 0) }],
      received: { 0: 600 },
      invoices: [
        {
          uuid: 'demo-nf-17-1', issuer: 'Transportes Rio Grande', number: '482117', series: '1', issued_at: '2026-10-16', entered_at: '2026-10-17', value: 42000,
          items: [{ index: 0, quantity: 600, unitPrice: 70 }],
        },
      ],
      payment: { condition: 'À vista na entrega', installments: installments([42000], '2026-10-17', 0, 1), expenses: NO_EXPENSES },
    },
  },
  // Dado antigo (aprovação antes da cotação): recusada na etapa Solicitação.
  {
    n: 18,
    code: '0018',
    stage: 'solicitacao',
    born: 'solicitacao',
    stages: [{ stage: 'solicitacao', at: '2026-11-14T07:00:00', user: ME }],
    operation_uuid: DEMO_OPERATION.defensivos,
    type: 'P',
    requestStatus: 5,
    priority: 0,
    date: '2026-11-14',
    description: 'Inseticida para lagarta — emergência talhão 12',
    justification: 'Infestação acima do nível de controle no milho safrinha.',
    user: ME,
    responsible: ME,
    farm: SANTA_RITA,
    duration: '3d',
    items: [{ description: 'Inseticida (L)', quantity: 120, amount: 21600, product: 'Inseticida lagarta' }],
    movements: [
      { status: 1, user: ME, at: '2026-11-14T07:00:00', elapsed: '2h' },
      { status: 3, user: CARLOS, at: '2026-11-14T09:00:00', elapsed: '3d' },
      { status: 5, user: JOAO, at: '2026-11-17T10:00:00', elapsed: '—', justify: 'Recusado: o agrônomo indicou controle biológico já em estoque.' },
    ],
    authorizer: JOAO,
    finalJustification: 'Recusado: o agrônomo indicou controle biológico já em estoque.',
    profile: 'padrao',
    buyer: CARLOS,
    approvals: [
      { level: 1, label: LEVEL_1, user: JOAO, status: 'rejected', at: '2026-11-17T10:00:00', note: 'O agrônomo indicou controle biológico já em estoque.' },
    ],
  },
  // Cancelada na etapa Solicitação (Reembolso/Adiantamento/Despesa fixa saíram de vez: virou Serviço).
  {
    n: 19,
    code: '0019',
    stage: 'solicitacao',
    born: 'solicitacao',
    stages: [{ stage: 'solicitacao', at: '2026-11-01T08:00:00', user: MARINA }],
    operation_uuid: DEMO_OPERATION.manutencaoTerceiros,
    type: 'S',
    requestStatus: 10,
    priority: 2,
    date: '2026-11-01',
    description: 'Manutenção elétrica — painéis dos pivôs 1 a 3',
    justification: 'Disjuntores desarmando nos picos de irrigação.',
    user: MARINA,
    responsible: MARINA,
    farm: SANTA_RITA,
    duration: '2d',
    items: [{ description: 'Revisão dos painéis elétricos (pivô)', quantity: 3, amount: 18400 }],
    movements: [
      { status: 1, user: MARINA, at: '2026-11-01T08:00:00', elapsed: '2d' },
      { status: 10, user: MARINA, at: '2026-11-03T08:00:00', elapsed: '—', justify: 'Cancelada: a concessionária fez o reparo na garantia.' },
    ],
    profile: 'simples',
    cancelledAt: 'pedido',
  },
  // Já é Ordem e foi recebida (Simples: Cotação automática com um fornecedor).
  {
    n: 20,
    code: '0020',
    stage: 'ordem',
    born: 'solicitacao',
    stages: [
      { stage: 'solicitacao', at: '2026-11-12T08:00:00', user: ME },
      { stage: 'cotacao', at: '2026-11-13T08:00:00', user: CARLOS },
      { stage: 'ordem', at: '2026-11-13T08:00:00', user: CARLOS },
    ],
    operation_uuid: DEMO_OPERATION.maoDeObraTerceiros,
    type: 'S',
    requestStatus: 1,
    priority: 1,
    date: '2026-11-12',
    description: 'Colheita manual de café — equipe temporária',
    justification: 'Mão de obra contratada para a semana de pico da colheita.',
    user: ME,
    responsible: ANA,
    farm: BOA_VISTA,
    duration: '9d',
    items: [{ description: 'Diárias de colheita (equipe temporária)', quantity: 40, amount: 9600 }],
    movements: [
      { status: 1, user: ME, at: '2026-11-12T08:00:00', elapsed: '1d' },
      {
        status: 6, user: CARLOS, at: '2026-11-13T08:00:00', elapsed: '—',
        justify: 'Perfil Simples: cotação automática com a Cerrado Agro Comércio; seguiu para a etapa Ordem de compra.',
      },
      { status: 7, user: CARLOS, at: '2026-11-13T08:00:00', elapsed: '5d' },
      { status: 8, user: ANA, at: '2026-11-18T08:00:00', elapsed: '3d' },
    ],
    quotations: [{ provider: 'cerrado', status: 3, total: 9600, discount: 0, date: '2026-11-13T08:00:00', prices: [240] }],
    profile: 'simples',
    buyer: CARLOS,
    quote: { stored: 'finalizada', date: '2026-11-13', buyer: CARLOS, finishedAt: '2026-11-13T08:00:00' },
    order: {
      provider: 'cerrado',
      date: '2026-11-13',
      status: 8,
      forecast: '2026-11-15',
      items: [{ description: 'Diárias de colheita (equipe temporária)', quantity: 40, unitPrice: 240, requestItemUuid: itemUuidOf(20, 0) }],
      received: { 0: 40 },
      // Onda F7b da fila fiscal (03/12/2026): serviço sem nota, concluído pela conferência física (PR-9), com a
      // condição de pagamento combinada — é a ordem do "Gerar financeiro" (ESP-25, regra 5).
      conferences: [
        {
          uuid: 'demo-conf-20-1',
          at: '2026-11-18',
          by: ANA,
          note: 'Equipe trabalhou as 40 diárias previstas; apontamento conferido.',
          items: [{ index: 0, quantity: 40, concluded: true }],
        },
      ],
      payment: { condition: '15 dias após a conclusão', installments: installments([9600], '2026-12-03', 0), expenses: NO_EXPENSES },
    },
  },
  // Dado antigo (Completo de 27/11, ciência logo depois do pedido): parada na etapa Solicitação.
  {
    n: 21,
    code: '0021',
    stage: 'solicitacao',
    born: 'solicitacao',
    stages: [{ stage: 'solicitacao', at: '2026-11-19T08:00:00', user: ME }],
    operation_uuid: DEMO_OPERATION.manutencaoTerceiros,
    type: 'S',
    requestStatus: 4,
    priority: 1,
    date: '2026-11-19',
    description: 'Revisão do pivô central 2 — motorredutores',
    justification: 'Pivô para irrigação do feijão de inverno.',
    user: ME,
    responsible: JOAO,
    farm: SANTA_RITA,
    duration: '6d',
    items: [
      { description: 'Motorredutor 1,5 cv', quantity: 3, amount: 16500, product: 'Motorredutor pivô' },
      { description: 'Mão de obra de revisão', quantity: 1, amount: 4800 },
    ],
    delivery: { freight_type: 'CIF', place: 'Fazenda Santa Rita — pivô 2', carrier: 'TratorMaq Peças Agrícolas', needs_unloading: true, note: 'Instalação feita pelo técnico do fornecedor.' },
    movements: [
      { status: 1, user: ME, at: '2026-11-19T08:00:00', elapsed: '2h' },
      { status: 4, user: ME, at: '2026-11-19T10:00:00', elapsed: '6d' },
    ],
    authorizer: JOAO,
    profile: 'completo',
    buyer: CARLOS,
    // 02/12: quem dá a ciência é o encarregado do solicitante (João é encarregado do Rodrigo).
    approvals: [{ level: 1, label: LEVEL_SUPERVISOR, user: JOAO, status: 'pending' }],
  },
  // Roteiro principal (Completo): ainda na Solicitação, com as respostas que o comprador já pediu
  // pela aba Cotações. "Aceitar e cotar" leva para a Cotação 0022; finalizando com 3 fornecedores, vira a
  // Ordem 0022 (Sementes Brasil, a de maior valor) + 0022-2 (Campo Forte) e 0022-3 (AgroNutri).
  // ~~"Separada da 0013" (`parent: 13`)~~ — 02/12: o `parent` passou a ligar os filhos por fornecedor.
  {
    n: 22,
    code: '0022',
    stage: 'solicitacao',
    born: 'solicitacao',
    stages: [{ stage: 'solicitacao', at: '2026-11-23T10:00:00', user: ME }],
    operation_uuid: DEMO_OPERATION.sementes,
    type: 'P',
    requestStatus: 1,
    priority: 1,
    date: '2026-11-23',
    description: 'Plantio do milho — talhão 12',
    justification: 'Insumos do milho, cotados com outros fornecedores que os da soja.',
    user: ME,
    responsible: CARLOS,
    farm: SANTA_RITA,
    duration: '2d',
    items: [
      { description: 'Semente milho híbrido (sc 60 mil sementes)', quantity: 45, amount: 40500, product: 'Milho híbrido' },
      { description: 'Inoculante para milho (dose)', quantity: 45, amount: 810, product: 'Inoculante Azospirillum' },
      { description: 'Tratamento de sementes (L)', quantity: 20, amount: 2900, product: 'Tratamento de sementes' },
      { description: 'Adubo NPK 08-28-16 (t)', quantity: 12, amount: 38400, product: 'NPK 08-28-16' },
      { description: 'Herbicida pré-emergente (L)', quantity: 60, amount: 3120, product: 'Herbicida pré-emergente' },
    ],
    movements: [{ status: 1, user: ME, at: '2026-11-23T10:00:00', elapsed: '2d' }],
    quotations: [
      {
        provider: 'sementesbrasil', status: 3, total: 43387.5, discount: 300, date: '2026-11-24T09:30:00',
        prices: [880, 17.5, 150, null, null],
        freight: 0, deliveryDays: 5, payment: '30 dias',
      },
      {
        provider: 'cerrado', status: 3, total: 85360, discount: 500, date: '2026-11-24T14:00:00',
        prices: [910, 18, 140, 3150, 50], freight: 450, deliveryDays: 7, payment: '30/60 dias',
        // 08/12/2026: Cerrado e AgroNutri aceitam fornecimento parcial (item em conflito pode sair delas).
        acceptsPartial: true, validUntil: '2026-12-10',
      },
      {
        provider: 'agronutri', status: 3, total: 85135.5, discount: 0, date: '2026-11-24T16:10:00',
        prices: [925, 16.9, 138, 3090, 48.5], freight: 0, deliveryDays: 4, payment: '28 dias',
        acceptsPartial: true, validUntil: '2026-12-12',
      },
      {
        provider: 'campoforte', status: 3, total: 39300, discount: 0, date: '2026-11-25T08:40:00',
        prices: [null, null, null, 3020, 51],
        freight: 380, deliveryDays: 6, payment: '45 dias',
      },
      // 27/11: cotação ainda pendente — o link público de exemplo é /orcamento/demo-22-4.
      { provider: 'agrovale', status: 2, total: 0 },
    ],
    // 02/12 (fusão com Autorizadores): perfil Completo, para o roteiro da ciência do encarregado do
    // solicitante (João) antes da aprovação da alçada.
    profile: 'completo',
    buyer: CARLOS,
  },
  // Nasceu direto na Cotação (sem Solicitação): lubrificantes da oficina. ~~COT-0004 + registro de
  // apoio oculto 904~~ — 02/12: o objeto é um só, com código da sequência comum.
  {
    n: 23,
    code: '0023',
    stage: 'cotacao',
    born: 'cotacao',
    stages: [{ stage: 'cotacao', at: '2026-11-26T09:00:00', user: CARLOS }],
    operation_uuid: DEMO_OPERATION.combustiveis,
    type: 'P',
    priority: 1,
    date: '2026-11-26',
    description: 'Lubrificantes e graxa — oficina da Boa Vista',
    justification: 'Cotação direta do comprador, sem solicitação: reposição do estoque da oficina.',
    user: CARLOS,
    responsible: CARLOS,
    farm: BOA_VISTA,
    duration: '',
    items: [
      { description: 'Óleo de motor 15W-40 (balde 20 L)', quantity: 12, amount: 5868, product: 'Óleo 15W-40' },
      { description: 'Óleo hidráulico ISO 68 (balde 20 L)', quantity: 8, amount: 3280, product: 'Óleo hidráulico 68' },
      { description: 'Graxa de lítio (balde 20 kg)', quantity: 4, amount: 2080, product: 'Graxa de lítio' },
    ],
    movements: [{ status: 2, user: CARLOS, at: '2026-11-26T09:00:00', elapsed: '', justify: 'Cotação direta, sem solicitação.' }],
    quotations: [
      {
        provider: 'postoestrada', status: 3, total: 9108, discount: 0, date: '2026-11-27T10:15:00',
        prices: [489, 405, null], freight: 0, deliveryDays: 3, payment: '28 dias',
      },
      {
        provider: 'tratormaq', status: 3, total: 11304, discount: 150, date: '2026-11-27T15:40:00',
        prices: [505, 398, 515], freight: 120, deliveryDays: 5, payment: '30 dias (Boleto)',
        // 29/12/2026 (front oficial): duas condições — o comprador escolhe uma ao finalizar.
        payments: ['30 dias (Boleto)', 'À vista (Pix)'],
        // 08/12/2026: a TratorMaq aceita fornecimento parcial (os óleos podem ficar com o Posto).
        acceptsPartial: true, validUntil: '2026-12-11',
      },
      { provider: 'cerrado', status: 2, total: 0 },
    ],
    profile: 'padrao',
    buyer: CARLOS,
    quote: { stored: 'aberta', date: '2026-11-26', deadline: '2026-12-03', buyer: CARLOS },
  },
  // 08/12/2026 (aprovação por proposta): 30 itens, 3 propostas — conflito entre Cerrado (aceita parcial) e
  // AgroVale (não aceita) nos itens 22 a 26, e os itens 29 e 30 sem cobertura (nova rodada). Ver `ROUND_0025`.
  {
    n: 25,
    code: '0025',
    stage: 'cotacao',
    born: 'solicitacao',
    stages: [
      { stage: 'solicitacao', at: '2026-12-01T08:10:00', user: ME },
      { stage: 'cotacao', at: '2026-12-01T10:30:00', user: CARLOS },
    ],
    operation_uuid: DEMO_OPERATION.fertilizantes,
    type: 'P',
    requestStatus: 1,
    priority: 1,
    date: '2026-12-01',
    description: 'Insumos da safra de soja 26/27 — Santa Rita',
    justification: 'Adubação, corretivos e defensivos do plantio da soja, conforme a recomendação do agrônomo.',
    user: ME,
    responsible: CARLOS,
    farm: SANTA_RITA,
    duration: '5d',
    items: ROUND_0025.map(([description, product, quantity, a, b, c, reference]) => ({
      description,
      product,
      quantity,
      amount: Math.round(quantity * (reference ?? a ?? b ?? c ?? 0) * 100) / 100,
    })),
    delivery: { freight_type: 'CIF', place: 'Fazenda Santa Rita — armazém de insumos', needs_unloading: true },
    movements: [
      { status: 1, user: ME, at: '2026-12-01T08:10:00', elapsed: '2h' },
      { status: 2, user: CARLOS, at: '2026-12-01T10:30:00', elapsed: '—', justify: STAGE_NOTE.cotacao },
    ],
    quotations: [
      {
        provider: 'agronutri', status: 3, total: roundTotal(3), discount: 8200, date: '2026-12-03T09:20:00',
        prices: roundPrices(3), freight: 6400, deliveryDays: 12, payment: '30/60/90 dias', validUntil: '2026-12-20',
        acceptsPartial: false,
      },
      {
        provider: 'cerrado', status: 3, total: roundTotal(4), discount: 0, date: '2026-12-03T15:45:00',
        prices: roundPrices(4), freight: 1850, deliveryDays: 8, payment: '30/60 dias', validUntil: '2026-12-18',
        acceptsPartial: true,
      },
      {
        provider: 'agrovale', status: 3, total: roundTotal(5), discount: 1500, date: '2026-12-04T11:05:00',
        prices: roundPrices(5), freight: 980, deliveryDays: 6, payment: '28 dias', validUntil: '2026-12-15',
        acceptsPartial: false,
      },
    ],
    profile: 'padrao',
    buyer: CARLOS,
    quote: { stored: 'aberta', date: '2026-12-01', deadline: '2026-12-05', buyer: CARLOS },
  },
  // 08/12/2026 (perfil Simples, "Aceitar e cotar" por fornecedor): itens de DOIS fornecedores padrão (TratorMaq
  // e Posto Estrada Real) e um item cujo produto não tem fornecedor padrão. A 0015 continua o caso de um só.
  {
    n: 26,
    code: '0026',
    stage: 'solicitacao',
    born: 'solicitacao',
    stages: [{ stage: 'solicitacao', at: '2026-12-04T07:15:00', user: ME }],
    operation_uuid: DEMO_OPERATION.pecas,
    type: 'P',
    requestStatus: 1,
    priority: 1,
    date: '2026-12-04',
    description: 'Revisão dos tratores antes do plantio — oficina da Boa Vista',
    justification: 'Peças, filtros, lubrificantes e diesel para a revisão de dois tratores e o início do plantio.',
    user: ME,
    responsible: ME,
    farm: BOA_VISTA,
    duration: '4d',
    items: [
      { description: 'Filtro de óleo do motor', quantity: 6, amount: 516, product: 'Filtro JD RE504836' },
      { description: 'Filtro de combustível', quantity: 6, amount: 444, product: 'Filtro JD RE533026' },
      { description: 'Rolamento do cubo dianteiro', quantity: 4, amount: 3680, product: 'Rolamento 32212' },
      { description: 'Retentor do cubo', quantity: 4, amount: 620, product: 'Retentor JD' },
      { description: 'Graxa de lítio (balde 20 kg)', quantity: 3, amount: 1560, product: 'Graxa de lítio' },
      { description: 'Óleo diesel S10 (L)', quantity: 3000, amount: 18810, product: 'Diesel S10' },
      { description: 'Óleo de motor 15W-40 (balde 20 L)', quantity: 6, amount: 2934, product: 'Óleo 15W-40' },
      { description: 'Óleo hidráulico ISO 68 (balde 20 L)', quantity: 4, amount: 1620, product: 'Óleo hidráulico 68' },
      { description: 'Lona de cobertura 8 × 10 m', quantity: 2, amount: 780, product: 'Lona de cobertura 8 × 10 m' },
    ],
    delivery: { freight_type: 'CIF', place: 'Fazenda Boa Vista — oficina', needs_unloading: false },
    movements: [{ status: 1, user: ME, at: '2026-12-04T07:15:00', elapsed: '4d' }],
    profile: 'simples',
  },
  // Ordens avulsas (nasceram na etapa Ordem). ~~OC-0029, OC-0030, OC-0031~~ → 0029, 0030, 0031.
  {
    n: 29,
    code: '0029',
    stage: 'ordem',
    born: 'ordem',
    stages: [{ stage: 'ordem', at: '2026-11-17T08:00:00', user: CARLOS }],
    operation_uuid: DEMO_OPERATION.pecas,
    type: 'P',
    priority: 1,
    date: '2026-11-17',
    description: 'Filtros de óleo e de combustível — tratores JD',
    justification: 'Ordem avulsa: fornecedor fixo da oficina.',
    user: CARLOS,
    responsible: CARLOS,
    farm: BOA_VISTA,
    duration: '',
    items: [
      { description: 'Filtro de óleo do motor', quantity: 4, amount: 720, product: 'Filtro JD RE504836' },
      { description: 'Filtro de combustível', quantity: 4, amount: 580, product: 'Filtro JD RE533026' },
    ],
    movements: [
      { status: 6, user: CARLOS, at: '2026-11-17T08:00:00', elapsed: '4d', justify: 'Ordem avulsa, sem solicitação nem cotação.' },
      { status: 8, user: CARLOS, at: '2026-11-21T08:00:00', elapsed: '—' },
    ],
    profile: 'padrao',
    buyer: CARLOS,
    order: {
      provider: 'tratormaq',
      date: '2026-11-17',
      status: 8,
      forecast: '2026-11-21',
      received: { 0: 4, 1: 4 },
      delivery: { freight_type: 'FOB', place: 'Retirada na TratorMaq (Uberlândia)', needs_unloading: false },
      invoices: [
        {
          uuid: 'demo-nf-0029-1', issuer: 'TratorMaq Peças Agrícolas', number: '48213', series: '1', issued_at: '2026-11-20', entered_at: '2026-11-21', value: 1300,
          items: [
            { index: 0, quantity: 4, unitPrice: 180 },
            { index: 1, quantity: 4, unitPrice: 145 },
          ],
        },
      ],
      items: [
        { description: 'Filtro de óleo do motor', product: 'Filtro JD RE504836', quantity: 4, unitPrice: 180 },
        { description: 'Filtro de combustível', product: 'Filtro JD RE533026', quantity: 4, unitPrice: 145 },
      ],
    },
  },
  // Onda 5 (02/12): COMPRA + BONIFICAÇÃO do mesmo produto (exemplo da reunião de 01/12). 10 galões em
  // compra e 2 em bonificação; recebendo 8 e 1, os saldos ficam 2 e 1 e a Ordem segue "Parcialmente
  // recebida". As parcelas consideram só a compra (10 × R$ 89,00 = R$ 890,00).
  {
    n: 30,
    code: '0030',
    stage: 'ordem',
    born: 'ordem',
    stages: [{ stage: 'ordem', at: '2026-12-01T08:00:00', user: CARLOS }],
    operation_uuid: DEMO_OPERATION.defensivos,
    type: 'P',
    priority: 1,
    date: '2026-12-01',
    description: 'Adjuvante agrícola — compra com bonificação',
    justification: 'Ordem avulsa: fornecedor fixo de defensivos.',
    user: CARLOS,
    responsible: CARLOS,
    farm: SANTA_RITA,
    duration: '',
    items: [
      { description: 'Adjuvante agrícola (galão 5 L)', quantity: 10, amount: 890, product: 'Adjuvante Fixa+ 5 L' },
      { description: 'Adjuvante agrícola (galão 5 L) — bonificação', quantity: 2, amount: 178, product: 'Adjuvante Fixa+ 5 L' },
    ],
    movements: [{ status: 6, user: CARLOS, at: '2026-12-01T08:00:00', elapsed: '', justify: 'Ordem avulsa, sem solicitação nem cotação.' }],
    profile: 'padrao',
    buyer: CARLOS,
    order: {
      provider: 'agronutri',
      date: '2026-12-01',
      status: 6,
      forecast: '2026-12-08',
      delivery: { freight_type: 'CIF', place: 'Fazenda Santa Rita — depósito de defensivos', needs_unloading: true },
      payment: { condition: '30/60 dias', installments: installments([445, 445], '2026-12-31', 30), expenses: NO_EXPENSES },
      items: [
        { description: 'Adjuvante agrícola (galão 5 L)', product: 'Adjuvante Fixa+ 5 L', quantity: 10, unitPrice: 89 },
        {
          description: 'Adjuvante agrícola (galão 5 L) — bonificação',
          product: 'Adjuvante Fixa+ 5 L',
          quantity: 2,
          unitPrice: 89,
          operation_uuid: DEMO_OPERATION.bonificacao,
        },
      ],
    },
  },
  // 29/12/2026 (front oficial): adubo (NF-e) com LINHA DE FRETE (CT-e) na mesma Ordem, já com IBS e CBS estimados e
  // sem responsável: roteiro do saldo por tipo de documento, do "Vincular CT-e" e do "Assumir compra".
  {
    n: 28,
    code: '0028',
    stage: 'ordem',
    born: 'ordem',
    stages: [{ stage: 'ordem', at: '2026-12-02T08:00:00', user: CARLOS }],
    operation_uuid: DEMO_OPERATION.fertilizantes,
    type: 'P',
    priority: 1,
    date: '2026-12-02',
    description: 'NPK 20-05-20 com frete até a fazenda',
    justification: 'Ordem avulsa: adubação da segunda safra.',
    user: CARLOS,
    responsible: CARLOS,
    farm: SANTA_RITA,
    duration: '',
    items: [
      { description: 'NPK 20-05-20', quantity: 12, amount: 33600, product: 'NPK 20-05-20' },
      { description: 'Frete de insumos (por tonelada)', quantity: 12, amount: 1500, product: 'Frete de insumos (por tonelada)' },
    ],
    movements: [{ status: 6, user: CARLOS, at: '2026-12-02T08:00:00', elapsed: '', justify: 'Ordem avulsa, sem solicitação nem cotação.' }],
    profile: 'padrao',
    buyer: CARLOS,
    order: {
      provider: 'campoforte',
      date: '2026-12-02',
      status: 6,
      forecast: '2027-01-15',
      harvest_uuid: 'demo-harvest-2627',
      responsible: null,
      delivery: { freight_type: 'FOB', place: 'Fazenda Santa Rita — barracão de adubo', carrier: 'Transportes Rio Grande', needs_unloading: true },
      payment: { condition: '30/60 dias', payment_method: 1, installments: installments([17550, 17550], '2027-01-04', 30), expenses: NO_EXPENSES },
      items: [
        { description: 'NPK 20-05-20', product: 'NPK 20-05-20', quantity: 12, unitPrice: 2800 },
        {
          description: 'Frete de insumos (por tonelada)',
          product: 'Frete de insumos (por tonelada)',
          quantity: 12,
          unitPrice: 125,
          operation_uuid: DEMO_OPERATION.freteInsumos,
        },
      ],
    },
  },
  // Leva 2 (02/12/2026): linha SEM armazém (diesel consumido direto: custo na compra, com rateio) e linha
  // de ARMAZÉM (óleo do estoque da oficina: custo na saída do estoque) na mesma Ordem.
  {
    n: 31,
    code: '0031',
    stage: 'ordem',
    born: 'ordem',
    stages: [{ stage: 'ordem', at: '2026-11-24T08:00:00', user: CARLOS }],
    operation_uuid: DEMO_OPERATION.combustiveis,
    type: 'P',
    priority: 1,
    date: '2026-11-24',
    description: 'Diesel S10 e óleo de motor — Santa Rita',
    justification: 'Ordem avulsa: compra recorrente do posto.',
    user: CARLOS,
    responsible: CARLOS,
    farm: SANTA_RITA,
    duration: '',
    items: [
      { description: 'Óleo diesel S10 (L)', quantity: 5000, amount: 31350, product: 'Diesel S10' },
      { description: 'Óleo de motor 15W-40 (balde 20 L)', quantity: 4, amount: 1956, product: 'Óleo 15W-40' },
    ],
    movements: [{ status: 6, user: CARLOS, at: '2026-11-24T08:00:00', elapsed: '', justify: 'Ordem avulsa, sem solicitação nem cotação.' }],
    profile: 'padrao',
    buyer: CARLOS,
    order: {
      provider: 'postoestrada',
      date: '2026-11-24',
      status: 6,
      forecast: '2026-11-29',
      delivery: { freight_type: 'CIF', place: 'Fazenda Santa Rita — tanque de combustível', carrier: 'Posto Estrada Real', needs_unloading: false },
      payment: { condition: '28 dias da entrega', installments: installments([33306], '2026-12-27', 30), expenses: NO_EXPENSES },
      items: [
        { description: 'Óleo diesel S10 (L)', product: 'Diesel S10', quantity: 5000, unitPrice: 6.27 },
        { description: 'Óleo de motor 15W-40 (balde 20 L)', product: 'Óleo 15W-40', quantity: 4, unitPrice: 489 },
      ],
    },
  },
  // Leva 2 (02/12/2026): Cotação DIRETA de serviço tomado na Boa Vista, já "Aguardando aprovação" da Ana
  // (alçada Serviço tomado; ela é ordenadora de despesas): roteiro do rateio ajustado na aprovação. Aprovada,
  // vira a Ordem 0024 (TratorMaq) com o rateio ajustado.
  {
    n: 24,
    code: '0024',
    stage: 'cotacao',
    born: 'cotacao',
    stages: [{ stage: 'cotacao', at: '2026-11-27T08:30:00', user: CARLOS }],
    operation_uuid: DEMO_OPERATION.manutencaoTerceiros,
    type: 'S',
    priority: 1,
    date: '2026-11-27',
    description: 'Revisão do trator JD 6125J e da plantadeira — Boa Vista',
    justification: 'Cotação direta do comprador: revisão antes do plantio.',
    user: CARLOS,
    responsible: CARLOS,
    farm: BOA_VISTA,
    duration: '',
    items: [
      { description: 'Revisão geral do motor — trator JD 6125J', quantity: 1, amount: 0 },
      { description: 'Regulagem e troca de discos — plantadeira 12 linhas', quantity: 1, amount: 0 },
    ],
    movements: [
      { status: 2, user: CARLOS, at: '2026-11-27T08:30:00', elapsed: '4d', justify: 'Cotação direta, sem solicitação.' },
      {
        status: 3, user: CARLOS, at: '2026-12-01T17:00:00', elapsed: '',
        justify: 'Finalizada acima da aprovação automática: aguardando a alçada (1 aprovação(ões)).',
      },
    ],
    quotations: [
      {
        provider: 'tratormaq', status: 3, total: 17400, discount: 0, date: '2026-11-28T10:00:00',
        prices: [12800, 4600], freight: 0, deliveryDays: 5, payment: '30 dias',
      },
      {
        provider: 'agrovale', status: 3, total: 18900, discount: 0, date: '2026-11-29T15:00:00',
        prices: [13600, 5300], freight: 0, deliveryDays: 7, payment: '30 dias',
      },
    ],
    profile: 'padrao',
    buyer: CARLOS,
    quote: {
      stored: 'aguardando_aprovacao',
      date: '2026-11-27',
      deadline: '2026-11-30',
      buyer: CARLOS,
      approval: {
        requested_at: '2026-12-01T17:00:00',
        value: 17400,
        operation_type: demoOperationTypeOf(DEMO_OPERATION.manutencaoTerceiros),
        band: { from: null, to: null },
        required: 1,
        // 29/12/2026: o usuário da demonstração também aprova, para "Para eu aprovar" abrir com um pedido.
        approver_uuids: [ANA.uuid, ME.uuid],
        excluded_uuids: [],
        decisions: [],
        orders: [
          {
            provider: 'tratormaq',
            items: [
              { index: 0, quantity: 1, unitPrice: 12800 },
              { index: 1, quantity: 1, unitPrice: 4600 },
            ],
          },
        ],
      },
    },
  },
];

// ---- Consultas comuns --------------------------------------------------------

const byUuid = (uuid: string) => PURCHASES.find((o) => uuidOf(o.n) === uuid);
const byN = (n: number) => PURCHASES.find((o) => o.n === n);
const parentOf = (o: DemoPurchase) => (o.parent ? byN(o.parent) : undefined);
const childrenOf = (o: DemoPurchase) => PURCHASES.filter((c) => c.parent === o.n);
const answeredOf = (o: DemoPurchase) => (o.quotations ?? []).filter((r) => r.status === 3).length;

/** Próximo número da sequência comum (Solicitação, Cotação direta e Ordem avulsa): o maior + 1. */
function nextNumber() {
  return Math.max(31, ...PURCHASES.filter((o) => !o.parent).map((o) => o.n)) + 1;
}

/** Situação do objeto na etapa Cotação (Em análise sai das respostas). */
const quotationStatus = (o: DemoPurchase): QuotationEntityStatus =>
  // 29/12/2026: com proposta de itens pendentes em decisão, o pedido já é Ordem: a Cotação segue "Finalizada".
  quotationStatusOf(o.quote?.follow ? 'finalizada' : (o.quote?.stored ?? 'aberta'), answeredOf(o));

/** Ordem do objeto (etapa Ordem) — pai e filhos usam as mesmas regras. */
type OrderedPurchase = DemoPurchase & { order: DemoOrderStage };
const hasOrder = (o: DemoPurchase): o is OrderedPurchase => o.stage === 'ordem' && !!o.order;

const poStatus = (o: OrderedPurchase) => o.order.status;
const poReceived = (o: OrderedPurchase, index: number) => o.order.received?.[index] ?? 0;
/** 29/12/2026: quanto do saldo da linha foi cancelado (a linha cancelada inteira cancela tudo o que faltava). */
const poCancelledQuantity = (o: OrderedPurchase, index: number) =>
  (o.order.cancelled ?? []).includes(index)
    ? Math.max(0, o.order.items[index].quantity - poReceived(o, index))
    : (o.order.cancelledQty?.[index] ?? 0);
const poCancelled = (o: OrderedPurchase, index: number) =>
  (o.order.cancelled ?? []).includes(index) ||
  (poCancelledQuantity(o, index) > 0 && poReceived(o, index) + poCancelledQuantity(o, index) >= o.order.items[index].quantity - 0.00005);

/** Onda 5 (02/12): Operação da linha (a dela ou a do objeto). */
const poItemOperation = (o: OrderedPurchase, item: DemoPurchaseOrderItem) => item.operation_uuid ?? o.operation_uuid ?? null;

/** Linhas para as regras de `purchaseOrderLines.ts` (saldo, total financeiro, recebimento). */
const poLines = (o: OrderedPurchase) =>
  o.order.items.map((item, index) => ({
    quantity: item.quantity,
    unit_price: item.unitPrice,
    received_quantity: poReceived(o, index),
    cancelled: poCancelled(o, index),
    cancelled_quantity: poCancelledQuantity(o, index),
    generates_financial: demoOperationGeneratesFinancial(poItemOperation(o, item)),
    tax_value: o.order.taxes?.lines[index]?.total ?? null,
  }));

/** Onda 5: aberta com algo recebido e saldo em alguma linha ⇒ "Parcialmente recebida". */
const PARTIAL_LABEL = 'Parcialmente recebida';
/** 02/12/2026: rótulos da avulsa na aprovação pela alçada (situações 3 e 5 por baixo). */
const ORDER_APPROVAL_LABEL = 'Aguardando aprovação';
const ORDER_REJECTED_LABEL = 'Recusada';

function purchaseOrderStatusLabel(o: OrderedPurchase) {
  const status = poStatus(o);
  if (status === STANDALONE_ORDER_STATUS.awaitingApproval) return ORDER_APPROVAL_LABEL;
  if (status === STANDALONE_ORDER_STATUS.rejected) return ORDER_REJECTED_LABEL;
  const partial = [6, 7].includes(status) && receiptState(poLines(o)) === 'partial';
  return partial ? PARTIAL_LABEL : STATUS_LABEL[status];
}

/** Situação da API (número) do objeto, pela etapa em que ele está (ver `STAGE_API_STATUSES`). */
function apiStatusOf(o: DemoPurchase): number {
  if (hasOrder(o)) return poStatus(o);
  if (o.stage === 'cotacao' && o.quote) return legacyRequestStatusOf(quotationStatus(o));
  return o.requestStatus ?? 1;
}

/** Rótulo da situação pela etapa (Solicitação, Cotação ou Ordem). */
function apiStatusLabel(o: DemoPurchase): string {
  if (hasOrder(o)) return purchaseOrderStatusLabel(o);
  if (o.stage === 'cotacao' && o.quote) return QUOTATION_LABEL[quotationStatus(o)];
  return STATUS_LABEL[o.requestStatus ?? 1];
}

const stageHistoryOf = (o: DemoPurchase) => o.stages.map((entry) => ({ stage: entry.stage, at: entry.at, user: entry.user }));

/**
 * Grava a Operação e o tipo legado derivado do Tipo de operação dela (decisão do dono de 02/12/2026:
 * produto → P, serviço → S, ambos → P). Sem Tipo conhecido, o tipo fica.
 */
function setOperation(o: DemoPurchase, operationUuid: string | null | undefined) {
  if (!operationUuid) return;
  o.operation_uuid = operationUuid;
  o.type = legacyTypeOfOperationKind(demoOperationItemKind(operationUuid)) ?? o.type;
}

// ---- Etapa Solicitação: lista e detalhe no formato de `/request-purchases` ------------------------

/** Operação com o "Produto ou serviço" do Tipo dela (29/12/2026): decide o formato do item na tela. */
const operationWithKind = (uuid: string | null | undefined) => {
  const ref = demoOperationRef(uuid);
  return ref ? { ...ref, item_kind: demoOperationItemKind(uuid) } : null;
};

function listItem(o: DemoPurchase) {
  const winner = o.order?.provider;
  return {
    uuid: uuidOf(o.n),
    code: o.code,
    type: o.type,
    type_label: TYPE_LABEL[o.type],
    status: apiStatusOf(o),
    status_label: apiStatusLabel(o),
    receipt_partial: hasOrder(o) && purchaseOrderStatusLabel(o) === PARTIAL_LABEL,
    priority: o.priority,
    priority_label: PRIORITY_LABEL[o.priority],
    request_date: o.date,
    justification: o.justification,
    description: o.description,
    duration_label: o.duration,
    user: o.user,
    farm: o.farm,
    responsible: o.responsible,
    quotations_count: o.quotations?.length ?? 0,
    received_quotations_count: answeredOf(o),
    approved_quotations_count: winner ? 1 : 0,
    is_authorizer: o.authorizer?.uuid === ME.uuid,
    has_financial: apiStatusOf(o) >= 7,
    nfe: o.nfe ?? null,
    updated_on: o.movements.at(-1)?.at ?? o.date,
    created_at: `${o.date}T08:00:00`,
    // Protótipo: campos que a API ainda não tem.
    flow_profile: o.profile ?? 'padrao',
    winning_provider: winner ? { uuid: PROVIDERS[winner].uuid, name: PROVIDERS[winner].name } : null,
    buyer: o.buyer ?? o.quote?.buyer ?? null,
    cancelled_at_step: o.cancelledAt,
    delivery_forecast: o.order?.forecast ?? null,
    // 02/12/2026 (objeto único): a etapa, a etapa em que nasceu e a Operação (o "tipo" da Solicitação).
    stage: o.stage,
    born: o.born,
    operation: operationWithKind(o.operation_uuid),
    // 29/12/2026 (front oficial): "Aceitar e cotar" direto na linha da lista.
    can_accept_and_quote: o.stage === 'solicitacao' && !!o.operation_uuid && [1, 2, 11].includes(apiStatusOf(o)),
  };
}

function detail(o: DemoPurchase) {
  const children = childrenOf(o);
  const parent = parentOf(o);
  const status = apiStatusOf(o);
  return {
    ...listItem(o),
    operation_uuid: o.operation_uuid,
    parent_uuid: parent ? uuidOf(parent.n) : null,
    parent: parent ? { uuid: uuidOf(parent.n), code: parent.code, justification: parent.justification } : null,
    children_uuids: children.map((c) => uuidOf(c.n)),
    // Protótipo: aprovações do fluxo antigo (antes da cotação), por nível de alçada.
    approvals: (o.approvals ?? []).map((a) => ({
      level: a.level,
      level_label: a.label,
      user: a.user,
      status: a.status,
      decided_at: a.at ?? null,
      note: a.note ?? null,
    })),
    observation: o.observation ?? null,
    authorization_date: o.authorizationDate ?? null,
    authorizer: o.authorizer ?? null,
    second_request_authorizer: o.authorizer ?? null,
    harvest: demoHarvestRef(o.harvest_uuid === undefined ? 'demo-harvest-2627' : o.harvest_uuid),
    items: o.items.map((item, index) => ({
      uuid: itemUuidOf(o.n, index),
      // 08/12/2026 (catálogo único): o produto do item é o do CADASTRO (uuid e descrição da ficha) — editar o
      // produto a partir da Solicitação abre a ficha dele. Item fora do cadastro (texto livre) fica sem produto.
      product: itemProductRef(item.product),
      description: item.description,
      brand: null,
      observation: item.observation ?? null,
      // 29/12/2026 (front oficial): a Operação só deste item (`null` = a mesma da solicitação).
      operation: operationWithKind(item.operation_uuid),
      status: status >= 8 ? 'E' : 'P',
      status_label: status >= 8 ? 'Entregue' : 'Pendente',
      quantity: item.quantity,
      amount: item.amount,
      authorized_quantity: item.quantity,
      name: null,
      nif: null,
      phone: null,
      service_description: null,
      daily_quantity: null,
      delivery_date: null,
      forecast_delivery_date: null, // a previsão é da Ordem (`delivery_forecast`), não do item
      is_authorized: status >= 6,
      unit_price: item.quantity ? item.amount / item.quantity : item.amount,
      // O recebimento é da Ordem (tela própria); na Solicitação, só a quantidade pedida.
      received_quantity: 0,
      cancelled: !!item.cancelled,
      // 08/12/2026 (perfil Simples, "Aceitar e cotar" por fornecedor): o fornecedor padrão do produto e o
      // tipo fiscal dele (para saber se a Operação da Solicitação aceita o item).
      default_provider: defaultProviderOf(item.product),
      product_type: purchaseProduct(item.product)?.product_type ?? null,
    })),
    // Entrega, pagamento e NFs são da Ordem (tela própria, 26/11).
    payment: null,
    invoices: [],
    delivery: o.delivery
      ? { ...o.delivery, carrier: o.delivery.carrier ?? null, note: o.delivery.note ?? null }
      : null,
    movements: o.movements.map((m, index) => ({
      uuid: `${uuidOf(o.n)}-m${index}`,
      status: m.status,
      status_label: STATUS_LABEL[m.status],
      justify: m.justify ?? null,
      user: m.user,
      elapsed_label: m.elapsed,
      created_at: m.at,
    })),
    attachments: [],
    available_status_transitions: [],
    updated_at: o.movements.at(-1)?.at ?? o.date,
    classification: o.classification ?? null,
    financial_due_date: o.dueDate ?? null,
    finalization_note: status === 9 ? 'Encerrada sem pendências.' : null,
    final_justification: o.finalJustification ?? null,
    receipt_date: status >= 8 && status <= 9 ? o.movements.at(-1)?.at.slice(0, 10) ?? null : null,
    receipt_note: status >= 8 && status <= 9 ? 'Recebido conforme pedido.' : null,
    ratio: (o.ratio ?? []).map((r, index) => ({
      category: { uuid: `demo-cat-${index}`, description: r.category },
      center: { uuid: `demo-center-${index}`, description: r.center },
      percent: r.percent,
    })),
    quotation_justification: null,
    children: children.map((c) => ({ uuid: uuidOf(c.n), code: c.code, justification: c.justification })),
    // 02/12/2026 (objeto único): o histórico das etapas e, quando passou pela Cotação, a situação dela
    // (para a faixa de etapas). ~~`converted_quotation` (Onda 4: a Cotação COT-xxxx em que virou)~~.
    stage_history: stageHistoryOf(o),
    quotation_stage: o.quote ? { status: quotationStatus(o), science_skipped: !!o.quote.scienceSkipped } : null,
  };
}

/** Valor final da proposta (29/12/2026, front oficial): itens + frete − desconto. */
const quotationNetOf = (q: DemoQuotation) => round2(q.total + (q.freight ?? 0) - (q.discount ?? 0));

function quotationsOf(o: DemoPurchase) {
  // Saving: economia do valor final sobre a cotação recebida mais cara (%).
  // 29/12/2026 (front oficial): o valor final é itens + frete − desconto.
  const nets = (o.quotations ?? []).filter((q) => q.status === 3).map(quotationNetOf);
  const highest = nets.length ? Math.max(...nets) : 0;
  return (o.quotations ?? []).map((q, index) => {
    const provider = PROVIDERS[q.provider];
    const received = q.status === 3;
    const net = quotationNetOf(q);
    const saving = received && highest > 0 ? Math.round(((highest - net) / highest) * 10000) / 100 : 0;
    return {
      uuid: `${uuidOf(o.n)}-q${index}`,
      hash: `demo-${o.n}-${index}`,
      quotation_date: received ? q.date ?? null : null,
      expiration_date: received ? q.validUntil ?? null : null,
      // 29/12/2026 (front oficial): quantos itens cotou, frete, prazo e fornecimento parcial da proposta.
      quoted_items_count: received && q.prices ? q.prices.filter((price) => price !== null).length : null,
      freight_value: q.freight ?? null,
      delivery_days: q.deliveryDays ?? null,
      accepts_partial: q.acceptsPartial ?? false,
      total_value: received ? q.total : 0,
      discount: received ? q.discount ?? 0 : 0,
      saving,
      status: q.status,
      status_label: q.status === 3 ? 'Recebida' : q.status === 2 ? 'Enviada' : 'Aguardando',
      requires_file: q.requiresFile ?? false,
      note: q.note ?? null,
      reponsible: provider.name,
      observation: null,
      request_purchase: { uuid: uuidOf(o.n), code: o.code },
      user: CARLOS,
      provider: providerRef(provider),
      branch: null,
      saving_responsible: null,
      items: [],
      payments: [],
      selected_payment_uuid: null,
      selected: o.order?.provider === q.provider,
      created_at: `${o.date}T10:00:00`,
      updated_at: q.date ?? `${o.date}T10:00:00`,
    };
  });
}

function paginate(rows: unknown[], params: Record<string, any>) {
  const perPage = Number(params.per_page) || 10;
  const page = Number(params.page) || 1;
  const start = (page - 1) * perPage;
  const data = rows.slice(start, start + perPage);
  return {
    body: data,
    meta: {
      current_page: page,
      last_page: Math.max(1, Math.ceil(rows.length / perPage)),
      per_page: perPage,
      total: rows.length,
      from: rows.length ? start + 1 : null,
      to: rows.length ? start + data.length : null,
    },
  };
}

// Filtro de Tipo legado (`?type=`): cada grupo acha também os tipos antigos (mesma regra de
// `Solicitacao/prototype/requestItemKind.ts`). Desde 02/12/2026 as telas filtram pela Operação.
const TYPE_GROUP: Record<string, string[]> = {
  P: ['P', 'U', 'F'],
  S: ['S', 'D', 'C', 'E', 'M'],
};

function applyFilters(rows: DemoPurchase[], params: Record<string, any>) {
  const search = String(params.search ?? '').trim().toLowerCase();
  const status = params.status !== undefined && params.status !== '' ? Number(params.status) : undefined;
  return rows
    .filter(
      (o) =>
        !search ||
        // 29/12/2026 (front oficial): a lista de Solicitações procura só pelo código (`search_by=code`).
        (params.search_by === 'code'
          ? o.code
          : `${o.code} ${o.description} ${o.justification} ${demoOperationRef(o.operation_uuid)?.name ?? ''}`
        )
          .toLowerCase()
          .includes(search)
    )
    .filter((o) => status === undefined || apiStatusOf(o) === status)
    .filter((o) => !params.type || (TYPE_GROUP[params.type] ?? [params.type]).includes(o.type))
    // 02/12/2026: filtro pela Operação (proposta para a API: `operation_uuid`).
    .filter((o) => !params.operation_uuid || o.operation_uuid === params.operation_uuid)
    .filter((o) => !params.date_from || o.date >= String(params.date_from).slice(0, 10))
    .filter((o) => !params.date_to || o.date <= String(params.date_to).slice(0, 10));
}

const newestFirst = (a: DemoPurchase, b: DemoPurchase) => b.date.localeCompare(a.date) || b.code.localeCompare(a.code);

/**
 * Listas da tela única de Solicitações: SÓ a etapa Solicitação (cada tela é um filtro por etapa), menos
 * quando `anyStage` ("Criadas por mim": o solicitante vê os seus objetos em qualquer etapa — premissa).
 */
function listRoute(
  pattern: RegExp,
  scopeFilter: (o: DemoPurchase, params: Record<string, any>) => boolean,
  anyStage: (params: Record<string, any>) => boolean = () => false
): MockRoute {
  return {
    method: 'get',
    pattern,
    handler: ({ params }) =>
      paginate(
        applyFilters(
          PURCHASES.filter((o) => (anyStage(params) || o.stage === 'solicitacao') && scopeFilter(o, params)),
          params
        )
          .sort(newestFirst)
          .map(listItem),
        params
      ),
  };
}

// ---- Ações simuladas ----------------------------------------------------------------------------------
// Mudam o objeto NA MEMÓRIA (recarregar a página volta ao estado inicial) e registram cada ação na linha
// do tempo, com a justificativa.

const parseBody = (body: unknown) => {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, any>;
    } catch {
      return {};
    }
  }
  if (typeof FormData !== 'undefined' && body instanceof FormData) return {};
  return (body ?? {}) as Record<string, any>;
};

/** Lê o FormData da Solicitação (`buildRequestPurchaseFormData`): campos e `items[i][campo]`. */
function readRequestForm(body: unknown) {
  const fields: Record<string, string> = {};
  const items: Record<string, string>[] = [];
  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    body.forEach((value, key) => {
      const match = /^items\[(\d+)\]\[(\w+)\]$/.exec(key);
      if (match) {
        const index = Number(match[1]);
        items[index] = { ...(items[index] ?? {}), [match[2]]: String(value) };
        return;
      }
      if (!key.startsWith('attachments[')) fields[key] = String(value);
    });
  } else {
    Object.entries(parseBody(body)).forEach(([key, value]) => {
      if (key !== 'items' && value !== null && value !== undefined) fields[key] = String(value);
    });
  }
  return {
    fields,
    items: items
      .filter(Boolean)
      .map((row): DemoItem => {
        const description = (row.description || row.service_description || row.name || 'Item').trim();
        const quantity = row.quantity ? Number(row.quantity) : null;
        // Sem produto cadastrado no simulador: o nome do item vai como "produto" (a aba de cotações não
        // pede o cadastro do produto antes de cotar), como na Cotação direta.
        // 08/12/2026 (catálogo único): com o produto escolhido na tela, vale o do cadastro (`product_uuid`).
        // 29/12/2026 (front oficial): a Operação do item (vazia = a da solicitação) e a observação dele.
        return {
          description,
          quantity,
          amount: Number(row.amount) || 0,
          product: purchaseNameOfProduct(row.product_uuid) ?? description,
          ...(row.operation_uuid ? { operation_uuid: row.operation_uuid } : {}),
          ...(row.observation?.trim() ? { observation: row.observation.trim() } : {}),
        };
      }),
    /** Uuid do item já gravado e se a linha trouxe produto do cadastro, na mesma ordem de `items`. */
    rows: items.filter(Boolean).map((row) => ({ item_uuid: row.item_uuid || null, has_product: !!row.product_uuid })),
  };
}

/**
 * 29/12/2026 (front oficial): as recusas da Solicitação, com as frases da tela — produto obrigatório na Operação de
 * produto, produto que o Tipo da Operação não aceita e safra que não está ativa na data. `null` = pode gravar.
 */
function requestRefusal(
  form: ReturnType<typeof readRequestForm>,
  operationUuid: string | null | undefined,
  date: string
): MockResult | null {
  const validation = languageRequestPurchases.requestPurchase.form.validation;
  if (!demoOperationRef(operationUuid)) {
    return { ...refuse(validation.operationRequired), errors: { operation_uuid: [validation.operationRequired] } };
  }
  const operationOf = (item: DemoItem) => item.operation_uuid ?? operationUuid ?? null;
  const missing = form.items.findIndex(
    (item, index) => demoOperationItemKind(operationOf(item)) === 'produto' && !form.rows[index].has_product
  );
  if (missing >= 0) {
    return {
      ...refuse(validation.itemProductRequired),
      errors: { [`items.${missing}.product_uuid`]: [validation.itemProductRequired] },
    };
  }
  const notAccepted = productNotAcceptedMessage(
    form.items.map((item) => ({ description: item.product ?? item.description, operation_uuid: operationOf(item) }))
  );
  if (notAccepted) return refuse(notAccepted);
  const harvestUuid = form.fields.harvest_uuid;
  if (harvestUuid && !harvestsForDate(DEMO_PURCHASE_HARVESTS, date).some((harvest) => harvest.uuid === harvestUuid)) {
    return refuse(REFUSALS.harvestOutOfPeriod);
  }
  return null;
}

/** `run` pode recusar devolvendo a frase (29/12/2026). */
function solicitationAction(action: string, run: (o: DemoPurchase, body: Record<string, any>) => string | void): MockRoute {
  return {
    method: 'post',
    pattern: new RegExp(`^/request-purchases/([0-9a-f-]{36})/prototype/${action}$`),
    handler: ({ match, body }) => {
      const o = byUuid(match[1]);
      if (!o) return { status: 404, body: null };
      const refused = run(o, parseBody(body));
      if (refused) return { status: 422, body: null, asError: true, message: refused };
      return { body: detail(o) };
    },
  };
}

const solicitationActions: MockRoute[] = [
  // ~~Reabrir (Solicitação encerrada ou cancelada)~~ — 29/12/2026 (front oficial): a ação saiu.
  // "Adicionar fornecedor" na aba de cotações (Onda 5, 02/12): grava nos dados de demonstração. O
  // fornecedor entra "Aguardando"; repetido é ignorado. `{ provider_uuid }`.
  solicitationAction('add-provider', (o, body) => {
    const key = providerKeyOf(body.provider_uuid);
    if (!key || (o.quotations ?? []).some((q) => q.provider === key)) return;
    o.quotations = [...(o.quotations ?? []), invitedQuotation(key)];
  }),
  // ~~"Aceita fornecimento parcial" marcado pelo comprador ao finalizar (`quotation-partial`, 08/12)~~ — 29/12/2026
  // (front oficial): só leitura ao finalizar; vem do link público ou da resposta manual (`quotation-response`).
  // ~~A Operação numa chamada à parte (`/prototype/operation`)~~ — 29/12/2026: ela vai na criação, com o resto.
  // "Aceitar e cotar" (02/12/2026, objeto único): o MESMO objeto muda de etapa — Solicitação → Cotação
  // (`nextStage`), com o mesmo código. ~~Nascia a Cotação COT-xxxx e a Solicitação terminava "Convertida
  // em cotação" (Onda 4)~~. A Cotação herda a Operação da Solicitação (o diálogo pode trocar). As
  // respostas de demonstração dos fornecedores escolhidos ficam; fornecedor novo nasce "Aguardando".
  // Perfil Simples: Cotação automática — um fornecedor, sem link e sem mínimo, com o valor do pedido — que
  // finaliza na hora: o objeto já vira Ordem.
  solicitationAction('accept-and-quote', (o, body) => {
    if (nextStage(o.stage, 'acceptAndQuote') !== 'cotacao') return;
    const simple = (o.profile ?? 'padrao') === 'simples';
    // 08/12/2026 (perfil Simples): os itens vêm AGRUPADOS POR FORNECEDOR; cada grupo vira uma Ordem. Todo item
    // precisa estar em um grupo (e só em um). 29/12/2026 (front oficial): `groups: [{ provider_uuid, items:
    // [{ item_uuid, unit_price }] }]` e `payment_method` (opcional) — preço por item, maior que zero, e a Operação
    // é a da Solicitação (~~Operação por Ordem~~), que precisa aceitar os produtos. Nos outros perfis, o prazo de
    // resposta passou a ser obrigatório.
    if (!demoOperationRef(body.operation_uuid ?? o.operation_uuid)) return ENTITY_TEXTS.acceptErrors.operation;
    const read = simple
      ? readAcceptGroups(o, Array.isArray(body.groups) ? body.groups : [], body.operation_uuid ?? o.operation_uuid)
      : null;
    if (typeof read === 'string') return read;
    const groups = read;
    const invited = groups
      ? groups.map((group) => group.provider)
      : ((Array.isArray(body.provider_uuids) ? body.provider_uuids : [])
          .map((uuid: string) => providerKeyOf(uuid))
          .filter(Boolean) as ProviderKey[]);
    if (!simple && !body.deadline) return QUOTATION_TEXTS.requote.errors.deadline;
    if (!simple && String(body.deadline) < todayYmd()) return QUOTATION_TEXTS.requote.errors.deadlinePast;
    if (invited.length === 0) return ENTITY_TEXTS.acceptErrors.suppliers;
    // Mantém a ordem das respostas que já existem (o link `demo-22-4` continua valendo) e junta as novas.
    const kept = (o.quotations ?? []).filter((q) => invited.includes(q.provider));
    const added = invited
      .filter((key) => !kept.some((q) => q.provider === key))
      .map(invitedQuotation);
    o.quotations = [...kept, ...added];
    if (simple) {
      // Cotação automática: cada fornecedor "responde" os itens do grupo dele ao preço do pedido.
      o.quotations.forEach((q) => {
        const priced = groups?.find((group) => group.provider === q.provider)?.prices;
        q.status = 3;
        q.date = new Date().toISOString();
        q.prices = o.items.map((_, index) => priced?.get(index) ?? null);
        q.total = round2(o.items.reduce((sum, item, index) => sum + (item.quantity ?? 0) * (q.prices?.[index] ?? 0), 0));
        q.discount = 0;
        q.freight = undefined;
      });
    }
    const now = new Date().toISOString();
    setOperation(o, body.operation_uuid ?? o.operation_uuid);
    o.stage = 'cotacao';
    o.stages.push({ stage: 'cotacao', at: now, user: ME });
    o.quote = { stored: 'aberta', date: now.slice(0, 10), deadline: body.deadline || undefined, buyer: ME };
    o.buyer = o.buyer ?? ME;
    o.movements.push({
      status: 2,
      user: ME,
      at: now,
      elapsed: '',
      justify: simple ? `${STAGE_NOTE.cotacao} Cotação automática (perfil Simples).` : STAGE_NOTE.cotacao,
    });
    if (simple) {
      // Cotação automática: finaliza na hora, com uma Ordem por fornecedor (grupo) ao preço do pedido.
      // ~~Sempre um fornecedor só~~ — 08/12/2026: um por grupo; a maior mantém o código, as outras viram filhas.
      finishQuotation(
        o,
        o.quotations.map((q) => ({
          provider: q.provider,
          ...simplePaymentOf(body.payment_method),
          items: o.items
            .map((item, index) => ({ index, quantity: item.quantity ?? 0, unitPrice: q.prices?.[index] ?? null }))
            .filter((row): row is { index: number; quantity: number; unitPrice: number } => row.quantity > 0 && row.unitPrice !== null),
        })),
        ME
      );
    }
  }),
];

/**
 * 08/12/2026 (perfil Simples): lê os grupos do "Aceitar e gerar ordens" — fornecedor e itens. 29/12/2026 (front
 * oficial): com o preço de cada item (maior que zero). Devolve a frase da recusa quando algum item ficou de fora,
 * entrou em dois grupos, o fornecedor não existe, falta preço ou a Operação não aceita algum produto.
 */
function readAcceptGroups(
  o: DemoPurchase,
  input: { provider_uuid?: string; items?: { item_uuid: string; unit_price: number }[] }[],
  operationUuid: string | null
): { provider: ProviderKey; prices: Map<number, number> }[] | string {
  const pendingText = (count: number) => ENTITY_TEXTS.acceptGroups.pending.replace('{count}', String(count));
  const merged = new Map<ProviderKey, { provider: ProviderKey; prices: Map<number, number> }>();
  const seen = new Set<number>();
  for (const group of input) {
    const provider = providerKeyOf(group.provider_uuid);
    if (!provider) return ENTITY_TEXTS.acceptErrors.suppliers;
    const entry = merged.get(provider) ?? { provider, prices: new Map<number, number>() };
    for (const row of group.items ?? []) {
      const index = o.items.findIndex((_, i) => itemUuidOf(o.n, i) === row.item_uuid);
      if (index < 0 || seen.has(index)) return pendingText(1);
      if (!(Number(row.unit_price) > 0)) return QUOTATION_TEXTS.simple.itemsWithoutPrice;
      seen.add(index);
      entry.prices.set(index, Number(row.unit_price));
    }
    if (entry.prices.size > 0) merged.set(provider, entry);
  }
  const wanted = o.items.filter((item) => !item.cancelled && (item.quantity ?? 0) > 0).length;
  if (merged.size === 0 || seen.size < wanted) return pendingText(wanted - seen.size);
  const refused = productNotAcceptedMessage(
    [...seen].map((index) => ({
      description: o.items[index].product ?? o.items[index].description,
      operation_uuid: o.items[index].operation_uuid ?? operationUuid,
    }))
  );
  return refused ?? [...merged.values()];
}

/** 29/12/2026: textos da Cotação — a recusa do simulador é a frase da tela. */
const ENTITY_TEXTS = languageRequestPurchases.requestPurchase.form.prototype.quotationEntity;
const QUOTATION_TEXTS = languageRequestPurchases.requestPurchase.form.prototype.quotationFlow;

/** Forma de pagamento escolhida no perfil Simples (opcional): à vista, no dia da Ordem. */
function simplePaymentOf(method: unknown): Pick<DemoAward, 'payment' | 'paymentMethod'> {
  if (method === null || method === undefined || method === '') return {};
  const value = Number(method);
  return { payment: paymentConditionText({ payment_method: value, installments: 1, interval: 0 }), paymentMethod: value };
}

// ---- Etapa Cotação → Ordem: finalizar e dividir por fornecedor -------------------------------------

/**
 * Linhas da Ordem a partir das escolhas (itens do objeto com o preço cotado). 02/12/2026: o rateio ajustado
 * na aprovação da Cotação segue para a linha da Ordem (herança entre as etapas, ESP-30, regra 6).
 * Onda F7a da fila fiscal (03/12/2026; ESP-23, regra 2): com a flag fiscal, cada linha nasce com a Operação
 * explícita (a do objeto), como na Ordem avulsa — a nota de entrada casa por produto + Operação da LINHA.
 */
function orderItemsOf(o: DemoPurchase, award: DemoAward): DemoPurchaseOrderItem[] {
  return award.items.map((row) => {
    const item = o.items[row.index];
    return {
      description: item.description,
      product: item.product,
      quantity: row.quantity,
      unitPrice: row.unitPrice,
      requestItemUuid: itemUuidOf(o.n, row.index),
      apportionment: item.apportionment,
      // 29/12/2026 (front oficial): a Operação corrigida no item vale para a linha da Ordem.
      ...(FISCAL_PROTOTYPE || item.operation_uuid ? { operation_uuid: item.operation_uuid ?? o.operation_uuid } : {}),
    };
  });
}

const awardItemsTotal = (award: DemoAward) => round2(award.items.reduce((sum, row) => sum + row.quantity * row.unitPrice, 0));

/** 08/12/2026: o total da Ordem que nasce da proposta — itens + frete − desconto cotados. */
const awardTotalOf = (award: DemoAward) => round2(awardItemsTotal(award) + (award.freight ?? 0) - (award.discount ?? 0));

const addDays = (iso: string, days: number) => {
  const date = new Date(iso);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

/**
 * Decisão do dono (08/12/2026): aprovar a proposta leva para a Ordem as condições COTADAS — a previsão de entrega
 * (prazo da proposta), a condição de pagamento com as parcelas (os dias da condição, ex.: "30/60/90 dias"), o frete
 * e o desconto. Premissa: enquanto a Ordem não tem campo de desconto, ele entra negativo em "Outras despesas".
 * Proposta sem condição, frete nem desconto (ex.: a Cotação automática do perfil Simples) não cria pagamento.
 */
function orderTermsOf(award: DemoAward, now: string): Pick<DemoOrderStage, 'forecast' | 'payment'> {
  const freight = award.freight ?? 0;
  const discount = award.discount ?? 0;
  const forecast = award.deliveryDays !== undefined ? addDays(now, award.deliveryDays) : undefined;
  if (!award.payment && !freight && !discount) return { forecast };
  // 29/12/2026: "À vista" vence no dia da Ordem.
  const days = /à vista/i.test(award.payment ?? '') ? [0] : (award.payment?.match(/\d+/g) ?? ['30']).map(Number);
  const total = awardTotalOf(award);
  const share = Math.floor((total / days.length) * 100) / 100;
  return {
    forecast,
    payment: {
      condition: award.payment ?? '',
      payment_method: award.paymentMethod ?? paymentMethodOfText(award.payment),
      installments: days.map((day, index) => ({
        seq: index + 1,
        due_date: addDays(now, day),
        value: index === days.length - 1 ? round2(total - share * (days.length - 1)) : share,
        status: 'open' as const,
      })),
      expenses: { freight, insurance: 0, other: discount ? -discount : 0 },
    },
  };
}

/** Filho por fornecedor (premissa de 02/12/2026): nasce na etapa Ordem, com o código "<pai>-N". */
function childOf(parent: DemoPurchase, award: DemoAward, seq: number, user: Person, now: string): DemoPurchase {
  const provider = PROVIDERS[award.provider];
  return {
    n: parent.n * 100 + seq,
    code: childCode(parent.code, seq),
    stage: 'ordem',
    born: 'ordem',
    parent: parent.n,
    stages: [{ stage: 'ordem', at: now, user }],
    operation_uuid: parent.operation_uuid,
    type: parent.type,
    priority: parent.priority,
    date: now.slice(0, 10),
    description: parent.description,
    justification: parent.justification,
    user: parent.user,
    responsible: parent.responsible,
    farm: parent.farm,
    duration: '',
    items: award.items.map((row) => {
      const item = parent.items[row.index];
      return { description: item.description, product: item.product, quantity: row.quantity, amount: round2(row.quantity * row.unitPrice) };
    }),
    movements: [
      {
        status: 6,
        user,
        at: now,
        elapsed: '',
        justify: `Dividida da ${parent.code} ao finalizar a cotação: ordem do fornecedor ${provider.name}.`,
      },
    ],
    profile: parent.profile,
    buyer: parent.buyer ?? parent.quote?.buyer,
    order: {
      provider: award.provider,
      date: now.slice(0, 10),
      status: 6,
      items: orderItemsOf(parent, award),
      delivery: parent.delivery,
      ...orderTermsOf(award, now),
    },
  };
}

/**
 * NOVA RODADA de cotação (decisão do dono de 08/12/2026): os itens que nenhuma proposta aprovada cobriu viram um
 * objeto-filho na etapa Cotação, com vínculo com o pai e o número seguinte ao das Ordens filhas ("0025-4").
 * A Operação, o comprador e o perfil são os do pai. ~~Nascia sozinha ao finalizar, com os mesmos fornecedores~~ —
 * 29/12/2026 (front oficial): a pessoa abre a rodada e escolhe os itens, o prazo e os fornecedores convidados.
 */
function nextRoundOf(
  parent: DemoPurchase,
  indexes: number[],
  invite: { deadline: string; providers: ProviderKey[] },
  user: Person,
  now: string
): DemoPurchase {
  const seq = nextChildSeq(parent.code, PURCHASES.map((p) => p.code));
  return {
    n: parent.n * 100 + seq,
    code: childCode(parent.code, seq),
    stage: 'cotacao',
    born: 'cotacao',
    parent: parent.n,
    stages: [{ stage: 'cotacao', at: now, user }],
    operation_uuid: parent.operation_uuid,
    type: parent.type,
    priority: parent.priority,
    date: now.slice(0, 10),
    description: parent.description,
    justification: `Nova rodada de cotação da ${parent.code}: itens que nenhuma proposta aprovada cobriu.`,
    user: parent.user,
    responsible: parent.responsible,
    farm: parent.farm,
    duration: '',
    items: indexes.map((index) => {
      const item = parent.items[index];
      return {
        description: item.description,
        product: item.product,
        quantity: item.quantity,
        amount: item.amount,
        operation_uuid: item.operation_uuid,
      };
    }),
    movements: [
      {
        status: 2,
        user,
        at: now,
        elapsed: '',
        justify: `Nova rodada de cotação da ${parent.code}: ${indexes.length} item(ns) sem cobertura.`,
      },
    ],
    quotations: invite.providers.map(invitedQuotation),
    profile: parent.profile,
    buyer: parent.buyer ?? parent.quote?.buyer,
    delivery: parent.delivery,
    quote: {
      stored: 'aberta',
      date: now.slice(0, 10),
      deadline: invite.deadline,
      buyer: parent.quote?.buyer ?? user,
      roundOf: parent.n,
      roundItems: indexes,
    },
  };
}

/**
 * "Finalizar e gerar ordens" (02/12/2026, objeto único): o objeto muda de etapa — Cotação → Ordem — com o
 * fornecedor de MAIOR valor e o mesmo código; cada outro fornecedor vira um filho já na etapa Ordem
 * ("0022-2", "0022-3"…, do maior para o menor valor), com o vínculo com o pai (`splitOrdersBySupplier`).
 * Com um fornecedor, o objeto inteiro vira a Ordem. ~~Gravava N Ordens OC-xxxx no registro de apoio~~.
 */
function finishQuotation(o: DemoPurchase, awards: DemoAward[], user: Person) {
  if (!o.quote || nextStage(o.stage, 'finish') !== 'ordem') return;
  // 08/12/2026 (aprovação por proposta): o valor da Ordem é o da proposta — itens + frete − desconto.
  const priced = awards.filter((award) => award.items.length > 0).map((award) => ({ ...award, total: awardTotalOf(award) }));
  const { main, children } = splitOrdersBySupplier(priced);
  if (!main) return;
  const now = new Date().toISOString();
  // 29/12/2026: a nova rodada aberta antes de finalizar já pode ter usado o "-2"; segue do próximo livre.
  const firstSeq = nextChildSeq(o.code, PURCHASES.map((p) => p.code));
  const born = children.map(({ order }, index) => childOf(o, order, firstSeq + index, user, now));
  // ~~08/12/2026: o que nenhuma proposta aprovada cobriu ia sozinho para uma nova rodada~~ — 29/12/2026 (front
  // oficial): fica PENDENTE, e o comprador escolhe (seguir com fornecedor, nova rodada ou encerrar).
  o.quote.stored = 'finalizada';
  o.quote.finishedAt = now;
  o.quote.approval = undefined;
  o.quote.science = undefined;
  o.stage = 'ordem';
  o.stages.push({ stage: 'ordem', at: now, user });
  o.order = {
    provider: main.provider,
    date: now.slice(0, 10),
    status: 6,
    items: orderItemsOf(o, main),
    delivery: o.delivery,
    ...orderTermsOf(main, now),
  };
  // 29/12/2026 (front oficial): a Ordem nasce com o IBS e a CBS estimados, e as parcelas fecham com o total a pagar.
  [o, ...born].forEach((order) => estimateOrderTaxes(order, now));
  const codes = [`${o.code} (${PROVIDERS[main.provider].name})`];
  born.forEach((child) => {
    PURCHASES.push(child);
    codes.push(`${child.code} (${PROVIDERS[child.order!.provider].name})`);
  });
  const pending = uncoveredIndexes(o).length;
  o.movements.push({
    status: 6,
    user,
    at: now,
    elapsed: '',
    justify:
      `Cotação finalizada: seguiu para a etapa Ordem de compra — ${codes.join(', ')}.` +
      (pending ? ` Ficaram ${pending} item(ns) sem cobertura.` : ''),
  });
}

/**
 * "Seguir com fornecedor já cotado" (29/12/2026, front oficial): cada proposta aprovada vira uma Ordem filha com o
 * próximo número livre; a Ordem atual não muda.
 */
function followQuotation(o: DemoPurchase, awards: DemoAward[], user: Person, auto = false) {
  if (!o.quote) return;
  const now = new Date().toISOString();
  const firstSeq = nextChildSeq(o.code, PURCHASES.map((p) => p.code));
  const ranked = awards
    .filter((award) => award.items.length > 0)
    .map((award) => ({ award, total: awardTotalOf(award) }))
    .sort((a, b) => b.total - a.total);
  const born = ranked.map(({ award, total }, index) => {
    const child = childOf(o, award, firstSeq + index, user, now);
    estimateOrderTaxes(child, now);
    if (auto && child.order) child.order.autoApproved = { value: total, at: now };
    PURCHASES.push(child);
    return child;
  });
  o.quote.stored = 'finalizada';
  o.quote.follow = undefined;
  o.quote.approval = undefined;
  o.quote.science = undefined;
  o.movements.push({
    status: 6,
    user,
    at: now,
    elapsed: '',
    justify: `Itens pendentes: gerou ${born.map((child) => `${child.code} (${PROVIDERS[child.order!.provider].name})`).join(', ')}.`,
  });
}

// ---- Itens pendentes (29/12/2026, front oficial) ---------------------------------------------------
// Regras em `@/utils/quotationPending.ts`: item sem ordem, sem nova rodada aberta e não encerrado.

/** As novas rodadas de cotação do pedido que valem (a cancelada devolve os itens). */
const liveRoundsOf = (o: DemoPurchase) =>
  childrenOf(o).filter((child) => child.quote?.roundOf === o.n && child.quote.stored !== 'cancelada');

/** A nova rodada em que o item está. */
const roundOfItem = (o: DemoPurchase, index: number) => liveRoundsOf(o).find((child) => child.quote?.roundItems?.includes(index));

/** Itens que já têm destino: em ordem, em nova rodada, encerrados, cancelados ou em aprovação do "Seguir". */
function heldIndexes(o: DemoPurchase): Set<number> {
  const held = new Set<number>();
  o.items.forEach((item, index) => {
    if (item.cancelled || item.closed || !(item.quantity ?? 0) || roundOfItem(o, index)) held.add(index);
  });
  if (o.stage === 'ordem') {
    const ordered = new Set(ordersOfQuotation(o).flatMap((po) => po.order.items.map((item) => item.requestItemUuid)));
    o.items.forEach((_, index) => {
      if (ordered.has(itemUuidOf(o.n, index))) held.add(index);
    });
    if (o.quote?.follow) o.quote.approval?.orders.forEach((award) => award.items.forEach((row) => held.add(row.index)));
  }
  return held;
}

/**
 * Itens sem fornecedor. Na etapa Ordem, os que nenhuma ordem levou; na Cotação já respondida, os que ninguém
 * cotou (resposta só com o total não diz o item: não conta).
 */
function uncoveredIndexes(o: DemoPurchase): number[] {
  if (!o.quote) return [];
  const held = heldIndexes(o);
  const free = o.items.map((_, index) => index).filter((index) => !held.has(index));
  if (o.stage === 'ordem') return free;
  const received = (o.quotations ?? []).filter((q) => q.status === 3);
  if (o.stage !== 'cotacao' || o.quote.stored !== 'aberta' || received.length === 0 || received.some((q) => !q.prices)) return [];
  return free.filter((index) => received.every((q) => (q.prices?.[index] ?? null) === null));
}

/** A Ordem ainda está em compra (nem cancelada, nem recusada, nem finalizada)? */
const isActiveOrder = (o: DemoPurchase) => hasOrder(o) && ![5, 9, 10].includes(poStatus(o));

/** Ações dos itens pendentes: nova rodada (Cotação aberta ou Ordem ativa); seguir e encerrar, só na Ordem sem pai. */
function pendingActions(o: DemoPurchase) {
  const some = uncoveredIndexes(o).length > 0;
  const onOrder = isActiveOrder(o);
  return {
    requote: some && (o.stage === 'cotacao' || onOrder),
    close_pending_items: some && onOrder && !o.parent,
    follow_quoted_supplier: some && onOrder && !o.parent && !o.quote?.follow,
  };
}

/** Os itens pendentes como a tela lê: motivo, fornecedor e quem já cotou (com a última recusa). */
function uncoveredItems(o: DemoPurchase) {
  const proposals = proposalsOf(o, true);
  const quotations = o.quotations ?? [];
  const refusalOf = (provider: ProviderKey) => [...(o.quote?.refusals ?? [])].reverse().find((row) => row.provider === provider);
  const uuidAt = (index: number) => `${uuidOf(o.n)}-q${index}`;
  const refused = quotations.flatMap((q, index) => (refusalOf(q.provider) ? [uuidAt(index)] : []));
  return uncoveredIndexes(o).map((index) => {
    const item = o.items[index];
    const uuid = itemUuidOf(o.n, index);
    const { reason, proposalUuid } = pendingReason(uuid, proposals, refused);
    return {
      request_item_uuid: uuid,
      product: item.product ?? null,
      description: item.description,
      quantity: item.quantity ?? 0,
      reason,
      provider: proposals.find((p) => p.uuid === proposalUuid)?.supplier ?? null,
      quotes: proposals
        .filter((p) => p.items.some((row) => row.itemUuid === uuid))
        .map((p) => {
          const refusal = refusalOf(quotations[quotations.findIndex((_, i) => uuidAt(i) === p.uuid)].provider);
          return {
            quotation_uuid: p.uuid,
            provider: p.supplier,
            rejection: refusal ? { user: personRef(refusal.by), at: refusal.at, note: refusal.note ?? null } : null,
          };
        }),
    };
  });
}

// ---------------------------------------------------------------------------
// ONDA 6 (02/12/2026): as parametrizações ligadas à Cotação — mínimo de
// cotações respondidas pela faixa de valor e aprovação pela alçada do tipo de
// operação quando o valor passa da aprovação automática. Regras puras em
// `OrdensCompra/parametrizacoes/purchaseParameters.ts`; parâmetros em
// `purchaseParametersDemo.ts`.
// ---------------------------------------------------------------------------

/** Condições de pagamento oferecidas pelo fornecedor (29/12/2026, front oficial: pode haver mais de uma). */
const paymentConditionsOf = (q: DemoQuotation): string[] => q.payments ?? (q.payment ? [q.payment] : []);

/** Dados do mapa de cotações do objeto (o mesmo da rota `quotation-map`). */
function quotationMapData(o: DemoPurchase) {
  return {
    items: o.items.map((item, index) => ({
      uuid: itemUuidOf(o.n, index),
      product: item.product ?? null,
      description: item.description,
      quantity: item.quantity ?? 0,
    })),
    suppliers: (o.quotations ?? []).map((q, index) => ({
      uuid: `${uuidOf(o.n)}-q${index}`,
      name: PROVIDERS[q.provider].name,
      received: q.status === 3,
      date: q.date ?? null,
      prices: q.prices ?? o.items.map(() => null),
      total_reported: q.status === 3 ? q.total : null,
      freight: q.freight ?? 0,
      discount: q.discount ?? 0,
      delivery_days: q.deliveryDays ?? null,
      payment_condition: q.payment ?? null,
      // 29/12/2026 (front oficial): as condições oferecidas; com mais de uma, o comprador escolhe ao finalizar.
      payment_conditions: paymentConditionsOf(q),
      // 08/12/2026 (aprovação por proposta): validade e "Aceita fornecimento parcial" (padrão: não).
      valid_until: q.validUntil ?? null,
      accepts_partial: q.acceptsPartial ?? false,
    })),
  };
}

/**
 * 08/12/2026: as PROPOSTAS do objeto (respostas recebidas com preço por item), como as regras puras leem.
 * 29/12/2026: sem os itens que foram para uma nova rodada ou foram encerrados; `all` traz tudo o que foi cotado.
 */
function proposalsOf(o: DemoPurchase, all = false): Proposal[] {
  const gone = (index: number) => !all && (!!o.items[index].closed || !!roundOfItem(o, index));
  return (o.quotations ?? []).flatMap((q, index) => {
    if (q.status !== 3) return [];
    return [
      {
        uuid: `${uuidOf(o.n)}-q${index}`,
        supplier: PROVIDERS[q.provider].name,
        acceptsPartial: q.acceptsPartial ?? false,
        freight: q.freight ?? 0,
        discount: q.discount ?? 0,
        items: o.items.flatMap((item, i) => {
          const price = q.prices?.[i];
          return price === null || price === undefined || !(item.quantity ?? 0) || gone(i)
            ? []
            : [{ itemUuid: itemUuidOf(o.n, i), quantity: item.quantity ?? 0, unitPrice: price }];
        }),
      },
    ];
  });
}

/**
 * ESTIMATIVA do valor da Cotação, só para o detalhe antes de finalizar: o total da sugestão do "Finalizar e
 * gerar ordens" — ~~o menor preço de cada item~~ desde 08/12/2026, a combinação de PROPOSTAS de menor custo
 * (itens + frete − desconto, `suggestLowestCost`). Sem preço por item, o menor total recebido.
 * Regra vigente de 02/12: ao finalizar, vale o total das propostas aprovadas.
 */
function quotationValue(o: DemoPurchase): number {
  const total =
    suggestLowestCost(
      o.items.map((_, index) => itemUuidOf(o.n, index)),
      proposalsOf(o)
    )?.total ?? 0;
  if (total > 0) return total;
  const received = (o.quotations ?? []).filter((r) => r.status === 3).map(quotationNetOf);
  return received.length ? Math.min(...received) : 0;
}

const profileOf = (o: DemoPurchase): PurchaseOrderFlowProfile => o.profile ?? 'padrao';

/**
 * Soma do que foi aprovado sem aprovador dentro do prazo (valor + prazo + contagem): as Cotações
 * finalizadas na aprovação automática e, desde 02/12/2026 (decisão do dono), as Ordens avulsas que
 * nasceram ativas por ela — as duas usam o mesmo limite.
 */
function autoApprovedInWindow(): number {
  // F10 (03/12/2026): a mesma soma do simulador de aprovação (`approvedInWindowOn`), no prazo que termina hoje.
  const today = new Date().toISOString().slice(0, 10);
  return approvedInWindowOn(autoApprovedRows(), today, purchaseParameters.flow().auto_approval).used;
}

/** As compras aprovadas sem aprovador (Cotações e Ordens avulsas): data e hora e o valor. */
function autoApprovedRows(): AutoApprovedRow[] {
  return PURCHASES.flatMap((o) => [o.quote?.autoApproved, o.order?.autoApproved]).filter(
    (row): row is AutoApprovedRow => !!row
  );
}

/**
 * 02/12 (fusão com Autorizadores): o solicitante da Cotação — quem pediu (o objeto nasceu Solicitação);
 * na Cotação direta, quem criou a Cotação (o comprador).
 */
function requesterOf(o: DemoPurchase): Person {
  return o.born === 'solicitacao' ? o.user : o.quote?.buyer ?? o.user;
}

/** Encarregados ativos do solicitante (vínculo "É encarregado de" do cadastro de Aprovadores). */
const supervisorUuidsOf = (o: DemoPurchase) =>
  supervisorsOf(purchaseParameters.approvers(), requesterOf(o).uuid).map((a) => a.user_uuid);

/** O que acontece ao finalizar a Cotação com o valor `value`. */
function decisionInput(o: DemoPurchase, value: number): FinishDecisionInput {
  return {
    profile: profileOf(o),
    value,
    approvedInWindow: autoApprovedInWindow(),
    auto: purchaseParameters.flow().auto_approval,
    rules: purchaseParameters.approvalRules(),
    operationTypeUuid: demoOperationTypeOf(o.operation_uuid)?.uuid,
    // 02/12: o aprovador só vale nas fazendas que controla.
    farmUuid: o.farm.uuid,
    approvers: purchaseParameters.approvers(),
    // 29/12/2026 (front oficial): quem pede não aprova a própria compra na 1ª aprovação.
    requesterUuid: requesterOf(o).uuid,
  };
}

const personRef = (uuid: string) => ({ uuid, name: personName(uuid) });

/** Aprovadores da faixa que ficaram de fora, com o motivo (29/12/2026, front oficial). */
const excludedRefs = (decision: FinishDecision) =>
  decision.excluded_uuids.map((uuid) => ({ ...personRef(uuid), reason: decision.excluded_reasons[uuid] }));

/** A recusa acima do teto da alçada (29/12/2026, front oficial), igual à da tela. */
const ABOVE_LIMIT_MESSAGE = 'Valor acima da maior alçada cadastrada para este tipo de operação.';

/** O que a Cotação mostra das parametrizações: a faixa de cotação, a alçada que vai aprovar e a ciência. */
function quotationParameters(o: DemoPurchase) {
  const value = quotationValue(o);
  const profile = profileOf(o);
  const bands = purchaseParameters.quoteBands();
  const requirement = quoteRequirement(bands, value, answeredOf(o), profile);
  const decision = finishDecision(decisionInput(o, value));
  const type = demoOperationTypeOf(o.operation_uuid);
  const rule = purchaseParameters.approvalRules().find((r) => r.operation_type_uuid === type?.uuid);
  const { auto_approval: auto } = purchaseParameters.flow();
  const supervisors = supervisorUuidsOf(o);
  return {
    value,
    quote: {
      required: requirement.required,
      missing: requirement.missing,
      band: requirement.bandIndex >= 0 ? bandRange(bands, requirement.bandIndex) : null,
    },
    approval: {
      route: decision.route,
      operation_type: type,
      band: rule && decision.tierIndex >= 0 ? bandRange(rule.tiers, decision.tierIndex) : null,
      required: decision.required,
      approvers: decision.approver_uuids.map(personRef),
      excluded: excludedRefs(decision),
    },
    science: {
      required: needsScience(profile, supervisors),
      requester: requesterOf(o),
      supervisors: supervisors.map(personRef),
    },
    auto: { value: auto.value, period: auto.period, counting: auto.counting, used: autoApprovedInWindow() },
  };
}

/** Rodada de aprovação, etapa de ciência e histórico de decisões, como a tela lê. */
function quotationApproval(quote: DemoQuoteStage) {
  const round = quote.approval;
  const science = quote.science;
  return {
    approval: round
      ? {
          requested_at: round.requested_at,
          value: round.value,
          operation_type: round.operation_type,
          band: round.band,
          required: round.required,
          approvers: round.approver_uuids.map(personRef),
          excluded: round.excluded_uuids.map(personRef),
          decisions: round.decisions.map((d) => ({ ...d, user: personRef(d.user_uuid) })),
          approved: approvalProgress(round.decisions, round.required).approved,
        }
      : null,
    science: science
      ? {
          requested_at: science.requested_at,
          requester: personRef(science.requester_uuid),
          supervisors: science.supervisor_uuids.map(personRef),
        }
      : null,
    science_skipped: !!quote.scienceSkipped,
    approval_log: (quote.approvalLog ?? []).map((d) => ({ ...d, user: personRef(d.user_uuid) })),
  };
}

/**
 * 02/12/2026 (leva 2): as linhas da Cotação com o rateio, enquanto há rodada (ciência ou aprovação) — os
 * itens escolhidos ao finalizar, com o valor escolhido. Só o item sem armazém e o serviço têm rateio; o
 * ordenador de despesas na vez pode ajustar antes de aprovar, e o ajuste segue para a Ordem.
 */
function quotationCostLines(o: DemoPurchase) {
  const round = o.quote?.approval;
  if (!round || !isQuoteDeciding(o)) return [];
  const totals = new Map<number, number>();
  round.orders.forEach((award) =>
    award.items.forEach((row) => totals.set(row.index, (totals.get(row.index) ?? 0) + row.quantity * row.unitPrice))
  );
  return [...totals.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([index, total]) => {
      const item = o.items[index];
      const operationUuid = item.operation_uuid ?? o.operation_uuid;
      const mode = itemCostMode(operationUuid, item.product);
      const view = itemApportionment(mode, operationUuid, item.product, o.farm.uuid, item.apportionment);
      return {
        uuid: itemUuidOf(o.n, index),
        name: item.product ?? item.description,
        operation: demoOperationRef(operationUuid),
        total: round2(total),
        cost_mode: mode,
        apportionment: view.rows,
        adjusted: view.adjusted,
      };
    });
}

/** Aplica a situação nova; com "finalizada", o objeto muda para a etapa Ordem com a rodada. */
function moveTo(o: DemoPurchase, next: ReturnType<typeof nextApprovalStatus>, user: Person) {
  const quote = o.quote;
  if (!next || !quote) return;
  const round = quote.approval;
  if (next === 'finalizada') {
    // 29/12/2026: "Seguir com fornecedor" gera Ordens filhas; a Ordem atual não muda.
    if (round) (quote.follow ? followQuotation : finishQuotation)(o, round.orders, user);
    return;
  }
  if (next === 'aberta' && quote.follow) {
    // Recusada ou devolvida: os itens voltam a pendentes.
    quote.approval = undefined;
    quote.science = undefined;
    quote.follow = undefined;
    quote.stored = 'finalizada';
    o.movements.push({ status: 6, user, at: new Date().toISOString(), elapsed: '', justify: 'Proposta de itens pendentes não aprovada: os itens seguem pendentes.' });
    return;
  }
  if (next === 'aberta') {
    // Recusa (P6-7) ou devolução da ciência: encerra a rodada; volta a "Em análise" e não gera Ordens.
    quote.approval = undefined;
    quote.science = undefined;
    o.movements.push({ status: 2, user, at: new Date().toISOString(), elapsed: '', justify: 'Voltou para "Em análise".' });
  }
  if (next === 'aguardando_aprovacao') quote.science = undefined;
  quote.stored = next;
}

/** Há decisão de alçada em curso: na etapa Cotação ou, nos itens pendentes, com o pedido já em Ordem (29/12/2026). */
const isQuoteDeciding = (o: DemoPurchase) => o.stage === 'cotacao' || !!o.quote?.follow;

/** "Aprovar" / "Recusar": registra; com o número necessário, vira Ordem; recusa volta à análise. */
function decideApproval(o: DemoPurchase, userUuid: string, decision: 'approved' | 'rejected', note?: string) {
  const quote = o.quote;
  const round = quote?.approval;
  // 02/12: na "Aguardando ciência" ainda não se aprova (a ciência vem antes); e só decide quem está na
  // vez (`approvalTurn`): a 1ª é de um aprovador liberado da faixa; na dupla aprovação, a 2ª é do
  // encarregado de quem aprovou primeiro (fora de ordem, recusa).
  if (
    !isQuoteDeciding(o) ||
    !quote ||
    quote.stored !== 'aguardando_aprovacao' ||
    !round ||
    !canDecideApprovalNow(round, purchaseParameters.approvers(), userUuid)
  ) {
    return false;
  }
  const entry = { user_uuid: userUuid, decision, at: new Date().toISOString(), note: note || null };
  round.decisions.push(entry);
  quote.approvalLog = [...(quote.approvalLog ?? []), entry];
  const progress = approvalProgress(round.decisions, round.required);
  // 29/12/2026: a proposta recusada fica registrada (motivo do item pendente).
  if (progress.rejected) {
    quote.refusals = [
      ...(quote.refusals ?? []),
      ...round.orders.map((award) => ({ provider: award.provider, by: userUuid, at: entry.at, note: entry.note })),
    ];
  }
  moveTo(
    o,
    nextApprovalStatus(quote.stored, progress.rejected ? { type: 'reject' } : { type: 'approve', complete: progress.complete }),
    personRef(userUuid)
  );
  return true;
}

/**
 * 02/12 (fusão com Autorizadores): "Dar ciência como" / "Devolver" do encarregado do solicitante. A
 * ciência registra no histórico e segue para "Aguardando aprovação"; ela NÃO conta como aprovação. A
 * devolução (com motivo) volta a Cotação para "Em análise".
 */
function decideScience(o: DemoPurchase, userUuid: string, action: 'acknowledge' | 'return', note?: string) {
  const quote = o.quote;
  const science = quote?.science;
  const round = quote?.approval;
  if (
    !isQuoteDeciding(o) ||
    !quote ||
    quote.stored !== 'aguardando_ciencia' ||
    !science ||
    !round ||
    !canAcknowledge(science.supervisor_uuids, userUuid)
  ) {
    return false;
  }
  const at = new Date().toISOString();
  quote.approvalLog = [
    ...(quote.approvalLog ?? []),
    { user_uuid: userUuid, decision: action === 'acknowledge' ? 'acknowledged' : 'returned', at, note: note || null },
  ];
  if (action === 'return') {
    moveTo(o, nextApprovalStatus(quote.stored, { type: 'return' }), personRef(userUuid));
    return true;
  }
  const result = acknowledgeRound(round, userUuid, at);
  round.decisions = result.decisions;
  if (result.counted) {
    quote.approvalLog = [...quote.approvalLog, { user_uuid: userUuid, decision: 'approved', at, via_science: true }];
  }
  moveTo(o, nextApprovalStatus(quote.stored, { type: 'acknowledge', complete: result.complete }), personRef(userUuid));
  return true;
}

/** Aplica o perfil novo ao que está pendente (Cotações abertas ou em análise), premissa P6-2. */
function applyProfileToPending(profile: PurchaseOrderFlowProfile): number {
  // 29/12/2026: devolve quantas mudaram, para o aviso do Fluxo de compra.
  const pending = PURCHASES.filter((o) => o.stage === 'cotacao' && o.quote?.stored === 'aberta');
  pending.forEach((o) => {
    o.profile = profile;
  });
  return pending.length;
}

// ---- Etapa Ordem: lista e detalhe -----------------------------------------------------------------

function purchaseOrderSummary(o: OrderedPurchase) {
  const lines = poLines(o);
  const parent = parentOf(o);
  const status = poStatus(o);
  return {
    uuid: uuidOf(o.n),
    code: o.code,
    provider: { uuid: PROVIDERS[o.order.provider].uuid, name: PROVIDERS[o.order.provider].name },
    status,
    status_label: purchaseOrderStatusLabel(o),
    date: o.order.date,
    farm: o.farm,
    delivery_forecast: o.order.forecast ?? null,
    stage: o.stage,
    born: o.born,
    // A etapa anterior (a Cotação do mesmo objeto, com a data e o comprador) — "cada um mostra só o passo
    // anterior". `null` na avulsa e no filho (o filho mostra o pai).
    quotation: o.quote ? { uuid: uuidOf(o.n), code: o.code, date: o.quote.date, buyer: o.quote.buyer } : null,
    // 02/12/2026: o pai do filho por fornecedor.
    parent: parent ? { uuid: uuidOf(parent.n), code: parent.code } : null,
    flow_profile: (parent ?? o).profile ?? 'padrao',
    operation: demoOperationRef(o.operation_uuid),
    items_count: o.order.items.length,
    // Onda 5: total FINANCEIRO (a bonificação fica fora).
    total: financialTotal(lines),
    // 29/12/2026 (front oficial): o total a pagar, com despesas e IBS/CBS, sem o saldo cancelado.
    order_total: poTotals(o).payable,
    pending_lines: [6, 7].includes(status) ? pendingLines(lines) : 0,
  };
}

/**
 * 08/12/2026 (ficha do fornecedor, aba "Cotações e ordens"): as cotações em que o fornecedor foi convidado e as
 * ordens dele, lidas dos mesmos pedidos de demonstração. "Venceu" = a proposta virou ordem (o pedido ou um filho
 * dele é ordem deste fornecedor). Entrega no prazo = a primeira nota (ou conferência) até a previsão da ordem.
 */
export function demoSupplierPurchases(supplierUuid: string) {
  const key = providerKeyOf(supplierUuid);
  const ordered = PURCHASES.filter(hasOrder).filter((o) => o.order.provider === key);
  const quotations = PURCHASES.filter((o) => !!key && (o.quotations ?? []).some((q) => q.provider === key)).map((o) => {
    const q = (o.quotations ?? []).find((row) => row.provider === key) as DemoQuotation;
    const answered = q.status === 3;
    return {
      uuid: uuidOf(o.n),
      code: o.code,
      description: o.description,
      stage: o.stage,
      date: (q.date ?? o.quote?.date ?? o.date).slice(0, 10),
      answered,
      total: answered ? round2(q.total - (q.discount ?? 0)) : null,
      won: answered && !!o.quote && [o, ...childrenOf(o)].some((p) => hasOrder(p) && p.order.provider === key),
    };
  });
  const orders = ordered.map((o) => {
    const status = poStatus(o);
    const arrived =
      o.order.invoices?.map((nf) => nf.entered_at).sort()[0] ?? o.order.conferences?.map((c) => c.at).sort()[0] ?? null;
    const concluded = status === 8 || status === 9;
    return {
      uuid: uuidOf(o.n),
      code: o.code,
      description: o.description,
      status,
      status_label: purchaseOrderStatusLabel(o),
      date: o.order.date.slice(0, 10),
      forecast: o.order.forecast ?? null,
      total: financialTotal(poLines(o)),
      open: [3, 6, 7].includes(status),
      concluded,
      on_time: concluded && o.order.forecast && arrived ? arrived.slice(0, 10) <= o.order.forecast.slice(0, 10) : null,
    };
  });
  const byDate = <T extends { date: string }>(rows: T[]) => [...rows].sort((a, b) => b.date.localeCompare(a.date));
  return {
    stats: {
      invited: quotations.length,
      answered: quotations.filter((q) => q.answered).length,
      won: quotations.filter((q) => q.won).length,
      open_orders: orders.filter((o) => o.open).length,
      concluded_orders: orders.filter((o) => o.concluded).length,
      on_time: orders.filter((o) => o.on_time === true).length,
      deliveries: orders.filter((o) => o.on_time !== null).length,
    },
    quotations: byDate(quotations),
    orders: byDate(orders),
  };
}

const poItemUuid = (o: OrderedPurchase, index: number) => `${uuidOf(o.n)}-it${index}`;
const poItemName = (item: DemoPurchaseOrderItem) => item.product ?? item.description;

/** 29/12/2026 (front oficial): os totais da Ordem — o total a pagar é o que as parcelas somam. */
const poTotals = (o: OrderedPurchase) => orderTotals(poLines(o), o.order.payment?.expenses);

/** O total a pagar mudou: as parcelas em aberto acompanham na mesma proporção, com os mesmos vencimentos. */
function fitInstallments(o: OrderedPurchase) {
  const payment = o.order.payment;
  if (!payment) return;
  const paid = payment.installments.filter((row) => row.status === 'paid');
  const open = payment.installments.filter((row) => row.status !== 'paid');
  const rest = round2(poTotals(o).payable - paid.reduce((sum, row) => sum + row.value, 0));
  o.order.payment = { ...payment, installments: [...paid, ...scaleInstallments(open, rest)] };
}

/** IBS e CBS estimados das linhas (a quantidade pedida), pelo cálculo de demonstração. */
const orderTaxLines = (o: OrderedPurchase): OrderTaxLine[] =>
  demoOrderTaxLines(
    o.order.items.map((item, index) => ({
      item_uuid: poItemUuid(o, index),
      name: poItemName(item),
      product_uuid: purchaseProduct(item.product ?? item.description)?.uuid ?? null,
      operation_uuid: poItemOperation(o, item),
      total: round2(item.quantity * item.unitPrice),
      bonus: !demoOperationGeneratesFinancial(poItemOperation(o, item)),
    }))
  );

/** Calcula (ou recalcula) a estimativa e ajusta as parcelas ao novo total a pagar. */
function estimateOrderTaxes(o: DemoPurchase, at: string) {
  if (!hasOrder(o)) return;
  o.order.taxes = { at, lines: orderTaxLines(o) };
  fitInstallments(o);
}

/** 02/12/2026 (leva 2): onde nasce o custo de cada linha da Ordem. */
const poCostMode = (o: OrderedPurchase, item: DemoPurchaseOrderItem) => itemCostMode(poItemOperation(o, item), item.product);

/** Linhas da Ordem para "Vincular nota" e "Conferência física" (regras de `purchaseOrderReceiving.ts`). */
function poReceivingLines(o: OrderedPurchase): (ReceivingLine & { cost_mode: LineCostMode })[] {
  return o.order.items.map((item, index) => ({
    uuid: poItemUuid(o, index),
    product: poItemName(item),
    operation_uuid: poItemOperation(o, item),
    quantity: item.quantity,
    received_quantity: poReceived(o, index),
    cancelled: poCancelled(o, index),
    cancelled_quantity: poCancelledQuantity(o, index),
    unit_price: item.unitPrice,
    generates_financial: demoOperationGeneratesFinancial(poItemOperation(o, item)),
    cost_mode: poCostMode(o, item),
  }));
}

/** 29/12/2026: as linhas com o tipo (produto, serviço, frete), para o saldo por documento e o CT-e. */
const poGroupedLines = (o: OrderedPurchase) =>
  poReceivingLines(o).map((line) => ({ ...line, group: demoLineGroup(line.operation_uuid) }));

/** Quem cuida da compra: o da Ordem, quando mudou, ou o do objeto. */
const poResponsible = (o: OrderedPurchase): Person | null => (o.order.responsible === undefined ? o.responsible : o.order.responsible);

/** Pagamento como a tela lê: a forma do cadastro (da condição escrita, nas ordens antigas), também por parcela. */
function paymentView(payment: DemoPayment | undefined) {
  if (!payment) return null;
  const method = payment.payment_method !== undefined ? payment.payment_method : paymentMethodOfText(payment.condition);
  return {
    ...payment,
    payment_method: method,
    installments: payment.installments.map((row) => ({ ...row, payment_method: row.payment_method ?? method })),
  };
}

// 29/12/2026: a Ordem 0028 (adubo com linha de frete) já nasce com a estimativa; as outras têm "Calcular estimativa".
estimateOrderTaxes(PURCHASES.find((o) => o.n === 28) as DemoPurchase, '2026-12-02T08:00:00');

/** Nota como a tela lê (com os itens vinculados: linha, quantidade e preço da nota). */
const invoiceView = (o: OrderedPurchase, nf: DemoInvoice) => ({
  uuid: nf.uuid,
  issuer: nf.issuer,
  number: nf.number,
  series: nf.series,
  issued_at: nf.issued_at,
  entered_at: nf.entered_at,
  value: nf.value,
  items: (nf.items ?? []).map((row) => ({
    item_uuid: poItemUuid(o, row.index),
    name: o.order.items[row.index] ? poItemName(o.order.items[row.index]) : '—',
    quantity: row.quantity,
    unit_price: row.unitPrice,
  })),
});

function purchaseOrderDetail(o: OrderedPurchase) {
  const round = poStatus(o) === STANDALONE_ORDER_STATUS.awaitingApproval ? o.order.approval : undefined;
  const delivery = o.order.delivery ?? o.delivery;
  const pending = round?.reason === 'invoice' ? o.order.pendingInvoice : undefined;
  // 08/12/2026: as Ordens que o mesmo pedido gerou (o pai e os filhos por fornecedor), para o aviso "Esta
  // solicitação gerou N ordens" com o link de cada uma. Só quando são duas ou mais.
  const head = parentOf(o) ?? o;
  const family = [head, ...childrenOf(head)].filter(hasOrder);
  const totals = poTotals(o);
  return {
    ...purchaseOrderSummary(o),
    // 29/12/2026 (front oficial): safra, responsável, previsão original, impostos estimados, saldo cancelado e CT-e.
    harvest: demoHarvestRef(o.order.harvest_uuid),
    responsible: poResponsible(o),
    original_forecast: o.order.originalForecast ?? null,
    taxes: o.order.taxes ?? null,
    canceled_total: totals.canceled,
    payable_taxes: totals.taxes,
    bonus_total: totals.bonus,
    ctes: o.order.ctes ?? [],
    sibling_orders:
      family.length > 1
        ? {
            born: head.born,
            orders: family.map((po) => ({ uuid: uuidOf(po.n), code: po.code, provider: PROVIDERS[po.order.provider].name })),
          }
        : null,
    // 02/12/2026 (decisão do dono): rodada de aprovação da avulsa, histórico e motivo da recusa. Leva 2:
    // a rodada também nasce da nota com preço acima da tolerância (`reason: 'invoice'`).
    approval: round
      ? {
          reason: round.reason ?? 'creation',
          requested_at: round.requested_at,
          value: round.value,
          operation_type: round.operation_type,
          band: round.band,
          required: round.required,
          approvers: round.approver_uuids.map(personRef),
          excluded: round.excluded_uuids.map(personRef),
          decisions: round.decisions.map((d) => ({ ...d, user: personRef(d.user_uuid) })),
          approved: approvalProgress(round.decisions, round.required).approved,
        }
      : null,
    approval_log: (o.order.approvalLog ?? []).map((d) => ({ ...d, user: personRef(d.user_uuid) })),
    rejection_note: o.order.rejectionNote ?? null,
    provider_contact: { email: PROVIDERS[o.order.provider].email, phone: PROVIDERS[o.order.provider].cellphone },
    delivery: delivery ? { ...delivery, carrier: delivery.carrier ?? null, note: delivery.note ?? null } : null,
    payment: paymentView(o.order.payment),
    invoices: (o.order.invoices ?? []).map((nf) => invoiceView(o, nf)),
    // Leva 2 (02/12/2026): a nota que espera a alçada por divergência de preço.
    pending_invoice: pending
      ? {
          number: pending.record.number,
          series: pending.record.series,
          issued_at: pending.record.issued_at,
          value: pending.record.value,
          divergences: pending.divergences.map((d) => ({
            item_uuid: poItemUuid(o, d.index),
            name: poItemName(o.order.items[d.index]),
            order_price: d.orderPrice,
            invoice_price: d.invoicePrice,
            diff_percent: d.diffPercent,
          })),
        }
      : null,
    conferences: (o.order.conferences ?? []).map((c) => ({
      uuid: c.uuid,
      checked_at: c.at,
      checked_by: c.by,
      note: c.note ?? null,
      items: c.items.map((row) => ({
        item_uuid: poItemUuid(o, row.index),
        name: poItemName(o.order.items[row.index]),
        quantity: row.quantity,
        concluded: row.concluded,
        balance_before: row.balanceBefore ?? null,
      })),
    })),
    items: o.order.items.map((item, index) => {
      // Leva 2 (02/12/2026): onde nasce o custo e o rateio (só item sem armazém e serviço).
      const mode = poCostMode(o, item);
      const cost = itemApportionment(mode, poItemOperation(o, item), item.product, o.farm.uuid, item.apportionment);
      return {
        uuid: poItemUuid(o, index),
        description: item.description,
        product: item.product ?? null,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        total: round2(item.quantity * item.unitPrice),
        received_quantity: poReceived(o, index),
        cancelled: poCancelled(o, index),
        cancelled_quantity: poCancelledQuantity(o, index),
        group: demoLineGroup(poItemOperation(o, item)),
        request_item_uuid: item.requestItemUuid ?? null,
        // Onda 5 (02/12): Operação da linha e se ela gera financeiro (bonificação não gera).
        operation: demoOperationRef(poItemOperation(o, item)),
        generates_financial: demoOperationGeneratesFinancial(poItemOperation(o, item)),
        cost_mode: mode,
        apportionment: cost.rows,
        apportionment_adjusted: cost.adjusted,
      };
    }),
    stage_history: stageHistoryOf(o),
    // Onda F7b da fila fiscal (03/12/2026): os títulos a pagar da Ordem (das notas e do "Gerar financeiro").
    payables: FISCAL_PROTOTYPE ? demoPayablesOfOrder(uuidOf(o.n)) : [],
  };
}

const poItemIndex = (o: OrderedPurchase, itemUuid: string) =>
  o.order.items.findIndex((_, index) => poItemUuid(o, index) === itemUuid);

/** Soma `receive` (por uuid da linha) ao recebido; a Ordem fica efetuada e, sem saldo, recebida (8). */
function receiveOnOrder(o: OrderedPurchase, receive: Record<string, number>) {
  const received = { ...(o.order.received ?? {}) };
  Object.entries(receive).forEach(([itemUuid, quantity]) => {
    const index = poItemIndex(o, itemUuid);
    if (index < 0 || !(quantity > 0)) return;
    // 29/12/2026: nunca passa do pedido menos o saldo já cancelado.
    received[index] = Math.min(
      o.order.items[index].quantity - (o.order.cancelledQty?.[index] ?? 0),
      (received[index] ?? 0) + quantity
    );
  });
  o.order.received = received;
  if (poStatus(o) === 6 && Object.values(receive).some((quantity) => quantity > 0)) o.order.status = 7;
  settlePurchaseOrder(o);
}

/** Vincula a nota: grava o vínculo nota × linha e baixa o saldo ("Parcialmente recebida" enquanto houver). */
function linkInvoiceOnOrder(o: OrderedPurchase, record: DemoInvoice, user: Person) {
  const receive = Object.fromEntries((record.items ?? []).map((row) => [poItemUuid(o, row.index), 0]));
  (record.items ?? []).forEach((row) => {
    receive[poItemUuid(o, row.index)] += row.quantity;
  });
  o.order.invoices = [...(o.order.invoices ?? []), record];
  o.nfe = record.number;
  receiveOnOrder(o, receive);
  o.movements.push({
    status: o.order.status,
    user,
    at: new Date().toISOString(),
    elapsed: '',
    justify: `NF ${record.number} vinculada${o.order.status === 8 ? '; recebimento concluído.' : '; recebimento parcial.'}`,
  });
}

/** Motivos de bloqueio do "Vincular nota" (o servidor confere de novo o que a tela mostrou). */
const INVOICE_BLOCK_MESSAGE: Record<InvoiceBlockReason, string> = {
  supplier: 'Fornecedor da nota diferente do da ordem: não dá para vincular.',
  duplicate: 'Esta nota (número e série) já está vinculada à ordem.',
  unmatched: 'Item da nota sem linha de mesmo produto e operação na ordem.',
  overBalance: 'Item da nota acima do saldo da linha.',
  empty: 'Informe a quantidade de ao menos um item da nota.',
};

/** Sem saldo (tudo recebido ou cancelado) e algo recebido ⇒ Compra Recebida (8). */
function settlePurchaseOrder(o: OrderedPurchase) {
  const open = poLines(o).some((line) => lineBalance(line) > 0);
  if (!open) o.order.status = o.order.items.some((_, index) => poReceived(o, index) > 0) ? 8 : 10;
}

// ---- Decisão do dono (02/12/2026): a avulsa acima da aprovação automática passa pela alçada -------
// Mesma regra da Cotação (`finishDecision`): tipo de operação da Ordem, faixa pelo TOTAL FINANCEIRO (sem
// a bonificação), aprovadores da faixa que controlam a fazenda, ordem pela hierarquia e a 2ª aprovação
// pelo encarregado de quem aprovou (`canDecideApprovalNow`). Sem ciência (a avulsa não tem cotação).
// Situação: `nextStandaloneOrderStatus` (3 aguardando aprovação → 6 ativa, ou 5 recusada).

/**
 * Entrada da decisão da avulsa: o perfil do Fluxo de compra (um por contratante), a soma do prazo e quem cria a
 * ordem (29/12/2026: não aprova a própria compra na 1ª aprovação).
 */
function standaloneDecisionInput(
  value: number,
  operationUuid: string | null | undefined,
  farmUuid: string,
  requesterUuid: string = ME.uuid
): FinishDecisionInput {
  const flow = purchaseParameters.flow();
  return {
    profile: flow.profile,
    value,
    approvedInWindow: autoApprovedInWindow(),
    auto: flow.auto_approval,
    rules: purchaseParameters.approvalRules(),
    operationTypeUuid: demoOperationTypeOf(operationUuid)?.uuid,
    farmUuid,
    approvers: purchaseParameters.approvers(),
    requesterUuid,
  };
}

/** Faixa da alçada do tipo (para mostrar), quando a decisão achou uma. */
function standaloneBand(operationUuid: string | null | undefined, tierIndex: number) {
  const type = demoOperationTypeOf(operationUuid);
  const rule = purchaseParameters.approvalRules().find((r) => r.operation_type_uuid === type?.uuid);
  return rule && tierIndex >= 0 ? bandRange(rule.tiers, tierIndex) : null;
}

/** Prévia do caminho (a tela mostra antes de salvar); a criação aplica a mesma decisão. */
function standalonePreview(value: number, operationUuid: string | null | undefined, farmUuid: string) {
  const decision = finishDecision(standaloneDecisionInput(value, operationUuid, farmUuid));
  const flow = purchaseParameters.flow();
  return {
    route: decision.route,
    value,
    profile: flow.profile,
    auto: { ...flow.auto_approval, used: autoApprovedInWindow() },
    operation_type: demoOperationTypeOf(operationUuid),
    band: standaloneBand(operationUuid, decision.tierIndex),
    required: decision.required,
    approvers: decision.approver_uuids.map(personRef),
    excluded: excludedRefs(decision),
  };
}

// ---- Onda F10 da fila fiscal (03/12/2026): simulador de aprovação e compras aguardando aprovação -----------

/**
 * Simulador das parametrizações (ESP-24, regra 6): o que aconteceria com uma compra de `value` do tipo de
 * operação, na fazenda e na data — as faixas e as alçadas EM VIGOR NA DATA e a MESMA decisão do envio
 * (`simulateApproval` chama `finishDecision`, como a Cotação e a avulsa). A ciência aparece à parte e não
 * conta como aprovação.
 */
function approvalSimulation(
  value: number,
  operationTypeUuid: string,
  farmUuid: string,
  on: string,
  kind: ApprovalSimulationKind = 'quotation',
  requesterUuid: string = ME.uuid
) {
  const flow = purchaseParameters.flow();
  const registry = purchaseParameters.approvers();
  const simulation = simulateApproval({
    kind,
    requesterUuid,
    value,
    on,
    operationTypeUuid,
    farmUuid,
    profile: flow.profile,
    auto: flow.auto_approval,
    approvers: purchaseParameters.approvers(),
    ruleVersions: purchaseParameters.approvalRuleVersions(),
    quoteBandVersions: purchaseParameters.quoteBandVersions(),
    approvedRows: autoApprovedRows(),
  });
  const { decision } = simulation;
  return {
    kind,
    requester: personRef(requesterUuid),
    route: decision.route,
    value,
    on,
    profile: flow.profile,
    auto: { ...flow.auto_approval, used: simulation.window.used, start: simulation.window.start },
    band: simulation.band,
    required: decision.required,
    // 29/12/2026: na dupla aprovação, quem não tem encarregado acima não começa ("sem encarregado").
    approvers: decision.approver_uuids.map((uuid) => ({
      ...personRef(uuid),
      has_chain: hasSupervisorChain(registry, uuid, decision.required - 1),
    })),
    excluded: excludedRefs(decision),
    quotes_required: simulation.quotesRequired,
    science: simulation.science,
    science_by: simulation.scienceBy.map(personRef),
    science_counts_as_approval: simulation.scienceCountsAsApproval,
    rules_from: simulation.rulesFrom,
  };
}

/** Uma compra aguardando aprovação agora, com quem está na vez (o aviso do sino vai só para essas pessoas). */
export interface DemoAwaitingApproval {
  uuid: string;
  kind: 'quotation' | 'order';
  code: string;
  /** Fornecedor da Ordem; na Cotação, a fazenda. */
  partner: string;
  value: number;
  requested_at: string;
  turn_uuids: string[];
}

/** Compras aguardando aprovação agora (Cotações e Ordens avulsas). Mudar as alçadas não mexe nelas. */
export function demoPurchasesAwaitingApproval(): DemoAwaitingApproval[] {
  const approvers = purchaseParameters.approvers();
  // A vez (`approvalTurn`): a 1ª aprovação é de um aprovador liberado da faixa; a 2ª, do encarregado de quem aprovou.
  const turnOf = (round: Parameters<typeof approvalTurn>[0]) => {
    const turn = approvalTurn(round, approvers);
    return turn.kind === 'done' ? [] : turn.approvers;
  };
  return PURCHASES.flatMap((o): DemoAwaitingApproval[] => {
    const quoteRound = o.quote?.approval;
    // 29/12/2026: também a proposta de itens pendentes ("Seguir com fornecedor"), com o pedido já em Ordem.
    if (isQuoteDeciding(o) && o.quote?.stored === 'aguardando_aprovacao' && quoteRound) {
      return [
        {
          uuid: uuidOf(o.n),
          kind: 'quotation',
          code: o.code,
          partner: o.farm.description,
          value: quoteRound.value,
          requested_at: quoteRound.requested_at,
          turn_uuids: turnOf(quoteRound),
        },
      ];
    }
    if (hasOrder(o) && poStatus(o) === STANDALONE_ORDER_STATUS.awaitingApproval && o.order.approval) {
      const round = o.order.approval;
      return [
        {
          uuid: uuidOf(o.n),
          kind: 'order',
          code: o.code,
          partner: PROVIDERS[o.order.provider].name,
          value: round.value,
          requested_at: round.requested_at,
          turn_uuids: turnOf(round),
        },
      ];
    }
    return [];
  });
}

/** A pessoa é aprovadora de uma compra que espera aprovação agora? (29/12/2026: não pode ser excluída.) */
function isDecidingNow(userUuid: string): boolean {
  return PURCHASES.some((o) => {
    const quoteRound =
      isQuoteDeciding(o) && o.quote?.stored === 'aguardando_aprovacao' ? o.quote.approval : undefined;
    const orderRound =
      hasOrder(o) && poStatus(o) === STANDALONE_ORDER_STATUS.awaitingApproval ? o.order.approval : undefined;
    return [quoteRound, orderRound].some((round) => round?.approver_uuids.includes(userUuid));
  });
}

/** "Aprovar como" / "Recusar como" na avulsa: só quem está na vez; completa ⇒ ativa; recusa ⇒ recusada. */
function decideStandaloneApproval(o: OrderedPurchase, userUuid: string, decision: 'approved' | 'rejected', note?: string) {
  const state = o.order;
  const round = state.approval;
  if (
    poStatus(o) !== STANDALONE_ORDER_STATUS.awaitingApproval ||
    !round ||
    !canDecideApprovalNow(round, purchaseParameters.approvers(), userUuid)
  ) {
    return false;
  }
  const entry = { user_uuid: userUuid, decision, at: entryNow(), note: note || null };
  round.decisions.push(entry);
  state.approvalLog = [...(state.approvalLog ?? []), entry];
  const progress = approvalProgress(round.decisions, round.required);
  // Leva 2 (02/12/2026): a rodada da divergência de preço da nota. Completa, a nota é vinculada (o saldo
  // baixa); recusada, a nota NÃO é vinculada. Nos dois casos a Ordem volta à situação de antes (a compra).
  if (round.reason === 'invoice') {
    if (!progress.rejected && !progress.complete) return true;
    const pending = state.pendingInvoice;
    state.status = state.previousStatus ?? 6;
    state.approval = undefined;
    state.pendingInvoice = undefined;
    state.previousStatus = undefined;
    const by = personRef(userUuid);
    if (progress.rejected) {
      o.movements.push({
        status: state.status,
        user: by,
        at: entry.at,
        elapsed: '',
        justify: `Divergência de preço recusada na alçada: nota ${pending?.record.number ?? ''} não vinculada. ${note ?? ''}`.trim(),
      });
    } else if (pending) {
      linkInvoiceOnOrder(o, pending.record, by);
    }
    return true;
  }
  const next = nextStandaloneOrderStatus(
    poStatus(o),
    progress.rejected ? { type: 'reject' } : { type: 'approve', complete: progress.complete }
  );
  if (next === null) return false;
  state.status = next;
  if (next !== STANDALONE_ORDER_STATUS.awaitingApproval) state.approval = undefined;
  if (progress.rejected) state.rejectionNote = note;
  o.movements.push({
    status: next,
    user: personRef(userUuid),
    at: entry.at,
    elapsed: '',
    justify: progress.rejected ? `Recusada na alçada: ${note ?? ''}` : decision === 'approved' ? 'Aprovada na alçada.' : undefined,
  });
  return true;
}

function entryNow() {
  return new Date().toISOString();
}

/**
 * Divergência de preço da nota (premissas PR-5 e PR-6): a alçada do tipo de operação da Ordem, pelo total
 * financeiro com os preços da nota nas linhas que vieram nela, sem a aprovação automática e em qualquer perfil.
 * A Ordem espera a alçada (`reason: 'invoice'`) com a nota guardada; o saldo só baixa quando aprovada
 * (`decideStandaloneApproval`). Devolve a frase da recusa (sem alçada ou sem aprovador) ou `null`. Usada pelo
 * "Vincular nota" antigo e pela nota de entrada da onda F7a (um só caminho).
 */
function sendInvoiceToApproval(
  o: OrderedPurchase,
  record: DemoInvoice,
  notePrice: Map<string, number>,
  divergences: { line_uuid: string; invoice_price: number; diff_percent: number }[],
  user: Person
): string | null {
  const lines = poReceivingLines(o);
  const value = round2(
    lines
      .filter((line) => lineIsFinancial(line))
      .reduce((sum, line) => sum + line.quantity * (notePrice.get(line.uuid) ?? line.unit_price), 0)
  );
  const flow = purchaseParameters.flow();
  const decision = finishDecision({
    ...standaloneDecisionInput(value, o.operation_uuid, o.farm.uuid),
    profile: 'padrao',
    auto: { ...flow.auto_approval, value: 0 },
  });
  if (decision.route !== 'approval') {
    if (decision.route === 'aboveLimit') return ABOVE_LIMIT_MESSAGE;
    return decision.route === 'noRule'
      ? 'Divergência de preço sem alçada para o tipo de operação da ordem: cadastre a alçada ou peça a nota com o preço combinado.'
      : `Divergência de preço sem aprovador da alçada na ${o.farm.description}: ajuste a alçada ou peça a nota com o preço combinado.`;
  }
  const now = new Date().toISOString();
  o.order.previousStatus = poStatus(o);
  o.order.status = STANDALONE_ORDER_STATUS.awaitingApproval;
  o.order.approval = {
    reason: 'invoice',
    requested_at: now,
    value,
    operation_type: demoOperationTypeOf(o.operation_uuid),
    band: standaloneBand(o.operation_uuid, decision.tierIndex) ?? { from: null, to: null },
    required: decision.required,
    approver_uuids: decision.approver_uuids,
    excluded_uuids: decision.excluded_uuids,
    decisions: [],
  };
  o.order.pendingInvoice = {
    record,
    divergences: divergences.map((d) => {
      const index = poItemIndex(o, d.line_uuid);
      return { index, orderPrice: o.order.items[index]?.unitPrice ?? 0, invoicePrice: d.invoice_price, diffPercent: d.diff_percent };
    }),
  };
  o.movements.push({
    status: STANDALONE_ORDER_STATUS.awaitingApproval,
    user,
    at: now,
    elapsed: '',
    justify: `NF ${record.number} com preço acima da tolerância: aguardando a alçada (${decision.required} aprovação(ões)).`,
  });
  return null;
}

// ---- Onda F7a da fila fiscal (03/12/2026): a nota de entrada por conferência (`receivedDocumentsDemo.ts`) -------
// A Ordem continua a FONTE ÚNICA do saldo: a nota de entrada lê as ordens em aberto do fornecedor (linhas com
// saldo, Operação, onde nasce o custo e o rateio herdado), vincula a nota pelo mesmo caminho do "Vincular nota"
// (`linkInvoiceOnOrder`, ou a alçada com `sendInvoiceToApproval`) e lê de volta a situação (vinculada ou
// esperando a alçada) pelo `document_uuid` gravado na nota da Ordem.

/** Fornecedor para a nota de entrada: uuid, nome e CNPJ/CPF fictício (o documento vem do XML). */
export interface DemoEntryProvider {
  uuid: string;
  name: string;
  document: string;
}

export function demoEntryProviders(): DemoEntryProvider[] {
  return activeProviders().map((p) => ({ uuid: p.uuid, name: p.name, document: p.document }));
}

/** Linha da Ordem como a nota de entrada lê (C-12 e C-17). */
export interface DemoEntryOrderLine extends ReceivingLine {
  index: number;
  description: string;
  cost_mode: LineCostMode;
  operation: { uuid: string; name: string } | null;
  /** 29/12/2026: imposto previsto na Ordem para a quantidade pedida; `null` = sem cálculo. */
  taxes: OrderTaxLine | null;
  /** Rateio da linha (o ajustado na aprovação ou o que nasce dos padrões); vazio no item de armazém. */
  apportionment: { category: { uuid: string; name: string } | null; cost_center: { uuid: string; name: string } | null; percent: number }[];
}

export interface DemoEntryOrder {
  uuid: string;
  code: string;
  status: number;
  provider_uuid: string;
  provider_name: string;
  farm: Farm;
  operation: { uuid: string; name: string } | null;
  cancelled: boolean;
  /** Em aberto para receber nota (aguardando a compra ou parcialmente recebida). */
  open: boolean;
  lines: DemoEntryOrderLine[];
  installments: { seq: number; due_date: string; value: number; status: 'open' | 'paid' }[];
  /** Notas já vinculadas (para não vincular a mesma duas vezes). */
  existing: { number: string; series: string }[];
  total: number;
}

function entryOrderOf(o: OrderedPurchase): DemoEntryOrder {
  const lines = poReceivingLines(o);
  return {
    uuid: uuidOf(o.n),
    code: o.code,
    status: poStatus(o),
    provider_uuid: PROVIDERS[o.order.provider].uuid,
    provider_name: PROVIDERS[o.order.provider].name,
    farm: o.farm,
    operation: demoOperationRef(o.operation_uuid),
    cancelled: poStatus(o) === 10,
    open: [6, 7].includes(poStatus(o)),
    lines: lines.map((line, index) => {
      const item = o.order.items[index];
      const cost = itemApportionment(line.cost_mode, line.operation_uuid, item.product, o.farm.uuid, item.apportionment);
      return {
        ...line,
        index,
        description: item.description,
        operation: demoOperationRef(line.operation_uuid),
        // 29/12/2026: o imposto previsto da linha (a nota de entrada compara com o que veio).
        taxes: o.order.taxes?.lines[index] ?? null,
        apportionment: cost.rows.map((row) => ({
          category: row.category ? { uuid: row.category.uuid, name: row.category.name } : null,
          cost_center: row.cost_center ? { uuid: row.cost_center.uuid, name: row.cost_center.name } : null,
          percent: row.percent,
        })),
      };
    }),
    installments: (o.order.payment?.installments ?? []).map((row) => ({ ...row })),
    existing: (o.order.invoices ?? []).map((nf) => ({ number: nf.number, series: nf.series })),
    total: financialTotal(lines),
  };
}

/** A Ordem pelo uuid, como a nota de entrada lê; `null` quando não é Ordem. */
export function demoEntryOrder(uuid: string): DemoEntryOrder | null {
  const o = byUuid(uuid);
  return o && hasOrder(o) ? entryOrderOf(o) : null;
}

/** Ordens em aberto do fornecedor (a sugestão da nota de entrada), da mais antiga para a mais nova. */
export function demoEntryOpenOrders(providerUuid: string): DemoEntryOrder[] {
  return PURCHASES.filter(hasOrder)
    .filter((o) => PROVIDERS[o.order.provider].uuid === providerUuid && [6, 7].includes(poStatus(o)))
    .sort((a, b) => a.order.date.localeCompare(b.order.date))
    .map(entryOrderOf);
}

/** Produto do catálogo de compras (armazém, tipo fiscal, categoria e centro padrão); `null` fora dele. */
export function demoEntryCatalogProduct(name: string | null | undefined): {
  name: string;
  product_type: FiscalProductType;
  warehouse: boolean;
  category_uuid: string | null;
} | null {
  const product = purchaseProduct(name);
  if (!product || !product.product_type) return null;
  return { name: product.name, product_type: product.product_type, warehouse: product.warehouse, category_uuid: product.category };
}

/**
 * Rateio que nasce dos padrões para um item SEM ordem (ESP-19, regra 4; ESP-30, regra 5): categoria da Operação
 * → do produto; centro do produto (da fazenda) → rateio padrão da categoria → centro padrão da fazenda.
 */
export function demoEntryDefaultShares(
  operationUuid: string | null,
  product: string | null,
  farmUuid: string
): { category: { uuid: string; name: string } | null; cost_center: { uuid: string; name: string } | null; percent: number; origin: string | null }[] {
  const known = purchaseProduct(product);
  const categoryRef = (uuid: string | null | undefined) => {
    const found = demoFinancialCategory(uuid);
    return found ? { ...found } : null;
  };
  return bornApportionment(
    {
      operation: categoryRef(demoOperationDefaultCategory(operationUuid)?.uuid),
      item: known
        ? { kind: 'product', category: categoryRef(known.category), cost_center: demoManagementCenterOfFarm(known.cost_center ?? null, farmUuid) }
        : null,
      categoryDefault: (categoryUuid) => demoCategoryDefaultShares(categoryUuid, farmUuid),
      farmCenter: demoManagementFarmDefaultCenter(farmUuid),
    },
    100
  ).map((line) => ({
    category: line.category ? { uuid: line.category.uuid, name: line.category.name } : null,
    cost_center: line.cost_center ? { uuid: line.cost_center.uuid, name: line.cost_center.name } : null,
    percent: line.percent,
    origin: line.origin,
  }));
}

export interface DemoEntryLinkInput {
  document_uuid: string;
  provider_uuid: string;
  number: string;
  series: string;
  issued_at: string;
  /** Itens que entram e baixam o saldo: linha da ordem, quantidade e preço da nota. */
  items: { line_uuid: string; quantity: number; unit_price: number }[];
  value: number;
  /**
   * Preço acima da ordem aceito na conferência. Não vai à alçada (decisão do dono, 04/12/2026, presunção 9): a nota
   * vincula na hora e a diferença fica registrada no trâmite da Ordem.
   */
  price_divergences: { line_uuid: string; invoice_price: number; diff_percent: number }[];
}

/**
 * Vincula a nota de entrada à Ordem (D-26: só a nota casada baixa o saldo) e baixa o saldo na hora; o preço acima
 * da ordem aceito fica registrado no trâmite. Devolve a situação ou a frase da recusa.
 */
export function demoLinkEntryInvoice(
  orderUuid: string,
  input: DemoEntryLinkInput
): { status: 'linked' } | { error: string } {
  const o = byUuid(orderUuid);
  if (!o || !hasOrder(o)) return { error: 'Ordem de compra não encontrada.' };
  if (![6, 7].includes(poStatus(o))) return { error: 'A ordem não está aguardando entrega.' };
  const record: DemoInvoice = {
    uuid: `demo-nf-${o.n}-${(o.order.invoices?.length ?? 0) + 1}`,
    issuer: PROVIDERS[providerKeyOf(input.provider_uuid) ?? o.order.provider].name,
    number: input.number,
    series: input.series || '1',
    issued_at: input.issued_at,
    entered_at: new Date().toISOString().slice(0, 10),
    value: round2(input.value),
    items: input.items
      .map((row) => ({ index: poItemIndex(o, row.line_uuid), quantity: row.quantity, unitPrice: row.unit_price }))
      .filter((row) => row.index >= 0),
    document_uuid: input.document_uuid,
  };
  linkInvoiceOnOrder(o, record, ME);
  if (input.price_divergences.length > 0) {
    const accepted = input.price_divergences
      .map((d) => {
        const item = o.order.items[poItemIndex(o, d.line_uuid)];
        const percent = `${d.diff_percent.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
        return item ? `${poItemName(item)} ${percent}` : percent;
      })
      .join('; ');
    const last = o.movements[o.movements.length - 1];
    if (last) last.justify = `${last.justify} Preço acima da ordem aceito na conferência: ${accepted}.`;
  }
  return { status: 'linked' };
}

/** Situação do documento na Ordem: nota vinculada, esperando a alçada ou nada (fonte única do saldo). */
export function demoEntryLinkState(
  documentUuid: string
): { state: 'linked' | 'awaiting_approval'; order: { uuid: string; code: string } } | null {
  for (const o of PURCHASES.filter(hasOrder)) {
    const order = { uuid: uuidOf(o.n), code: o.code };
    if ((o.order.invoices ?? []).some((nf) => nf.document_uuid === documentUuid)) return { state: 'linked', order };
    if (o.order.pendingInvoice?.record.document_uuid === documentUuid) return { state: 'awaiting_approval', order };
  }
  return null;
}

/** Ação da Ordem: devolve o detalhe; `run` que devolve um texto recusa com ele (422, `refuse`, mais abaixo). */
function orderAction(action: string, run: (o: OrderedPurchase, body: Record<string, any>) => string | void): MockRoute {
  return {
    method: 'post',
    pattern: new RegExp(`^/prototype/purchase-orders/([^/]+)/${action}$`),
    handler: ({ match, body }) => {
      const o = byUuid(match[1]);
      if (!o || !hasOrder(o)) return { status: 404, body: null };
      const refused = run(o, parseBody(body));
      return refused ? refuse(refused) : { body: purchaseOrderDetail(o) };
    },
  };
}

// ---- 29/12/2026 (front oficial): regras da Ordem com a MESMA frase da tela -------------------------------------

const FLOW_TEXTS = languageRequestPurchases.requestPurchase.form.prototype.orderFlow;
const REFUSALS = FLOW_TEXTS.refusals;
const isReceiving = (o: OrderedPurchase) => [6, 7].includes(poStatus(o));
/** CT-e que já baixaram alguma ordem (não aparecem de novo). */
const usedCtes = () => new Set(PURCHASES.filter(hasOrder).flatMap((o) => (o.order.ctes ?? []).map((cte) => cte.uuid)));
const orderMovement = (o: OrderedPurchase, justify: string) =>
  o.movements.push({ status: poStatus(o), user: ME, at: new Date().toISOString(), elapsed: '', justify });

/** Parcelas do envio: a parcela sem forma leva a do topo. */
const readInstallments = (rows: unknown, method: number | null): InstallmentRow[] =>
  (Array.isArray(rows) ? rows : []).map((row: Record<string, unknown>) => ({
    due_date: row.due_date ? String(row.due_date).slice(0, 10) : null,
    value: Number(row.value) || null,
    payment_method: row.payment_method === null || row.payment_method === undefined ? method : Number(row.payment_method),
  }));

/** O que impede gravar as parcelas, na frase da tela; `null` quando fecham com o total a pagar. */
function installmentsRefusal(rows: InstallmentRow[], total: number, orderDate: string): string | null {
  const problem = installmentsProblem(rows, total, orderDate);
  return problem ? installmentsProblemText(problem, REFUSALS, formatCurrencyBRL) : null;
}

const NO_LINE = { quantity: 0, received_quantity: 0, cancelled: false };

const storedInstallments = (rows: InstallmentRow[]): DemoPayment['installments'] =>
  rows.map((row, index) => ({
    seq: index + 1,
    due_date: row.due_date as string,
    value: row.value as number,
    status: 'open' as const,
    payment_method: row.payment_method ?? null,
  }));

const METHOD_TEXTS = languageRequestQuotations.requestQuotation.paymentMethodOptions;
const paymentMethodLabel = (method: number | null) =>
  method === null
    ? ''
    : ([METHOD_TEXTS.aVista, METHOD_TEXTS.boleto, METHOD_TEXTS.cartao, METHOD_TEXTS.pix, METHOD_TEXTS.cheque][method] ?? '');

const readExpenses = (raw: Record<string, unknown> | undefined) => ({
  freight: Number(raw?.freight) || 0,
  insurance: Number(raw?.insurance) || 0,
  other: Number(raw?.other) || 0,
});

/** Itens da avulsa como a Ordem guarda (Onda 5: cada item com a sua Operação). */
const readStandaloneItems = (items: unknown, operationUuid: string | null): DemoPurchaseOrderItem[] =>
  (Array.isArray(items) ? items : []).map(
    (item: { description: string; quantity: number; unit_price: number; operation_uuid?: string | null }) => ({
      description: String(item.description),
      // Leva 2 (02/12/2026): a descrição com o nome exato de um produto de demonstração vira o produto
      // (armazém ou não); senão, vale o "movimenta estoque" do Tipo da operação (premissa).
      product: catalogProduct(String(item.description)),
      quantity: Number(item.quantity),
      unitPrice: Number(item.unit_price) || 0,
      operation_uuid: item.operation_uuid && item.operation_uuid !== operationUuid ? item.operation_uuid : null,
    })
  );

/** IBS/CBS, total a pagar e as ordens que a avulsa gera (a prévia da tela e a criação usam a mesma conta). */
function standaloneEstimate(items: DemoPurchaseOrderItem[], operationUuid: string | null, expenses: DemoPayment['expenses']) {
  const operationOf = (item: DemoPurchaseOrderItem) => item.operation_uuid ?? operationUuid;
  const taxes = demoOrderTaxLines(
    items.map((item, index) => ({
      item_uuid: String(index),
      name: poItemName(item),
      product_uuid: purchaseProduct(item.product ?? item.description)?.uuid ?? null,
      operation_uuid: operationOf(item),
      total: round2(item.quantity * item.unitPrice),
      bonus: !demoOperationGeneratesFinancial(operationOf(item)),
    }))
  );
  const lines = items.map((item, index) => ({
    quantity: item.quantity,
    unit_price: item.unitPrice,
    received_quantity: 0,
    cancelled: false,
    generates_financial: demoOperationGeneratesFinancial(operationOf(item)),
    tax_value: taxes[index].total,
  }));
  const totals = orderTotals(lines, expenses);
  const orders = splitStandaloneLines(items.map((item) => demoLineGroup(operationOf(item)))).map((part, position) => ({
    group: part.group,
    item_indexes: part.indexes,
    // As despesas do cabeçalho ficam na primeira ordem (a de produto).
    payable: orderTotals(part.indexes.map((index) => lines[index]), position === 0 ? expenses : null).payable,
  }));
  return { taxes, totals, orders };
}

/**
 * Avulsa com produto e serviço: `o` fica com os produtos (e o frete e as despesas) e nasce a "-2" com os serviços.
 * A Operação da ordem fica na do tipo dela; a outra leva a da primeira linha. Cada parcela é repartida na proporção
 * do total a pagar. A alçada é a da compra inteira: as duas levam a mesma rodada, cada uma com as suas decisões.
 */
function splitStandaloneOrder(o: OrderedPurchase, parts: { item_indexes: number[]; payable: number }[], now: string) {
  const items = o.order.items.map((item) => ({ ...item, operation_uuid: poItemOperation(o, item) }));
  const requested = o.items;
  const headOperation = o.operation_uuid ?? null;
  const headPart = demoLineGroup(headOperation) === 'service' ? 1 : 0;
  const installmentsOf = o.order.payment ? splitInstallments(o.order.payment.installments, parts[0].payable) : null;
  const orders = parts.map((part, position): OrderedPurchase => {
    const own = part.item_indexes.map((index) => items[index]);
    const operation = position === headPart ? headOperation : (own[0].operation_uuid ?? headOperation);
    const target: OrderedPurchase =
      position === 0
        ? o
        : { ...o, n: o.n * 100 + 2, code: childCode(o.code, 2), parent: o.n, stages: [...o.stages], movements: [...o.movements], order: { ...o.order } };
    const payment = o.order.payment;
    return Object.assign(target, {
      operation_uuid: operation,
      type: legacyTypeOfOperationKind(demoOperationItemKind(operation)) ?? 'P',
      description: own.length > 1 ? `${own[0].description} e mais ${own.length - 1} item(ns)` : own[0].description,
      items: part.item_indexes.map((index) => requested[index]),
      order: {
        ...target.order,
        items: own.map((item) => ({ ...item, operation_uuid: item.operation_uuid === operation ? null : item.operation_uuid })),
        payment:
          payment && installmentsOf
            ? { ...payment, installments: installmentsOf[position], expenses: position === 0 ? payment.expenses : NO_EXPENSES }
            : undefined,
        approval: o.order.approval ? { ...o.order.approval, decisions: [] } : undefined,
      },
    });
  });
  orders.slice(1).forEach((child) => PURCHASES.push(child));
  orders.forEach((order) => {
    // A soma do prazo da aprovação automática conta cada ordem uma vez.
    if (order.order.autoApproved) order.order.autoApproved = { value: financialTotal(poLines(order)), at: now };
    estimateOrderTaxes(order, now);
  });
}

const FARMS = [SANTA_RITA, BOA_VISTA];

const purchaseOrderRoutes: MockRoute[] = [
  // Opções da Ordem avulsa (antes do detalhe `/{uuid}`, que também casaria "options").
  {
    method: 'get',
    pattern: /^\/prototype\/purchase-orders\/options$/,
    handler: () => ({
      body: {
        providers: activeProviders().map((p) => ({ uuid: p.uuid, name: p.name })),
        farms: FARMS,
        people: Object.values(DEMO_PEOPLE),
        // 29/12/2026 (front oficial): safras cadastradas (o campo mostra as ativas na data da compra).
        harvests: DEMO_PURCHASE_HARVESTS,
      },
    }),
  },
  // 29/12/2026: prévia dos impostos, do total a pagar e das ordens que a avulsa gera, com a conta da criação.
  {
    method: 'post',
    pattern: /^\/prototype\/purchase-orders\/standalone-preview$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const operationUuid = input.operation_uuid ? String(input.operation_uuid) : null;
      const estimate = standaloneEstimate(readStandaloneItems(input.items, operationUuid), operationUuid, readExpenses(input.expenses));
      return {
        body: {
          taxes: { at: new Date().toISOString(), lines: estimate.taxes },
          payable_taxes: estimate.totals.taxes,
          order_total: estimate.totals.payable,
          orders: estimate.orders,
        },
      };
    },
  },
  // 02/12/2026: prévia do caminho da avulsa (antes do detalhe `/{uuid}`, que também casaria o nome):
  // `?value=&operation_uuid=&farm_uuid=` → direto, aprovação automática, alçada ou bloqueada.
  {
    method: 'get',
    pattern: /^\/prototype\/purchase-orders\/approval-preview$/,
    handler: ({ params }) => {
      const farm = FARMS.find((f) => f.uuid === params.farm_uuid);
      if (!farm || !params.operation_uuid) return { status: 422, body: null, asError: true, message: 'Dados incompletos.' };
      return { body: standalonePreview(Number(params.value) || 0, String(params.operation_uuid), farm.uuid) };
    },
  },
  // Onda F10 da fila fiscal (03/12/2026): simulador das parametrizações —
  // `?value=&operation_type_uuid=&farm_uuid=&date=` (data padrão hoje), com as regras em vigor na data.
  ...(FISCAL_PROTOTYPE
    ? [
        {
          method: 'get',
          pattern: /^\/prototype\/purchase-orders\/approval-simulation$/,
          handler: ({ params }) => {
            const farm = FARMS.find((f) => f.uuid === params.farm_uuid);
            const on = typeof params.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : todayYmd();
            if (!farm || !params.operation_type_uuid) {
              return { status: 422, body: null, asError: true, message: 'Dados incompletos.' };
            }
            // 29/12/2026 (front oficial): só hoje ou adiante; origem e quem pede (padrão: Cotação e o usuário logado).
            if (on < todayYmd()) {
              return { status: 422, body: null, asError: true, message: 'Escolha hoje ou uma data futura.' };
            }
            const kind = params.kind === 'standalone' ? 'standalone' : 'quotation';
            const requester = Object.values(DEMO_PEOPLE).find((p) => p.uuid === params.requester_uuid) ?? ME;
            return {
              body: approvalSimulation(
                Number(params.value) || 0,
                String(params.operation_type_uuid),
                farm.uuid,
                on,
                kind,
                requester.uuid
              ),
            };
          },
        } satisfies MockRoute,
      ]
    : []),
  // Nova ordem avulsa (02/12/2026, objeto único): o objeto NASCE na etapa Ordem, com o código da sequência
  // comum (0032, 0033…). Dentro da aprovação automática (ou no Simples) nasce "Aguardando a Compra";
  // acima, "Aguardando aprovação" com a alçada; sem alçada para o tipo ou sem aprovador que possa começar
  // na fazenda, não cria (como a Cotação).
  {
    method: 'post',
    pattern: /^\/prototype\/purchase-orders$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const provider = providerKeyOf(input.provider_uuid);
      const farm = FARMS.find((f) => f.uuid === input.farm_uuid);
      if (!provider || !farm) return { status: 422, body: null };
      const operationUuid: string | null = input.operation_uuid ?? null;
      // Onda 5 (02/12): cada item com a sua Operação (a bonificação vai em outra linha).
      const items = readStandaloneItems(input.items, operationUuid);
      if (items.length === 0) return refuse(FLOW_TEXTS.standalone.itemsRequired);
      // Onda F1 da fila fiscal: produto fora dos tipos aceitos pela Operação da linha é recusado (mesma
      // mensagem da tela).
      const refused = productNotAcceptedMessage(
        items.map((item) => ({ description: item.description, operation_uuid: item.operation_uuid ?? operationUuid }))
      );
      if (refused) return { status: 422, body: null, asError: true, message: refused };
      // 29/12/2026 (front oficial): produto repetido com a mesma Operação, safra fora da data e parcelas que não
      // fecham com o total a pagar (itens, despesas e IBS/CBS) são recusados com a frase da tela.
      const now = new Date().toISOString();
      const repeated = repeatedItemPosition(
        items.map((item) => ({ description: item.description, operation_uuid: item.operation_uuid ?? operationUuid }))
      );
      if (repeated) return refuse(REFUSALS.duplicateItem.replace('{n}', String(repeated)));
      const harvestUuid = input.harvest_uuid ? String(input.harvest_uuid) : null;
      if (harvestUuid && !harvestsForDate(DEMO_PURCHASE_HARVESTS, now).some((harvest) => harvest.uuid === harvestUuid)) {
        return refuse(REFUSALS.harvestOutOfPeriod);
      }
      const expenses = readExpenses(input.payment?.expenses);
      const method = input.payment?.payment_method ?? null;
      const estimate = standaloneEstimate(items, operationUuid, expenses);
      const rows = readInstallments(input.payment?.installments, method);
      const wrong = installmentsRefusal(rows, estimate.totals.payable, now);
      if (wrong) return refuse(wrong);
      const payment: DemoPayment | undefined =
        rows.length > 0 || expenses.freight || expenses.insurance || expenses.other
          ? { condition: paymentMethodLabel(method), payment_method: method, installments: storedInstallments(rows), expenses }
          : undefined;
      const n = nextNumber();
      const o: OrderedPurchase = {
        n,
        code: pad4(n),
        stage: 'ordem',
        born: 'ordem',
        stages: [{ stage: 'ordem', at: now, user: ME }],
        operation_uuid: operationUuid,
        type: legacyTypeOfOperationKind(demoOperationItemKind(operationUuid)) ?? 'P',
        priority: 1,
        date: now.slice(0, 10),
        description: items.length > 1 ? `${items[0].description} e mais ${items.length - 1} item(ns)` : items[0]?.description ?? 'Ordem avulsa',
        justification: 'Ordem avulsa, sem solicitação nem cotação.',
        user: ME,
        responsible: ME,
        farm,
        duration: '',
        items: items.map((item) => ({
          description: item.description,
          product: item.product,
          quantity: item.quantity,
          amount: round2(item.quantity * item.unitPrice),
        })),
        movements: [],
        profile: purchaseParameters.flow().profile,
        buyer: ME,
        order: {
          provider,
          date: now.slice(0, 10),
          status: STANDALONE_ORDER_STATUS.active,
          forecast: input.delivery_forecast || undefined,
          // Entrega e pagamento combinados com o fornecedor (opcionais no formulário).
          delivery: input.delivery
            ? {
                freight_type: input.delivery.freight_type ?? null,
                place: String(input.delivery.place),
                carrier: input.delivery.carrier ?? undefined,
                needs_unloading: !!input.delivery.needs_unloading,
                note: input.delivery.note ?? undefined,
              }
            : undefined,
          payment,
          harvest_uuid: harvestUuid,
          items,
        },
      };
      // O valor que vale é o total FINANCEIRO (a bonificação fica fora), como na tela.
      const value = financialTotal(poLines(o));
      const decision = finishDecision(standaloneDecisionInput(value, operationUuid, farm.uuid));
      const status = nextStandaloneOrderStatus(null, { type: 'create', route: decision.route });
      if (status === null) {
        const type = demoOperationTypeOf(operationUuid);
        return {
          status: 422,
          body: null,
          asError: true,
          message:
            decision.route === 'aboveLimit'
              ? ABOVE_LIMIT_MESSAGE
              : decision.route === 'noRule'
              ? `Sem alçada de aprovação para o tipo de operação ${type?.name ?? 'da ordem'}.`
              : `Sem aprovadores da alçada na ${farm.description}: nenhum aprovador da faixa controla a fazenda (na dupla aprovação, com encarregado ativo).`,
        };
      }
      o.order.status = status;
      if (decision.route === 'auto') o.order.autoApproved = { value, at: now };
      if (decision.route === 'approval') {
        o.order.approval = {
          reason: 'creation',
          requested_at: now,
          value,
          operation_type: demoOperationTypeOf(operationUuid),
          band: standaloneBand(operationUuid, decision.tierIndex) ?? { from: null, to: null },
          required: decision.required,
          approver_uuids: decision.approver_uuids,
          excluded_uuids: decision.excluded_uuids,
          decisions: [],
        };
      }
      o.movements.push({
        status,
        user: ME,
        at: now,
        elapsed: '',
        justify:
          decision.route === 'approval'
            ? 'Ordem avulsa, sem solicitação nem cotação: aguardando a aprovação da alçada.'
            : 'Ordem avulsa, sem solicitação nem cotação.',
      });
      PURCHASES.push(o);
      // 29/12/2026: produto e serviço juntos viram duas ordens (a de serviço com o código "-2").
      if (estimate.orders.length > 1) splitStandaloneOrder(o, estimate.orders, now);
      else estimateOrderTaxes(o, now);
      return { status: 201, body: purchaseOrderDetail(o) };
    },
  },
  // 02/12/2026: aprovar ou recusar a avulsa que aguarda a alçada: `{ approver_uuid, note? }` (recusa com motivo).
  ...(['approve', 'reject'] as const).map(
    (action): MockRoute => ({
      method: 'post',
      pattern: new RegExp(`^/prototype/purchase-orders/([^/]+)/${action}$`),
      handler: ({ match, body }) => {
        const o = byUuid(match[1]);
        if (!o || !hasOrder(o)) return { status: 404, body: null };
        const input = parseBody(body);
        const note = String(input.note ?? '').trim() || undefined;
        if (action === 'reject' && !note) {
          return { status: 422, body: null, asError: true, message: 'Informe o motivo da recusa.' };
        }
        const done = decideStandaloneApproval(
          o,
          String(input.approver_uuid ?? ''),
          action === 'approve' ? 'approved' : 'rejected',
          note
        );
        if (!done) return { status: 422, body: null, asError: true, message: 'Aprovação não disponível para esta pessoa.' };
        return { body: purchaseOrderDetail(o) };
      },
    })
  ),
  // 29/12/2026 (front oficial), "Editar entrega": previsão, destino, transportadora, descarga e observação. O tipo de
  // frete foi combinado antes e não muda. A primeira previsão fica guardada ("Previsão original").
  // ~~"forecast" (só a data)~~.
  orderAction('delivery', (o, body) => {
    if (!isReceiving(o)) return REFUSALS.deliveryStage;
    const forecast = String(body.delivery_forecast ?? '').slice(0, 10) || undefined;
    if (forecast !== o.order.forecast) {
      o.order.originalForecast = o.order.originalForecast ?? o.order.forecast;
      o.order.forecast = forecast;
      if (forecast === o.order.originalForecast) o.order.originalForecast = undefined;
    }
    const text = (value: unknown, max: number) => String(value ?? '').trim().slice(0, max);
    o.order.delivery = {
      freight_type: (o.order.delivery ?? o.delivery)?.freight_type ?? null,
      place: text(body.place, 255),
      carrier: text(body.carrier, 255) || undefined,
      needs_unloading: !!body.needs_unloading,
      note: text(body.note, 2000) || undefined,
    };
    orderMovement(o, 'Entrega da ordem atualizada.');
  }),
  // "Editar parcelas": só aguardando a compra; a soma fecha com o total a pagar.
  orderAction('installments', (o, body) => {
    if (poStatus(o) !== 6) return REFUSALS.installmentsStage;
    const current = o.order.payment;
    const method = paymentView(current)?.payment_method ?? null;
    const rows = readInstallments(body.installments, method);
    const wrong = installmentsRefusal(rows, poTotals(o).payable, o.order.date);
    if (wrong) return wrong;
    o.order.payment = { ...(current ?? { condition: '', payment_method: null, expenses: NO_EXPENSES }), installments: storedInstallments(rows) };
    orderMovement(o, 'Parcelas da ordem alteradas.');
  }),
  // "Calcular estimativa"/"Recalcular": em aprovação ou aguardando a compra; as parcelas acompanham o novo total.
  orderAction('tax-estimates', (o) => {
    if (![3, 6].includes(poStatus(o))) return REFUSALS.taxesStage;
    estimateOrderTaxes(o, new Date().toISOString());
  }),
  // "Vincular CT-e": o valor baixa as linhas de frete, na proporção do saldo; acima do saldo, só com o aceite.
  {
    method: 'get',
    pattern: /^\/prototype\/purchase-orders\/([^/]+)\/ctes$/,
    handler: ({ match, params }) => {
      const o = byUuid(match[1]);
      if (!o || !hasOrder(o)) return { status: 404, body: null };
      return { body: searchDemoCtes(String(params.search ?? ''), usedCtes()) };
    },
  },
  orderAction('link-cte', (o, body) => {
    if (!isReceiving(o)) return REFUSALS.cteStage;
    const lines = poGroupedLines(o);
    const balance = freightBalanceOf(lines);
    if (balance <= 0) return REFUSALS.cteNoBalance;
    const cte = searchDemoCtes('', usedCtes()).find((row) => row.uuid === body.cte_uuid);
    if (!cte) return REFUSALS.cteUsed;
    if (cteAboveBalance(cte.value, balance) && !body.accept) return REFUSALS.cteAccept;
    o.order.ctes = [
      ...(o.order.ctes ?? []),
      {
        uuid: cte.uuid,
        number: cte.number,
        series: cte.series,
        carrier: cte.carrier,
        issued_at: cte.issued_at,
        value: cte.value,
        linked_value: Math.min(cte.value, balance),
        linked_at: new Date().toISOString(),
      },
    ];
    receiveOnOrder(o, allocateCte(cte.value, lines));
    orderMovement(o, `CT-e ${cte.number} vinculado: linhas de frete baixadas.`);
  }),
  // ~~"receipt" (Registrar recebimento: NF + quantidades, baixava o saldo)~~ — decisões do dono de 02/12/2026
  // (leva 2): o saldo só baixa pela NOTA VINCULADA e a chegada física virou a CONFERÊNCIA.
  //
  // "Vincular nota": `{ invoice: { number, series, issued_at, provider_uuid }, items: [{ product, operation_uuid,
  // quantity, unit_price }] }`. Casa item a item (produto + operação; compra e bonificação separadas) com
  // `matchInvoice`: fornecedor diferente, nota repetida, item sem linha ou acima do saldo → 422. Preço acima
  // da tolerância → a Ordem vai para a ALÇADA (premissa: sempre, sem a aprovação automática) com o valor da
  // Ordem pelos preços da nota; o saldo só baixa quando aprovada. Senão, vincula e baixa na hora.
  {
    method: 'post',
    pattern: /^\/prototype\/purchase-orders\/([^/]+)\/link-invoice$/,
    handler: ({ match, body }) => {
      const o = byUuid(match[1]);
      if (!o || !hasOrder(o)) return { status: 404, body: null };
      if (![6, 7].includes(poStatus(o))) {
        return { status: 422, body: null, asError: true, message: 'A ordem não está aguardando entrega.' };
      }
      const input = parseBody(body);
      const invoice = input.invoice ?? {};
      const number = String(invoice.number ?? '').trim();
      const series = String(invoice.series ?? '').trim() || '1';
      if (!number) return { status: 422, body: null, asError: true, message: 'Informe o número da nota.' };
      const items = (Array.isArray(input.items) ? input.items : []).map((item: Record<string, unknown>, index: number) => ({
        key: String(index),
        product: String(item.product ?? ''),
        operation_uuid: item.operation_uuid ? String(item.operation_uuid) : null,
        quantity: Number(item.quantity) || 0,
        unit_price: Number(item.unit_price) || 0,
      }));
      const lines = poReceivingLines(o);
      const result = matchInvoice({
        order_provider_uuid: PROVIDERS[o.order.provider].uuid,
        invoice_provider_uuid: invoice.provider_uuid ? String(invoice.provider_uuid) : null,
        invoice_number: number,
        invoice_series: series,
        existing: (o.order.invoices ?? []).map((nf) => ({ number: nf.number, series: nf.series })),
        items,
        lines,
      });
      if (result.block_reason) {
        return { status: 422, body: null, asError: true, message: INVOICE_BLOCK_MESSAGE[result.block_reason] };
      }
      const issuerKey = providerKeyOf(invoice.provider_uuid) ?? o.order.provider;
      const record: DemoInvoice = {
        uuid: `demo-nf-${o.n}-${(o.order.invoices?.length ?? 0) + 1}`,
        issuer: PROVIDERS[issuerKey].name,
        number,
        series,
        issued_at: String(invoice.issued_at || new Date().toISOString().slice(0, 10)),
        entered_at: new Date().toISOString().slice(0, 10),
        value: result.value,
        items: items.flatMap((item: (typeof items)[number], index: number) => {
          const row = result.rows[index];
          if (!row.line || row.status === 'empty') return [];
          return [{ index: poItemIndex(o, row.line.uuid), quantity: item.quantity, unitPrice: item.unit_price }];
        }),
      };
      if (!result.needs_approval) {
        linkInvoiceOnOrder(o, record, ME);
        return { body: purchaseOrderDetail(o) };
      }
      // Divergência de preço: a alçada do tipo de operação da Ordem (`sendInvoiceToApproval`).
      const notePrice = new Map<string, number>();
      result.rows.forEach((row, index) => {
        if (row.line && row.status !== 'empty') notePrice.set(row.line.uuid, items[index].unit_price);
      });
      const refused = sendInvoiceToApproval(
        o,
        record,
        notePrice,
        result.rows.flatMap((row, index) =>
          row.line && row.status === 'priceAbove'
            ? [{ line_uuid: row.line.uuid, invoice_price: items[index].unit_price, diff_percent: row.price_diff_percent ?? 0 }]
            : []
        ),
        ME
      );
      if (refused) return { status: 422, body: null, asError: true, message: refused };
      return { body: purchaseOrderDetail(o) };
    },
  },
  // "Conferência física": `{ note, items: [{ item_uuid, quantity, concludes }] }`. Registra a chegada SEM mexer no
  // saldo; premissa: a linha de serviço marcada "Dar baixa sem nota" baixa o saldo dela. 29/12/2026 (front
  // oficial): quem conferiu e a hora são do sistema. ~~`checked_by_uuid` e `checked_at` no envio~~.
  {
    method: 'post',
    pattern: /^\/prototype\/purchase-orders\/([^/]+)\/conference$/,
    handler: ({ match, body }) => {
      const o = byUuid(match[1]);
      if (!o || !hasOrder(o)) return { status: 404, body: null };
      if (!isReceiving(o)) return refuse(REFUSALS.physicalStage);
      const input = parseBody(body);
      const lines = poReceivingLines(o);
      const items = (Array.isArray(input.items) ? input.items : []).map((item: Record<string, unknown>) => ({
        item_uuid: String(item.item_uuid ?? ''),
        quantity: Number(item.quantity) || 0,
        concludes: !!item.concludes,
      }));
      const checkedAt = new Date().toISOString();
      const error = validateConference({ items }, lines);
      if (error) {
        const texts = FLOW_TEXTS.physicalConference;
        const balances = lines.filter((line) => items.some((item: (typeof items)[number]) => item.item_uuid === line.uuid && item.concludes && item.quantity > lineBalance(line)));
        return refuse(
          {
            items: texts.nothingSelected,
            concludeEmpty: texts.concludeEmpty,
            overBalance: texts.concludeExceeds.replace('{balance}', balances[0] ? lineBalance(balances[0]).toLocaleString('pt-BR') : ''),
          }[error]
        );
      }
      const receive = conferenceReceipt(lines, items);
      const by = ME;
      o.order.conferences = [
        ...(o.order.conferences ?? []),
        {
          uuid: `demo-conf-${o.n}-${(o.order.conferences?.length ?? 0) + 1}`,
          at: checkedAt,
          by,
          note: String(input.note ?? '').trim() || undefined,
          items: items
            .filter((item: (typeof items)[number]) => item.quantity > 0)
            .map((item: (typeof items)[number]) => ({
              index: poItemIndex(o, item.item_uuid),
              quantity: item.quantity,
              concluded: !!receive[item.item_uuid],
              balanceBefore: lineBalance(lines.find((line) => line.uuid === item.item_uuid) ?? NO_LINE),
            }))
            .filter((row: { index: number }) => row.index >= 0),
        },
      ];
      const concluded = Object.keys(receive).length > 0;
      if (concluded) receiveOnOrder(o, receive);
      o.movements.push({
        status: o.order.status,
        user: by,
        at: new Date().toISOString(),
        elapsed: '',
        justify: concluded
          ? 'Conferência física: serviço sem nota concluído pela conferência.'
          : 'Conferência física registrada (o saldo não muda; quem baixa é a nota vinculada).',
      });
      return { body: purchaseOrderDetail(o) };
    },
  },
  // Rateio ajustado na aprovação (ESP-30, regra 7): `{ approver_uuid, lines: [{ item_uuid, rows }] }`. Só o
  // ordenador de despesas NA VEZ da rodada da Ordem (avulsa ou divergência de nota).
  {
    method: 'post',
    pattern: /^\/prototype\/purchase-orders\/([^/]+)\/apportionment$/,
    handler: ({ match, body }) => {
      const o = byUuid(match[1]);
      if (!o || !hasOrder(o)) return { status: 404, body: null };
      const input = parseBody(body);
      const approverUuid = String(input.approver_uuid ?? '');
      const round = o.order.approval;
      const approvers = purchaseParameters.approvers();
      const inTurn =
        poStatus(o) === STANDALONE_ORDER_STATUS.awaitingApproval && !!round && canDecideApprovalNow(round, approvers, approverUuid);
      if (!canAdjustApportionment(approvers.find((a) => a.user_uuid === approverUuid), inTurn)) {
        return { status: 422, body: null, asError: true, message: 'Só o ordenador de despesas na vez ajusta o rateio.' };
      }
      const by = personRef(approverUuid);
      const error = saveApportionmentLines(
        input.lines,
        o.farm.uuid,
        (itemUuid) => {
          const index = poItemIndex(o, itemUuid);
          if (index < 0) return null;
          const item = o.order.items[index];
          const mode = poCostMode(o, item);
          return {
            mode,
            current: itemApportionment(mode, poItemOperation(o, item), item.product, o.farm.uuid, item.apportionment).rows,
            set: (value) => {
              item.apportionment = value;
            },
          };
        },
        by
      );
      if (error) return { status: 422, body: null, asError: true, message: error };
      o.movements.push({
        status: poStatus(o),
        user: by,
        at: new Date().toISOString(),
        elapsed: '',
        justify: 'Rateio do custo ajustado pelo ordenador de despesas na aprovação.',
      });
      return { body: purchaseOrderDetail(o) };
    },
  },
  // Onda F7b da fila fiscal (03/12/2026; ESP-25, regras 5 e 6): "Gerar financeiro" da Ordem recebida sem nota.
  // `{ installments: [{ seq, due_date, value }], apportionment: [{ category_uuid, cost_center_uuid, value, percent,
  // origin }], adjusted, author: { name } }`. O valor é o recebido da Ordem (não vem da tela); a regra é a mesma da
  // tela (`payableFromPurchase`: um título só; com nota, o título nasce da nota), com a mesma frase.
  {
    method: 'post',
    pattern: /^\/prototype\/purchase-orders\/([^/]+)\/financial$/,
    handler: ({ match, body }) => {
      const o = byUuid(match[1]);
      if (!FISCAL_PROTOTYPE || !o || !hasOrder(o)) return { status: 404, body: null };
      const input = parseBody(body);
      const view = purchaseOrderDetail(o);
      const base = orderPayableBase(
        {
          items: view.items,
          installments: o.order.payment?.installments ?? [],
          extras: orderReceivedExtras(poLines(o), o.order.payment?.expenses),
        },
        defaultPayableDue(todayYmd())
      );
      const installmentsIn = Array.isArray(input.installments)
        ? input.installments.map((row: Record<string, unknown>, index: number) => ({
            seq: index + 1,
            due_date: String(row.due_date ?? ''),
            value: Number(row.value) || 0,
          }))
        : base.installments;
      const apportionment = Array.isArray(input.apportionment)
        ? input.apportionment.map((row: Record<string, unknown>) => ({
            category: demoApportionmentCategory(String(row.category_uuid ?? '')),
            cost_center: demoManagementCenterOfFarm(String(row.cost_center_uuid ?? ''), o.farm.uuid),
            value: Number(row.value) || 0,
            percent: Number(row.percent) || 0,
            origin: (row.origin === 'adjusted' ? 'adjusted' : 'document') as CommonApportionmentOrigin,
          }))
        : base.apportionment;
      const provider = PROVIDERS[o.order.provider];
      const by = String(input.author?.name ?? '').trim() || ME.name;
      const now = new Date();
      const two = (n: number) => String(n).padStart(2, '0');
      const at = `${todayYmd()}T${two(now.getHours())}:${two(now.getMinutes())}:${two(now.getSeconds())}`;
      const result = demoCreatePayable({
        draft: {
          origin: 'order',
          order: { uuid: uuidOf(o.n), code: o.code, status: poStatus(o), invoices: (o.order.invoices ?? []).length },
          provider_uuid: provider.uuid,
          value: base.value,
          stock: base.stock,
          installments: installmentsIn,
          apportionment,
        },
        provider_name: provider.name,
        farm: { uuid: o.farm.uuid, name: o.farm.description },
        description: o.description,
        apportionment,
        installments: installmentsIn,
        adjusted: !!input.adjusted,
        by,
        at,
      });
      if ('error' in result) return { status: 422, body: null, asError: true, message: result.error };
      o.movements.push({ status: poStatus(o), user: ME, at: entryNow(), elapsed: '', justify: `Financeiro gerado: título ${result.payable.code}.` });
      return { body: result.payable };
    },
  },
  // ~~Operação da linha trocada na Ordem ("line-operation", Onda F7b, 03/12/2026)~~: 29/12/2026 (front oficial), na
  // Ordem a Operação da linha é só leitura.
  // Cancelar saldo POR LINHA (29/12/2026, front oficial): `{ lines: [{ item_uuid, quantity }], justification }`. O que
  // foi cancelado sai do saldo e do total a pagar, e as parcelas acompanham. ~~O saldo inteiro da Ordem~~.
  orderAction('cancel-balance', (o, body) => {
    if (!isReceiving(o)) return REFUSALS.cancelStage;
    const lines = (Array.isArray(body.lines) ? body.lines : []).map((line: Record<string, unknown>) => ({
      item_uuid: String(line.item_uuid ?? ''),
      quantity: Number(line.quantity) || 0,
    }));
    const justification = String(body.justification ?? '').trim().slice(0, 600);
    const problem = cancelBalanceProblem(poReceivingLines(o), { lines, justification });
    if (problem) {
      return {
        nothing: FLOW_TEXTS.cancelBalance.nothingSelected,
        line: REFUSALS.lineNotFound,
        above: REFUSALS.cancelAboveBalance,
        justification: REFUSALS.cancelJustification,
      }[problem];
    }
    const cancelled = { ...(o.order.cancelledQty ?? {}) };
    lines
      .filter((line: { quantity: number }) => line.quantity > 0)
      .forEach((line: { item_uuid: string; quantity: number }) => {
        const index = poItemIndex(o, line.item_uuid);
        cancelled[index] = (cancelled[index] ?? 0) + line.quantity;
      });
    o.order.cancelledQty = cancelled;
    fitInstallments(o);
    settlePurchaseOrder(o);
    orderMovement(o, `Saldo cancelado: ${justification}`);
  }),
  {
    method: 'get',
    pattern: /^\/prototype\/purchase-orders\/([^/]+)$/,
    handler: ({ match }) => {
      const o = byUuid(match[1]);
      return o && hasOrder(o) ? { body: purchaseOrderDetail(o) } : { status: 404, body: null };
    },
  },
  // Lista das Ordens: SÓ a etapa Ordem (02/12/2026, filtro por etapa).
  {
    method: 'get',
    pattern: /^\/prototype\/purchase-orders$/,
    handler: () => ({
      body: PURCHASES.filter(hasOrder)
        .sort((a, b) => b.order.date.localeCompare(a.order.date) || a.code.localeCompare(b.code))
        .map(purchaseOrderSummary),
    }),
  },
];

// ---- "Mais ações" da Ordem (29/12/2026, front oficial) ---------------------------------------------------------
// As mesmas rotas da API que a tela oficial usa; só respondem para o objeto na etapa Ordem.

const orderOnly = (
  method: MockRoute['method'],
  action: string,
  run: (o: OrderedPurchase, body: Record<string, any>) => ReturnType<MockRoute['handler']>
): MockRoute => ({
  method,
  pattern: new RegExp(`^/request-purchases/([0-9a-f-]{36})/${action}$`),
  handler: ({ match, body }) => {
    const o = byUuid(match[1]);
    return o && hasOrder(o) ? run(o, parseBody(body)) : { status: 404, body: null };
  },
});

const orderMoreActionRoutes: MockRoute[] = [
  orderOnly('get', 'transfer-options', (o) => ({
    body: Object.values(DEMO_PEOPLE).filter((person) => person.uuid !== poResponsible(o)?.uuid),
  })),
  orderOnly('post', 'transfer', (o, body) => {
    if (poStatus(o) === STANDALONE_ORDER_STATUS.awaitingApproval) return refuse(FLOW_TEXTS.orderDetail.transferInApproval);
    const person = Object.values(DEMO_PEOPLE).find((row) => row.uuid === body.responsible_uuid);
    const justify = String(body.justify ?? '').trim();
    if (!person || !justify) return refuse('Este campo deve ser preenchido.');
    o.order.responsible = { uuid: person.uuid, name: person.name };
    orderMovement(o, `Transferência: ${justify}`);
    return { body: detail(o) };
  }),
  orderOnly('post', 'receive', (o) => {
    if (poResponsible(o)) return refuse('Esta solicitação foi recebida por outro responsável');
    o.order.responsible = ME;
    return { body: detail(o) };
  }),
  orderOnly('put', 'inform-status', (o, body) => {
    const status = Number(body.status);
    const justify = String(body.justify ?? '').trim();
    if (![7, 10].includes(status) || !justify) return refuse('Este campo deve ser preenchido.');
    if (!isReceiving(o)) return refuse(REFUSALS.cancelStage);
    o.order.status = status;
    o.dueDate = body.financial_due_date ? String(body.financial_due_date) : undefined;
    orderMovement(o, justify);
    return { body: detail(o) };
  }),
  orderOnly('get', 'order-pdf', (o) => ({ body: orderPdfOf(o) })),
  orderOnly('post', 'send-order-email', (o) => {
    orderMovement(o, `Ordem enviada por e-mail para ${PROVIDERS[o.order.provider].email}.`);
    return { status: 202, body: null };
  }),
];

/** PDF simples da Ordem (código, fornecedor e total), montado na hora: abre no navegador sem servidor. */
function orderPdfOf(o: OrderedPurchase) {
  const plain = (text: string) =>
    text
      .normalize('NFD')
      .replace(/[^\x20-\x7e]/g, '')
      .replace(/[\\()]/g, ' ');
  const lines = [
    `Ordem de compra ${o.code}`,
    `Fornecedor: ${PROVIDERS[o.order.provider].name}`,
    `Fazenda: ${o.farm.description}`,
    ...o.order.items.map((item) => `${item.quantity} x ${poItemName(item)}: R$ ${round2(item.quantity * item.unitPrice).toFixed(2)}`),
    `Total a pagar: R$ ${poTotals(o).payable.toFixed(2)}`,
  ];
  const stream = `BT /F1 12 Tf 50 790 Td 18 TL ${lines.map((line) => `(${plain(line)}) Tj T*`).join(' ')} ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const at = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return at;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const url =
    typeof URL.createObjectURL === 'function'
      ? URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }))
      : `data:application/pdf;base64,${btoa(pdf)}`;
  return { path: `ordem-${o.code}.pdf`, url };
}

// ---- Etapa Cotação: lista e detalhe ---------------------------------------------------------------

/** As Ordens que a Cotação gerou: o próprio objeto (já na etapa Ordem) e os filhos por fornecedor. */
const ordersOfQuotation = (o: DemoPurchase): OrderedPurchase[] =>
  hasOrder(o) ? [o, ...childrenOf(o).filter(hasOrder)] : [];

function quotationSummary(o: DemoPurchase) {
  const quote = o.quote!;
  const received = (o.quotations ?? []).filter((r) => r.status === 3);
  // 29/12/2026 (front oficial): valor final (itens + frete − desconto) e quantos itens ela cobre (`null` = só o total).
  const lowest = received
    .map((r) => ({
      value: quotationNetOf(r),
      provider: PROVIDERS[r.provider].name,
      covered: r.prices ? r.prices.filter((price) => price !== null).length : null,
      total: o.items.filter((item) => !item.cancelled).length,
    }))
    .sort((a, b) => a.value - b.value)[0];
  const roundParent = quote.roundOf ? byN(quote.roundOf) : undefined;
  return {
    uuid: uuidOf(o.n),
    code: o.code,
    stage: o.stage,
    status: quotationStatus(o),
    description: o.description,
    // "Cada um mostra só o passo anterior": a etapa Solicitação do mesmo objeto (quando nasceu nela).
    origin: o.born === 'solicitacao' ? { uuid: uuidOf(o.n), code: o.code, description: o.description, date: o.date, requester: o.user } : null,
    // 08/12/2026: nova rodada de cotação — o pai, de onde vieram os itens sem cobertura.
    round_of: roundParent ? { uuid: uuidOf(roundParent.n), code: roundParent.code } : null,
    farm: o.farm,
    buyer: quote.buyer,
    operation: demoOperationRef(o.operation_uuid),
    date: quote.date,
    deadline: quote.deadline ?? null,
    invited: (o.quotations ?? []).length,
    answered: received.length,
    lowest: lowest ?? null,
    orders_count: ordersOfQuotation(o).length,
    flow_profile: profileOf(o),
    // 29/12/2026 (front oficial): avisos da lista (itens sem fornecedor e propostas deles em aprovação) e quem decide
    // agora ("Para eu aprovar").
    uncovered_items_count: uncoveredIndexes(o).length,
    open_approval_rounds_count: o.quote?.follow ? o.quote.approval?.orders.length ?? 0 : 0,
    deciders: decidersOf(o),
    // O que a linha da lista oferece para os itens pendentes.
    can: pendingActions(o),
  };
}

/** Quem pode decidir a Cotação agora: os encarregados na ciência ou os aprovadores na vez. */
function decidersOf(o: DemoPurchase): string[] {
  const quote = o.quote;
  if (!quote || !isQuoteDeciding(o)) return [];
  if (quote.stored === 'aguardando_ciencia') return quote.science?.supervisor_uuids ?? [];
  const round = quote.approval;
  if (quote.stored !== 'aguardando_aprovacao' || !round) return [];
  const approvers = purchaseParameters.approvers();
  return approvers.map((a) => a.user_uuid).filter((uuid) => canDecideApprovalNow(round, approvers, uuid));
}

/**
 * 08/12/2026 (dono): "O que está sendo aprovado" — as propostas escolhidas ao finalizar, com os valores (item a item,
 * frete, desconto, condição e prazo). Só enquanto há rodada (ciência ou aprovação); depois viram as Ordens.
 */
function awardedOf(o: DemoPurchase) {
  const round = o.quote?.approval;
  if (!round) return [];
  const cents = (value: number) => Math.round(value * 100) / 100;
  const proposals = proposalsOf(o, true);
  return round.orders.map((award) => {
    const provider = PROVIDERS[award.provider];
    const response = o.quotations?.findIndex((q) => q.provider === award.provider) ?? -1;
    // 29/12/2026 (front oficial): comparação com o melhor preço e com o fornecedor mais barato dos mesmos itens.
    const brief = proposalBrief(
      `${uuidOf(o.n)}-q${response}`,
      award.items.map((row) => itemUuidOf(o.n, row.index)),
      proposals
    );
    const items = award.items.map((row) => {
      const item = o.items[row.index];
      return {
        item_uuid: itemUuidOf(o.n, row.index),
        product: item?.product ?? null,
        description: item?.description ?? '',
        quantity: row.quantity,
        unit_price: row.unitPrice,
        total: cents(row.quantity * row.unitPrice),
        over_best: brief.overBest[itemUuidOf(o.n, row.index)] ?? null,
      };
    });
    const itemsTotal = cents(items.reduce((sum, row) => sum + row.total, 0));
    const freight = award.freight ?? 0;
    const discount = award.discount ?? 0;
    return {
      provider: { uuid: provider.uuid, name: provider.name },
      items,
      items_total: itemsTotal,
      freight,
      discount,
      total: cents(itemsTotal + freight - discount),
      payment: award.payment ?? null,
      delivery_days: award.deliveryDays ?? null,
      // 29/12/2026: o que o fornecedor respondeu nesta proposta (~~o padrão da ficha dele~~).
      accepts_partial: o.quotations?.[response]?.acceptsPartial ?? false,
      comparison: brief.comparison,
    };
  });
}

function quotationDetail(o: DemoPurchase) {
  const quote = o.quote!;
  const open = o.stage === 'cotacao' && quote.stored === 'aberta';
  const actions = pendingActions(o);
  const following = quote.follow ? quote.approval?.orders ?? [] : [];
  return {
    ...quotationSummary(o),
    // 29/12/2026 (front oficial): itens pendentes e as saídas de cada um.
    uncovered: uncoveredItems(o),
    can: actions,
    // A situação da proposta dos itens pendentes ("Seguir com fornecedor"); `null` sem proposta em decisão.
    follow_status: quote.follow ? quote.stored : null,
    finished_at: quote.finishedAt ?? null,
    cancelled_at: quote.cancelledAt ?? null,
    cancel_note: quote.cancelNote ?? null,
    // Onda 6 (02/12): faixa de cotação, alçada e a rodada de aprovação (só enquanto pode finalizar).
    // 29/12/2026: também para "Seguir com fornecedor" (a proposta dos itens pendentes passa pela mesma alçada).
    parameters: open || actions.follow_quoted_supplier ? quotationParameters(o) : undefined,
    ...quotationApproval(quote),
    // Leva 2 (02/12/2026): as linhas escolhidas com o rateio (só enquanto há rodada).
    cost_lines: quotationCostLines(o),
    awarded: awardedOf(o),
    items: o.items.map((item, index) => {
      const round = roundOfItem(o, index);
      const award = following.find((row) => row.items.some((line) => line.index === index));
      return {
        uuid: itemUuidOf(o.n, index),
        product: item.product ?? null,
        description: item.description,
        quantity: item.quantity ?? 0,
        // 29/12/2026 (front oficial): a operação do item ("Corrigir operação"; `null` = a da cotação), se já tem preço
        // e o destino do que não está em ordem.
        operation: demoOperationRef(item.operation_uuid),
        priced: isPricedItem(o, index),
        round: round ? { uuid: uuidOf(round.n), code: round.code } : null,
        closed: item.closed ? { reason: item.closed.justification, by: item.closed.by, at: item.closed.at } : null,
        in_approval: award ? PROVIDERS[award.provider].name : null,
      };
    }),
    orders: ordersOfQuotation(o).map((po) => {
      const summary = purchaseOrderSummary(po);
      return {
        uuid: summary.uuid,
        code: summary.code,
        provider: summary.provider,
        status: summary.status,
        status_label: summary.status_label,
        delivery_forecast: summary.delivery_forecast,
        total: summary.total,
        items: po.order.items.map((item) => ({ request_item_uuid: item.requestItemUuid ?? '', quantity: item.quantity })),
      };
    }),
    // 08/12/2026: a nova rodada de cotação com os itens que nenhuma proposta aprovada cobriu (filho na etapa
    // Cotação; depois de finalizada ela já é Ordem e aparece em `orders`).
    next_rounds: childrenOf(o)
      .filter((child) => child.quote?.roundOf === o.n)
      .map((child) => ({ uuid: uuidOf(child.n), code: child.code, stage: child.stage, items_count: child.items.length })),
    stage_history: stageHistoryOf(o),
  };
}

/** Algum fornecedor já informou o preço do item? */
const isPricedItem = (o: DemoPurchase, index: number) =>
  (o.quotations ?? []).some((q) => q.status === 3 && (q.prices?.[index] ?? null) !== null);

const refuse = (message: string): MockResult => ({ status: 422, body: null, asError: true, message });

type FinishOrderInput = {
  quotation_uuid: string;
  payment_condition?: string | null;
  items?: { item_uuid: string; quantity: number; unit_price: number }[];
};

/**
 * As propostas aprovadas pelo comprador, com as conferências, a alçada e o que acontece depois: Ordens direto, ou a
 * rodada de ciência e aprovação. Serve ao "Finalizar" e ao "Seguir com fornecedor" (29/12/2026), que no segundo vale
 * só para os itens pendentes. Devolve a recusa ou `null`.
 */
function submitAwards(o: DemoPurchase, orders: FinishOrderInput[], follow: boolean): MockResult | null {
  const quote = o.quote!;
  const itemIndex = (itemUuid: string) => o.items.findIndex((_, index) => itemUuidOf(o.n, index) === itemUuid);
  const pendingUuids = follow ? uncoveredIndexes(o).map((index) => itemUuidOf(o.n, index)) : [];
  // Os itens pendentes levam o frete e o desconto na proporção; quem não aceita parcial e já teve item em ordem fica fora.
  const proposals: Proposal[] = follow
    ? pendingProposals(proposalsOf(o, true), pendingUuids).filter((p) => !p.blocked)
    : proposalsOf(o);
  const awards: DemoAward[] = [];
  for (const order of orders) {
    const index = (o.quotations ?? []).findIndex((_r, i) => `${uuidOf(o.n)}-q${i}` === order.quotation_uuid);
    const response = o.quotations?.[index];
    const proposal = proposals.find((p) => p.uuid === order.quotation_uuid);
    if (!response || (follow && !proposal)) continue;
    const items = (order.items ?? [])
      .map((row) => ({ index: itemIndex(row.item_uuid), quantity: Number(row.quantity), unitPrice: Number(row.unit_price) }))
      .filter((row) => row.index >= 0 && row.quantity > 0);
    if (items.length === 0) continue;
    // 29/12/2026 (front oficial): com mais de uma condição oferecida, o comprador escolhe.
    const conditions = paymentConditionsOf(response);
    if (conditions.length > 1 && !conditions.includes(order.payment_condition ?? '')) {
      return refuse(QUOTATION_TEXTS.finish.paymentRequired.replace('{provider}', PROVIDERS[response.provider].name));
    }
    // 08/12/2026 (aprovação por proposta): a Ordem leva as condições cotadas pelo fornecedor.
    awards.push({
      provider: response.provider,
      freight: (follow ? proposal?.freight : response.freight) ?? 0,
      discount: (follow ? proposal?.discount : response.discount) ?? 0,
      payment: conditions.length > 1 ? order.payment_condition ?? undefined : response.payment,
      deliveryDays: response.deliveryDays,
      items,
    });
  }
  if (awards.length === 0) return refuse('Aprove ao menos uma proposta.');
  // 08/12/2026: a unidade de aprovação é a PROPOSTA — nenhum item em duas Ordens, e a proposta que não aceita
  // fornecimento parcial vai com todos os itens que cotou (`validateProposalOrders`).
  const orderError = validateProposalOrders(
    proposals,
    orders.map((order) => ({
      proposalUuid: order.quotation_uuid,
      itemUuids: (order.items ?? []).map((row) => row.item_uuid),
    }))
  );
  if (orderError) {
    return refuse(
      {
        duplicateItem: 'Há item em mais de uma proposta aprovada: escolha de qual proposta ele sai.',
        partialNotAccepted: 'Uma proposta que não aceita fornecimento parcial precisa ir com todos os itens cotados.',
        notQuoted: 'Há item que a proposta aprovada não cotou.',
      }[orderError]
    );
  }
  // Regra vigente (02/12): o valor que vale é o TOTAL DAS ESCOLHAS — ele define a faixa de cotação (mínimo de
  // cotações), a alçada e a aprovação automática. 08/12/2026: com o frete e o desconto cotados.
  const value = round2(awards.reduce((sum, award) => sum + awardTotalOf(award), 0));
  const supervisors = supervisorUuidsOf(o);
  const plan = finishPlan({
    ...decisionInput(o, value),
    quoteBands: purchaseParameters.quoteBands(),
    answered: answeredOf(o),
    supervisorUuids: supervisors,
  });
  // Onda 6 (02/12): sem o mínimo de cotações respondidas da faixa, a compra não avança.
  if (plan.path === 'quotes') {
    return refuse(`Faltam ${plan.quote.missing} cotação(ões) respondida(s) para a faixa do total escolhido.`);
  }
  const { decision, science } = plan;
  const type = demoOperationTypeOf(o.operation_uuid);
  if (decision.route === 'noRule') {
    return refuse(`Sem alçada de aprovação para o tipo de operação ${type?.name ?? 'da cotação'}.`);
  }
  // 29/12/2026 (front oficial): o valor passa do teto do último nível da alçada.
  if (decision.route === 'aboveLimit') return refuse(ABOVE_LIMIT_MESSAGE);
  // 02/12: a faixa tem alçada, mas nenhum aprovador dela que controla a fazenda pode começar.
  if (decision.route === 'noApprover') {
    return refuse(
      `Sem aprovadores da alçada na ${o.farm.description}: nenhum aprovador da faixa controla a fazenda (na dupla aprovação, com encarregado ativo).`
    );
  }
  if (decision.route === 'approval') {
    const rule = purchaseParameters.approvalRules().find((r) => r.operation_type_uuid === type?.uuid);
    const now = new Date().toISOString();
    // 02/12 (fusão com Autorizadores): no Completo, com encarregado do solicitante, a ciência vem antes.
    quote.approval = {
      requested_at: now,
      value,
      operation_type: type,
      band: rule ? bandRange(rule.tiers, decision.tierIndex) : { from: null, to: null },
      required: decision.required,
      approver_uuids: decision.approver_uuids,
      excluded_uuids: decision.excluded_uuids,
      decisions: [],
      orders: awards,
    };
    quote.science = science
      ? { requested_at: now, requester_uuid: requesterOf(o).uuid, supervisor_uuids: supervisors }
      : undefined;
    if (follow) quote.follow = true;
    else quote.scienceSkipped = profileOf(o) === 'completo' && !science;
    const what = follow ? 'Proposta de itens pendentes' : 'Finalizada';
    o.movements.push({
      status: science ? 4 : 3,
      user: ME,
      at: now,
      elapsed: '',
      justify: science
        ? `${what} acima da aprovação automática: aguardando a ciência do encarregado do solicitante.`
        : `${what} acima da aprovação automática: aguardando a alçada (${decision.required} aprovação(ões)).`,
    });
    // Aberta ou Em análise (conferido antes): vai para a ciência ou direto para a aprovação.
    moveTo(o, nextApprovalStatus('aberta', { type: 'finish', route: decision.route, science }), ME);
    return null;
  }
  if (follow) {
    followQuotation(o, awards, ME, decision.route === 'auto');
    return null;
  }
  if (decision.route === 'auto') quote.autoApproved = { value, at: new Date().toISOString() };
  finishQuotation(o, awards, ME);
  return null;
}

/** Grava o que o comprador digitou na cotação do fornecedor; devolve a recusa, com a frase da tela. */
function applyManualResponse(q: DemoQuotation, input: Record<string, any>): MockResult | null {
  const { form, publicForm } = languageRequestQuotations.requestQuotation;
  const numberOrUndefined = (value: unknown) =>
    value === null || value === undefined || value === '' ? undefined : Number(value);
  const freight = numberOrUndefined(input.freight_value);
  const deliveryDays = numberOrUndefined(input.delivery_days);
  const problem = quotationResponseProblem(
    { freight, deliveryDays },
    { ...form.validation, freightMin: publicForm.validation.freightMin },
    MANUAL_DELIVERY_DAYS_MAX
  );
  if (problem) return { ...refuse(problem.message), errors: { [problem.field]: [problem.message] } };
  q.freight = freight;
  q.deliveryDays = deliveryDays;
  if (input.accepts_partial !== undefined) q.acceptsPartial = !!input.accepts_partial;
  q.requiresFile = !!input.requires_file;
  q.note = String(input.note ?? '').trim() || null;
  return null;
}

/** O objeto passou pela Cotação (tem os dados dela)? */
const quotationByUuid = (uuid: string) => {
  const o = byUuid(uuid);
  return o?.quote ? o : undefined;
};

const quotationEntityRoutes: MockRoute[] = [
  // Cancelar a Cotação (Onda 5, 02/12): só enquanto não finalizada; `{ justify }`. Fica na etapa Cotação.
  {
    method: 'post',
    pattern: /^\/prototype\/quotations\/([^/]+)\/cancel$/,
    handler: ({ match, body }) => {
      const o = quotationByUuid(match[1]);
      if (!o || !o.quote) return { status: 404, body: null };
      if (o.stage !== 'cotacao' || !isQuotationOpen(quotationStatus(o))) {
        return { status: 422, body: null, asError: true, message: 'Cotação já encerrada.' };
      }
      const justify = String(parseBody(body).justify ?? '').trim() || undefined;
      o.quote.stored = 'cancelada';
      o.quote.approval = undefined;
      o.quote.science = undefined;
      o.quote.cancelledAt = new Date().toISOString();
      o.quote.cancelNote = justify;
      o.movements.push({ status: 10, user: ME, at: o.quote.cancelledAt, elapsed: '', justify: `Cotação cancelada: ${justify ?? ''}` });
      return { body: quotationDetail(o) };
    },
  },
  // ~~02/12/2026: a operação da Cotação trocava no cabeçalho~~ — 29/12/2026 (front oficial): "Corrigir operação" é por
  // ITEM, com a cotação aberta: `{ operation_uuid | null }` (`null` = a da solicitação).
  {
    method: 'post',
    pattern: /^\/prototype\/quotations\/([^/]+)\/items\/([^/]+)\/operation$/,
    handler: ({ match, body }) => {
      const o = quotationByUuid(match[1]);
      const index = o ? o.items.findIndex((_, i) => itemUuidOf(o.n, i) === match[2]) : -1;
      if (!o || !o.quote || index < 0) return { status: 404, body: null };
      const texts = QUOTATION_TEXTS.detail.editItemOperation;
      const next = parseBody(body).operation_uuid ?? null;
      const item = o.items[index];
      if (o.stage !== 'cotacao' || o.quote.stored !== 'aberta' || item.closed || (next && !demoOperationRef(next))) {
        return refuse(texts.closed);
      }
      const traits = (uuid: string | null) => ({
        item_kind: demoOperationItemKind(uuid),
        generates_financial: demoOperationGeneratesFinancial(uuid),
      });
      const lock = itemOperationLock(
        isPricedItem(o, index),
        traits(item.operation_uuid ?? o.operation_uuid),
        traits(next ?? o.operation_uuid)
      );
      if (lock) return refuse(lock === 'priced' ? texts.pricedLock : texts.bonusLock);
      const refused = productNotAcceptedMessage([
        { description: item.product ?? item.description, operation_uuid: next ?? o.operation_uuid },
      ]);
      if (refused) return refuse(refused);
      item.operation_uuid = next && next !== o.operation_uuid ? next : null;
      const top = topOperationAfter(o.operation_uuid, o.items.map((row) => row.operation_uuid));
      if (top) {
        setOperation(o, top);
        o.items.forEach((row) => {
          row.operation_uuid = null;
        });
      }
      return { body: quotationDetail(o) };
    },
  },
  // 29/12/2026 (front oficial): "Nova rodada de cotação" com os itens sem cobertura — `{ item_uuids, deadline,
  // provider_uuids }`. Nasce outra Cotação, ligada a esta; o que já está em ordem não espera.
  {
    method: 'post',
    pattern: /^\/prototype\/quotations\/([^/]+)\/requote$/,
    handler: ({ match, body }) => {
      const o = quotationByUuid(match[1]);
      if (!o || !o.quote) return { status: 404, body: null };
      if (!pendingActions(o).requote) return refuse(QUOTATION_TEXTS.requote.nothing);
      const input = parseBody(body);
      const itemUuids: string[] = Array.isArray(input.item_uuids) ? input.item_uuids : [];
      const providers = (Array.isArray(input.provider_uuids) ? input.provider_uuids : [])
        .map((uuid: string) => providerKeyOf(uuid))
        .filter(Boolean) as ProviderKey[];
      const pending = uncoveredIndexes(o);
      const now = new Date().toISOString();
      const error = validateRequote({
        itemUuids,
        pendingUuids: pending.map((index) => itemUuidOf(o.n, index)),
        deadline: input.deadline,
        providerUuids: providers,
        today: todayYmd(),
      });
      if (error) return refuse(QUOTATION_TEXTS.requote.errors[error]);
      const indexes = pending.filter((index) => itemUuids.includes(itemUuidOf(o.n, index)));
      const round = nextRoundOf(o, indexes, { deadline: String(input.deadline), providers: [...new Set(providers)] }, ME, now);
      PURCHASES.push(round);
      o.movements.push({
        status: 6,
        user: ME,
        at: now,
        elapsed: '',
        justify: `Nova rodada de cotação ${round.code} com ${indexes.length} item(ns) sem cobertura.`,
      });
      return { status: 201, body: quotationDetail(round) };
    },
  },
  // "Seguir com fornecedor" (29/12/2026): `{ orders }`, como o finalizar, só com os itens pendentes.
  {
    method: 'post',
    pattern: /^\/prototype\/quotations\/([^/]+)\/follow$/,
    handler: ({ match, body }) => {
      const o = quotationByUuid(match[1]);
      if (!o || !o.quote) return { status: 404, body: null };
      if (o.quote.follow) return refuse(QUOTATION_TEXTS.pendingItems.awaitingDecision);
      if (!pendingActions(o).follow_quoted_supplier) return refuse(QUOTATION_TEXTS.pendingItems.nothing);
      const { orders } = parseBody(body);
      return submitAwards(o, Array.isArray(orders) ? orders : [], true) ?? { body: quotationDetail(o) };
    },
  },
  // "Encerrar pendentes" (29/12/2026): sem compra, com a justificativa — `{ item_uuids, justification }`.
  {
    method: 'post',
    pattern: /^\/prototype\/quotations\/([^/]+)\/close-pending-items$/,
    handler: ({ match, body }) => {
      const o = quotationByUuid(match[1]);
      if (!o || !o.quote) return { status: 404, body: null };
      if (!pendingActions(o).close_pending_items) return refuse(QUOTATION_TEXTS.pendingItems.nothing);
      const input = parseBody(body);
      const itemUuids: string[] = Array.isArray(input.item_uuids) ? input.item_uuids : [];
      const justification = String(input.justification ?? '').trim();
      const pending = uncoveredIndexes(o);
      const error = validateClosePending({
        itemUuids,
        pendingUuids: pending.map((index) => itemUuidOf(o.n, index)),
        justification,
      });
      if (error) return refuse(QUOTATION_TEXTS.pendingItems.closeDialog.errors[error]);
      const now = new Date().toISOString();
      const closed = pending.filter((index) => itemUuids.includes(itemUuidOf(o.n, index)));
      closed.forEach((index) => {
        o.items[index].closed = { justification, by: ME, at: now };
      });
      o.movements.push({
        status: 6,
        user: ME,
        at: now,
        elapsed: '',
        justify: `${closed.length} item(ns) pendente(s) encerrado(s) sem compra: ${justification}`,
      });
      return { body: quotationDetail(o) };
    },
  },
  // Finalizar e gerar ordens: `{ orders: [{ quotation_uuid, payment_condition?, items: [{ item_uuid, quantity, unit_price }] }] }`.
  {
    method: 'post',
    pattern: /^\/prototype\/quotations\/([^/]+)\/finish$/,
    handler: ({ match, body }) => {
      const o = quotationByUuid(match[1]);
      if (!o || !o.quote) return { status: 404, body: null };
      if (o.stage !== 'cotacao' || !['aberta', 'em_analise'].includes(quotationStatus(o))) {
        return { status: 422, body: null, asError: true, message: 'Cotação já encerrada.' };
      }
      const { orders } = parseBody(body);
      return submitAwards(o, Array.isArray(orders) ? orders : [], false) ?? { body: quotationDetail(o) };
    },
  },
  // Onda 6 (02/12): aprovar ou recusar a Cotação que aguarda a alçada: `{ approver_uuid, note? }`.
  ...(['approve', 'reject'] as const).map(
    (action): MockRoute => ({
      method: 'post',
      pattern: new RegExp(`^/prototype/quotations/([^/]+)/${action}$`),
      handler: ({ match, body }) => {
        const o = quotationByUuid(match[1]);
        if (!o) return { status: 404, body: null };
        const input = parseBody(body);
        const done = decideApproval(
          o,
          String(input.approver_uuid ?? ''),
          action === 'approve' ? 'approved' : 'rejected',
          String(input.note ?? '').trim() || undefined
        );
        if (!done) return { status: 422, body: null, asError: true, message: 'Aprovação não disponível para esta pessoa.' };
        return { body: quotationDetail(o) };
      },
    })
  ),
  // Leva 2 (02/12/2026): rateio ajustado na aprovação da Cotação (ESP-30, regra 7) —
  // `{ approver_uuid, lines: [{ item_uuid, rows }] }`; só o ordenador de despesas NA VEZ. Segue para a Ordem.
  {
    method: 'post',
    pattern: /^\/prototype\/quotations\/([^/]+)\/apportionment$/,
    handler: ({ match, body }) => {
      const o = quotationByUuid(match[1]);
      if (!o || !o.quote) return { status: 404, body: null };
      const input = parseBody(body);
      const approverUuid = String(input.approver_uuid ?? '');
      const round = o.quote.approval;
      const approvers = purchaseParameters.approvers();
      const inTurn =
        isQuoteDeciding(o) &&
        o.quote.stored === 'aguardando_aprovacao' &&
        !!round &&
        canDecideApprovalNow(round, approvers, approverUuid);
      if (!canAdjustApportionment(approvers.find((a) => a.user_uuid === approverUuid), inTurn)) {
        return { status: 422, body: null, asError: true, message: 'Só o ordenador de despesas na vez ajusta o rateio.' };
      }
      const chosen = new Set((round?.orders ?? []).flatMap((award) => award.items.map((row) => row.index)));
      const by = personRef(approverUuid);
      const error = saveApportionmentLines(
        input.lines,
        o.farm.uuid,
        (itemUuid) => {
          const index = o.items.findIndex((_, i) => itemUuidOf(o.n, i) === itemUuid);
          if (index < 0 || !chosen.has(index)) return null;
          const item = o.items[index];
          const operationUuid = item.operation_uuid ?? o.operation_uuid;
          const mode = itemCostMode(operationUuid, item.product);
          return {
            mode,
            current: itemApportionment(mode, operationUuid, item.product, o.farm.uuid, item.apportionment).rows,
            set: (value) => {
              item.apportionment = value;
            },
          };
        },
        by
      );
      if (error) return { status: 422, body: null, asError: true, message: error };
      o.movements.push({
        status: 3,
        user: by,
        at: new Date().toISOString(),
        elapsed: '',
        justify: 'Rateio do custo ajustado pelo ordenador de despesas na aprovação.',
      });
      return { body: quotationDetail(o) };
    },
  },
  // 02/12 (fusão com Autorizadores): ciência do encarregado do solicitante (`acknowledge`) ou devolução
  // com motivo (`return`): `{ supervisor_uuid, note? }`.
  ...(['acknowledge', 'return'] as const).map(
    (action): MockRoute => ({
      method: 'post',
      pattern: new RegExp(`^/prototype/quotations/([^/]+)/${action}$`),
      handler: ({ match, body }) => {
        const o = quotationByUuid(match[1]);
        if (!o) return { status: 404, body: null };
        const input = parseBody(body);
        const note = String(input.note ?? '').trim() || undefined;
        if (action === 'return' && !note) {
          return { status: 422, body: null, asError: true, message: 'Informe o motivo da devolução.' };
        }
        const done = decideScience(o, String(input.supervisor_uuid ?? ''), action, note);
        if (!done) return { status: 422, body: null, asError: true, message: 'Ciência não disponível para esta pessoa.' };
        return { body: quotationDetail(o) };
      },
    })
  ),
  // Nova cotação (direta, sem Solicitação): o objeto NASCE na etapa Cotação, com o código da sequência
  // comum. `{ description, operation_uuid, deadline, provider_uuids, items: [{ description, quantity }] }`.
  // 29/12/2026 (front oficial): ~~campo Fazenda~~, vale a fazenda ativa (cabeçalho `X-Farm-Id`); descrição e prazo são
  // obrigatórios. No perfil Simples não há convidados nem prazo: cada item traz fornecedor e preço, a forma de
  // pagamento é opcional, e as Ordens nascem na hora (o item sem fornecedor fica pendente).
  {
    method: 'post',
    pattern: /^\/prototype\/quotations$/,
    handler: ({ body, header }) => {
      const input = parseBody(body);
      const farm = FARMS.find((f) => f.uuid === header('X-Farm-Id')) ?? SANTA_RITA;
      const profile = purchaseParameters.flow().profile;
      const simple = profile === 'simples';
      const items: { description: string; quantity: number; provider?: ProviderKey; unitPrice: number }[] = (
        Array.isArray(input.items) ? input.items : []
      )
        .map((item: { description?: string; quantity?: number; provider_uuid?: string | null; unit_price?: number | null }) => ({
          description: String(item.description ?? '').trim(),
          quantity: Number(item.quantity) || 0,
          provider: simple ? providerKeyOf(item.provider_uuid) : undefined,
          unitPrice: Number(item.unit_price) || 0,
        }))
        .filter((item: { description: string; quantity: number }) => item.description && item.quantity > 0);
      const providers = simple
        ? [...new Set(items.flatMap((item) => (item.provider ? [item.provider] : [])))]
        : ((Array.isArray(input.provider_uuids) ? input.provider_uuids : [])
            .map((uuid: string) => providerKeyOf(uuid))
            .filter(Boolean) as ProviderKey[]);
      const required = QUOTATION_TEXTS.common.requiredField;
      if (!String(input.description ?? '').trim()) return { ...refuse(required), errors: { description: [required] } };
      if (!demoOperationRef(input.operation_uuid)) return refuse(ENTITY_TEXTS.newErrors.operation);
      if (!simple && !input.deadline) return { ...refuse(required), errors: { deadline: [required] } };
      if (!simple && providers.length === 0) return refuse(ENTITY_TEXTS.newErrors.suppliers);
      if (items.length === 0) return refuse(ENTITY_TEXTS.newErrors.items);
      if (items.some((item) => item.provider && item.unitPrice <= 0)) return refuse(QUOTATION_TEXTS.simple.itemsWithoutPrice);
      // Onda F1 da fila fiscal: a Operação da Cotação vale para todos os itens.
      const refused = productNotAcceptedMessage(
        items.map((item: { description: string }) => ({ description: item.description, operation_uuid: input.operation_uuid ?? null }))
      );
      if (refused) return { status: 422, body: null, asError: true, message: refused };
      const n = nextNumber();
      const now = new Date().toISOString();
      const o: DemoPurchase = {
        n,
        code: pad4(n),
        stage: 'cotacao',
        born: 'cotacao',
        stages: [{ stage: 'cotacao', at: now, user: ME }],
        operation_uuid: null,
        type: 'P',
        priority: 1,
        date: now.slice(0, 10),
        description: String(input.description).trim(),
        justification: 'Cotação direta, sem solicitação.',
        user: ME,
        responsible: ME,
        farm,
        duration: '',
        // Sem preço de referência: quem dá o preço é o fornecedor. O nome do item vai como "produto"
        // para a aba de cotações não pedir o cadastro do produto antes de cotar.
        items: items.map((item) => ({
          description: item.description,
          product: item.description,
          quantity: item.quantity,
          amount: round2(item.quantity * item.unitPrice),
        })),
        movements: [{ status: 2, user: ME, at: now, elapsed: '', justify: 'Cotação direta, sem solicitação.' }],
        quotations: providers.map((provider) =>
          simple
            ? {
                ...invitedQuotation(provider),
                status: 3,
                date: now,
                prices: items.map((item) => (item.provider === provider ? item.unitPrice : null)),
                total: round2(
                  items.reduce((sum, item) => sum + (item.provider === provider ? item.quantity * item.unitPrice : 0), 0)
                ),
              }
            : invitedQuotation(provider)
        ),
        // Onda 6 (02/12): a Cotação direta nasce no perfil do Fluxo de compra.
        profile,
        buyer: ME,
        quote: { stored: 'aberta', date: now.slice(0, 10), deadline: input.deadline || undefined, buyer: ME },
      };
      setOperation(o, String(input.operation_uuid));
      PURCHASES.push(o);
      if (simple && providers.length > 0) {
        finishQuotation(
          o,
          providers.map((provider) => ({
            provider,
            ...simplePaymentOf(input.payment_method),
            items: items.flatMap((item, index) =>
              item.provider === provider ? [{ index, quantity: item.quantity, unitPrice: item.unitPrice }] : []
            ),
          })),
          ME
        );
      }
      return { status: 201, body: quotationDetail(o) };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/quotations\/([^/]+)$/,
    handler: ({ match }) => {
      const o = quotationByUuid(match[1]);
      return o ? { body: quotationDetail(o) } : { status: 404, body: null };
    },
  },
  // Lista das Cotações: SÓ a etapa Cotação (02/12/2026, filtro por etapa); as finalizadas já são Ordem.
  {
    method: 'get',
    pattern: /^\/prototype\/quotations$/,
    handler: () => ({
      // 29/12/2026 (front oficial): e as que já são Ordem com item sem fornecedor, ou com a proposta dele em aprovação.
      body: PURCHASES.filter((o) => o.quote && (o.stage === 'cotacao' || uncoveredIndexes(o).length > 0 || o.quote.follow))
        .sort((a, b) => b.n - a.n)
        .map(quotationSummary),
    }),
  },
];

// ---------------------------------------------------------------------------
// ONDA 3 (01/12/2026): senha do link público e envio da cotação ao fornecedor.
// Tudo na memória do navegador (recarregar a página zera os erros de senha e o
// histórico volta ao inicial). Rotas só deste simulador; a API real é a fazer.
// ---------------------------------------------------------------------------

const ACCESS_HEADER = 'X-Quotation-Access';

/** Senhas erradas por hash (zera com a certa; 5 = bloqueado até recarregar). */
const UNLOCK_FAILURES = new Map<string, number>();

function publicQuotationProvider(n: number, index: number): DemoProvider | null {
  const q = byN(n)?.quotations?.[index];
  return q ? PROVIDERS[q.provider] : null;
}

// Token do desbloqueio: assinatura simples (FNV-1a) do hash com o documento. O
// simulador recalcula para conferir, então recarregar a página não perde o acesso.
function fnv1a(text: string) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

const demoAccessToken = (hash: string, document: string) =>
  `demo.${hash}.${fnv1a(`${hash}|${onlyDigits(document)}|cerne-demo`)}`;

function hasPublicAccess(n: number, index: number, header: (name: string) => string | undefined) {
  const provider = publicQuotationProvider(n, index);
  if (!provider) return false;
  return header(ACCESS_HEADER) === demoAccessToken(`demo-${n}-${index}`, provider.document);
}

const PASSWORD_REQUIRED: MockResult = {
  status: 401,
  body: null,
  asError: true,
  message: 'Password required.',
  errors: { password: ['required'] },
};

interface DemoSendEntry {
  uuid: string;
  channel: 'email' | 'whatsapp';
  contact_name: string;
  destination: string;
  sent_by: Person;
  sent_at: string;
}

const quotationUuidOf = (n: number, index: number) => `${uuidOf(n)}-q${index}`;

/** Histórico inicial: a 0022 já foi enviada aos 4 primeiros fornecedores; a AgroVale (demo-22-4) ainda não. */
const SEND_HISTORY = new Map<string, DemoSendEntry[]>([
  [quotationUuidOf(22, 0), [
    { uuid: 'demo-send-22-0-1', channel: 'email', contact_name: 'Sementes Brasil Central', destination: 'vendas@sementesbc.test', sent_by: CARLOS, sent_at: '2026-11-23T10:05:00' },
    { uuid: 'demo-send-22-0-2', channel: 'email', contact_name: 'Helena Campos', destination: 'helena@sementesbc.test', sent_by: CARLOS, sent_at: '2026-11-23T10:05:00' },
  ]],
  [quotationUuidOf(22, 1), [
    { uuid: 'demo-send-22-1-1', channel: 'whatsapp', contact_name: 'Juliana Freitas', destination: '(64) 99654-7701', sent_by: CARLOS, sent_at: '2026-11-23T10:12:00' },
  ]],
  [quotationUuidOf(22, 2), [
    { uuid: 'demo-send-22-2-1', channel: 'email', contact_name: 'AgroNutri Insumos Ltda', destination: 'vendas@agronutri.test', sent_by: CARLOS, sent_at: '2026-11-23T10:20:00' },
  ]],
  [quotationUuidOf(22, 3), [
    { uuid: 'demo-send-22-3-1', channel: 'whatsapp', contact_name: 'Campo Forte Fertilizantes', destination: '(34) 99730-2215', sent_by: ANA, sent_at: '2026-11-24T08:02:00' },
  ]],
]);

function quotationExists(uuid: string) {
  return PURCHASES.some((o) => (o.quotations ?? []).some((_q, index) => quotationUuidOf(o.n, index) === uuid));
}

const historyOf = (uuid: string) =>
  [...(SEND_HISTORY.get(uuid) ?? [])].sort((a, b) => b.sent_at.localeCompare(a.sent_at));

const quotationSendRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/request-quotations\/([0-9a-f-]{36}-q\d+)\/send-history$/,
    handler: ({ match }) =>
      quotationExists(match[1])
        ? { body: historyOf(match[1]) }
        : { status: 404, body: null, asError: true, message: 'Not found' },
  },
  {
    // `{ channel: 'email', recipients: [{ name, email }], subject, message }` ou
    // `{ channel: 'whatsapp', recipients: [{ name, phone }] }` (registro ao abrir o WhatsApp).
    method: 'post',
    pattern: /^\/prototype\/request-quotations\/([0-9a-f-]{36}-q\d+)\/send$/,
    handler: ({ match, body }) => {
      if (!quotationExists(match[1])) return { status: 404, body: null, asError: true, message: 'Not found' };
      const input = parseBody(body);
      const channel: DemoSendEntry['channel'] | null =
        input.channel === 'whatsapp' ? 'whatsapp' : input.channel === 'email' ? 'email' : null;
      const recipients = (Array.isArray(input.recipients) ? input.recipients : [])
        .map((r: { name?: string; email?: string; phone?: string }) => ({
          name: String(r?.name ?? '').trim(),
          destination: String((channel === 'email' ? r?.email : r?.phone) ?? '').trim(),
        }))
        .filter((r: { destination: string }) => r.destination !== '');
      if (!channel || recipients.length === 0) {
        return {
          status: 422,
          body: null,
          asError: true,
          message: 'Informe ao menos um destinatário.',
          errors: { recipients: ['Informe ao menos um destinatário.'] },
        };
      }
      const now = new Date().toISOString();
      const current = SEND_HISTORY.get(match[1]) ?? [];
      SEND_HISTORY.set(match[1], [
        ...current,
        ...recipients.map((r: { name: string; destination: string }, i: number) => ({
          uuid: `demo-send-${Date.now()}-${current.length + i}`,
          channel,
          contact_name: r.name || r.destination,
          destination: r.destination,
          sent_by: ME,
          sent_at: now,
        })),
      ]);
      return { body: historyOf(match[1]) };
    },
  },
];

// ---- Solicitação: criar, editar e próximo código (02/12/2026, objeto único) ------------------------
// A Nova solicitação passa a gravar nos dados de demonstração (antes caía no mock sintético e não
// aparecia nas listas): o objeto NASCE na etapa Solicitação, com o código da sequência comum, a
// Operação, a safra e a Operação de cada item (29/12/2026, front oficial). O formulário não tem
// fazenda: na demonstração, a Santa Rita (premissa).

const requestPurchaseWriteRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/request-purchases\/next-code$/,
    handler: () => ({ body: { code: pad4(nextNumber()) } }),
  },
  {
    method: 'post',
    pattern: /^\/request-purchases$/,
    handler: ({ body }) => {
      const form = readRequestForm(body);
      const { fields, items } = form;
      const n = nextNumber();
      const now = new Date().toISOString();
      const refused = requestRefusal(form, fields.operation_uuid, fields.request_date || now);
      if (refused) return refused;
      const o: DemoPurchase = {
        n,
        code: pad4(n),
        stage: 'solicitacao',
        born: 'solicitacao',
        stages: [{ stage: 'solicitacao', at: now, user: ME }],
        operation_uuid: null,
        type: fields.type || 'P',
        requestStatus: 1,
        priority: fields.priority !== undefined ? Number(fields.priority) : 1,
        date: fields.request_date || now.slice(0, 10),
        description: fields.description ?? '',
        justification: fields.justification ?? '',
        observation: fields.observation || undefined,
        user: ME,
        responsible: ME,
        farm: SANTA_RITA,
        duration: '',
        items,
        movements: [{ status: 1, user: ME, at: now, elapsed: '' }],
        profile: purchaseParameters.flow().profile,
        harvest_uuid: fields.harvest_uuid || null,
      };
      setOperation(o, fields.operation_uuid);
      PURCHASES.push(o);
      return { status: 201, body: detail(o) };
    },
  },
  // Editar (POST com `_method=PUT`, como o serviço): só na etapa Solicitação e em "Solicitação" (1).
  {
    method: 'post',
    pattern: /^\/request-purchases\/([0-9a-f-]{36})$/,
    handler: ({ match, body }) => {
      const o = byUuid(match[1]);
      if (!o) return { status: 404, body: null };
      if (o.stage !== 'solicitacao' || (o.requestStatus ?? 1) !== 1) {
        return { status: 422, body: null, asError: true, message: 'A solicitação só muda na etapa Solicitação.' };
      }
      const form = readRequestForm(body);
      const { fields, items } = form;
      // A Operação da solicitação não muda depois de criada; o pedido antigo sem Operação abre só para leitura.
      const refused = requestRefusal(form, o.operation_uuid, fields.request_date || o.date);
      if (refused) return refused;
      const previous = o.items;
      o.date = fields.request_date || o.date;
      o.description = fields.description ?? o.description;
      o.justification = fields.justification ?? o.justification;
      o.observation = fields.observation || undefined;
      o.harvest_uuid = fields.harvest_uuid || null;
      // O valor não é digitado na Solicitação: o item que já existia mantém o que tinha.
      if (items.length) {
        o.items = items.map((item, index) => {
          const before = previous.findIndex((_, i) => itemUuidOf(o.n, i) === form.rows[index].item_uuid);
          return before >= 0 ? { ...item, amount: previous[before].amount } : item;
        });
      }
      return { body: detail(o) };
    },
  },
  // 29/12/2026 (front oficial): "Finalizar" (Mais ações) — mesma regra da tela (`canFinishRequest`) e as frases da API.
  {
    method: 'post',
    pattern: /^\/request-purchases\/([0-9a-f-]{36})\/finish$/,
    handler: ({ match }) => {
      const o = byUuid(match[1]);
      if (!o) return { status: 404, body: null };
      if (!hasOrder(o) || !canFinishRequest({ stage: o.stage, status: apiStatusOf(o) })) {
        const stage = languageRequestPurchases.requestPurchase.form.prototype.stage.names[o.stage];
        return refuse(
          o.stage === 'cotacao' && [2, 11].includes(apiStatusOf(o))
            ? 'Nenhuma proposta aprovada: envie as propostas para aprovação ("Finalizar e gerar ordens") antes de finalizar.'
            : `Só é possível finalizar uma Cotação em andamento com proposta aprovada ou uma Ordem com a compra efetuada. Este pedido está em ${stage} (${apiStatusLabel(o)}).`
        );
      }
      o.order.status = 9;
      o.movements.push({ status: 9, user: ME, at: new Date().toISOString(), elapsed: '' });
      return { body: detail(o) };
    },
  },
  {
    method: 'delete',
    pattern: /^\/request-purchases\/([0-9a-f-]{36})$/,
    handler: ({ match }) => {
      const o = byUuid(match[1]);
      if (!o) return { status: 404, body: null };
      if (o.stage !== 'solicitacao' || (o.requestStatus ?? 1) !== 1) {
        return refuse('A solicitação só pode ser excluída enquanto estiver no status "Solicitação".');
      }
      PURCHASES.splice(PURCHASES.indexOf(o), 1);
      return { status: 204, body: null };
    },
  },
];

/**
 * 29/12/2026 (front oficial): "Para eu aprovar" — só o que está na vez do usuário logado (ciência ou aprovação), uma
 * linha por proposta em decisão (o mesmo pedido pode aparecer mais de uma vez); a Ordem avulsa entra sem proposta.
 */
function pendingMyApprovalRows(): PendingMyApprovalRow[] {
  const mine = new Set(
    demoPurchasesAwaitingApproval()
      .filter((row) => row.turn_uuids.includes(ME.uuid))
      .map((row) => row.uuid)
  );
  const baseOf = (o: DemoPurchase) => ({
    uuid: uuidOf(o.n),
    code: o.code,
    description: o.description,
    stage: o.stage,
    operation: demoOperationRef(o.operation_uuid),
    farm: o.farm,
    request_date: o.date,
    status: apiStatusOf(o),
    status_label: apiStatusLabel(o),
    duration_label: o.duration || null,
    requester: o.user,
    responsible: o.responsible,
  });
  return [...PURCHASES].sort(newestFirst).flatMap((o): PendingMyApprovalRow[] => {
    const quote = o.quote;
    const inScience = quote?.stored === 'aguardando_ciencia';
    if (quote?.approval && isQuoteDeciding(o) && (inScience ? decidersOf(o).includes(ME.uuid) : mine.has(uuidOf(o.n)))) {
      const { band, required, requested_at } = quote.approval;
      return awardedOf(o).map((proposal, index) => ({
        ...baseOf(o),
        round_uuid: `${uuidOf(o.n)}-r${index}`,
        kind: 'quotation',
        phase: inScience ? 'science' : 'approval',
        value: proposal.total,
        tier: { from: band.from, to: band.to, required },
        waiting_since: requested_at,
        proposal: { uuid: `${uuidOf(o.n)}-p${index}`, provider: proposal.provider },
      }));
    }
    if (hasOrder(o) && o.order.approval && mine.has(uuidOf(o.n))) {
      const { band, required, requested_at, value } = o.order.approval;
      return [
        {
          ...baseOf(o),
          round_uuid: `${uuidOf(o.n)}-r0`,
          kind: 'standalone',
          phase: 'approval',
          value,
          tier: { from: band.from, to: band.to, required },
          waiting_since: requested_at,
          proposal: null,
        },
      ];
    }
    return [];
  });
}

const pendingMyApprovalRoute: MockRoute = {
  method: 'get',
  pattern: /^\/request-purchases\/pending-my-approval$/,
  handler: ({ params }) => {
    const search = String(params.search ?? '').trim().toLowerCase();
    const rows = pendingMyApprovalRows()
      .filter(
        (row) =>
          !search || `${row.code} ${row.description} ${row.proposal?.provider?.name ?? ''}`.toLowerCase().includes(search)
      )
      .filter((row) => !params.operation_uuid || row.operation?.uuid === params.operation_uuid)
      .filter((row) => !params.kind || row.kind === params.kind);
    return paginate(rows, params);
  },
};

export const purchaseOrderDemoRoutes: MockRoute[] = [
  // Onda F1 da fila fiscal: o catálogo da busca de itens (Ordem, Cotação), com o tipo de produto fiscal. Desde
  // 08/12/2026 mora aqui (era de `fiscalCatalogsDemo.ts`) e lê o cadastro de produtos. Só com `FISCAL_PROTOTYPE`.
  ...(FISCAL_PROTOTYPE
    ? [
        {
          method: 'get' as const,
          pattern: /^\/prototype\/purchase-products$/,
          handler: () => ({ body: demoPurchaseProducts() }),
        },
      ]
    : []),
  ...purchaseOrderRoutes,
  // 29/12/2026: "Mais ações" da Ordem (transferir, assumir, informar status, PDF e e-mail).
  ...orderMoreActionRoutes,
  // Cotação (Onda 4, 01/12; desde 02/12, a etapa Cotação do objeto único).
  ...quotationEntityRoutes,
  // Parametrizações de compra (Onda 6, 02/12): fluxo, faixas de cotação e alçadas.
  // F10 (03/12/2026): o impacto ao salvar as alçadas (compras aguardando aprovação seguem com a alçada antiga).
  ...purchaseParametersRoutes(applyProfileToPending, () => demoPurchasesAwaitingApproval().length, isDecidingNow),
  ...solicitationActions,
  ...requestPurchaseWriteRoutes,
  // Listas específicas antes do detalhe `/{uuid}`. Só a etapa Solicitação (02/12/2026), menos `/request-purchases`:
  // 29/12/2026 (front oficial), "Todas" (`scope=tenant`) e "Criadas por mim" (`scope=mine`) trazem o pedido em
  // qualquer etapa; a lista antiga pede só a etapa (`stage=solicitacao`).
  pendingMyApprovalRoute,
  listRoute(/^\/request-purchases\/my-processes$/, (o) => o.responsible.uuid === ME.uuid && ![9, 10].includes(apiStatusOf(o))),
  listRoute(/^\/request-purchases\/rejected$/, (o) => [5, 10].includes(apiStatusOf(o))),
  listRoute(/^\/request-purchases\/in-quotation$/, (o) => [1, 2].includes(apiStatusOf(o))),
  listRoute(/^\/request-purchases\/in-purchase$/, (o) => [6, 7].includes(apiStatusOf(o))),
  listRoute(
    /^\/request-purchases$/,
    (o, params) =>
      (params.scope === 'tenant' || o.user.uuid === ME.uuid) && (!params.stage || o.stage === params.stage),
    () => true
  ),
  listRoute(/^\/request-authorizations$/, (o) => [3, 4].includes(apiStatusOf(o))),
  listRoute(/^\/request-receipts$/, (o) => [7, 8].includes(apiStatusOf(o))),
  {
    method: 'get',
    pattern: /^\/request-purchases\/([0-9a-f-]{36})\/quotations$/,
    handler: ({ match }) => {
      const o = byUuid(match[1]);
      return o ? { body: quotationsOf(o) } : { status: 404, body: null };
    },
  },
  // 29/12/2026 (front oficial): a resposta que o COMPRADOR digita — incluir o fornecedor ou editar a cotação dele, com
  // frete, prazo de entrega (até 365 dias) e "Aceita fornecimento parcial".
  {
    method: 'post',
    pattern: /^\/request-quotations$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const o = byUuid(String(input.request_purchase_uuid ?? ''));
      if (!o) return { status: 404, body: null };
      const messages = languageRequestQuotations.requestQuotation.form.validation;
      const provider = providerKeyOf(input.provider_uuid);
      if (!provider || (o.quotations ?? []).some((q) => q.provider === provider)) {
        return { ...refuse(messages.providerRequired), errors: { provider_uuid: [messages.providerRequired] } };
      }
      const quotation = invitedQuotation(provider);
      const refused = applyManualResponse(quotation, input);
      if (refused) return refused;
      o.quotations = [...(o.quotations ?? []), quotation];
      return { status: 201, body: quotationsOf(o).at(-1) };
    },
  },
  {
    method: 'get',
    pattern: /^\/request-quotations\/([0-9a-f-]{36})-q(\d+)$/,
    handler: ({ match }) => {
      const o = byUuid(match[1]);
      const row = o ? quotationsOf(o)[Number(match[2])] : undefined;
      return row ? { body: row } : { status: 404, body: null };
    },
  },
  {
    method: 'put',
    pattern: /^\/request-quotations\/([0-9a-f-]{36})-q(\d+)$/,
    handler: ({ match, body }) => {
      const o = byUuid(match[1]);
      const quotation = o?.quotations?.[Number(match[2])];
      if (!o || !quotation) return { status: 404, body: null };
      const input = parseBody(body);
      const refused = applyManualResponse(quotation, input);
      if (refused) return refused;
      // Com a cotação recebida o fornecedor fica travado (contrato antigo, P09).
      const provider = providerKeyOf(input.provider_uuid);
      if (provider && quotation.status !== 3 && !o.quotations?.some((q) => q.provider === provider)) quotation.provider = provider;
      return { body: quotationsOf(o)[Number(match[2])] };
    },
  },
  // Envio ao fornecedor (Onda 3, 01/12): e-mail para vários contatos e registro do WhatsApp.
  ...quotationSendRoutes,
  // Senha do link público (Onda 3, 01/12): confere os 4 primeiros dígitos do CNPJ/CPF.
  {
    method: 'post',
    pattern: /^\/public\/request-quotations\/(demo-(\d+)-(\d+))\/unlock$/,
    handler: ({ match, body }) => {
      const provider = publicQuotationProvider(Number(match[2]), Number(match[3]));
      if (!provider) return { status: 404, body: null, asError: true, message: 'Not found' };
      const hash = match[1];
      const outcome = evaluateQuotationUnlock(
        String(parseBody(body).password ?? ''),
        provider.document,
        UNLOCK_FAILURES.get(hash) ?? 0
      );
      UNLOCK_FAILURES.set(hash, outcome.failures);
      if (outcome.result === 'locked') {
        return { status: 429, body: null, asError: true, message: 'Too Many Attempts.' };
      }
      if (outcome.result === 'wrong') {
        return {
          status: 422,
          body: null,
          asError: true,
          message: 'Senha incorreta.',
          errors: { password: ['Senha incorreta.'] },
          meta: { remaining_attempts: outcome.remaining },
        };
      }
      return { body: { access_token: demoAccessToken(hash, provider.document) } };
    },
  },
  // Formulário PÚBLICO do fornecedor (27/11, demonstração): `/public/request-quotations/{hash}`,
  // com o hash `demo-<n>-<índice da cotação>` (ex.: demo-22-4, a AgroVale na 0022).
  // Onda 3 (01/12): sem o token do desbloqueio (cabeçalho `X-Quotation-Access`) devolve 401.
  {
    method: 'get',
    pattern: /^\/public\/request-quotations\/demo-(\d+)-(\d+)$/,
    handler: ({ match, header }) => {
      const o = byN(Number(match[1]));
      const q = o?.quotations?.[Number(match[2])];
      if (!o || !q) return { status: 404, body: null };
      if (!hasPublicAccess(Number(match[1]), Number(match[2]), header)) return PASSWORD_REQUIRED;
      return {
        body: {
          status: q.status,
          status_label: q.status === 3 ? 'Recebida' : q.status === 2 ? 'Enviada' : 'Aguardando',
          note: `Favor cotar com entrega CIF na ${o.farm.description}. Validade mínima de 10 dias.`,
          requires_file: false,
          farm: { description: o.farm.description },
          request_purchase: { code: o.code, description: o.description, type: o.type, type_label: o.type },
          provider: { name: PROVIDERS[q.provider].name },
          // 08/12/2026: "Aceita fornecimento parcial" — o fornecedor responde aqui (padrão: não).
          accepts_partial: q.acceptsPartial ?? false,
          // 29/12/2026 (front oficial): frete e prazo em dias já informados.
          freight_value: q.freight ?? null,
          delivery_days: q.deliveryDays ?? null,
          items: o.items.map((item, index) => ({
            request_item_uuid: itemUuidOf(o.n, index),
            // Na Cotação direta o produto é o próprio nome do item: não repete.
            description:
              item.product && item.product !== item.description ? `${item.product} — ${item.description}` : item.description,
            brand: null,
            quantity: item.quantity ?? 0,
          })),
        },
      };
    },
  },
  {
    method: 'post',
    pattern: /^\/public\/request-quotations\/demo-(\d+)-(\d+)$/,
    handler: ({ match, body, header }) => {
      const o = byN(Number(match[1]));
      const q = o?.quotations?.[Number(match[2])];
      if (!o || !q) return { status: 404, body: null };
      if (!hasPublicAccess(Number(match[1]), Number(match[2]), header)) return PASSWORD_REQUIRED;
      // O envio é multipart: lê os preços `items[i][unitary_value]` quando vierem num FormData.
      // 29/12/2026 (front oficial): valor 0 = item não cotado; a quantidade é a do pedido (não vem no envio) e o
      // prazo de entrega vem em dias. ~~Sem estoque, quantidade ofertada, juros e previsão em data (27/11)~~.
      const prices: (number | null)[] = o.items.map(() => null);
      const payments: { payment_method: number; installments: number; interval: number }[] = [];
      let freight = 0;
      let deliveryDays: number | undefined;
      let acceptsPartial = q.acceptsPartial ?? false;
      let validUntil = q.validUntil;
      if (typeof FormData !== 'undefined' && body instanceof FormData) {
        body.forEach((value, key) => {
          const field = /^items\[(\d+)\]\[unitary_value\]$/.exec(key);
          if (field && Number(field[1]) < prices.length) prices[Number(field[1])] = Number(value) || null;
          const payment = /^payments\[(\d+)\]\[(payment_method|installments|interval)\]$/.exec(key);
          if (payment) {
            const i = Number(payment[1]);
            payments[i] = payments[i] ?? { payment_method: 0, installments: 1, interval: 0 };
            payments[i][payment[2] as 'payment_method' | 'installments' | 'interval'] = Number(value) || 0;
          }
          if (key === 'freight_value') freight = Number(value) || 0;
          if (key === 'delivery_days' && value !== '') deliveryDays = Number(value);
          // 08/12/2026: "Aceita fornecimento parcial" respondido pelo fornecedor (`1` = sim).
          if (key === 'accepts_partial') acceptsPartial = value === '1' || value === 'true';
          if (key === 'expiration_date' && value) validUntil = String(value).slice(0, 10);
        });
      }
      const refused = quotationResponseProblem(
        {
          freight,
          deliveryDays,
          total: o.items.reduce((sum, item, i) => sum + (item.quantity ?? 0) * (prices[i] ?? 0), 0),
        },
        languageRequestQuotations.requestQuotation.publicForm.validation
      );
      if (refused) return { status: 422, body: null, asError: true, message: refused.message, errors: { [refused.field]: [refused.message] } };
      const conditions = [...new Set(payments.filter(Boolean).map(paymentConditionText))];
      q.status = 3;
      q.date = new Date().toISOString();
      q.prices = prices;
      q.freight = round2(freight);
      q.deliveryDays = deliveryDays;
      q.acceptsPartial = acceptsPartial;
      q.validUntil = validUntil;
      q.payment = conditions[0];
      q.payments = conditions.length > 1 ? conditions : undefined;
      q.total = round2(o.items.reduce((sum, item, i) => sum + round2((item.quantity ?? 0) * (prices[i] ?? 0)), 0));
      return { body: null };
    },
  },
  // Mapa de cotações (27/11): itens e, por fornecedor, preço de cada item, frete,
  // desconto, prazo e condição. Sem `prices`, o fornecedor entra só com o total.
  {
    method: 'get',
    pattern: /^\/request-purchases\/([0-9a-f-]{36})\/prototype\/quotation-map$/,
    handler: ({ match }) => {
      const o = byUuid(match[1]);
      if (!o) return { status: 404, body: null };
      return { body: quotationMapData(o) };
    },
  },
  {
    method: 'get',
    pattern: /^\/request-purchases\/([0-9a-f-]{36})$/,
    handler: ({ match }) => {
      const o = byUuid(match[1]);
      return o ? { body: detail(o) } : { status: 404, body: null };
    },
  },
];
