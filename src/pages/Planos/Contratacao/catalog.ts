// src/pages/Planos/Contratacao/catalog.ts
// -----------------------------------------------------------------------------
// CATÁLOGO COMERCIAL do GB Cerne — tipos + SEED LOCAL (F3 de
// 109/CONTRATOS/FRONT-precificacao.md, porte de front-cerne-ux-revised@3fb2a50c).
//
// Modelo de preço ÚNICO: por quantidade (cada plano inclui uma quantidade por medida; o que
// passar é cobrado em blocos, preço graduado pelo TOTAL). O modelo por faixa saiu do produto
// (109/CONTRATOS/ARQUITETURA-remocao-faixas.md).
//
// A fonte de verdade é a API: `GET /api/v1/public/subscription/catalog` (versão
// publicada), convertida por `catalog-adapter.ts`. Este seed SÓ é usado quando a API
// responde 404 `CATALOG_NOT_PUBLISHED` (decisão D-FE-03): a tela simula com estes
// valores de referência, mostra o aviso e DESLIGA o envio. Mesmos valores da versão
// `QUANTITY_CATALOG_SEED_VERSION` do seed da API, conferidos pelo `pricing-quantity.test.ts`
// contra os casos de `pricing-cases-quantity.json`.
//
// Textos de produto (nomes/descrições) ficam em PT-BR: são conteúdo do catálogo, não
// "chrome" de interface (esse vai por i18n).
//
// Regras preservadas do documento de precificação:
//  - o preço do plano acompanha o TAMANHO da fazenda (cabeças ou hectares): base do plano +
//    blocos adicionais acima do incluído; a fazenda mista tem tabela própria (base e fator);
//  - acessos: Pro 5, Deluxe 10, Enterprise 20; extra de R$ 25 em todos os planos;
//  - módulo avulso tem o mesmo preço em qualquer plano abaixo daquele em que vem
//    incluído; `price: null` = não é vendido avulso;
//  - assistente GIA embutida em todos os planos (janela de mensagens por pessoa). O
//    custo interno da IA (`costPerMessage`, `margin`) NÃO vem no catálogo público
//    (D4 da API) e não aparece na tela do cliente (D-FE-02);
//  - cobrança anual = 10 meses pelo preço de 12 ("2 meses grátis").
// -----------------------------------------------------------------------------

export type PlanTier = 'Pro' | 'Deluxe' | 'Enterprise';

/** Medida de uma escala de tamanho: cabeças (rebanho) ou hectares (área). */
export type MeasureUnit = 'cab' | 'ha';

/** Atividade/medida da fazenda: pecuária (cab), agricultura com fruticultura (ha) ou mista (as duas). */
export type SizeUnit = MeasureUnit | 'mix';

/** `Nenhum` = nenhum plano inclui o módulo (só avulso). */
export type IncludedIn = PlanTier | 'Nenhum';

export interface CatalogModule {
  key: string;
  name: string;
  description: string;
  /** Plano em que o módulo já vem incluído. */
  includedIn: IncludedIn;
  /** Preço avulso (R$/mês) abaixo desse plano; `null` = não vendido avulso. */
  price: number | null;
}

export interface ConsultOption {
  key: string;
  name: string;
  /** R$/mês; 0 = sem serviço. */
  price: number;
  description: string;
}

/** Nível da GIA (assistente de IA) de cada plano. */
export type GiaLevel = 'Suporte' | 'Consulta' | 'Suporte e consulta' | 'Execução';

/** Situação de cada capacidade: já existe, será construída ou ainda não decidida. */
export type GiaStatus = 'available' | 'build' | 'decide';

export interface GiaCapability {
  /** Parte em negrito (opcional), seguida do texto. */
  title?: string;
  text: string;
  status: GiaStatus;
}

export interface GiaTier {
  level: GiaLevel;
  /** Mensagens por dia, por pessoa, em uso normal (a "janela"). */
  window: number;
  /** Mensagens por dia, por pessoa, em modo economia (depois da janela). */
  economy: number;
  /** Nível que este inclui ("Tudo do …"). */
  inherits: GiaLevel | null;
  capabilities: GiaCapability[];
}

/** Nível da GIA mostrado no resumo dos planos: `all` = vem em todos os planos; `future` = evolução fora da oferta. */
export interface GiaLevelInfo {
  level: string;
  scope: 'all' | 'future';
  capabilities: GiaCapability[];
}

/**
 * Modelo de uso da GIA no catálogo PÚBLICO. Custo por mensagem e margem são custo
 * interno e não saem na rota pública (D4 da API, D-FE-02): por isso não existem aqui.
 */
export interface GiaModel {
  /** Mensagens por pessoa por dia no uso típico e no pior caso (informativo). */
  typicalPerDay?: number;
  worstPerDay?: number;
  daysPerMonth?: number;
  /** Pacote extra opcional: R$ e quantidade de mensagens. */
  extraPackPrice: number;
  extraPackMessages: number;
  tiers: Record<PlanTier, GiaTier>;
  /** Níveis para o resumo dos planos (o mesmo conteúdo em todos os planos). */
  levels: GiaLevelInfo[];
}

// ---- Modelo por quantidade -------------------------------------------------
// ARQUITETURA-precificacao-por-quantidade §2 e §3.4: cada plano inclui uma quantidade; o que
// passar é cobrado em blocos (preço graduado pelo TOTAL).

/** Versão do catálogo por quantidade que o seed `QUANTITY_CATALOG` espelha. */
export const QUANTITY_CATALOG_SEED_VERSION = '2026-11-12-qty-ref';

export interface QuantitySizeUnitInfo {
  /** Tamanho do bloco do adicional (100). */
  blockSize: number;
  /** Legado: sem teto de autoatendimento (igual a `max` quando a API não manda). */
  selfServiceMax: number;
  /** Fim visual do campo de quantidade. */
  max: number;
  /** Palavra no plural, para textos. */
  word: string;
  /** Abreviação curta. */
  short: string;
}

/** Degrau do adicional: R$/mês por bloco até `upToTotal` (total = incluído + adicional). */
export interface AddonStep {
  /** `null` = sem teto (último degrau). */
  upToTotal: number | null;
  /** R$/mês por bloco. */
  unitPrice: number;
}

/** Medida → plano → degraus (ordem crescente; só o último tem `upToTotal = null`). */
export type AddonPriceTable = Record<MeasureUnit, Record<PlanTier, AddonStep[]>>;

export interface QuantityCatalog {
  tiers: PlanTier[];
  pricingModel: 'quantity';
  sizeUnits: Record<MeasureUnit, QuantitySizeUnitInfo>;
  /** Incluído por plano e medida (vale para a tabela única e para a mista). */
  included: Record<PlanTier, Record<MeasureUnit, number>>;
  /** Preço base (R$/mês) da tabela única (cab ou ha). */
  basePrice: Record<PlanTier, number>;
  /** Preço base (R$/mês) da tabela mista (cab + ha). */
  mixedBasePrice: Record<PlanTier, number>;
  /** Degraus do adicional na tabela única (a fonte). */
  addonPrice: AddonPriceTable;
  /** Fator da mista (0,7) aplicado ao preço do bloco. */
  mixedAddonFactor: number;
  /** Degraus da mista já calculados pelo servidor; ausente = derivados de `addonPrice` pelo fator. */
  mixedAddonPrice?: AddonPriceTable;
  /** Acessos incluídos (`Infinity` = ilimitados). */
  seatsIncluded: Record<PlanTier, number>;
  /** Preço do acesso extra (R$/mês). */
  extraSeatPrice: Record<PlanTier, number>;
  /** Cor de identidade de cada plano (dado de marca do catálogo). */
  accent: Record<PlanTier, string>;
  /** Meses cobrados no plano anual (de 12). */
  annualBilledMonths: number;
  modules: CatalogModule[];
  consult: ConsultOption[];
  /** Assistente GIA: níveis, janelas e custo. */
  gia: GiaModel;
}

/**
 * Seed local do catálogo por quantidade (valores de referência da proposta, §3.4). Só para o
 * 404 `CATALOG_NOT_PUBLISHED` (envio desligado).
 */
export const QUANTITY_CATALOG: QuantityCatalog = {
  tiers: ['Pro', 'Deluxe', 'Enterprise'],
  pricingModel: 'quantity',
  sizeUnits: {
    cab: { blockSize: 100, selfServiceMax: 20000, max: 20000, word: 'cabeças', short: 'cab' },
    ha: { blockSize: 100, selfServiceMax: 6000, max: 6000, word: 'hectares', short: 'ha' },
  },
  included: {
    Pro: { cab: 500, ha: 200 },
    Deluxe: { cab: 1000, ha: 400 },
    Enterprise: { cab: 2000, ha: 800 },
  },
  basePrice: { Pro: 189, Deluxe: 390, Enterprise: 890 },
  mixedBasePrice: { Pro: 259, Deluxe: 520, Enterprise: 1190 },
  addonPrice: {
    cab: {
      Pro: [
        { upToTotal: 3000, unitPrice: 20 },
        { upToTotal: null, unitPrice: 8 },
      ],
      Deluxe: [
        { upToTotal: 3000, unitPrice: 25 },
        { upToTotal: null, unitPrice: 9 },
      ],
      Enterprise: [
        { upToTotal: 3000, unitPrice: 32 },
        { upToTotal: null, unitPrice: 11 },
      ],
    },
    ha: {
      Pro: [
        { upToTotal: 3000, unitPrice: 32 },
        { upToTotal: null, unitPrice: 24 },
      ],
      Deluxe: [
        { upToTotal: 3000, unitPrice: 42 },
        { upToTotal: null, unitPrice: 28 },
      ],
      Enterprise: [
        { upToTotal: 3000, unitPrice: 58 },
        { upToTotal: null, unitPrice: 36 },
      ],
    },
  },
  mixedAddonFactor: 0.7,
  seatsIncluded: { Pro: 5, Deluxe: 10, Enterprise: 20 },
  extraSeatPrice: { Pro: 25, Deluxe: 25, Enterprise: 25 },
  // tokens de tema (`planPro`…): a cor de marca no claro e a versão clara no escuro
  accent: {
    Pro: 'var(--chakra-colors-plan-pro)',
    Deluxe: 'var(--chakra-colors-plan-deluxe)',
    Enterprise: 'var(--chakra-colors-plan-enterprise)',
  },
  annualBilledMonths: 10,
  // Documento de precificação atualizado em 28/10/2026: suporte e consulta em TODOS os planos,
  // janela de 137 mensagens comuns por pessoa por dia. Execução e WhatsApp são evolução futura.
  gia: {
    typicalPerDay: 20,
    worstPerDay: 137,
    daysPerMonth: 30,
    extraPackPrice: 29,
    extraPackMessages: 1000,
    tiers: {
      Pro: {
        level: 'Suporte e consulta',
        window: 137,
        economy: 0,
        inherits: null,
        capabilities: [],
      },
      Deluxe: {
        level: 'Suporte e consulta',
        window: 137,
        economy: 0,
        inherits: null,
        capabilities: [],
      },
      Enterprise: {
        level: 'Suporte e consulta',
        window: 137,
        economy: 0,
        inherits: null,
        capabilities: [],
      },
    },
    levels: [
      {
        level: 'Suporte',
        scope: 'all',
        capabilities: [
          { text: 'Dúvidas de uso pela documentação do sistema', status: 'available' },
          { text: 'Passo a passo de telas, campos e erros comuns', status: 'available' },
          { text: 'Leitura de print de tela com erro', status: 'available' },
          { text: 'Abre chamado com o resumo quando não resolve', status: 'available' },
        ],
      },
      {
        level: 'Consulta',
        scope: 'all',
        capabilities: [
          {
            title: 'Consultas aos dados da fazenda',
            text: 'saldos, notas, contratos, títulos, estoque e animais, em linguagem natural',
            status: 'available',
          },
          {
            text: 'Monta relatórios, explica números e indicadores e compara períodos',
            status: 'available',
          },
        ],
      },
      {
        level: 'Execução e WhatsApp',
        scope: 'future',
        capabilities: [
          {
            title: 'Executa operações com confirmação',
            text: 'lança despesa, dá baixa em título, cria pedido, prepara NF-e para revisão',
            status: 'build',
          },
          {
            title: 'GIA no WhatsApp',
            text: 'as mesmas consultas pelo celular, com áudio',
            status: 'build',
          },
          {
            title: 'Rotinas e alertas',
            text: 'resumo diário, títulos a vencer, estoque baixo',
            status: 'build',
          },
        ],
      },
    ],
  },
  consult: [
    { key: 'none', name: 'Sem serviço', price: 0, description: '' },
    {
      key: 'fis',
      name: 'Fiscal',
      price: 489,
      description: 'LCDPR mensal, IR do produtor, ITR e Funrural',
    },
    {
      key: 'faz',
      name: 'Fazenda',
      price: 1290,
      description: 'Fiscal + folha e eSocial rural, BPO financeiro básico e relatório por safra',
    },
    {
      key: 'cor',
      name: 'Corporativo',
      price: 3490,
      description:
        'Escrita fiscal e contábil completa, consultoria tributária mensal e BPO completo',
    },
  ],
  modules: [
    {
      key: 'dre',
      name: 'DRE, custos e orçamento',
      includedIn: 'Deluxe',
      price: null,
      description:
        'DRE mensal e anual, previsto × realizado, centro de custo, rateios, contratos e financiamentos, depreciação.',
    },
    {
      key: 'ofx',
      name: 'Conciliação bancária',
      includedIn: 'Deluxe',
      price: 79,
      description: 'Importação de OFX e extratos, conciliação de lançamentos, meses conciliados.',
    },
    {
      key: 'cte',
      name: 'CT-e e MDF-e',
      includedIn: 'Deluxe',
      price: 79,
      description: 'Emissão e manifestação de CT-e, emissão de MDF-e.',
    },
    {
      key: 'dom',
      name: 'Integração Domínio',
      includedIn: 'Deluxe',
      price: 99,
      description:
        'Exportação de movimento bancário, contas a pagar e receber, NFS-e e CSV para a contabilidade.',
    },
    {
      key: 'orc',
      name: 'Planejamento e orçamento',
      includedIn: 'Deluxe',
      price: 79,
      description: 'Planejamento agrícola e pecuário, previsão orçamentária.',
    },
    {
      key: 'rep',
      name: 'Reprodução',
      includedIn: 'Deluxe',
      price: 99,
      description:
        'Estação de monta, touros e sêmen, protocolos, acasalamento, diagnóstico de gestação, genealogia.',
    },
    {
      key: 'fab',
      name: 'Fábrica de ração',
      includedIn: 'Deluxe',
      price: 79,
      description: 'Formulação, batidas e custo de produção da ração.',
    },
    {
      key: 'conf',
      name: 'Confinamento',
      includedIn: 'Deluxe',
      price: 199,
      description: 'Dietas, batidas, pátios, setores, currais, mapa e fases de alimentação.',
    },
    {
      key: 'bal',
      name: 'Balança e contratos',
      includedIn: 'Deluxe',
      price: 149,
      description: 'Pesagem rodoviária, descontos e classificação, contratos de venda de grãos.',
    },
    {
      key: 'car',
      name: 'Carregamento (fruta)',
      includedIn: 'Deluxe',
      price: 149,
      description: 'Cargas, fechamento semanal, contas a pagar e receber do carregamento.',
    },
    {
      key: 'sup',
      name: 'Compras (Suprimentos)',
      includedIn: 'Enterprise',
      price: 290,
      description:
        'Solicitação, cotação com fornecedores, autorização por alçada, compra, recebimento, SLA e savings.',
    },
    {
      key: 'ven',
      name: 'Vendas e pedidos',
      includedIn: 'Enterprise',
      price: 190,
      description: 'Orçamentos, pedidos, vendas e relatórios por cliente, produto e vendedor.',
    },
    {
      key: 'os',
      name: 'Ordens de serviço',
      includedIn: 'Enterprise',
      price: 149,
      description:
        'Abertura e acompanhamento de OS, monitoramento, avaliações, serviços e estornos.',
    },
    {
      key: 'pes',
      name: 'Gestão de pessoal',
      includedIn: 'Enterprise',
      price: 149,
      description:
        'Eventos, funções, equipes, faltas, adiantamentos, apuração mensal e folha para o Domínio.',
    },
    {
      key: 'doc',
      name: 'Gestão documental',
      includedIn: 'Enterprise',
      price: 79,
      description: 'Tipos de documento e repositório com vencimentos.',
    },
    {
      key: 'ras',
      name: 'Rastreabilidade e site',
      includedIn: 'Enterprise',
      price: 190,
      description: 'Rastreio de produtos por lote e site público da fazenda.',
    },
    {
      key: 'emi',
      name: 'Emissor fiscal adicional',
      includedIn: 'Nenhum',
      price: 29,
      description: 'CNPJ ou inscrição estadual a mais para emissão de NF-e.',
    },
  ],
};

/** Descrição do que cada plano inclui (texto do catálogo; a API manda `planDescription`). */
export const PLAN_DESCRIPTION: Record<PlanTier, string> = {
  Pro: 'Financeiro (pagar, receber, caixa e bancos), estoque e entradas por NF, emissão de NF-e e LCDPR, frota e bens, cadastros, operação da atividade, 61 relatórios e painéis essenciais.',
  Deluxe:
    'Tudo do Pro, mais DRE, centro de custo, orçamento e depreciação, e todos os módulos do Deluxe (conciliação, CT-e/MDF-e, Domínio, reprodução, confinamento, fábrica, balança, carregamento).',
  Enterprise:
    'Tudo do Deluxe, mais todos os módulos do Enterprise (compras, vendas, OS, pessoal, documentos, rastreabilidade), implantação dedicada e suporte com SLA.',
};

/** Destaques de cada plano para o resumo dos planos (a API manda `planHighlights`). */
export interface PlanHighlight {
  inherits: string | null;
  items: string[];
}

export const PLAN_HIGHLIGHTS: Record<PlanTier, PlanHighlight> = {
  Pro: {
    inherits: null,
    items: [
      'GIA: suporte e consulta, 137 mensagens/dia por pessoa',
      'Financeiro, caixa e bancos',
      'Estoque e entradas por NF',
      'Emissão de NF-e e LCDPR',
      'Frota e bens',
      'Cadastros e relatórios',
      'Rebanho, lavoura ou pomar',
    ],
  },
  Deluxe: {
    inherits: 'Pro',
    items: [
      'GIA: suporte e consulta, 137 mensagens/dia por pessoa',
      'DRE, centro de custo, orçamento',
      'Depreciação e contabilidade',
      'Conciliação bancária',
      'CT-e, MDF-e e Domínio',
      'Reprodução e confinamento',
      'Balança e carregamento',
    ],
  },
  Enterprise: {
    inherits: 'Deluxe',
    items: [
      'GIA: suporte e consulta, 137 mensagens/dia por pessoa',
      'Compras com cotação e alçada',
      'Vendas e pedidos',
      'Ordens de serviço',
      'Gestão de pessoal',
      'Documentos e rastreabilidade',
      'Implantação e suporte com SLA',
    ],
  },
};
