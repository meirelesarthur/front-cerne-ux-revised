// -----------------------------------------------------------------------------
// DEV MOCKS — Ordens de compra de DEMONSTRAÇÃO (protótipo visual, 25/11/2026).
//
// Conjunto fixo e coerente de ordens de fazenda (fertilizante, semente, diesel,
// peças, serviço, frete…) para apresentar o fluxo antes da API. Substitui os
// dados gerados automaticamente só nas rotas da Ordem de compra; o resto segue
// no mock sintético. Ligado por `PURCHASE_ORDER_PROTOTYPE`
// (`config/v2/purchaseOrderPrototype.ts`). Todos os nomes são fictícios.
//
// Rotas: listas das 9 visões da tela única (`/request-purchases`, `?scope=all`,
// `my-processes`, `rejected`, `in-quotation`, `in-purchase`,
// `/request-authorizations`, `/request-receipts`), o detalhe
// (`/request-purchases/{uuid}`) e as cotações (`/request-purchases/{uuid}/quotations`).
// Campos que a API ainda não tem (`flow_profile`, `winning_provider`, `buyer`,
// `cancelled_at_step`) vêm junto, para o protótipo (ver `purchaseOrderSteps.ts`).
// -----------------------------------------------------------------------------

import type { MockResult, MockRoute } from '../index';

import { evaluateQuotationUnlock, onlyDigits } from '@/utils/requestQuotationPassword';

import {
  isQuotationOpen,
  quotationStatusOf,
  type QuotationStoredStatus,
} from '@/pages/Administrativo/Cotacoes/prototype/quotationEntityRules';

import {
  financialTotal,
  pendingLines,
  receiptState,
} from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderLines';
import {
  nextStandaloneOrderStatus,
  STANDALONE_ORDER_STATUS,
} from '@/pages/Administrativo/OrdensCompra/prototype/standaloneOrder';

import { supervisorsOf } from '@/pages/Administrativo/OrdensCompra/parametrizacoes/approvers';
import {
  acknowledgeRound,
  approvalProgress,
  bandRange,
  canAcknowledge,
  canDecideApprovalNow,
  type FinishDecisionInput,
  finishDecision,
  finishPlan,
  needsScience,
  nextApprovalStatus,
  quoteRequirement,
} from '@/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParameters';

import { approvalWindowStart } from '@/pages/Administrativo/Solicitacao/prototype/autoApprovalWindow';
import { buildQuotationMap } from '@/pages/Administrativo/Solicitacao/prototype/quotationMap';
import type { PurchaseOrderFlowProfile } from '@/pages/Administrativo/Solicitacao/prototype/purchaseOrderSteps';

import { awardTotal, buildAwardOrders, suggestAward } from '@/pages/Administrativo/Cotacoes/prototype/quotationAward';

import { DEMO_OPERATION, demoOperationGeneratesFinancial, demoOperationRef, demoOperationTypeOf } from './fiscalOperationsDemo';
import { DEMO_FARMS, DEMO_PEOPLE, personName, purchaseParameters, purchaseParametersRoutes } from './purchaseParametersDemo';

// Onda 6 (02/12): as pessoas de demonstração moram em `purchaseParametersDemo.ts` (também são os
// aprovadores das Alçadas de aprovação). Desde a fusão com Autorizadores (02/12), as fazendas também
// (o aprovador só vale nas fazendas que controla).
const { ME, ANA, JOAO, CARLOS, MARINA } = DEMO_PEOPLE;
const { SANTA_RITA, BOA_VISTA } = DEMO_FARMS;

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

const PROVIDERS = {
  agronutri: {
    uuid: 'demo-prov-agronutri', name: 'AgroNutri Insumos Ltda', email: 'vendas@agronutri.test', cellphone: '(34) 99812-4410',
    document: '41.827.365/0001-71',
    sellers: [
      { uuid: 'demo-seller-agronutri-1', name: 'Fábio Antunes', email: 'fabio@agronutri.test', phone: '(34) 99812-5501' },
      { uuid: 'demo-seller-agronutri-2', name: 'Priscila Nogueira', email: 'priscila@agronutri.test', phone: '(34) 99812-5502' },
    ],
  },
  campoforte: {
    uuid: 'demo-prov-campoforte', name: 'Campo Forte Fertilizantes', email: 'comercial@campoforte.test', cellphone: '(34) 99730-2215',
    document: '27.391.486/0001-92',
    sellers: [{ uuid: 'demo-seller-campoforte-1', name: 'Rogério Batista', email: 'rogerio@campoforte.test', phone: '(34) 99730-6610' }],
  },
  cerrado: {
    // Pessoa física (CPF), para mostrar a senha pelo CPF.
    uuid: 'demo-prov-cerrado', name: 'Cerrado Agro Comércio', email: 'pedidos@cerradoagro.test', cellphone: '(64) 99654-8832',
    document: '846.239.170-96',
    sellers: [
      { uuid: 'demo-seller-cerrado-1', name: 'Juliana Freitas', email: 'juliana@cerradoagro.test', phone: '(64) 99654-7701' },
      { uuid: 'demo-seller-cerrado-2', name: 'Marcos Tavares', email: null, phone: '(64) 99654-7702' },
    ],
  },
  sementesbrasil: {
    uuid: 'demo-prov-sementes', name: 'Sementes Brasil Central', email: 'vendas@sementesbc.test', cellphone: '(62) 99421-7790',
    document: '63.510.829/0001-54',
    sellers: [
      { uuid: 'demo-seller-sementes-1', name: 'Helena Campos', email: 'helena@sementesbc.test', phone: '(62) 99421-8801' },
      { uuid: 'demo-seller-sementes-2', name: 'Diego Martins', email: 'diego@sementesbc.test', phone: null },
    ],
  },
  postoestrada: {
    uuid: 'demo-prov-posto', name: 'Posto Estrada Real', email: 'faturamento@postoestrada.test', cellphone: '(34) 99118-3301',
    document: '58.204.713/0001-57',
    sellers: [{ uuid: 'demo-seller-posto-1', name: 'Sérgio Lopes', email: 'sergio@postoestrada.test', phone: '(34) 99118-4402' }],
  },
  tratormaq: {
    uuid: 'demo-prov-tratormaq', name: 'TratorMaq Peças Agrícolas', email: 'pecas@tratormaq.test', cellphone: '(34) 99265-0042',
    document: '39.061.572/0001-16',
    sellers: [
      { uuid: 'demo-seller-tratormaq-1', name: 'Vinícius Araújo', email: 'vinicius@tratormaq.test', phone: '(34) 99265-1101' },
      { uuid: 'demo-seller-tratormaq-2', name: 'Camila Rocha', email: 'camila@tratormaq.test', phone: '(34) 99265-1102' },
    ],
  },
  agrovale: {
    // Exemplo do link público `demo-22-4`: 3 vendedores, um sem e-mail e um sem telefone.
    uuid: 'demo-prov-agrovale', name: 'AgroVale Distribuidora', email: 'cotacao@agrovale.test', cellphone: '(34) 99644-1180',
    document: '71.439.026/0001-89',
    sellers: [
      { uuid: 'demo-seller-agrovale-1', name: 'Renata Prado', email: 'renata@agrovale.test', phone: '(34) 99644-2201' },
      { uuid: 'demo-seller-agrovale-2', name: 'Otávio Reis', email: null, phone: '(34) 99644-2202' },
      { uuid: 'demo-seller-agrovale-3', name: 'Lúcia Moraes', email: 'lucia@agrovale.test', phone: null },
    ],
  },
} satisfies Record<string, DemoProvider>;

/** Fornecedor como a API interna devolve na cotação: contatos, sem o documento. */
const providerRef = (p: DemoProvider) => ({
  uuid: p.uuid,
  name: p.name,
  email: p.email,
  cellphone: p.cellphone,
  phone: null,
  sellers: p.sellers,
});

const STATUS_LABEL: Record<number, string> = {
  1: 'Solicitação',
  2: 'Cotação em Andamento',
  3: 'Aguardando Aprovação',
  4: 'Aguardando Ciência',
  5: 'Pedido Não Aprovado',
  6: 'Aguardando a Compra',
  7: 'Compra Efetuada',
  8: 'Compra Recebida',
  9: 'Pedido Finalizado',
  10: 'Pedido Cancelado',
  11: 'Analisar Processo',
};

/** Onda 4 (01/12): a Solicitação aceita pelo comprador termina assim (situação 9 por baixo). */
const CONVERTED_LABEL = 'Convertida em cotação';

// Decisão do dono (02/12/2026): Reembolso (R), Adiantamento (A) e Despesa fixa (B) saem de vez da
// Solicitação — nenhuma Solicitação de demonstração usa esses tipos (a 0019 e a 0020 viraram Serviço).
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

interface DemoItem {
  description: string;
  quantity: number | null;
  amount: number;
  product?: string;
  /** Quantidade já recebida (padrão: tudo se a ordem foi recebida, senão 0). */
  received?: number;
  cancelled?: boolean;
}

interface DemoPayment {
  condition: string;
  installments: { seq: number; due_date: string; value: number; status: 'open' | 'paid' }[];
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
}

interface DemoDelivery {
  freight_type: 'CIF' | 'FOB';
  place: string;
  carrier?: string;
  needs_unloading: boolean;
  note?: string;
}

interface DemoMovement {
  status: number;
  user: { uuid: string; name: string };
  at: string;
  elapsed: string;
  justify?: string;
  /** Rótulo próprio do protótipo (ex.: "Convertida em cotação", Onda 4); sem ele, o da situação. */
  label?: string;
}

interface DemoQuotation {
  provider: keyof typeof PROVIDERS;
  status: 1 | 2 | 3;
  total: number;
  discount?: number;
  date?: string;
  /** Mapa de cotações (27/11): preço unitário por item, na ordem dos itens; null = não cotou. */
  prices?: (number | null)[];
  /** Itens que o fornecedor marcou "sem estoque" ao responder (27/11); não é o mesmo que "não cotou". */
  unavailable?: boolean[];
  freight?: number;
  deliveryDays?: number;
  payment?: string;
}

interface DemoOrder {
  n: number;
  /** Previsão de entrega da ORDEM (fornecedor único ⇒ uma data só), 26/11/2026. */
  forecast?: string;
  code: string;
  type: string;
  status: number;
  priority: number;
  date: string;
  description: string;
  justification: string;
  observation?: string;
  user: { uuid: string; name: string };
  responsible: { uuid: string; name: string };
  farm: { uuid: string; description: string };
  duration: string;
  items: DemoItem[];
  movements: DemoMovement[];
  quotations?: DemoQuotation[];
  authorizer?: { uuid: string; name: string };
  authorizationDate?: string;
  finalJustification?: string;
  classification?: 'N' | 'C' | 'O';
  dueDate?: string;
  nfe?: string;
  profile?: 'simples' | 'padrao' | 'completo';
  winner?: keyof typeof PROVIDERS;
  buyer?: { uuid: string; name: string };
  cancelledAt?: 'pedido' | 'cotacao' | 'aprovacao' | 'compra' | 'recebimento';
  ratio?: { category: string; center: string; percent: number }[];
  delivery?: DemoDelivery;
  approvals?: DemoApproval[];
  /** Número da ordem de origem (ordem separada/derivada). */
  parent?: number;
  payment?: DemoPayment;
  invoices?: DemoInvoice[];
  /** Situação antes de cancelar/encerrar (para "Reabrir"). */
  previousStatus?: number;
  /**
   * Registro de APOIO de uma Cotação direta (Onda 4, 01/12): guarda os itens e as respostas dos
   * fornecedores para reaproveitar a aba de cotações, o mapa e o envio (que trabalham pelo uuid da
   * Solicitação), mas não aparece em nenhuma lista de Solicitações.
   */
  hidden?: boolean;
  /**
   * Ordens de compra geradas a partir das respostas deste registro, uma por fornecedor. Desde a
   * Onda 4 (01/12) quem gera é a COTAÇÃO ("Finalizar e gerar ordens"), com o preço cotado
   * (`unitPrice`); a Solicitação não mostra mais as Ordens.
   */
  generated?: {
    /** Código da Ordem (as novas seguem a numeração das avulsas: OC-0032, OC-0033…). */
    code?: string;
    provider: keyof typeof PROVIDERS;
    items: { index: number; quantity: number; unitPrice?: number }[];
    /** Previsão de entrega da ordem (definida na tela da Ordem). */
    forecast?: string;
    date?: string;
    /** Situação da ordem (padrão 6, Aguardando a Compra). */
    status?: number;
  }[];
}

const installments = (values: number[], firstDue: string, stepDays: number, paid = 0) =>
  values.map((value, index) => {
    const due = new Date(`${firstDue}T12:00:00`);
    due.setDate(due.getDate() + index * stepDays);
    return { seq: index + 1, due_date: due.toISOString().slice(0, 10), value, status: index < paid ? ('paid' as const) : ('open' as const) };
  });

interface DemoApproval {
  level: number;
  label: string;
  user: { uuid: string; name: string };
  status: 'approved' | 'rejected' | 'pending';
  at?: string;
  note?: string;
}

const LEVEL_1 = 'Encarregado';
const LEVEL_2 = 'Diretoria — acima de R$ 100.000';
// 02/12 (fusão com Autorizadores): a ciência é do encarregado do solicitante (vínculo "É encarregado de").
// ~~"Ciência do gestor — depois da cotação" (`LEVEL_SCIENCE`, a 0016)~~: o histórico diz "encarregado".
const LEVEL_SUPERVISOR = 'Ciência do encarregado do solicitante (perfil Completo)';

// A ordem do roteiro é a 0012 (fertilizante, compra efetuada, recebimento em 2 cargas).
const ORDERS: DemoOrder[] = [
  {
    n: 12,
    code: '0012',
    type: 'P',
    // Onda 4 (01/12): convertida na Cotação COT-0001, que já gerou a OC-0012-1.
    status: 9,
    priority: 0,
    date: '2026-11-03',
    description: 'Adubação de plantio — soja safra 26/27',
    justification: 'Plantio começa em 05/12; o estoque cobre só 30% da área.',
    observation: 'Entrega em duas cargas, na sede da Santa Rita.',
    user: ANA,
    responsible: ME,
    farm: SANTA_RITA,
    duration: '22d 4h',
    forecast: '2026-11-28',
    // 26/11: a Ordem da AgroNutri (compra efetuada). Onda 4: gerada pela Cotação COT-0001.
    generated: [
      {
        code: 'OC-0012-1',
        provider: 'agronutri',
        items: [
          { index: 0, quantity: 40 },
          { index: 1, quantity: 12 },
        ],
        forecast: '2026-11-28',
        date: '2026-11-10',
        status: 7,
      },
    ],
    items: [
      { description: 'Fertilizante NPK 20-05-20 (t)', quantity: 40, amount: 138000, product: 'NPK 20-05-20' },
      { description: 'Ureia agrícola 45% N (t)', quantity: 12, amount: 46680, product: 'Ureia 45%' },
    ],
    movements: [
      { status: 1, user: ANA, at: '2026-11-03T08:12:00', elapsed: '2h' },
      {
        status: 9, label: CONVERTED_LABEL, user: CARLOS, at: '2026-11-03T10:30:00', elapsed: '—',
        justify: 'Aceita pelo comprador: virou a cotação COT-0001, com 3 fornecedores da região.',
      },
    ],
    quotations: [
      { provider: 'agronutri', status: 3, total: 189900, discount: 5220, date: '2026-11-05T11:00:00' },
      { provider: 'campoforte', status: 3, total: 192400, discount: 2400, date: '2026-11-06T09:20:00' },
      { provider: 'cerrado', status: 3, total: 197850, discount: 0, date: '2026-11-06T15:45:00' },
    ],
    authorizer: JOAO,
    authorizationDate: '2026-11-08',
    finalJustification: 'Aprovado: menor valor final e prazo de entrega antes do plantio.',
    classification: 'O',
    dueDate: '2026-12-15',
    profile: 'padrao',
    winner: 'agronutri',
    buyer: CARLOS,
    approvals: [
      { level: 1, label: LEVEL_1, user: JOAO, status: 'approved', at: '2026-11-08T15:10:00', note: 'Menor valor final e entrega antes do plantio.' },
      { level: 2, label: LEVEL_2, user: MARINA, status: 'approved', at: '2026-11-08T16:35:00', note: 'Dentro do orçamento de insumos da safra 26/27.' },
    ],
    ratio: [
      { category: 'Insumos agrícolas', center: 'Soja — Santa Rita', percent: 100 },
    ],
    payment: {
      condition: '30/60/90 dias da entrega',
      installments: installments([61560, 61560, 61560], '2026-12-15', 30),
      expenses: { freight: 0, insurance: 0, other: 0 },
    },
    delivery: {
      freight_type: 'CIF',
      place: 'Fazenda Santa Rita — armazém de insumos',
      carrier: 'Transportes Rio Grande',
      needs_unloading: true,
      note: 'Duas cargas; descarga com 2 chapas e pá carregadeira.',
    },
  },
  {
    n: 13,
    code: '0013',
    type: 'P',
    // Onda 4 (01/12): convertida na Cotação COT-0002 (em análise, 2 respostas).
    status: 9,
    priority: 0,
    date: '2026-11-18',
    description: 'Semente de soja — talhões 4 a 9',
    justification: 'Troca de cultivar indicada pelo agrônomo para áreas de reboleira.',
    user: ME,
    responsible: JOAO,
    farm: SANTA_RITA,
    duration: '7d 2h',
    forecast: '2026-12-02',
    items: [{ description: 'Semente soja TMG 7063 IPRO (sc 40 kg)', quantity: 320, amount: 108800, product: 'Soja TMG 7063' }],
    delivery: { freight_type: 'CIF', place: 'Fazenda Santa Rita — galpão de sementes', needs_unloading: true, note: 'Descarga com empilhadeira (big bags).' },
    movements: [
      { status: 1, user: ME, at: '2026-11-18T07:50:00', elapsed: '1h' },
      {
        status: 9, label: CONVERTED_LABEL, user: CARLOS, at: '2026-11-18T09:00:00', elapsed: '—',
        justify: 'Aceita pelo comprador: virou a cotação COT-0002.',
      },
    ],
    // Onda 4: preço por item para o mapa e para "Finalizar e gerar ordens" (320 sc).
    quotations: [
      { provider: 'sementesbrasil', status: 3, total: 108800, discount: 3264, date: '2026-11-20T10:00:00', prices: [340], freight: 0, deliveryDays: 6, payment: '30 dias' },
      { provider: 'cerrado', status: 3, total: 112000, discount: 0, date: '2026-11-21T16:00:00', prices: [350], freight: 0, deliveryDays: 4, payment: '30/60 dias' },
    ],
    profile: 'padrao',
    buyer: CARLOS,
  },
  {
    n: 14,
    code: '0014',
    type: 'P',
    // Onda 4 (01/12): convertida na Cotação COT-0003 (1 resposta de 3).
    status: 9,
    priority: 1,
    date: '2026-11-21',
    description: 'Diesel S10 — abastecimento do plantio',
    justification: 'Consumo previsto de 18 mil litros entre dezembro e janeiro.',
    user: ANA,
    responsible: CARLOS,
    farm: BOA_VISTA,
    duration: '4d 6h',
    forecast: '2026-12-01',
    items: [{ description: 'Óleo diesel S10 (L)', quantity: 18000, amount: 112860, product: 'Diesel S10' }],
    delivery: { freight_type: 'CIF', place: 'Fazenda Boa Vista — tanque de combustível', carrier: 'Posto Estrada Real', needs_unloading: false },
    movements: [
      { status: 1, user: ANA, at: '2026-11-21T13:00:00', elapsed: '3h' },
      {
        status: 9, label: CONVERTED_LABEL, user: CARLOS, at: '2026-11-21T16:00:00', elapsed: '—',
        justify: 'Aceita pelo comprador: virou a cotação COT-0003.',
      },
    ],
    quotations: [
      { provider: 'postoestrada', status: 3, total: 112860, discount: 900, date: '2026-11-24T08:00:00', prices: [6.27], freight: 0, deliveryDays: 2, payment: '28 dias' },
      { provider: 'cerrado', status: 2, total: 0 },
      { provider: 'agronutri', status: 1, total: 0 },
    ],
    profile: 'padrao',
    buyer: CARLOS,
  },
  {
    n: 15,
    code: '0015',
    type: 'M',
    status: 1,
    priority: 0,
    date: '2026-11-25',
    description: 'Rolamento e retentor do cubo — trator JD 6125J',
    justification: 'Trator parado na Boa Vista desde ontem; plantio em 10 dias.',
    user: ME,
    responsible: ME,
    farm: BOA_VISTA,
    duration: '5h',
    forecast: '2026-11-27',
    items: [
      { description: 'Rolamento do cubo dianteiro', quantity: 2, amount: 1840, product: 'Rolamento 32212' },
      { description: 'Retentor do cubo', quantity: 2, amount: 310, product: 'Retentor JD' },
    ],
    delivery: { freight_type: 'FOB', place: 'Retirada na TratorMaq (Uberlândia)', needs_unloading: false, note: 'O motorista da fazenda retira no balcão.' },
    movements: [{ status: 1, user: ME, at: '2026-11-25T07:30:00', elapsed: '5h' }],
    profile: 'simples',
  },
  {
    n: 16,
    code: '0016',
    type: 'S',
    status: 6,
    priority: 1,
    date: '2026-11-10',
    description: 'Aplicação aérea de dessecante — 420 ha',
    justification: 'Dessecação pré-plantio; janela de chuva fecha em 20 dias.',
    user: MARINA,
    responsible: CARLOS,
    farm: SANTA_RITA,
    duration: '15d',
    forecast: '2026-11-22',
    items: [{ description: 'Aplicação aérea (ha)', quantity: 420, amount: 54600 }],
    movements: [
      { status: 1, user: MARINA, at: '2026-11-10T08:00:00', elapsed: '1d' },
      { status: 2, user: CARLOS, at: '2026-11-11T08:00:00', elapsed: '6d' },
      { status: 3, user: CARLOS, at: '2026-11-17T09:00:00', elapsed: '1d' },
      { status: 4, user: JOAO, at: '2026-11-18T09:00:00', elapsed: '2d' },
      { status: 6, user: ME, at: '2026-11-20T11:00:00', elapsed: '5d', justify: 'Ciência dada pela diretoria (valor acima da alçada).' },
    ],
    quotations: [
      { provider: 'cerrado', status: 3, total: 54600, discount: 1600, date: '2026-11-14T10:00:00' },
      { provider: 'agronutri', status: 3, total: 58800, discount: 0, date: '2026-11-15T10:00:00' },
    ],
    authorizer: JOAO,
    authorizationDate: '2026-11-18',
    finalJustification: 'Melhor preço por hectare e disponibilidade de aeronave.',
    profile: 'completo',
    winner: 'cerrado',
    buyer: CARLOS,
    payment: {
      condition: '28 dias após a aplicação',
      installments: installments([54600], '2026-12-20', 0),
      expenses: { freight: 0, insurance: 0, other: 0 },
    },
    approvals: [
      { level: 1, label: LEVEL_1, user: JOAO, status: 'approved', at: '2026-11-18T09:00:00', note: 'Melhor preço por hectare.' },
      { level: 2, label: LEVEL_SUPERVISOR, user: ME, status: 'approved', at: '2026-11-20T11:00:00', note: 'Ciente; janela de aplicação curta.' },
    ],
  },
  {
    n: 17,
    code: '0017',
    type: 'E',
    status: 9,
    priority: 2,
    date: '2026-10-02',
    description: 'Frete de milho — armazém Uberlândia',
    justification: 'Venda fechada para entrega em outubro.',
    user: ANA,
    responsible: ANA,
    farm: BOA_VISTA,
    duration: '18d',
    forecast: '2026-10-15',
    items: [{ description: 'Frete rodoviário (t)', quantity: 600, amount: 42000 }],
    delivery: { freight_type: 'FOB', place: 'Armazém Cerrado Grãos — Uberlândia', carrier: 'Transportes Rio Grande', needs_unloading: false },
    movements: [
      { status: 1, user: ANA, at: '2026-10-02T08:00:00', elapsed: '1d' },
      { status: 6, user: CARLOS, at: '2026-10-03T08:00:00', elapsed: '2d' },
      { status: 7, user: CARLOS, at: '2026-10-05T08:00:00', elapsed: '12d' },
      { status: 8, user: ANA, at: '2026-10-17T08:00:00', elapsed: '3d' },
      { status: 9, user: ANA, at: '2026-10-20T08:00:00', elapsed: '—', justify: 'Frete conferido com os tíquetes de balança.' },
    ],
    nfe: '000.482.117',
    profile: 'simples',
    buyer: CARLOS,
    payment: {
      condition: 'À vista na entrega',
      installments: installments([42000], '2026-10-17', 0, 1),
      expenses: { freight: 0, insurance: 0, other: 0 },
    },
    invoices: [
      { uuid: 'demo-nf-17-1', issuer: 'Transportes Rio Grande', number: '482117', series: '1', issued_at: '2026-10-16', entered_at: '2026-10-17', value: 42000 },
    ],
  },
  {
    n: 18,
    code: '0018',
    type: 'U',
    status: 5,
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
  // Decisão do dono (02/12/2026): Reembolso, Adiantamento e Despesa fixa saem de vez da Solicitação.
  // ~~0019 "Energia elétrica" (Despesa fixa) e 0020 "Adiantamento — equipe de colheita" (Adiantamento)~~:
  // viraram Serviço, mantendo as situações (cancelada e recebida) para as visões da lista.
  {
    n: 19,
    code: '0019',
    type: 'S',
    status: 10,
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
  {
    n: 20,
    code: '0020',
    type: 'S',
    status: 8,
    priority: 1,
    date: '2026-11-12',
    description: 'Colheita manual de café — equipe temporária',
    justification: 'Mão de obra contratada para a semana de pico da colheita.',
    user: ME,
    responsible: ANA,
    farm: BOA_VISTA,
    duration: '9d',
    forecast: '2026-11-15',
    items: [{ description: 'Diárias de colheita (equipe temporária)', quantity: 40, amount: 9600 }],
    movements: [
      { status: 1, user: ME, at: '2026-11-12T08:00:00', elapsed: '1d' },
      { status: 7, user: CARLOS, at: '2026-11-13T08:00:00', elapsed: '5d' },
      { status: 8, user: ANA, at: '2026-11-18T08:00:00', elapsed: '3d' },
    ],
    profile: 'simples',
    buyer: CARLOS,
  },
  {
    n: 21,
    code: '0021',
    type: 'M',
    status: 4,
    priority: 1,
    date: '2026-11-19',
    description: 'Revisão do pivô central 2 — motorredutores',
    justification: 'Pivô para irrigação do feijão de inverno.',
    user: ME,
    responsible: JOAO,
    farm: SANTA_RITA,
    duration: '6d',
    forecast: '2026-11-24',
    items: [
      { description: 'Motorredutor 1,5 cv', quantity: 3, amount: 16500, product: 'Motorredutor pivô' },
      { description: 'Mão de obra de revisão', quantity: 1, amount: 4800 },
    ],
    delivery: { freight_type: 'CIF', place: 'Fazenda Santa Rita — pivô 2', carrier: 'TratorMaq Peças Agrícolas', needs_unloading: true, note: 'Instalação feita pelo técnico do fornecedor.' },
    // 27/11: perfil Completo — a ciência do gestor vem logo depois do pedido,
    // antes da cotação; a 0021 está parada nela.
    movements: [
      { status: 1, user: ME, at: '2026-11-19T08:00:00', elapsed: '2h' },
      { status: 4, user: ME, at: '2026-11-19T10:00:00', elapsed: '6d' },
    ],
    authorizer: JOAO,
    profile: 'completo',
    buyer: CARLOS,
    // 02/12: quem dá a ciência é o encarregado do solicitante (João é encarregado do Usuário UX).
    approvals: [{ level: 1, label: LEVEL_SUPERVISOR, user: JOAO, status: 'pending' }],
  },
  // Separada da 0013 (Vínculos: origem e derivada).
  {
    n: 22,
    code: '0022',
    type: 'P',
    status: 2,
    priority: 1,
    date: '2026-11-23',
    description: 'Plantio do milho — talhão 12 (separada da 0013)',
    justification: 'Insumos do milho separados da solicitação de sementes de soja para cotar com outros fornecedores.',
    user: ME,
    responsible: CARLOS,
    farm: SANTA_RITA,
    duration: '2d',
    forecast: '2026-12-05',
    // 27/11: cotação de exemplo para o "Mapa de cotações" — 5 itens, 4 fornecedores,
    // preço por item (null = não cotou), frete, desconto, prazo e condição.
    items: [
      { description: 'Semente milho híbrido (sc 60 mil sementes)', quantity: 45, amount: 40500, product: 'Milho híbrido' },
      { description: 'Inoculante para milho (dose)', quantity: 45, amount: 810, product: 'Inoculante Azospirillum' },
      { description: 'Tratamento de sementes (L)', quantity: 20, amount: 2900, product: 'Tratamento de sementes' },
      { description: 'Adubo NPK 08-28-16 (t)', quantity: 12, amount: 38400, product: 'NPK 08-28-16' },
      { description: 'Herbicida pré-emergente (L)', quantity: 60, amount: 3120, product: 'Herbicida pré-emergente' },
    ],
    movements: [
      { status: 1, user: ME, at: '2026-11-23T10:00:00', elapsed: '1h', justify: 'Separada da solicitação 0013.' },
      { status: 2, user: CARLOS, at: '2026-11-23T11:00:00', elapsed: '2d' },
    ],
    quotations: [
      {
        provider: 'sementesbrasil', status: 3, total: 43387.5, discount: 300, date: '2026-11-24T09:30:00',
        prices: [880, 17.5, 150, null, null], unavailable: [false, false, false, true, true],
        freight: 0, deliveryDays: 5, payment: '30 dias',
      },
      {
        provider: 'cerrado', status: 3, total: 85360, discount: 500, date: '2026-11-24T14:00:00',
        prices: [910, 18, 140, 3150, 50], freight: 450, deliveryDays: 7, payment: '30/60 dias',
      },
      {
        provider: 'agronutri', status: 3, total: 85135.5, discount: 0, date: '2026-11-24T16:10:00',
        prices: [925, 16.9, 138, 3090, 48.5], freight: 0, deliveryDays: 4, payment: '28 dias',
      },
      {
        provider: 'campoforte', status: 3, total: 39300, discount: 0, date: '2026-11-25T08:40:00',
        prices: [null, null, null, 3020, 51], unavailable: [true, true, true, false, false],
        freight: 380, deliveryDays: 6, payment: '45 dias',
      },
      // 27/11: cotação ainda pendente — o link público de exemplo é /orcamento/demo-22-4.
      { provider: 'agrovale', status: 2, total: 0 },
    ],
    // 02/12 (fusão com Autorizadores): perfil Completo, para o roteiro da ciência do encarregado do
    // solicitante (João) antes da aprovação da alçada. ~~padrao~~.
    profile: 'completo',
    buyer: CARLOS,
    parent: 13,
  },
  // Onda 4 (01/12): registro de APOIO da Cotação direta COT-0004 (sem Solicitação). Não aparece
  // nas listas de Solicitações; guarda itens e respostas para a aba de cotações, o mapa e o envio.
  {
    n: 904,
    hidden: true,
    code: 'COT-0004',
    type: 'P',
    status: 2,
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
    movements: [{ status: 2, user: CARLOS, at: '2026-11-26T09:00:00', elapsed: '' }],
    quotations: [
      {
        provider: 'postoestrada', status: 3, total: 9108, discount: 0, date: '2026-11-27T10:15:00',
        prices: [489, 405, null], unavailable: [false, false, true], freight: 0, deliveryDays: 3, payment: '28 dias',
      },
      {
        provider: 'tratormaq', status: 3, total: 11304, discount: 150, date: '2026-11-27T15:40:00',
        prices: [505, 398, 515], freight: 120, deliveryDays: 5, payment: '30 dias',
      },
      { provider: 'cerrado', status: 2, total: 0 },
    ],
    profile: 'padrao',
    buyer: CARLOS,
  },
];

const uuidOf = (n: number) => `0000d3e0-0000-4000-8000-${String(n).padStart(12, '0')}`;

// Recebido do item (explícito ou, sem registro, tudo quando a ordem já foi recebida).
const receivedOf = (o: DemoOrder, item: DemoItem) =>
  item.received ?? ([8, 9].includes(o.status) ? item.quantity ?? 0 : 0);

// Recebida em parte: compra efetuada, algo recebido e ainda há saldo.
function isPartial(o: DemoOrder) {
  if (o.status !== 7) return false;
  const withQty = o.items.filter((item) => item.quantity !== null && !item.cancelled);
  const received = withQty.some((item) => receivedOf(o, item) > 0);
  const pending = withQty.some((item) => receivedOf(o, item) < (item.quantity ?? 0));
  return received && pending;
}

function listItem(o: DemoOrder) {
  return {
    uuid: uuidOf(o.n),
    code: o.code,
    type: o.type,
    type_label: TYPE_LABEL[o.type],
    status: o.status,
    // Protótipo: "Recebimento parcial" como rótulo da situação 7 com saldo; Onda 4: a
    // Solicitação aceita pelo comprador fica "Convertida em cotação".
    status_label: quotationOfRequest(o)
      ? CONVERTED_LABEL
      : isPartial(o)
        ? 'Recebimento parcial'
        : STATUS_LABEL[o.status],
    receipt_partial: isPartial(o),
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
    received_quotations_count: o.quotations?.filter((q) => q.status === 3).length ?? 0,
    approved_quotations_count: o.winner ? 1 : 0,
    is_authorizer: o.authorizer?.uuid === ME.uuid,
    has_financial: o.status >= 7,
    nfe: o.nfe ?? null,
    updated_on: o.movements.at(-1)?.at ?? o.date,
    created_at: `${o.date}T08:00:00`,
    // Protótipo: campos que a API ainda não tem.
    flow_profile: o.profile ?? 'padrao',
    winning_provider: o.winner ? { uuid: PROVIDERS[o.winner].uuid, name: PROVIDERS[o.winner].name } : null,
    buyer: o.buyer ?? null,
    cancelled_at_step: o.cancelledAt,
    delivery_forecast: o.forecast ?? null,
  };
}

function detail(o: DemoOrder) {
  const children = ORDERS.filter((c) => c.parent === o.n);
  const parent = ORDERS.find((p) => p.n === o.parent);
  return {
    ...listItem(o),
    parent_uuid: parent ? uuidOf(parent.n) : null,
    parent: parent ? { uuid: uuidOf(parent.n), code: parent.code, justification: parent.justification } : null,
    children_uuids: children.map((c) => uuidOf(c.n)),
    // Protótipo: aprovações por nível de alçada.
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
    harvest: { uuid: 'demo-harvest-2627', description: 'Safra 26/27' },
    items: o.items.map((item, index) => ({
      uuid: `${uuidOf(o.n)}-i${index}`,
      product: item.product ? { uuid: `demo-prod-${o.n}-${index}`, description: item.product } : null,
      description: item.description,
      brand: null,
      observation: null,
      status: o.status >= 8 ? 'E' : 'P',
      status_label: o.status >= 8 ? 'Entregue' : 'Pendente',
      quantity: item.quantity,
      amount: item.amount,
      authorized_quantity: item.quantity,
      name: null,
      nif: null,
      phone: null,
      service_description: null,
      daily_quantity: null,
      delivery_date: null,
      forecast_delivery_date: null, // a previsão é da ordem (`delivery_forecast`), não do item
      is_authorized: o.status >= 6,
      // Protótipo: valor unitário e quantidade recebida (saldo = qtde − recebido).
      unit_price: item.quantity ? item.amount / item.quantity : item.amount,
      received_quantity: item.quantity === null ? null : receivedOf(o, item),
      cancelled: !!item.cancelled,
    })),
    payment: o.payment ?? null,
    invoices: o.invoices ?? [],
    delivery: o.delivery
      ? { ...o.delivery, carrier: o.delivery.carrier ?? null, note: o.delivery.note ?? null }
      : null,
    movements: o.movements.map((m, index) => ({
      uuid: `${uuidOf(o.n)}-m${index}`,
      status: m.status,
      status_label: m.label ?? STATUS_LABEL[m.status],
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
    finalization_note: o.status === 9 ? 'Encerrada sem pendências.' : null,
    final_justification: o.finalJustification ?? null,
    receipt_date: o.status >= 8 ? o.movements.at(-1)?.at.slice(0, 10) ?? null : null,
    receipt_note: o.status >= 8 ? 'Recebido conforme pedido.' : null,
    ratio: (o.ratio ?? []).map((r, index) => ({
      category: { uuid: `demo-cat-${index}`, description: r.category },
      center: { uuid: `demo-center-${index}`, description: r.center },
      percent: r.percent,
    })),
    quotation_justification: null,
    children: children.map((c) => ({ uuid: uuidOf(c.n), code: c.code, justification: c.justification })),
    // Onda 4 (01/12): a Cotação em que a Solicitação foi convertida (a Solicitação não mostra
    // mais as Ordens: cada tela mostra só o passo anterior, e a Cotação mostra as Ordens).
    converted_quotation: (() => {
      const q = quotationOfRequest(o);
      return q
        ? { uuid: quotationUuid(q), code: quotationCode(q), status: quotationStatus(q), science_skipped: !!q.scienceSkipped }
        : null;
    })(),
  };
}

function quotationsOf(o: DemoOrder) {
  // Saving: economia do valor final sobre a cotação recebida mais cara (%).
  const nets = (o.quotations ?? [])
    .filter((q) => q.status === 3)
    .map((q) => q.total - (q.discount ?? 0));
  const highest = nets.length ? Math.max(...nets) : 0;
  return (o.quotations ?? []).map((q, index) => {
    const provider = PROVIDERS[q.provider];
    const received = q.status === 3;
    const net = q.total - (q.discount ?? 0);
    const saving = received && highest > 0 ? Math.round(((highest - net) / highest) * 10000) / 100 : 0;
    return {
      uuid: `${uuidOf(o.n)}-q${index}`,
      hash: `demo-${o.n}-${index}`,
      quotation_date: received ? q.date ?? null : null,
      expiration_date: null,
      total_value: received ? q.total : 0,
      discount: received ? q.discount ?? 0 : 0,
      saving,
      unavailable_items_count: (q.unavailable ?? []).filter(Boolean).length,
      status: q.status,
      status_label: q.status === 3 ? 'Recebida' : q.status === 2 ? 'Enviada' : 'Aguardando',
      requires_file: false,
      note: null,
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
      selected: o.winner === q.provider,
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

// Onda 4 (01/12, sobra da Onda 2): o filtro de Tipo oferece só Produto (P) e Serviço (S); cada um
// acha também os tipos antigos do mesmo grupo (mesma regra de `Solicitacao/prototype/requestItemKind.ts`).
const TYPE_GROUP: Record<string, string[]> = {
  P: ['P', 'U', 'F'],
  S: ['S', 'D', 'C', 'E', 'M'],
};

function applyFilters(orders: DemoOrder[], params: Record<string, any>) {
  const search = String(params.search ?? '').trim().toLowerCase();
  const status = params.status !== undefined && params.status !== '' ? Number(params.status) : undefined;
  return orders
    .filter((o) => !search || `${o.code} ${o.description} ${o.justification}`.toLowerCase().includes(search))
    .filter((o) => status === undefined || o.status === status)
    .filter((o) => !params.type || (TYPE_GROUP[params.type] ?? [params.type]).includes(o.type))
    .filter((o) => !params.date_from || o.date >= String(params.date_from).slice(0, 10))
    .filter((o) => !params.date_to || o.date <= String(params.date_to).slice(0, 10));
}

const newestFirst = (a: DemoOrder, b: DemoOrder) => b.date.localeCompare(a.date);

function listRoute(pattern: RegExp, scopeFilter: (o: DemoOrder, params: Record<string, any>) => boolean): MockRoute {
  return {
    method: 'get',
    pattern,
    handler: ({ params }) =>
      paginate(
        // Registro de apoio da Cotação direta (Onda 4) não é Solicitação: fica fora das listas.
        applyFilters(ORDERS.filter((o) => !o.hidden && scopeFilter(o, params)), params)
          .sort(newestFirst)
          .map(listItem),
        params
      ),
  };
}

const byUuid = (uuid: string) => ORDERS.find((o) => uuidOf(o.n) === uuid);

// ---- Ações simuladas do protótipo (lote 4) ---------------------------------
// Mudam a ordem NA MEMÓRIA (recarregar a página volta ao estado inicial) e
// registram cada ação na linha do tempo, com a justificativa.

const parseBody = (body: unknown) => {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, any>;
    } catch {
      return {};
    }
  }
  return (body ?? {}) as Record<string, any>;
};

function addMovement(o: DemoOrder, status: number, justify?: string) {
  // Sem "tempo gasto": a ação acabou de acontecer.
  o.movements.push({ status, user: ME, at: new Date().toISOString(), elapsed: '', justify });
}

const itemIndex = (o: DemoOrder, itemUuid: string) =>
  o.items.findIndex((_, index) => `${uuidOf(o.n)}-i${index}` === itemUuid);

function settleAfterReceipt(o: DemoOrder) {
  const withQty = o.items.filter((item) => item.quantity !== null && !item.cancelled);
  const allReceived = withQty.every((item) => receivedOf(o, item) >= (item.quantity ?? 0));
  if (allReceived && withQty.length) o.status = 8;
}

function actionRoute(action: string, run: (o: DemoOrder, body: Record<string, any>) => void): MockRoute {
  return {
    method: 'post',
    pattern: new RegExp(`^/request-purchases/([0-9a-f-]{36})/prototype/${action}$`),
    handler: ({ match, body }) => {
      const order = byUuid(match[1]);
      if (!order) return { status: 404, body: null };
      run(order, parseBody(body));
      return { body: detail(order) };
    },
  };
}

const actionRoutes: MockRoute[] = [
  // Recebimento (parcial ou total) com a NF: soma ao recebido, liga a NF e, sem saldo, conclui.
  actionRoute('receipt', (o, body) => {
    const invoice = body.invoice ?? {};
    (body.items ?? []).forEach((row: { item_uuid: string; quantity: number }) => {
      const index = itemIndex(o, row.item_uuid);
      const item = o.items.at(index);
      if (!item || item.quantity === null) return;
      const current = receivedOf(o, item);
      item.received = Math.min(item.quantity, current + Number(row.quantity || 0));
    });
    const winner = o.winner ? PROVIDERS[o.winner].name : 'Fornecedor';
    o.invoices = [
      ...(o.invoices ?? []),
      {
        uuid: `demo-nf-${o.n}-${(o.invoices?.length ?? 0) + 1}`,
        issuer: winner,
        number: String(invoice.number ?? ''),
        series: String(invoice.series ?? '1'),
        issued_at: String(invoice.issued_at ?? new Date().toISOString().slice(0, 10)),
        entered_at: new Date().toISOString().slice(0, 10),
        value: Number(invoice.value ?? 0),
      },
    ];
    o.nfe = String(invoice.number ?? o.nfe ?? '');
    settleAfterReceipt(o);
    addMovement(o, o.status, `NF ${invoice.number ?? ''} registrada${o.status === 8 ? '; recebimento concluído.' : '; recebimento parcial.'}`);
  }),
  // Cancelar saldo: o que falta deixa de ser esperado; com algo recebido encerra, senão cancela.
  actionRoute('cancel-balance', (o, body) => {
    o.previousStatus = o.status;
    const received = o.items.some((item) => receivedOf(o, item) > 0);
    o.items.forEach((item) => {
      if (item.quantity !== null && receivedOf(o, item) < item.quantity) item.cancelled = true;
    });
    o.status = received ? 9 : 10;
    o.cancelledAt = 'recebimento';
    addMovement(o, o.status, `Saldo cancelado: ${body.justify ?? ''}`);
  }),
  // Cancelar um item: deixa de ser esperado; sem mais saldo, conclui o recebimento.
  actionRoute('cancel-item', (o, body) => {
    const item = o.items.at(itemIndex(o, body.item_uuid));
    if (!item) return;
    item.cancelled = true;
    settleAfterReceipt(o);
    addMovement(o, o.status, `Item cancelado (${item.description}): ${body.justify ?? ''}`);
  }),
  // Reabrir: volta à situação anterior e os itens cancelados voltam a ser esperados.
  actionRoute('reopen', (o, body) => {
    o.status = o.previousStatus ?? 7;
    o.previousStatus = undefined;
    o.cancelledAt = undefined;
    o.items.forEach((item) => {
      item.cancelled = false;
    });
    addMovement(o, o.status, `Ordem reaberta: ${body.justify ?? ''}`);
  }),
  // "Adicionar fornecedor" na aba de cotações (sobra da Onda 4, feita na Onda 5, 02/12): com o protótipo,
  // grava nos dados de demonstração (antes chamava a API real). O fornecedor entra "Aguardando"; repetido
  // é ignorado. `{ provider_uuid }`.
  actionRoute('add-provider', (o, body) => {
    const key = (Object.keys(PROVIDERS) as (keyof typeof PROVIDERS)[]).find(
      (k) => PROVIDERS[k].uuid === body.provider_uuid
    );
    if (!key || (o.quotations ?? []).some((q) => q.provider === key)) return;
    o.quotations = [...(o.quotations ?? []), { provider: key, status: 1, total: 0 }];
  }),
  // ~~Gerar ordens (26/11) na Solicitação~~ — saiu na Onda 4 (01/12): quem gera as Ordens é a
  // Cotação ("Finalizar e gerar ordens", rota `/prototype/quotations/{uuid}/finish`).
  //
  // "Aceitar e cotar" (Onda 4): o comprador escolhe os fornecedores e a Operação; nasce a Cotação
  // e a Solicitação termina "Convertida em cotação". As respostas de demonstração dos fornecedores
  // escolhidos ficam (para dar para finalizar na apresentação); fornecedor novo nasce "Aguardando".
  // Perfil Simples: Cotação automática — um fornecedor, sem link e sem mínimo; a resposta leva o
  // valor da própria Solicitação e a Cotação já finaliza, gerando a Ordem.
  actionRoute('accept-and-quote', (o, body) => {
    if (quotationOfRequest(o)) return;
    const keys = Object.keys(PROVIDERS) as (keyof typeof PROVIDERS)[];
    const chosen = (Array.isArray(body.provider_uuids) ? body.provider_uuids : [])
      .map((uuid: string) => keys.find((key) => PROVIDERS[key].uuid === uuid))
      .filter(Boolean) as (keyof typeof PROVIDERS)[];
    if (chosen.length === 0) return;
    const simple = (o.profile ?? 'padrao') === 'simples';
    const invited = simple ? chosen.slice(0, 1) : chosen;
    // Mantém a ordem das respostas que já existem (o link `demo-22-4` continua valendo) e junta as novas.
    const kept = (o.quotations ?? []).filter((q) => invited.includes(q.provider));
    const added = invited
      .filter((key) => !kept.some((q) => q.provider === key))
      .map((provider): DemoQuotation => ({ provider, status: 1, total: 0 }));
    o.quotations = [...kept, ...added];
    if (simple) {
      const q = o.quotations[0];
      q.status = 3;
      q.date = new Date().toISOString();
      q.prices = o.items.map((item) => (item.quantity ? item.amount / item.quantity : item.amount));
      q.total = o.items.reduce((sum, item) => sum + item.amount, 0);
      q.discount = 0;
    }
    const quotation: DemoQuotationEntity = {
      n: QUOTATIONS.reduce((max, q) => Math.max(max, q.n), 0) + 1,
      stored: 'aberta',
      support: o.n,
      origin: o.n,
      date: new Date().toISOString().slice(0, 10),
      deadline: body.deadline || undefined,
      buyer: ME,
      operation_uuid: body.operation_uuid ?? REQUEST_OPERATION[o.code] ?? null,
    };
    QUOTATIONS.push(quotation);
    o.status = 9;
    o.movements.push({
      status: 9,
      label: CONVERTED_LABEL,
      user: ME,
      at: new Date().toISOString(),
      elapsed: '',
      justify: `Aceita pelo comprador: virou a cotação ${quotationCode(quotation)}${simple ? ' (automática, perfil Simples)' : ''}.`,
    });
    if (simple) {
      // Cotação automática: finaliza na hora, com uma Ordem do único fornecedor ao preço da Solicitação.
      finishQuotation(quotation, [
        {
          provider: invited[0],
          items: o.items
            .map((item, index) => ({ index, quantity: item.quantity ?? 0, unitPrice: o.quotations![0].prices![index] ?? 0 }))
            .filter((row) => row.quantity > 0),
        },
      ]);
    }
  }),
];

// ---------------------------------------------------------------------------
// ORDENS DE COMPRA (26/11/2026): entidade nova, de UM fornecedor. Nascem de uma
// Solicitação ("Gerar ordens", em `DemoOrder.generated`) ou sozinhas
// (`STANDALONE_ORDERS`). Rotas `/prototype/purchase-orders*` só existem aqui.
// ---------------------------------------------------------------------------

interface DemoPurchaseOrderItem {
  description: string;
  product?: string;
  quantity: number;
  unitPrice: number;
  requestItemUuid?: string;
  /**
   * Onda 5 (02/12): Operação da LINHA; sem ela, a da Ordem. A bonificação ("Bonificação de fornecedor",
   * tipo que não gera financeiro) fica fora do total financeiro e das parcelas.
   */
  operation_uuid?: string | null;
}

/** Estado que muda com as ações da Ordem (avulsa ou entrada em `generated`). */
interface DemoPurchaseOrderState {
  forecast?: string;
  status?: number;
  /** Recebido por índice do item. */
  received?: Record<number, number>;
  /** Índices dos itens cancelados. */
  cancelled?: number[];
  invoices?: DemoInvoice[];
  /**
   * Decisão do dono (02/12/2026): a avulsa acima da aprovação automática passa pela alçada — a rodada
   * (mesmo formato da Cotação, sem as Ordens), o histórico de decisões, o motivo da recusa e, dentro da
   * aprovação automática, o valor que entra na soma do prazo.
   */
  approval?: Omit<DemoApprovalRound, 'orders'>;
  approvalLog?: DemoApprovalEntry[];
  rejectionNote?: string;
  autoApproved?: { value: number; at: string };
}

interface DemoPurchaseOrder {
  uuid: string;
  code: string;
  provider: keyof typeof PROVIDERS;
  date: string;
  farm: { uuid: string; description: string };
  /** Onde o estado da ordem fica gravado (a ordem avulsa ou a entrada em `generated`). */
  target: DemoPurchaseOrderState;
  /** Onda 4 (01/12): a Cotação de origem; sem ela, a Ordem é avulsa. */
  quotation?: DemoQuotationEntity;
  delivery?: DemoDelivery;
  payment?: DemoPayment;
  /**
   * Operação (cadastro de Operações, `fiscalOperationsDemo.ts`), no lugar da categoria e da marcação
   * (reunião de 01/12/2026, Ondas 1 e 2). Na ordem gerada vem da Solicitação (`REQUEST_OPERATION`).
   */
  operation_uuid?: string | null;
  items: DemoPurchaseOrderItem[];
}

type DemoStandaloneOrder = Omit<DemoPurchaseOrder, 'target'> & DemoPurchaseOrderState;

/**
 * Operação das Ordens geradas por cada Solicitação de demonstração (Onda 2, 01/12/2026), coerente
 * com o que se compra. 02/12/2026: a 0019 virou manutenção elétrica por terceiros (~~energia
 * elétrica~~). A 0020 (colheita por equipe temporária, já recebida) não tem Ordem.
 */
const REQUEST_OPERATION: Record<string, string> = {
  '0012': DEMO_OPERATION.fertilizantes,
  '0013': DEMO_OPERATION.sementes,
  '0014': DEMO_OPERATION.combustiveis,
  '0015': DEMO_OPERATION.pecas,
  '0016': DEMO_OPERATION.aplicacaoTerceiros,
  '0017': DEMO_OPERATION.freteInsumos,
  '0018': DEMO_OPERATION.defensivos,
  '0019': DEMO_OPERATION.manutencaoTerceiros,
  '0021': DEMO_OPERATION.manutencaoTerceiros,
  '0022': DEMO_OPERATION.sementes,
};

const STANDALONE_ORDERS: DemoStandaloneOrder[] = [
  {
    uuid: 'demo-oc-avulsa-0031',
    code: 'OC-0031',
    provider: 'postoestrada',
    status: 6,
    date: '2026-11-24',
    farm: SANTA_RITA,
    operation_uuid: DEMO_OPERATION.combustiveis,
    forecast: '2026-11-29',
    delivery: { freight_type: 'CIF', place: 'Fazenda Santa Rita — tanque de combustível', carrier: 'Posto Estrada Real', needs_unloading: false },
    payment: {
      condition: '28 dias da entrega',
      installments: installments([31350], '2026-12-27', 30),
      expenses: { freight: 0, insurance: 0, other: 0 },
    },
    items: [{ description: 'Óleo diesel S10 (L)', product: 'Diesel S10', quantity: 5000, unitPrice: 6.27 }],
  },
  {
    uuid: 'demo-oc-avulsa-0029',
    code: 'OC-0029',
    provider: 'tratormaq',
    status: 8,
    date: '2026-11-17',
    farm: BOA_VISTA,
    operation_uuid: DEMO_OPERATION.pecas,
    forecast: '2026-11-21',
    received: { 0: 4, 1: 4 },
    delivery: { freight_type: 'FOB', place: 'Retirada na TratorMaq (Uberlândia)', needs_unloading: false },
    invoices: [
      {
        uuid: 'demo-nf-oc-0029-1',
        issuer: 'TratorMaq Peças Agrícolas',
        number: '48213',
        series: '1',
        issued_at: '2026-11-20',
        entered_at: '2026-11-21',
        value: 1300,
      },
    ],
    items: [
      { description: 'Filtro de óleo do motor', product: 'Filtro JD RE504836', quantity: 4, unitPrice: 180 },
      { description: 'Filtro de combustível', product: 'Filtro JD RE533026', quantity: 4, unitPrice: 145 },
    ],
  },
  // Onda 5 (02/12): COMPRA + BONIFICAÇÃO do mesmo produto (exemplo da reunião de 01/12). 10 galões em
  // compra e 2 em bonificação; recebendo 8 e 1, os saldos ficam 2 e 1 e a Ordem segue "Parcialmente
  // recebida". As parcelas consideram só a compra (10 × R$ 89,00 = R$ 890,00).
  {
    uuid: 'demo-oc-avulsa-0030',
    code: 'OC-0030',
    provider: 'agronutri',
    status: 6,
    date: '2026-12-01',
    farm: SANTA_RITA,
    operation_uuid: DEMO_OPERATION.defensivos,
    forecast: '2026-12-08',
    delivery: { freight_type: 'CIF', place: 'Fazenda Santa Rita — depósito de defensivos', needs_unloading: true },
    payment: {
      condition: '30/60 dias',
      installments: installments([445, 445], '2026-12-31', 30),
      expenses: { freight: 0, insurance: 0, other: 0 },
    },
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
];

function purchaseOrders(): DemoPurchaseOrder[] {
  const standalone = STANDALONE_ORDERS.map((po) => ({ ...po, target: po }));
  const generated = ORDERS.flatMap((o) =>
    (o.generated ?? []).map((g, index) => {
      // Onda 4: a Ordem vem da Cotação que usa este registro (a própria Solicitação ou o apoio da direta).
      const quotation = quotationOfSupport(o);
      return {
        uuid: `${uuidOf(o.n)}-oc${index + 1}`,
        code: g.code ?? `OC-${o.code}-${index + 1}`,
        provider: g.provider,
        date: g.date ?? o.date,
        farm: o.farm,
        target: g,
        quotation,
        // Entrega e pagamento combinados com o fornecedor; na demonstração, os da Solicitação
        // vão para a 1ª ordem (a 0012 tem uma só).
        delivery: o.delivery,
        payment: index === 0 ? o.payment : undefined,
        operation_uuid: quotation?.operation_uuid ?? REQUEST_OPERATION[o.code] ?? null,
        items: g.items.map((row) => {
          const item = o.items[row.index];
          return {
            description: item.description,
            product: item.product,
            quantity: row.quantity,
            // Onda 4: o PREÇO COTADO pelo fornecedor; sem ele (dado antigo), o valor da Solicitação.
            unitPrice: row.unitPrice ?? (item.quantity ? item.amount / item.quantity : item.amount),
            requestItemUuid: `${uuidOf(o.n)}-i${row.index}`,
          };
        }),
      };
    })
  );
  return [...generated, ...standalone];
}

/** Próximo número de Ordem (OC-0032, OC-0033…): avulsas e geradas pela Cotação usam a mesma sequência. */
function nextOrderNumber() {
  const used = purchaseOrders()
    .map((po) => /^OC-(\d{4})$/.exec(po.code)?.[1])
    .filter(Boolean)
    .map(Number);
  return Math.max(31, ...used) + 1;
}

const poStatus = (po: DemoPurchaseOrder) => po.target.status ?? 6;
const poReceived = (po: DemoPurchaseOrder, index: number) => po.target.received?.[index] ?? 0;
const poCancelled = (po: DemoPurchaseOrder, index: number) => (po.target.cancelled ?? []).includes(index);

/** Onda 5 (02/12): Operação da linha (a dela ou a da Ordem). */
const poItemOperation = (po: DemoPurchaseOrder, item: DemoPurchaseOrderItem) => item.operation_uuid ?? po.operation_uuid ?? null;

/** Linhas para as regras de `purchaseOrderLines.ts` (saldo, total financeiro, recebimento). */
const poLines = (po: DemoPurchaseOrder) =>
  po.items.map((item, index) => ({
    quantity: item.quantity,
    unit_price: item.unitPrice,
    received_quantity: poReceived(po, index),
    cancelled: poCancelled(po, index),
    generates_financial: demoOperationGeneratesFinancial(poItemOperation(po, item)),
  }));

/** Onda 5: aberta com algo recebido e saldo em alguma linha ⇒ "Parcialmente recebida". */
const PARTIAL_LABEL = 'Parcialmente recebida';
/** 02/12/2026: rótulos da avulsa na aprovação pela alçada (situações 3 e 5 por baixo). */
const ORDER_APPROVAL_LABEL = 'Aguardando aprovação';
const ORDER_REJECTED_LABEL = 'Recusada';

function purchaseOrderStatusLabel(po: DemoPurchaseOrder, partial: boolean) {
  if (poStatus(po) === STANDALONE_ORDER_STATUS.awaitingApproval) return ORDER_APPROVAL_LABEL;
  if (poStatus(po) === STANDALONE_ORDER_STATUS.rejected) return ORDER_REJECTED_LABEL;
  return partial ? PARTIAL_LABEL : STATUS_LABEL[poStatus(po)];
}

function purchaseOrderSummary(po: DemoPurchaseOrder) {
  const lines = poLines(po);
  const partial = [6, 7].includes(poStatus(po)) && receiptState(lines) === 'partial';
  return {
    uuid: po.uuid,
    code: po.code,
    provider: { uuid: PROVIDERS[po.provider].uuid, name: PROVIDERS[po.provider].name },
    status: poStatus(po),
    status_label: purchaseOrderStatusLabel(po, partial),
    date: po.date,
    farm: po.farm,
    delivery_forecast: po.target.forecast ?? null,
    // Onda 4 (01/12): a Ordem mostra só a Cotação de onde veio (não a Solicitação); `null` = avulsa.
    // Onda 5 (02/12): com a data e o comprador, para a aba "Origem".
    quotation: po.quotation
      ? {
          uuid: quotationUuid(po.quotation),
          code: quotationCode(po.quotation),
          date: po.quotation.date,
          buyer: po.quotation.buyer,
        }
      : null,
    flow_profile: po.quotation ? supportOf(po.quotation)?.profile ?? 'padrao' : 'padrao',
    operation: demoOperationRef(po.operation_uuid),
    items_count: po.items.length,
    // Onda 5: total FINANCEIRO (a bonificação fica fora).
    total: financialTotal(lines),
    pending_lines: [6, 7].includes(poStatus(po)) ? pendingLines(lines) : 0,
  };
}

function purchaseOrderDetail(po: DemoPurchaseOrder) {
  const round = poStatus(po) === STANDALONE_ORDER_STATUS.awaitingApproval ? po.target.approval : undefined;
  return {
    ...purchaseOrderSummary(po),
    // 02/12/2026 (decisão do dono): rodada de aprovação da avulsa, histórico e motivo da recusa.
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
    approval_log: (po.target.approvalLog ?? []).map((d) => ({ ...d, user: personRef(d.user_uuid) })),
    rejection_note: po.target.rejectionNote ?? null,
    provider_contact: { email: PROVIDERS[po.provider].email, phone: PROVIDERS[po.provider].cellphone },
    delivery: po.delivery
      ? { ...po.delivery, carrier: po.delivery.carrier ?? null, note: po.delivery.note ?? null }
      : null,
    payment: po.payment ?? null,
    invoices: po.target.invoices ?? [],
    items: po.items.map((item, index) => ({
      uuid: `${po.uuid}-it${index}`,
      description: item.description,
      product: item.product ?? null,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      total: item.quantity * item.unitPrice,
      received_quantity: poReceived(po, index),
      cancelled: poCancelled(po, index),
      request_item_uuid: item.requestItemUuid ?? null,
      // Onda 5 (02/12): Operação da linha e se ela gera financeiro (bonificação não gera).
      operation: demoOperationRef(poItemOperation(po, item)),
      generates_financial: demoOperationGeneratesFinancial(poItemOperation(po, item)),
    })),
  };
}

const poItemIndex = (po: DemoPurchaseOrder, itemUuid: string) =>
  po.items.findIndex((_, index) => `${po.uuid}-it${index}` === itemUuid);

/** Sem saldo (tudo recebido ou cancelado) e algo recebido ⇒ Compra Recebida (8). */
function settlePurchaseOrder(po: DemoPurchaseOrder) {
  const open = po.items.some((item, index) => !poCancelled(po, index) && poReceived(po, index) < item.quantity);
  if (!open) po.target.status = po.items.some((_, index) => poReceived(po, index) > 0) ? 8 : 10;
}

// ---- Decisão do dono (02/12/2026): a avulsa acima da aprovação automática passa pela alçada -------
// Mesma regra da Cotação (`finishDecision`): tipo de operação da Ordem, faixa pelo TOTAL FINANCEIRO (sem
// a bonificação), aprovadores da faixa que controlam a fazenda, ordem pela hierarquia e a 2ª aprovação
// pelo encarregado de quem aprovou (`canDecideApprovalNow`). Sem ciência (a avulsa não tem cotação).
// Situação: `nextStandaloneOrderStatus` (3 aguardando aprovação → 6 ativa, ou 5 recusada).

/** Entrada da decisão da avulsa: o perfil do Fluxo de compra (um por contratante) e a soma do prazo. */
function standaloneDecisionInput(value: number, operationUuid: string | null | undefined, farmUuid: string): FinishDecisionInput {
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
    excluded: decision.excluded_uuids.map(personRef),
  };
}

/** "Aprovar como" / "Recusar como" na avulsa: só quem está na vez; completa ⇒ ativa; recusa ⇒ recusada. */
function decideStandaloneApproval(po: DemoPurchaseOrder, userUuid: string, decision: 'approved' | 'rejected', note?: string) {
  const state = po.target;
  const round = state.approval;
  if (
    poStatus(po) !== STANDALONE_ORDER_STATUS.awaitingApproval ||
    !round ||
    !canDecideApprovalNow(round, purchaseParameters.approvers(), userUuid)
  ) {
    return false;
  }
  const entry = { user_uuid: userUuid, decision, at: new Date().toISOString(), note: note || null };
  round.decisions.push(entry);
  state.approvalLog = [...(state.approvalLog ?? []), entry];
  const progress = approvalProgress(round.decisions, round.required);
  const next = nextStandaloneOrderStatus(
    poStatus(po),
    progress.rejected ? { type: 'reject' } : { type: 'approve', complete: progress.complete }
  );
  if (next === null) return false;
  state.status = next;
  if (next !== STANDALONE_ORDER_STATUS.awaitingApproval) state.approval = undefined;
  if (progress.rejected) state.rejectionNote = note;
  return true;
}

function purchaseOrderAction(action: string, run: (po: DemoPurchaseOrder, body: Record<string, any>) => void): MockRoute {
  return {
    method: 'post',
    pattern: new RegExp(`^/prototype/purchase-orders/([^/]+)/${action}$`),
    handler: ({ match, body }) => {
      const po = purchaseOrders().find((row) => row.uuid === match[1]);
      if (!po) return { status: 404, body: null };
      run(po, parseBody(body));
      return { body: purchaseOrderDetail(po) };
    },
  };
}

const purchaseOrderRoutes: MockRoute[] = [
  // Opções da Ordem avulsa (antes do detalhe `/{uuid}`, que também casaria "options").
  {
    method: 'get',
    pattern: /^\/prototype\/purchase-orders\/options$/,
    handler: () => ({
      body: {
        providers: Object.values(PROVIDERS).map((p) => ({ uuid: p.uuid, name: p.name })),
        farms: [SANTA_RITA, BOA_VISTA],
      },
    }),
  },
  // 02/12/2026: prévia do caminho da avulsa (antes do detalhe `/{uuid}`, que também casaria o nome):
  // `?value=&operation_uuid=&farm_uuid=` → direto, aprovação automática, alçada ou bloqueada.
  {
    method: 'get',
    pattern: /^\/prototype\/purchase-orders\/approval-preview$/,
    handler: ({ params }) => {
      const farm = [SANTA_RITA, BOA_VISTA].find((f) => f.uuid === params.farm_uuid);
      if (!farm || !params.operation_uuid) return { status: 422, body: null, asError: true, message: 'Dados incompletos.' };
      return { body: standalonePreview(Number(params.value) || 0, String(params.operation_uuid), farm.uuid) };
    },
  },
  // Ordem avulsa (26/11): começa sozinha, sem Solicitação. Decisão do dono (02/12/2026): dentro da
  // aprovação automática (ou no Simples) nasce "Aguardando a Compra"; acima, "Aguardando aprovação" com a
  // alçada; sem alçada para o tipo ou sem aprovador que possa começar na fazenda, não cria (como a Cotação).
  {
    method: 'post',
    pattern: /^\/prototype\/purchase-orders$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const provider = (Object.keys(PROVIDERS) as (keyof typeof PROVIDERS)[]).find(
        (key) => PROVIDERS[key].uuid === input.provider_uuid
      );
      const farm = [SANTA_RITA, BOA_VISTA].find((f) => f.uuid === input.farm_uuid);
      if (!provider || !farm) return { status: 422, body: null };
      const next = nextOrderNumber();
      const order: DemoStandaloneOrder = {
        uuid: `demo-oc-nova-${String(next).padStart(4, '0')}`,
        code: `OC-${String(next).padStart(4, '0')}`,
        provider,
        status: STANDALONE_ORDER_STATUS.active,
        date: new Date().toISOString().slice(0, 10),
        farm,
        operation_uuid: input.operation_uuid ?? null,
        forecast: input.delivery_forecast || undefined,
        // Entrega e pagamento combinados com o fornecedor (opcionais no formulário).
        delivery: input.delivery
          ? {
              freight_type: input.delivery.freight_type,
              place: String(input.delivery.place),
              carrier: input.delivery.carrier ?? undefined,
              needs_unloading: !!input.delivery.needs_unloading,
              note: input.delivery.note ?? undefined,
            }
          : undefined,
        payment: input.payment ?? undefined,
        // Onda 5 (02/12): cada item com a sua Operação (a bonificação vai em outra linha).
        items: (input.items ?? []).map(
          (item: { description: string; quantity: number; unit_price: number; operation_uuid?: string | null }) => ({
            description: String(item.description),
            quantity: Number(item.quantity),
            unitPrice: Number(item.unit_price) || 0,
            operation_uuid: item.operation_uuid && item.operation_uuid !== input.operation_uuid ? item.operation_uuid : null,
          })
        ),
      };
      // O valor que vale é o total FINANCEIRO (a bonificação fica fora), como na tela.
      const value = financialTotal(poLines({ ...order, target: order }));
      const decision = finishDecision(standaloneDecisionInput(value, order.operation_uuid, farm.uuid));
      const status = nextStandaloneOrderStatus(null, { type: 'create', route: decision.route });
      if (status === null) {
        const type = demoOperationTypeOf(order.operation_uuid);
        return {
          status: 422,
          body: null,
          asError: true,
          message:
            decision.route === 'noRule'
              ? `Sem alçada de aprovação para o tipo de operação ${type?.name ?? 'da ordem'}.`
              : `Sem aprovadores da alçada na ${farm.description}: nenhum aprovador da faixa controla a fazenda (na dupla aprovação, com encarregado ativo).`,
        };
      }
      order.status = status;
      const now = new Date().toISOString();
      if (decision.route === 'auto') order.autoApproved = { value, at: now };
      if (decision.route === 'approval') {
        order.approval = {
          requested_at: now,
          value,
          operation_type: demoOperationTypeOf(order.operation_uuid),
          band: standaloneBand(order.operation_uuid, decision.tierIndex) ?? { from: null, to: null },
          required: decision.required,
          approver_uuids: decision.approver_uuids,
          excluded_uuids: decision.excluded_uuids,
          decisions: [],
        };
      }
      STANDALONE_ORDERS.push(order);
      return { status: 201, body: purchaseOrderDetail({ ...order, target: order }) };
    },
  },
  // 02/12/2026: aprovar ou recusar a avulsa que aguarda a alçada: `{ approver_uuid, note? }` (recusa com motivo).
  ...(['approve', 'reject'] as const).map(
    (action): MockRoute => ({
      method: 'post',
      pattern: new RegExp(`^/prototype/purchase-orders/([^/]+)/${action}$`),
      handler: ({ match, body }) => {
        const po = purchaseOrders().find((row) => row.uuid === match[1]);
        if (!po) return { status: 404, body: null };
        const input = parseBody(body);
        const note = String(input.note ?? '').trim() || undefined;
        if (action === 'reject' && !note) {
          return { status: 422, body: null, asError: true, message: 'Informe o motivo da recusa.' };
        }
        const done = decideStandaloneApproval(
          po,
          String(input.approver_uuid ?? ''),
          action === 'approve' ? 'approved' : 'rejected',
          note
        );
        if (!done) return { status: 422, body: null, asError: true, message: 'Aprovação não disponível para esta pessoa.' };
        return { body: purchaseOrderDetail(po) };
      },
    })
  ),
  purchaseOrderAction('forecast', (po, body) => {
    po.target.forecast = String(body.date ?? '') || undefined;
  }),
  // Recebimento (parcial ou total) com a NF: soma ao recebido POR LINHA (compra e bonificação separadas,
  // Onda 5), liga a NF e, sem saldo em nenhuma linha, conclui; senão fica "Parcialmente recebida".
  purchaseOrderAction('receipt', (po, body) => {
    const invoice = body.invoice ?? {};
    const received = { ...(po.target.received ?? {}) };
    (body.items ?? []).forEach((row: { item_uuid: string; quantity: number }) => {
      const index = poItemIndex(po, row.item_uuid);
      if (index < 0) return;
      received[index] = Math.min(po.items[index].quantity, (received[index] ?? 0) + Number(row.quantity || 0));
    });
    po.target.received = received;
    po.target.invoices = [
      ...(po.target.invoices ?? []),
      {
        uuid: `demo-nf-${po.uuid}-${(po.target.invoices?.length ?? 0) + 1}`,
        issuer: PROVIDERS[po.provider].name,
        number: String(invoice.number ?? ''),
        series: String(invoice.series ?? '1'),
        issued_at: String(invoice.issued_at ?? new Date().toISOString().slice(0, 10)),
        entered_at: new Date().toISOString().slice(0, 10),
        value: Number(invoice.value ?? 0),
      },
    ];
    if (poStatus(po) === 6) po.target.status = 7;
    settlePurchaseOrder(po);
  }),
  // Cancelar saldo: o que falta deixa de ser esperado.
  purchaseOrderAction('cancel-balance', (po) => {
    po.target.cancelled = po.items
      .map((item, index) => (poReceived(po, index) < item.quantity ? index : -1))
      .filter((index) => index >= 0);
    settlePurchaseOrder(po);
  }),
  {
    method: 'get',
    pattern: /^\/prototype\/purchase-orders\/([^/]+)$/,
    handler: ({ match }) => {
      const po = purchaseOrders().find((row) => row.uuid === match[1]);
      return po ? { body: purchaseOrderDetail(po) } : { status: 404, body: null };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/purchase-orders$/,
    handler: () => ({ body: purchaseOrders().map(purchaseOrderSummary) }),
  },
];

// ---------------------------------------------------------------------------
// ONDA 4 (01/12/2026): a COTAÇÃO como entidade própria, entre a Solicitação e
// a Ordem. Nasce do "Aceitar e cotar" da Solicitação ou direta (sem
// Solicitação). Itens e respostas dos fornecedores ficam num registro de APOIO
// (`support`, um `DemoOrder`): a própria Solicitação, quando a Cotação veio
// dela, ou um registro oculto (`hidden`), na direta. Assim a aba de cotações,
// o mapa, o envio e o link público continuam funcionando pelo uuid do registro.
// "Finalizar e gerar ordens" grava as Ordens em `support.generated`, com o
// preço cotado. Rotas `/prototype/quotations*` só existem aqui.
// ---------------------------------------------------------------------------

interface DemoQuotationEntity {
  /** Número da Cotação (COT-0001…). */
  n: number;
  /** Gravado; "Em análise" sai das respostas (`quotationStatusOf`). */
  stored: QuotationStoredStatus;
  /** `DemoOrder.n` do registro de apoio (itens e respostas). */
  support: number;
  /** Solicitação de origem (`DemoOrder.n`); sem ela, Cotação direta. */
  origin?: number;
  date: string;
  /** Prazo para os fornecedores responderem. */
  deadline?: string;
  buyer: { uuid: string; name: string };
  /** Operação (a mesma da Onda 2), obrigatória na Cotação. */
  operation_uuid: string | null;
  finishedAt?: string;
  /** Onda 5 (02/12): "Cancelar cotação" (só enquanto não finalizada), com a justificativa. */
  cancelledAt?: string;
  cancelNote?: string;
  /**
   * Onda 6 (02/12): rodada de aprovação (acima da aprovação automática). Desde a fusão com Autorizadores
   * (02/12) ela nasce já na "Aguardando ciência" (a alçada que vem depois), mas só se aprova depois dela.
   */
  approval?: DemoApprovalRound;
  /** 02/12 (fusão com Autorizadores): etapa de ciência do encarregado do solicitante (perfil Completo). */
  science?: DemoScienceStage;
  /** 02/12: Completo sem encarregado do solicitante — a ciência foi pulada. */
  scienceSkipped?: boolean;
  /** Onda 6: todas as decisões (aprovou / recusou; desde 02/12, ciência e devolução), de todas as rodadas. */
  approvalLog?: DemoApprovalEntry[];
  /** Onda 6: finalizada dentro da aprovação automática (entra na soma do prazo). */
  autoApproved?: { value: number; at: string };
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

/** Onda 6: rodada de aprovação — a alçada (tipo + faixa), quem pode aprovar, quantos e as Ordens que esperam. */
interface DemoApprovalRound {
  requested_at: string;
  value: number;
  operation_type: { uuid: string; name: string } | null;
  band: { from: number | null; to: number | null };
  required: number;
  /** 02/12: só os da faixa que controlam a fazenda da Cotação (e estão ativos). */
  approver_uuids: string[];
  /** 02/12: os da faixa que ficaram de fora (outra fazenda ou inativos). */
  excluded_uuids: string[];
  /** Só aprovações e recusas (`approvalProgress`); ciência e devolução ficam no histórico. */
  decisions: { user_uuid: string; decision: 'approved' | 'rejected'; at: string; note?: string | null; via_science?: boolean }[];
  orders: Parameters<typeof finishQuotation>[1];
}

/** 02/12: "Aguardando ciência" — o solicitante e os encarregados dele (qualquer um dá a ciência). */
interface DemoScienceStage {
  requested_at: string;
  requester_uuid: string;
  supervisor_uuids: string[];
}

const QUOTATIONS: DemoQuotationEntity[] = [
  // 0012: finalizada, gerou a OC-0012-1 (AgroNutri).
  {
    n: 1, stored: 'finalizada', support: 12, origin: 12, date: '2026-11-03', deadline: '2026-11-06',
    buyer: CARLOS, operation_uuid: DEMO_OPERATION.fertilizantes, finishedAt: '2026-11-10T09:00:00',
  },
  // 0013: em análise (2 respostas, preço por item) — dá para finalizar.
  { n: 2, stored: 'aberta', support: 13, origin: 13, date: '2026-11-18', deadline: '2026-11-22', buyer: CARLOS, operation_uuid: DEMO_OPERATION.sementes },
  // 0014: em análise com 1 resposta de 3.
  { n: 3, stored: 'aberta', support: 14, origin: 14, date: '2026-11-21', deadline: '2026-11-28', buyer: CARLOS, operation_uuid: DEMO_OPERATION.combustiveis },
  // Direta (sem Solicitação): lubrificantes da oficina; registro de apoio oculto 904.
  { n: 4, stored: 'aberta', support: 904, date: '2026-11-26', deadline: '2026-12-03', buyer: CARLOS, operation_uuid: DEMO_OPERATION.combustiveis },
];

const pad4 = (n: number) => String(n).padStart(4, '0');
const quotationCode = (q: DemoQuotationEntity) => `COT-${pad4(q.n)}`;
const quotationUuid = (q: DemoQuotationEntity) => `demo-cot-${pad4(q.n)}`;
const supportOf = (q: DemoQuotationEntity) => ORDERS.find((o) => o.n === q.support);
const quotationOfRequest = (o: DemoOrder) => QUOTATIONS.find((q) => q.origin === o.n);
const quotationOfSupport = (o: DemoOrder) => QUOTATIONS.find((q) => q.support === o.n);
const answeredOf = (q: DemoQuotationEntity) => (supportOf(q)?.quotations ?? []).filter((r) => r.status === 3).length;
const quotationStatus = (q: DemoQuotationEntity) => quotationStatusOf(q.stored, answeredOf(q));

/** Grava as Ordens da Cotação (uma por fornecedor, preço cotado) e a finaliza. */
function finishQuotation(
  q: DemoQuotationEntity,
  orders: { provider: keyof typeof PROVIDERS; items: { index: number; quantity: number; unitPrice: number }[] }[]
) {
  const support = supportOf(q);
  if (!support) return;
  orders
    .filter((order) => order.items.length > 0)
    .forEach((order) => {
      support.generated = [
        ...(support.generated ?? []),
        {
          code: `OC-${pad4(nextOrderNumber())}`,
          provider: order.provider,
          items: order.items,
          date: new Date().toISOString().slice(0, 10),
          status: 6,
        },
      ];
    });
  q.stored = 'finalizada';
  q.finishedAt = new Date().toISOString();
}

// ---------------------------------------------------------------------------
// ONDA 6 (02/12/2026): as parametrizações ligadas à Cotação — mínimo de
// cotações respondidas pela faixa de valor e aprovação pela alçada do tipo de
// operação quando o valor passa da aprovação automática. Regras puras em
// `OrdensCompra/parametrizacoes/purchaseParameters.ts`; parâmetros em
// `purchaseParametersDemo.ts`.
// ---------------------------------------------------------------------------

/** Dados do mapa de cotações do registro de apoio (o mesmo da rota `quotation-map`). */
function quotationMapData(o: DemoOrder) {
  return {
    items: o.items.map((item, index) => ({
      uuid: `${uuidOf(o.n)}-i${index}`,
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
      unavailable: q.unavailable ?? o.items.map(() => false),
      total_reported: q.status === 3 ? q.total : null,
      freight: q.freight ?? 0,
      discount: q.discount ?? 0,
      delivery_days: q.deliveryDays ?? null,
      payment_condition: q.payment ?? null,
    })),
  };
}

/**
 * ESTIMATIVA do valor da Cotação, só para o detalhe antes de finalizar: o total da sugestão do
 * "Finalizar e gerar ordens" (o menor preço de cada item). Sem preço por item, o menor total recebido.
 * Regra vigente de 02/12: ao finalizar, vale o total das escolhas (~~premissa P6-5, o melhor preço de
 * cada item~~).
 */
function quotationValue(q: DemoQuotationEntity): number {
  const support = supportOf(q);
  if (!support) return 0;
  const map = buildQuotationMap(quotationMapData(support));
  const total = awardTotal(buildAwardOrders(map, suggestAward(map)));
  if (total > 0) return total;
  const received = (support.quotations ?? []).filter((r) => r.status === 3).map((r) => r.total - (r.discount ?? 0));
  return received.length ? Math.min(...received) : 0;
}

const profileOf = (q: DemoQuotationEntity): PurchaseOrderFlowProfile => supportOf(q)?.profile ?? 'padrao';

/**
 * Soma do que foi aprovado sem aprovador dentro do prazo (valor + prazo + contagem): as Cotações
 * finalizadas na aprovação automática e, desde 02/12/2026 (decisão do dono), as Ordens avulsas que
 * nasceram ativas por ela — as duas usam o mesmo limite.
 */
function autoApprovedInWindow(): number {
  const { auto_approval: auto } = purchaseParameters.flow();
  const today = new Date().toISOString().slice(0, 10);
  const start = approvalWindowStart(today, auto.period, auto.counting);
  return [...QUOTATIONS, ...STANDALONE_ORDERS].reduce(
    (sum, row) => (row.autoApproved && row.autoApproved.at.slice(0, 10) >= start ? sum + row.autoApproved.value : sum),
    0
  );
}

/**
 * 02/12 (fusão com Autorizadores): o solicitante da Cotação — quem pediu a Solicitação de origem; na
 * Cotação direta, quem criou a Cotação (o comprador).
 */
function requesterOf(q: DemoQuotationEntity): { uuid: string; name: string } {
  const origin = q.origin ? ORDERS.find((o) => o.n === q.origin) : undefined;
  return origin?.user ?? q.buyer;
}

/** Fazenda da Cotação (a do registro de apoio). */
const farmOf = (q: DemoQuotationEntity) => supportOf(q)?.farm ?? SANTA_RITA;

/** Encarregados ativos do solicitante (vínculo "É encarregado de" do cadastro de Aprovadores). */
const supervisorUuidsOf = (q: DemoQuotationEntity) =>
  supervisorsOf(purchaseParameters.approvers(), requesterOf(q).uuid).map((a) => a.user_uuid);

/** O que acontece ao finalizar a Cotação com o valor `value`. */
function decisionInput(q: DemoQuotationEntity, value: number): FinishDecisionInput {
  return {
    profile: profileOf(q),
    value,
    approvedInWindow: autoApprovedInWindow(),
    auto: purchaseParameters.flow().auto_approval,
    rules: purchaseParameters.approvalRules(),
    operationTypeUuid: demoOperationTypeOf(q.operation_uuid)?.uuid,
    // 02/12: o aprovador só vale nas fazendas que controla.
    farmUuid: farmOf(q).uuid,
    approvers: purchaseParameters.approvers(),
  };
}

/** Estimativa do detalhe (antes de finalizar), pelo melhor preço de cada item. */
const decisionFor = (q: DemoQuotationEntity, value: number) => finishDecision(decisionInput(q, value));

const personRef = (uuid: string) => ({ uuid, name: personName(uuid) });

/** O que a Cotação mostra das parametrizações: a faixa de cotação, a alçada que vai aprovar e a ciência. */
function quotationParameters(q: DemoQuotationEntity) {
  const value = quotationValue(q);
  const profile = profileOf(q);
  const bands = purchaseParameters.quoteBands();
  const requirement = quoteRequirement(bands, value, answeredOf(q), profile);
  const decision = decisionFor(q, value);
  const type = demoOperationTypeOf(q.operation_uuid);
  const rule = purchaseParameters.approvalRules().find((r) => r.operation_type_uuid === type?.uuid);
  const { auto_approval: auto } = purchaseParameters.flow();
  const supervisors = supervisorUuidsOf(q);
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
      excluded: decision.excluded_uuids.map(personRef),
    },
    science: {
      required: needsScience(profile, supervisors),
      requester: requesterOf(q),
      supervisors: supervisors.map(personRef),
    },
    auto: { value: auto.value, period: auto.period, counting: auto.counting, used: autoApprovedInWindow() },
  };
}

/** Rodada de aprovação, etapa de ciência e histórico de decisões, como a tela lê. */
function quotationApproval(q: DemoQuotationEntity) {
  const round = q.approval;
  const science = q.science;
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
    science_skipped: !!q.scienceSkipped,
    approval_log: (q.approvalLog ?? []).map((d) => ({ ...d, user: personRef(d.user_uuid) })),
  };
}

/** Aplica a situação nova; com "finalizada", gera as Ordens da rodada. */
function moveTo(q: DemoQuotationEntity, next: ReturnType<typeof nextApprovalStatus>) {
  if (!next) return;
  const round = q.approval;
  if (next === 'finalizada') {
    q.approval = undefined;
    q.science = undefined;
    if (round) finishQuotation(q, round.orders);
    return;
  }
  if (next === 'aberta') {
    // Recusa (P6-7) ou devolução da ciência: encerra a rodada; volta a "Em análise" e não gera Ordens.
    q.approval = undefined;
    q.science = undefined;
  }
  if (next === 'aguardando_aprovacao') q.science = undefined;
  q.stored = next;
}

/** "Aprovar como" / "Recusar como": registra; com o número necessário, gera as Ordens; recusa volta à análise. */
function decideApproval(q: DemoQuotationEntity, userUuid: string, decision: 'approved' | 'rejected', note?: string) {
  const round = q.approval;
  // 02/12: na "Aguardando ciência" ainda não se aprova (a ciência vem antes); e só decide quem está na
  // vez (`approvalTurn`): a 1ª é de um aprovador liberado da faixa; na dupla aprovação, a 2ª é do
  // encarregado de quem aprovou primeiro (fora de ordem, recusa).
  if (
    q.stored !== 'aguardando_aprovacao' ||
    !round ||
    !canDecideApprovalNow(round, purchaseParameters.approvers(), userUuid)
  ) {
    return false;
  }
  const entry = { user_uuid: userUuid, decision, at: new Date().toISOString(), note: note || null };
  round.decisions.push(entry);
  q.approvalLog = [...(q.approvalLog ?? []), entry];
  const progress = approvalProgress(round.decisions, round.required);
  moveTo(
    q,
    nextApprovalStatus(q.stored, progress.rejected ? { type: 'reject' } : { type: 'approve', complete: progress.complete })
  );
  return true;
}

/**
 * 02/12 (fusão com Autorizadores): "Dar ciência como" / "Devolver" do encarregado do solicitante. A
 * ciência registra no histórico e segue para "Aguardando aprovação". Decisão do dono (02/12): a ciência
 * NÃO conta como aprovação — o encarregado que também é aprovador da faixa clica "Aprovar" depois
 * (`acknowledgeRound` com `SCIENCE_COUNTS_AS_APPROVAL` desligada). A devolução (com motivo) volta a
 * Cotação para "Em análise".
 */
function decideScience(q: DemoQuotationEntity, userUuid: string, action: 'acknowledge' | 'return', note?: string) {
  const science = q.science;
  const round = q.approval;
  if (q.stored !== 'aguardando_ciencia' || !science || !round || !canAcknowledge(science.supervisor_uuids, userUuid)) {
    return false;
  }
  const at = new Date().toISOString();
  q.approvalLog = [
    ...(q.approvalLog ?? []),
    { user_uuid: userUuid, decision: action === 'acknowledge' ? 'acknowledged' : 'returned', at, note: note || null },
  ];
  if (action === 'return') {
    moveTo(q, nextApprovalStatus(q.stored, { type: 'return' }));
    return true;
  }
  const result = acknowledgeRound(round, userUuid, at);
  round.decisions = result.decisions;
  if (result.counted) {
    q.approvalLog = [...q.approvalLog, { user_uuid: userUuid, decision: 'approved', at, via_science: true }];
  }
  moveTo(q, nextApprovalStatus(q.stored, { type: 'acknowledge', complete: result.complete }));
  return true;
}

/** Aplica o perfil novo ao que está pendente (Cotações abertas ou em análise), premissa P6-2. */
function applyProfileToPending(profile: PurchaseOrderFlowProfile) {
  QUOTATIONS.filter((q) => q.stored === 'aberta').forEach((q) => {
    const support = supportOf(q);
    if (support) support.profile = profile;
  });
}

function quotationSummary(q: DemoQuotationEntity) {
  const support = supportOf(q);
  const origin = q.origin ? ORDERS.find((o) => o.n === q.origin) : undefined;
  const responses = support?.quotations ?? [];
  const received = responses.filter((r) => r.status === 3);
  const lowest = received
    .map((r) => ({ value: r.total - (r.discount ?? 0), provider: PROVIDERS[r.provider].name }))
    .sort((a, b) => a.value - b.value)[0];
  return {
    uuid: quotationUuid(q),
    code: quotationCode(q),
    status: quotationStatus(q),
    description: support?.description ?? '',
    origin: origin ? { uuid: uuidOf(origin.n), code: origin.code, description: origin.description } : null,
    farm: support?.farm ?? SANTA_RITA,
    buyer: q.buyer,
    operation: demoOperationRef(q.operation_uuid),
    date: q.date,
    deadline: q.deadline ?? null,
    invited: responses.length,
    answered: received.length,
    lowest: lowest ?? null,
    orders_count: (support?.generated ?? []).length,
    flow_profile: support?.profile ?? 'padrao',
  };
}

function quotationDetail(q: DemoQuotationEntity) {
  const support = supportOf(q)!;
  const orders = purchaseOrders().filter((po) => po.quotation === q);
  return {
    ...quotationSummary(q),
    // A aba de cotações, o mapa e o envio trabalham pelo uuid do registro de apoio.
    support_uuid: uuidOf(support.n),
    finished_at: q.finishedAt ?? null,
    cancelled_at: q.cancelledAt ?? null,
    cancel_note: q.cancelNote ?? null,
    // Onda 6 (02/12): faixa de cotação, alçada e a rodada de aprovação.
    parameters: quotationParameters(q),
    ...quotationApproval(q),
    items: support.items.map((item, index) => ({
      uuid: `${uuidOf(support.n)}-i${index}`,
      product: item.product ?? null,
      description: item.description,
      quantity: item.quantity ?? 0,
    })),
    orders: orders.map((po) => {
      const summary = purchaseOrderSummary(po);
      return {
        uuid: summary.uuid,
        code: summary.code,
        provider: summary.provider,
        status: summary.status,
        status_label: summary.status_label,
        delivery_forecast: summary.delivery_forecast,
        total: summary.total,
        items: po.items.map((item) => ({ request_item_uuid: item.requestItemUuid ?? '', quantity: item.quantity })),
      };
    }),
  };
}

const quotationByUuid = (uuid: string) => QUOTATIONS.find((q) => quotationUuid(q) === uuid);

const quotationEntityRoutes: MockRoute[] = [
  // Cancelar a Cotação (sobra da Onda 4, feita na Onda 5, 02/12): só enquanto não finalizada; `{ justify }`.
  {
    method: 'post',
    pattern: /^\/prototype\/quotations\/([^/]+)\/cancel$/,
    handler: ({ match, body }) => {
      const q = quotationByUuid(match[1]);
      if (!q) return { status: 404, body: null };
      if (!isQuotationOpen(quotationStatus(q))) {
        return { status: 422, body: null, asError: true, message: 'Cotação já encerrada.' };
      }
      q.stored = 'cancelada';
      q.approval = undefined;
      q.science = undefined;
      q.cancelledAt = new Date().toISOString();
      q.cancelNote = String(parseBody(body).justify ?? '').trim() || undefined;
      return { body: quotationDetail(q) };
    },
  },
  // Finalizar e gerar ordens: `{ orders: [{ quotation_uuid, items: [{ item_uuid, quantity, unit_price }] }] }`.
  {
    method: 'post',
    pattern: /^\/prototype\/quotations\/([^/]+)\/finish$/,
    handler: ({ match, body }) => {
      const q = quotationByUuid(match[1]);
      const support = q ? supportOf(q) : undefined;
      if (!q || !support) return { status: 404, body: null };
      if (!['aberta', 'em_analise'].includes(quotationStatus(q))) {
        return { status: 422, body: null, asError: true, message: 'Cotação já encerrada.' };
      }
      const input = parseBody(body);
      const orders = (Array.isArray(input.orders) ? input.orders : [])
        .map((order: { quotation_uuid: string; items: { item_uuid: string; quantity: number; unit_price: number }[] }) => {
          const index = (support.quotations ?? []).findIndex((_r, i) => `${uuidOf(support.n)}-q${i}` === order.quotation_uuid);
          const response = support.quotations?.[index];
          if (!response) return null;
          return {
            provider: response.provider,
            items: (order.items ?? [])
              .map((row) => ({ index: itemIndex(support, row.item_uuid), quantity: Number(row.quantity), unitPrice: Number(row.unit_price) }))
              .filter((row) => row.index >= 0 && row.quantity > 0),
          };
        })
        .filter(Boolean) as Parameters<typeof finishQuotation>[1];
      if (!orders.some((order) => order.items.length > 0)) {
        return { status: 422, body: null, asError: true, message: 'Escolha o fornecedor de ao menos um item.' };
      }
      // Regra vigente (02/12): o valor que vale é o TOTAL DAS ESCOLHAS (as Ordens enviadas) — ele define a
      // faixa de cotação (mínimo de cotações), a alçada e a aprovação automática. ~~Mínimo pela faixa do
      // melhor preço de cada item~~.
      const value = Math.round(
        orders.reduce((sum, order) => sum + order.items.reduce((s, row) => s + row.quantity * row.unitPrice, 0), 0) * 100
      ) / 100;
      const supervisors = supervisorUuidsOf(q);
      const plan = finishPlan({
        ...decisionInput(q, value),
        quoteBands: purchaseParameters.quoteBands(),
        answered: answeredOf(q),
        supervisorUuids: supervisors,
      });
      // Onda 6 (02/12): sem o mínimo de cotações respondidas da faixa, a compra não avança.
      if (plan.path === 'quotes') {
        return {
          status: 422,
          body: null,
          asError: true,
          message: `Faltam ${plan.quote.missing} cotação(ões) respondida(s) para a faixa do total escolhido.`,
        };
      }
      const { decision, science } = plan;
      if (decision.route === 'noRule') {
        const type = demoOperationTypeOf(q.operation_uuid);
        return {
          status: 422,
          body: null,
          asError: true,
          message: `Sem alçada de aprovação para o tipo de operação ${type?.name ?? 'da cotação'}.`,
        };
      }
      // 02/12: a faixa tem alçada, mas nenhum aprovador dela que controla a fazenda pode começar.
      if (decision.route === 'noApprover') {
        return {
          status: 422,
          body: null,
          asError: true,
          message: `Sem aprovadores da alçada na ${farmOf(q).description}: nenhum aprovador da faixa controla a fazenda (na dupla aprovação, com encarregado ativo).`,
        };
      }
      if (decision.route === 'approval') {
        const type = demoOperationTypeOf(q.operation_uuid);
        const rule = purchaseParameters.approvalRules().find((r) => r.operation_type_uuid === type?.uuid);
        const now = new Date().toISOString();
        // 02/12 (fusão com Autorizadores): no Completo, com encarregado do solicitante, a ciência vem antes.
        q.approval = {
          requested_at: now,
          value,
          operation_type: type,
          band: rule ? bandRange(rule.tiers, decision.tierIndex) : { from: null, to: null },
          required: decision.required,
          approver_uuids: decision.approver_uuids,
          excluded_uuids: decision.excluded_uuids,
          decisions: [],
          orders,
        };
        q.science = science
          ? { requested_at: now, requester_uuid: requesterOf(q).uuid, supervisor_uuids: supervisors }
          : undefined;
        q.scienceSkipped = profileOf(q) === 'completo' && !science;
        // Aberta ou Em análise (conferido acima): vai para a ciência ou direto para a aprovação.
        moveTo(q, nextApprovalStatus('aberta', { type: 'finish', route: decision.route, science }));
        return { body: quotationDetail(q) };
      }
      if (decision.route === 'auto') q.autoApproved = { value, at: new Date().toISOString() };
      finishQuotation(q, orders);
      return { body: quotationDetail(q) };
    },
  },
  // Onda 6 (02/12): aprovar ou recusar a Cotação que aguarda a alçada: `{ approver_uuid, note? }`.
  ...(['approve', 'reject'] as const).map(
    (action): MockRoute => ({
      method: 'post',
      pattern: new RegExp(`^/prototype/quotations/([^/]+)/${action}$`),
      handler: ({ match, body }) => {
        const q = quotationByUuid(match[1]);
        if (!q) return { status: 404, body: null };
        const input = parseBody(body);
        const done = decideApproval(
          q,
          String(input.approver_uuid ?? ''),
          action === 'approve' ? 'approved' : 'rejected',
          String(input.note ?? '').trim() || undefined
        );
        if (!done) return { status: 422, body: null, asError: true, message: 'Aprovação não disponível para esta pessoa.' };
        return { body: quotationDetail(q) };
      },
    })
  ),
  // 02/12 (fusão com Autorizadores): ciência do encarregado do solicitante (`acknowledge`) ou devolução
  // com motivo (`return`): `{ supervisor_uuid, note? }`.
  ...(['acknowledge', 'return'] as const).map(
    (action): MockRoute => ({
      method: 'post',
      pattern: new RegExp(`^/prototype/quotations/([^/]+)/${action}$`),
      handler: ({ match, body }) => {
        const q = quotationByUuid(match[1]);
        if (!q) return { status: 404, body: null };
        const input = parseBody(body);
        const note = String(input.note ?? '').trim() || undefined;
        if (action === 'return' && !note) {
          return { status: 422, body: null, asError: true, message: 'Informe o motivo da devolução.' };
        }
        const done = decideScience(q, String(input.supervisor_uuid ?? ''), action, note);
        if (!done) return { status: 422, body: null, asError: true, message: 'Ciência não disponível para esta pessoa.' };
        return { body: quotationDetail(q) };
      },
    })
  ),
  // Cotação direta (sem Solicitação): `{ description, farm_uuid, operation_uuid, deadline, provider_uuids, items: [{ description, quantity }] }`.
  {
    method: 'post',
    pattern: /^\/prototype\/quotations$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const farm = [SANTA_RITA, BOA_VISTA].find((f) => f.uuid === input.farm_uuid);
      const keys = Object.keys(PROVIDERS) as (keyof typeof PROVIDERS)[];
      const providers = (Array.isArray(input.provider_uuids) ? input.provider_uuids : [])
        .map((uuid: string) => keys.find((key) => PROVIDERS[key].uuid === uuid))
        .filter(Boolean) as (keyof typeof PROVIDERS)[];
      const items = (Array.isArray(input.items) ? input.items : [])
        .map((item: { description?: string; quantity?: number }) => ({
          description: String(item.description ?? '').trim(),
          quantity: Number(item.quantity) || 0,
        }))
        .filter((item: { description: string; quantity: number }) => item.description && item.quantity > 0);
      if (!farm || !input.operation_uuid || providers.length === 0 || items.length === 0) {
        return { status: 422, body: null, asError: true, message: 'Dados incompletos.' };
      }
      const n = QUOTATIONS.reduce((max, q) => Math.max(max, q.n), 0) + 1;
      const support: DemoOrder = {
        n: 900 + n,
        hidden: true,
        code: `COT-${pad4(n)}`,
        type: 'P',
        status: 2,
        priority: 1,
        date: new Date().toISOString().slice(0, 10),
        description: String(input.description ?? '').trim() || `Cotação COT-${pad4(n)}`,
        justification: 'Cotação direta, sem solicitação.',
        user: ME,
        responsible: ME,
        farm,
        duration: '',
        // Sem preço de referência: quem dá o preço é o fornecedor. O nome do item vai como "produto"
        // para a aba de cotações não pedir o cadastro do produto antes de cotar.
        items: items.map((item: { description: string; quantity: number }) => ({
          description: item.description,
          product: item.description,
          quantity: item.quantity,
          amount: 0,
        })),
        movements: [{ status: 2, user: ME, at: new Date().toISOString(), elapsed: '' }],
        quotations: providers.map((provider) => ({ provider, status: 1 as const, total: 0 })),
        // Onda 6 (02/12): a Cotação direta nasce no perfil do Fluxo de compra.
        profile: purchaseParameters.flow().profile,
        buyer: ME,
      };
      ORDERS.push(support);
      const quotation: DemoQuotationEntity = {
        n,
        stored: 'aberta',
        support: support.n,
        date: support.date,
        deadline: input.deadline || undefined,
        buyer: ME,
        operation_uuid: String(input.operation_uuid),
      };
      QUOTATIONS.push(quotation);
      return { status: 201, body: quotationDetail(quotation) };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/quotations\/([^/]+)$/,
    handler: ({ match }) => {
      const q = quotationByUuid(match[1]);
      return q ? { body: quotationDetail(q) } : { status: 404, body: null };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/quotations$/,
    handler: () => ({ body: [...QUOTATIONS].sort((a, b) => b.n - a.n).map(quotationSummary) }),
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
  const q = ORDERS.find((row) => row.n === n)?.quotations?.[index];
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
  sent_by: { uuid: string; name: string };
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
  return ORDERS.some((o) => (o.quotations ?? []).some((_q, index) => quotationUuidOf(o.n, index) === uuid));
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

export const purchaseOrderDemoRoutes: MockRoute[] = [
  ...purchaseOrderRoutes,
  // Cotação como entidade própria (Onda 4, 01/12).
  ...quotationEntityRoutes,
  // Parametrizações de compra (Onda 6, 02/12): fluxo, faixas de cotação e alçadas.
  ...purchaseParametersRoutes(applyProfileToPending),
  ...actionRoutes,
  // Listas específicas antes do detalhe `/{uuid}`.
  listRoute(/^\/request-purchases\/my-processes$/, (o) => o.responsible.uuid === ME.uuid && ![9, 10].includes(o.status)),
  listRoute(/^\/request-purchases\/rejected$/, (o) => [5, 10].includes(o.status)),
  listRoute(/^\/request-purchases\/in-quotation$/, (o) => [1, 2].includes(o.status)),
  listRoute(/^\/request-purchases\/in-purchase$/, (o) => [6, 7].includes(o.status)),
  listRoute(/^\/request-purchases$/, (o, params) => params.scope === 'all' || o.user.uuid === ME.uuid),
  listRoute(/^\/request-authorizations$/, (o) => [3, 4].includes(o.status)),
  listRoute(/^\/request-receipts$/, (o) => [7, 8].includes(o.status)),
  {
    method: 'get',
    pattern: /^\/request-purchases\/([0-9a-f-]{36})\/quotations$/,
    handler: ({ match }) => {
      const order = byUuid(match[1]);
      return order ? { body: quotationsOf(order) } : { status: 404, body: null };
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
      const o = ORDERS.find((row) => row.n === Number(match[1]));
      const q = o?.quotations?.[Number(match[2])];
      if (!o || !q) return { status: 404, body: null };
      if (!hasPublicAccess(Number(match[1]), Number(match[2]), header)) return PASSWORD_REQUIRED;
      return {
        body: {
          status: q.status,
          status_label: q.status === 3 ? 'Recebida' : q.status === 2 ? 'Enviada' : 'Aguardando',
          note: 'Favor cotar com entrega CIF na Fazenda Santa Rita. Validade mínima de 10 dias.',
          requires_file: false,
          farm: { description: o.farm.description },
          request_purchase: { code: o.code, description: o.description, type: o.type, type_label: o.type },
          provider: { name: PROVIDERS[q.provider].name },
          items: o.items.map((item, index) => ({
            request_item_uuid: `${uuidOf(o.n)}-i${index}`,
            // Na Cotação direta (Onda 4) o produto é o próprio nome do item: não repete.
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
      const o = ORDERS.find((row) => row.n === Number(match[1]));
      const q = o?.quotations?.[Number(match[2])];
      if (!o || !q) return { status: 404, body: null };
      if (!hasPublicAccess(Number(match[1]), Number(match[2]), header)) return PASSWORD_REQUIRED;
      // O envio é multipart: lê os preços `items[i][unitary_value]` quando vierem num FormData.
      const prices: (number | null)[] = o.items.map(() => null);
      const quantities: number[] = o.items.map((item) => item.quantity ?? 0);
      const unavailable: boolean[] = o.items.map(() => false);
      let deliveryDate: string | null = null;
      if (typeof FormData !== 'undefined' && body instanceof FormData) {
        body.forEach((value, key) => {
          const field = /^items\[(\d+)\]\[(unitary_value|quantity|available)\]$/.exec(key);
          if (field) {
            const i = Number(field[1]);
            if (field[2] === 'unitary_value') prices[i] = Number(value) || null;
            if (field[2] === 'quantity') quantities[i] = Number(value) || 0;
            // Sem estoque vem EXPLÍCITO (`available = 0`): não é o mesmo que não cotar.
            if (field[2] === 'available') unavailable[i] = value === '0';
          }
          if (key === 'delivery_date') deliveryDate = String(value);
        });
      }
      // Item sem estoque não tem preço; o total usa a quantidade OFERTADA.
      unavailable.forEach((is, i) => {
        if (is) prices[i] = null;
      });
      q.status = 3;
      q.date = new Date().toISOString();
      q.prices = prices;
      q.unavailable = unavailable;
      q.total = o.items.reduce((sum, _item, i) => sum + quantities[i] * (prices[i] ?? 0), 0);
      if (deliveryDate) {
        const days = Math.round((new Date(`${deliveryDate}T00:00:00`).getTime() - Date.now()) / 86400000);
        q.deliveryDays = Math.max(0, days);
      }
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
      const order = byUuid(match[1]);
      return order ? { body: detail(order) } : { status: 404, body: null };
    },
  },
];
