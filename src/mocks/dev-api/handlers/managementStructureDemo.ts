// -----------------------------------------------------------------------------
// DEV MOCKS — Estrutura gerencial de DEMONSTRAÇÃO (onda F2 da fila fiscal, 02/12/2026; não portar).
//
// Categorias Financeiras (T-28, ESP-31), Centros de Custo (T-29, ESP-33) e as opções da peça de rateio (C-18,
// ESP-30), em memória (recarregar a página volta ao início). Fonte única:
//   - as categorias de despesa são as de `fiscalOperationsDemo.ts` (`DEMO_FINANCIAL_CATEGORIES`, mesmos uuids
//     `demo-fc-001…010`), com a árvore do catálogo por cima, a linha da DRE ou "Fora do resultado", a linha do
//     Custo de Produção, a conta contábil padrão (esboço 0.2 do Doc. 3), os centros vinculados e o rateio padrão
//     por fazenda; entram as receitas e uma categoria sem linha da DRE (destacada);
//   - os centros são os de `purchaseParametersDemo.ts` (`DEMO_COST_CENTERS`, mesmos uuids `demo-cc-001…009`),
//     debaixo dos níveis do catálogo por atividade (agricultura, pecuária, administração), com tipo, fazendas,
//     "Recebe apontamento", um rateado e um inativo; a Fazenda Água Limpa não tem centro (modelo por atividade).
// Recusa o mesmo que a tela, com a mesma mensagem (critério geral 11): `financialCategoryRules`,
// `costCenterRules`, `changeLogRules`. Grava o histórico em `changeLogDemo.ts` (áreas `financial_category` e
// `cost_center`). Só com `FISCAL_PROTOTYPE`. Nomes e números fictícios.
//
// Caminhos:
//   GET  /prototype/management/reference                (fazendas, linhas da DRE e do Custo de Produção, contas)
//   GET  /prototype/management/categories?search=&attention=   (árvore plana por código, paginada)
//   GET  /prototype/management/categories/options?kind=expense|income   (C-18)
//   GET|PUT|DELETE /prototype/management/categories/:uuid ; POST /prototype/management/categories
//   POST /prototype/management/categories/:uuid/status  { active }
//   GET  /prototype/management/cost-centers?farm_uuid=&search=  ; /farm-count?farm_uuid=
//   GET|PUT|DELETE /prototype/management/cost-centers/:uuid ; POST /prototype/management/cost-centers
//   POST /prototype/management/cost-centers/:uuid/status { active } ; POST /prototype/management/cost-centers/model
//   GET  /prototype/cost-centers/options?farm_uuid=     (C-18; substitui a de `purchaseParametersDemo.ts`)
//   GET  /prototype/financial-categories/options         (Operação e Serviço; inclui as criadas aqui)
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';
import { languageFiscalKit } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageManagementStructure } from '@/constants/languages/languagePtBr/languageManagementStructure';
import type { ApportionmentCategory, CategoryDefaultShare } from '@/utils/apportionmentRules';
import { type ChangeValue } from '@/utils/changeLogRules';
import {
  type Activity,
  activityModel,
  type CenterFacts,
  centerProblemMessage,
  centerProblems,
  type CostCenterKind,
  MODEL_ACTIVITIES,
} from '@/utils/costCenterRules';
import {
  type CategoryClassification,
  type CategoryFacts,
  type CategoryKind,
  categoryProblemMessage,
  categoryProblems,
  checkDefaultShares,
  costLineOf,
  type DefaultShare,
  defaultSharesMessage,
  dreOf,
  type LineRef,
} from '@/utils/financialCategoryRules';

import type {
  AccountRef,
  CategoryDetail,
  CategoryRow,
  CenterDetail,
  CenterRow,
  ManagementReference,
  RefName,
} from '@/pages/Fiscal/prototype/managementStructureService';

import { recordDemoChange, seedDemoChanges } from './changeLogDemo';
import {
  DEMO_FINANCIAL_CATEGORIES,
  DEMO_FINANCIAL_CATEGORY,
  demoOperationsUsingCategory,
  registerDemoFinancialCategory,
} from './fiscalOperationsDemo';
import { DEMO_COST_CENTERS, DEMO_FARMS } from './purchaseParametersDemo';
import { demoServicesUsingCategory } from './serviceTypesDemo';

const PT = languageManagementStructure;
const CAT_ERR = PT.categories.errors;
const CC_ERR = PT.costCenters.errors;

// ---- Referências ---------------------------------------------------------------------------------------

/** Fazendas: as duas da Ordem e uma nova, sem centro (para o modelo por atividade). */
const AGUA_LIMPA = { uuid: 'demo-farm-agua-limpa', description: 'Fazenda Água Limpa' };
const FARMS: RefName[] = [DEMO_FARMS.SANTA_RITA, DEMO_FARMS.BOA_VISTA, AGUA_LIMPA].map((f) => ({
  uuid: f.uuid,
  name: f.description,
}));
const SR = DEMO_FARMS.SANTA_RITA.uuid;
const BV = DEMO_FARMS.BOA_VISTA.uuid;

const farmRef = (uuid: string) => FARMS.find((f) => f.uuid === uuid) ?? null;

/** Linhas da DRE (Agrupadores Contábeis; Q-20: a DRE é o resultado oficial). */
const DRE = {
  receitaBruta: { uuid: 'demo-dre-01', name: 'Receita bruta' },
  deducoes: { uuid: 'demo-dre-02', name: 'Deduções da receita' },
  custos: { uuid: 'demo-dre-03', name: 'Custos de produção' },
  administrativas: { uuid: 'demo-dre-04', name: 'Despesas administrativas' },
  pessoal: { uuid: 'demo-dre-05', name: 'Despesas com pessoal' },
  financeiro: { uuid: 'demo-dre-06', name: 'Resultado financeiro' },
};

/** Linhas do Custo de Produção (Agrupadores; a análise de custo por atividade). */
const CP = {
  insumos: { uuid: 'demo-cp-01', name: 'Insumos' },
  mecanizacao: { uuid: 'demo-cp-02', name: 'Operações mecanizadas' },
  servicos: { uuid: 'demo-cp-03', name: 'Serviços de terceiros' },
  maoDeObra: { uuid: 'demo-cp-04', name: 'Mão de obra' },
  fretes: { uuid: 'demo-cp-05', name: 'Fretes e armazenagem' },
  gerais: { uuid: 'demo-cp-06', name: 'Despesas gerais' },
};

/** Contas analíticas do plano do contratante (cópia do catálogo; esboço 0.2 do Doc. 3, só um recorte). */
const ACCOUNTS: AccountRef[] = [
  { code: '1.2.2.02.001', name: 'Máquinas e implementos agrícolas' },
  { code: '1.2.2.03.001', name: 'Culturas permanentes em formação' },
  { code: '1.2.2.04.001', name: 'Obras e benfeitorias em andamento' },
  { code: '3.1.1.01.001', name: 'Venda de grãos' },
  { code: '3.1.1.01.002', name: 'Venda de café' },
  { code: '3.1.2.01.001', name: 'Venda de animais para abate' },
  { code: '3.4.1.01.001', name: 'Juros recebidos' },
  { code: '4.1.1.01.001', name: 'Sementes e mudas' },
  { code: '4.1.1.01.002', name: 'Fertilizantes e corretivos' },
  { code: '4.1.1.01.003', name: 'Defensivos agrícolas' },
  { code: '4.1.1.01.004', name: 'Outros insumos agrícolas' },
  { code: '4.1.1.02.001', name: 'Serviços de preparo, plantio e tratos culturais' },
  { code: '4.1.1.02.003', name: 'Pulverização aérea e serviços especializados' },
  { code: '4.1.1.02.004', name: 'Fretes da produção' },
  { code: '4.1.3.01.004', name: 'Mão de obra temporária e avulsa' },
  { code: '4.1.3.02.001', name: 'Combustíveis e lubrificantes' },
  { code: '4.1.3.02.002', name: 'Manutenção de máquinas e implementos' },
  { code: '4.1.3.03.004', name: 'Análises de solo e de qualidade' },
  { code: '4.2.2.01.001', name: 'Honorários contábeis' },
  { code: '4.2.2.01.004', name: 'Telefone e internet' },
];

const account = (code: string | null) => (code ? ACCOUNTS.find((a) => a.code === code) ?? null : null);

// ---- Centros de custo ------------------------------------------------------------------------------------

interface DemoCenter {
  uuid: string;
  code: string;
  name: string;
  parent_uuid: string | null;
  analytic: boolean;
  catalog: boolean;
  active: boolean;
  kind: CostCenterKind;
  farm_uuids: string[];
  receives_appointment: boolean;
  /** Fazendas de que é o centro padrão (o que nasce no rateio sem outro padrão). */
  default_of: string[];
  distribution: { cost_center_uuid: string; percent: number }[];
  documents: number;
}

const LEVEL = { agriculture: 'demo-ccl-agr', livestock: 'demo-ccl-pec', administration: 'demo-ccl-adm' } as const;
const levelActivity = (uuid: string | null): Activity | null =>
  (Object.entries(LEVEL).find(([, level]) => level === uuid)?.[0] as Activity | undefined) ?? null;

const level = (activity: Activity, code: string, name: string): DemoCenter => ({
  uuid: LEVEL[activity],
  code,
  name,
  parent_uuid: null,
  analytic: false,
  catalog: true,
  active: true,
  kind: 'productive',
  farm_uuids: [],
  receives_appointment: false,
  default_of: [],
  distribution: [],
  documents: 0,
});

/** Nome e fazenda vêm de `DEMO_COST_CENTERS` (mesmos uuids do rateio da Ordem). */
const fromBase = (n: number, code: string, activity: Activity, over: Partial<DemoCenter> = {}): DemoCenter => {
  const base = DEMO_COST_CENTERS.find((c) => c.uuid === `demo-cc-${String(n).padStart(3, '0')}`);
  if (!base) throw new Error(`centro de demonstração ${n} não existe`);
  return {
    uuid: base.uuid,
    code,
    name: base.name,
    parent_uuid: LEVEL[activity],
    analytic: true,
    catalog: false,
    active: true,
    kind: 'productive',
    farm_uuids: [base.farm_uuid],
    receives_appointment: false,
    default_of: base.is_default ? [base.farm_uuid] : [],
    distribution: [],
    documents: 0,
    ...over,
  };
};

let centers: DemoCenter[] = [
  level('agriculture', '1', 'Agricultura'),
  level('livestock', '2', 'Pecuária'),
  level('administration', '3', 'Administração e apoio'),
  fromBase(2, '1.01', 'agriculture', { documents: 11 }),
  fromBase(3, '1.02', 'agriculture', { documents: 7 }),
  fromBase(7, '1.03', 'agriculture', { documents: 5 }),
  {
    uuid: 'demo-cc-010',
    code: '2.01',
    name: 'Cria — Boa Vista',
    parent_uuid: LEVEL.livestock,
    analytic: true,
    catalog: false,
    active: true,
    kind: 'productive',
    farm_uuids: [BV],
    receives_appointment: true,
    default_of: [],
    distribution: [],
    documents: 3,
  },
  // Geral — Santa Rita: o rateado (o gasto comum da fazenda vai para as lavouras no Custo de Produção).
  fromBase(1, '3.01', 'administration', {
    kind: 'apportioned',
    distribution: [
      { cost_center_uuid: 'demo-cc-002', percent: 60 },
      { cost_center_uuid: 'demo-cc-003', percent: 40 },
    ],
    documents: 9,
  }),
  fromBase(4, '3.02', 'administration', { documents: 6 }),
  fromBase(5, '3.03', 'administration', { documents: 4 }),
  fromBase(6, '3.04', 'administration', { documents: 2 }),
  fromBase(8, '3.05', 'administration', { documents: 1 }),
  fromBase(9, '3.06', 'administration'),
  {
    uuid: 'demo-cc-011',
    code: '3.07',
    name: 'Arrendamento antigo — Santa Rita',
    parent_uuid: LEVEL.administration,
    analytic: true,
    catalog: false,
    active: false,
    kind: 'productive',
    farm_uuids: [SR],
    receives_appointment: false,
    default_of: [],
    distribution: [],
    documents: 2,
  },
];

const findCenter = (uuid: string | null | undefined) => (uuid ? centers.find((c) => c.uuid === uuid) : undefined);
const centerRef = (c: DemoCenter): RefName => ({ uuid: c.uuid, name: c.name });

// ---- Categorias ------------------------------------------------------------------------------------------

interface DemoCategory {
  uuid: string;
  code: string;
  name: string;
  parent_uuid: string | null;
  analytic: boolean;
  catalog: boolean;
  active: boolean;
  kind: CategoryKind;
  classification: CategoryClassification | null;
  dre_line: LineRef | null;
  out_of_result: boolean;
  cost_line: LineRef | null;
  account_code: string | null;
  cost_center_uuids: string[];
  default_split: { farm_uuid: string; shares: DefaultShare[] }[];
  documents: number;
}

const FC = DEMO_FINANCIAL_CATEGORY;
const group = (uuid: string, code: string, name: string, kind: CategoryKind, over: Partial<DemoCategory> = {}): DemoCategory => ({
  uuid,
  code,
  name,
  parent_uuid: null,
  analytic: false,
  catalog: true,
  active: true,
  kind,
  classification: null,
  dre_line: null,
  out_of_result: false,
  cost_line: null,
  account_code: null,
  cost_center_uuids: [],
  default_split: [],
  documents: 0,
  ...over,
});

/** Categoria de despesa de `DEMO_FINANCIAL_CATEGORIES` (nome e classificação vêm de lá). */
const expense = (uuid: string, code: string, parent: string, over: Partial<DemoCategory> = {}): DemoCategory => {
  const base = DEMO_FINANCIAL_CATEGORIES.find((c) => c.uuid === uuid);
  if (!base) throw new Error(`categoria de demonstração ${uuid} não existe`);
  return {
    uuid,
    code,
    name: base.name,
    parent_uuid: parent,
    analytic: true,
    catalog: true,
    active: true,
    kind: 'expense',
    classification: base.classification,
    dre_line: null,
    out_of_result: false,
    cost_line: null,
    account_code: null,
    cost_center_uuids: [],
    default_split: [],
    documents: 0,
    ...over,
  };
};

const income = (uuid: string, code: string, name: string, over: Partial<DemoCategory> = {}): DemoCategory => ({
  uuid,
  code,
  name,
  parent_uuid: 'demo-fcg-1',
  analytic: true,
  catalog: true,
  active: true,
  kind: 'income',
  classification: null,
  dre_line: null,
  out_of_result: false,
  cost_line: null,
  account_code: null,
  cost_center_uuids: [],
  default_split: [],
  documents: 0,
  ...over,
});

const split = (farm: string, shares: [string, number | null, number][]) => ({
  farm_uuid: farm,
  shares: shares.map(([cost_center_uuid, hectares, percent]) => ({ cost_center_uuid, hectares, percent })),
});

let categories: DemoCategory[] = [
  group('demo-fcg-1', '1', 'Receitas', 'income', { dre_line: DRE.receitaBruta }),
  income('demo-fc-011', '1.01', 'Venda de grãos', {
    account_code: '3.1.1.01.001',
    cost_center_uuids: ['demo-cc-002', 'demo-cc-003'],
    default_split: [split(SR, [['demo-cc-002', 1200, 66.67], ['demo-cc-003', 600, 33.33]])],
    documents: 7,
  }),
  income('demo-fc-012', '1.02', 'Venda de café', { account_code: '3.1.1.01.002', cost_center_uuids: ['demo-cc-007'], documents: 2 }),
  income('demo-fc-013', '1.03', 'Venda de animais', { account_code: '3.1.2.01.001', cost_center_uuids: ['demo-cc-010'], documents: 1 }),
  group('demo-fcg-2', '2', 'Custos de produção', 'expense', { dre_line: DRE.custos, classification: 'custeio' }),
  expense(FC.insumos, '2.01', 'demo-fcg-2', {
    cost_line: CP.insumos,
    account_code: '4.1.1.01.004',
    cost_center_uuids: ['demo-cc-002', 'demo-cc-003', 'demo-cc-007'],
    default_split: [
      split(SR, [['demo-cc-002', 1200, 66.67], ['demo-cc-003', 600, 33.33]]),
      split(BV, [['demo-cc-007', 350, 100]]),
    ],
    documents: 14,
  }),
  expense(FC.combustiveis, '2.02', 'demo-fcg-2', {
    cost_line: CP.mecanizacao,
    account_code: '4.1.3.02.001',
    cost_center_uuids: ['demo-cc-004', 'demo-cc-008'],
    documents: 9,
  }),
  expense(FC.manutencaoMaquinas, '2.03', 'demo-fcg-2', {
    cost_line: CP.mecanizacao,
    account_code: '4.1.3.02.002',
    cost_center_uuids: ['demo-cc-004', 'demo-cc-008'],
    documents: 6,
  }),
  expense(FC.servicosTerceiros, '2.04', 'demo-fcg-2', { cost_line: CP.servicos, account_code: '4.1.1.02.003', documents: 4 }),
  expense(FC.maoDeObra, '2.05', 'demo-fcg-2', { cost_line: CP.maoDeObra, account_code: '4.1.3.01.004', documents: 3 }),
  expense(FC.fretes, '2.06', 'demo-fcg-2', {
    cost_line: CP.fretes,
    account_code: '4.1.1.02.004',
    cost_center_uuids: ['demo-cc-002', 'demo-cc-003'],
    default_split: [split(SR, [['demo-cc-002', null, 60], ['demo-cc-003', null, 40]])],
    documents: 5,
  }),
  // Sem conta contábil ligada: o rateio mostra "Sem conta contábil" e segue (ESP-30, regra 4).
  expense(FC.materialConsumo, '2.07', 'demo-fcg-2', { cost_line: CP.gerais, documents: 2 }),
  // Criada pelo contratante ("Personalizada"): edita tudo; sem uso, pode ser excluída.
  {
    uuid: 'demo-fc-018',
    code: '2.08',
    name: 'Análises de solo',
    parent_uuid: 'demo-fcg-2',
    analytic: true,
    catalog: false,
    active: true,
    kind: 'expense',
    classification: 'custeio',
    dre_line: null,
    out_of_result: false,
    cost_line: CP.insumos,
    account_code: '4.1.3.03.004',
    cost_center_uuids: ['demo-cc-002', 'demo-cc-003'],
    default_split: [],
    documents: 0,
  },
  group('demo-fcg-3', '3', 'Despesas administrativas', 'expense', { dre_line: DRE.administrativas, classification: 'custeio' }),
  {
    uuid: 'demo-fc-014',
    code: '3.01',
    name: 'Honorários contábeis',
    parent_uuid: 'demo-fcg-3',
    analytic: true,
    catalog: true,
    active: true,
    kind: 'expense',
    classification: 'custeio',
    dre_line: null,
    out_of_result: false,
    cost_line: null,
    account_code: '4.2.2.01.001',
    cost_center_uuids: ['demo-cc-005', 'demo-cc-009'],
    default_split: [],
    documents: 3,
  },
  // Investimentos: fora do resultado (viram patrimônio).
  group('demo-fcg-4', '4', 'Investimentos', 'expense', { out_of_result: true, classification: 'investimento' }),
  expense(FC.maquinasImplementos, '4.01', 'demo-fcg-4', { account_code: '1.2.2.02.001', cost_center_uuids: ['demo-cc-004'], documents: 1 }),
  expense(FC.benfeitorias, '4.02', 'demo-fcg-4', { account_code: '1.2.2.04.001' }),
  expense(FC.formacaoLavoura, '4.03', 'demo-fcg-4', { account_code: '1.2.2.03.001', cost_center_uuids: ['demo-cc-007'] }),
  group('demo-fcg-5', '5', 'Outras saídas', 'expense', { classification: 'custeio' }),
  // Categoria de lançamento SEM linha da DRE e sem "Fora do resultado": destacada na lista (T-28).
  {
    uuid: 'demo-fc-016',
    code: '5.01',
    name: 'Despesas diversas',
    parent_uuid: 'demo-fcg-5',
    analytic: true,
    catalog: true,
    active: true,
    kind: 'expense',
    classification: 'custeio',
    dre_line: null,
    out_of_result: false,
    cost_line: null,
    account_code: null,
    cost_center_uuids: [],
    default_split: [],
    documents: 0,
  },
  {
    uuid: 'demo-fc-017',
    code: '5.02',
    name: 'Juros e tarifas bancárias',
    parent_uuid: 'demo-fcg-5',
    analytic: true,
    catalog: true,
    active: true,
    kind: 'expense',
    classification: 'custeio',
    dre_line: DRE.financeiro,
    out_of_result: false,
    cost_line: null,
    account_code: null,
    cost_center_uuids: ['demo-cc-005'],
    default_split: [],
    documents: 4,
  },
];

const findCategory = (uuid: string | null | undefined) => (uuid ? categories.find((c) => c.uuid === uuid) : undefined);

/** A categoria Personalizada também entra na lista das Operações e do rateio da Ordem (só com a flag). */
if (FISCAL_PROTOTYPE) {
  categories
    .filter((c) => !c.catalog && c.analytic && c.kind !== 'income' && c.classification)
    .forEach((c) => registerDemoFinancialCategory({ uuid: c.uuid, name: c.name, classification: c.classification! }));
}

// ---- Produtos (registrados pela Ordem de compra) -------------------------------------------------------

/** Produtos com categoria e centro padrão; quem registra é `purchaseOrdersDemo.ts` (evita ciclo de import). */
let products: { name: string; category_uuid: string | null; cost_center_uuid: string | null }[] = [];

export function registerDemoProductDefaults(list: { name: string; category_uuid: string | null; cost_center_uuid: string | null }[]) {
  products = list.map((p) => ({ ...p }));
}

// ---- Histórico inicial ---------------------------------------------------------------------------------

if (FISCAL_PROTOTYPE) seedDemoChanges([
  {
    area: 'financial_category',
    record_uuid: FC.insumos,
    record_label: 'Insumos agrícolas',
    changes: [
      { field: 'default_split', before: 'Fazenda Santa Rita: Soja — Santa Rita 100%', after: 'Fazenda Santa Rita: Soja — Santa Rita 66,67%, Milho — Santa Rita 33,33%' },
    ],
    author: { uuid: 'demo-user-fiscal', name: 'Helena Prado' },
    at: '2026-11-21T14:10:00.000Z',
    effective_from: '2026-11-21',
    reason: 'Milho safrinha entrou na Santa Rita (600 ha).',
  },
  {
    area: 'financial_category',
    record_uuid: 'demo-fc-018',
    record_label: 'Análises de solo',
    changes: [
      { field: 'name', before: null, after: 'Análises de solo' },
      { field: 'account', before: null, after: '4.1.3.03.004 · Análises de solo e de qualidade' },
    ],
    author: { uuid: 'demo-user-marina', name: 'Marina Duarte' },
    at: '2026-11-26T10:30:00.000Z',
    effective_from: '2026-11-26',
    reason: null,
  },
  {
    area: 'cost_center',
    record_uuid: 'demo-cc-001',
    record_label: 'Geral — Santa Rita',
    changes: [
      { field: 'kind', before: 'Produtivo', after: 'Rateado' },
      { field: 'distribution', before: null, after: 'Soja — Santa Rita 60%, Milho — Santa Rita 40%' },
    ],
    author: { uuid: 'demo-user-fiscal', name: 'Helena Prado' },
    at: '2026-11-19T16:45:00.000Z',
    effective_from: '2026-11-19',
    reason: 'O custo geral da fazenda passa a ir para as lavouras.',
  },
]);

// ---- Vistas ---------------------------------------------------------------------------------------------

const facts = (c: DemoCategory): CategoryFacts => ({
  uuid: c.uuid,
  name: c.name,
  parent_uuid: c.parent_uuid,
  analytic: c.analytic,
  catalog: c.catalog,
  active: c.active,
  kind: c.kind,
  classification: c.classification,
  dre_line: c.dre_line,
  out_of_result: c.out_of_result,
  cost_line: c.cost_line,
  cost_center_uuids: c.cost_center_uuids,
});

const allFacts = () => categories.map(facts);
const depthOf = (code: string) => code.split('.').length - 1;
const byCode = (a: { code: string }, b: { code: string }) =>
  a.code.localeCompare(b.code, 'pt-BR', { numeric: true });

function categoryUsage(c: DemoCategory) {
  const operations = demoOperationsUsingCategory(c.uuid);
  const services = demoServicesUsingCategory(c.uuid);
  const productList = products
    .filter((p) => p.category_uuid === c.uuid)
    .map((p, index) => ({ uuid: `demo-pr-${c.uuid}-${index}`, name: p.name }));
  return { operations, services, products: productList, documents: c.documents };
}

const usageCount = (u: { operations: unknown[]; services: unknown[]; products: unknown[]; documents: number }) =>
  u.operations.length + u.services.length + u.products.length + u.documents;

function categoryRow(c: DemoCategory): CategoryRow {
  const all = allFacts();
  const dre = dreOf(facts(c), all);
  const cost = costLineOf(facts(c), all);
  return {
    uuid: c.uuid,
    code: c.code,
    name: c.name,
    depth: depthOf(c.code),
    parent_uuid: c.parent_uuid,
    analytic: c.analytic,
    catalog: c.catalog,
    active: c.active,
    kind: c.kind,
    classification: c.classification,
    dre: { status: dre.status, line: dre.line, inherited_from: dre.inheritedFrom },
    cost_line: { line: cost.line, inherited_from: cost.inheritedFrom },
    account: account(c.account_code),
    usage_count: usageCount(categoryUsage(c)),
    children_count: categories.filter((x) => x.parent_uuid === c.uuid).length,
    attention: c.analytic && dre.status === 'missing',
  };
}

function categoryDetail(c: DemoCategory): CategoryDetail {
  const parent = findCategory(c.parent_uuid);
  return {
    ...categoryRow(c),
    parent: parent ? { uuid: parent.uuid, code: parent.code, name: parent.name } : null,
    own_dre_line: c.dre_line,
    own_out_of_result: c.out_of_result,
    own_cost_line: c.cost_line,
    cost_centers: c.cost_center_uuids.flatMap((uuid) => {
      const center = findCenter(uuid);
      return center
        ? [{ uuid: center.uuid, code: center.code, name: center.name, farms: center.farm_uuids.flatMap((f) => farmRef(f) ?? []) }]
        : [];
    }),
    default_split: c.default_split.flatMap((s) => {
      const farm = farmRef(s.farm_uuid);
      return farm
        ? [
            {
              farm,
              shares: s.shares.flatMap((share) => {
                const center = findCenter(share.cost_center_uuid);
                return center ? [{ cost_center: centerRef(center), hectares: share.hectares, percent: share.percent }] : [];
              }),
            },
          ]
        : [];
    }),
    usage: categoryUsage(c),
  };
}

function centerUsage(c: DemoCenter) {
  const linked = categories.filter((cat) => cat.cost_center_uuids.includes(c.uuid));
  const splits = categories.flatMap((cat) =>
    cat.default_split.flatMap((s) =>
      s.shares
        .filter((share) => share.cost_center_uuid === c.uuid)
        .flatMap((share) => {
          const farm = farmRef(s.farm_uuid);
          return farm ? [{ category: { uuid: cat.uuid, name: cat.name }, farm, percent: share.percent }] : [];
        })
    )
  );
  const distributions = centers.filter((x) => x.distribution.some((d) => d.cost_center_uuid === c.uuid)).map(centerRef);
  const productList = products
    .filter((p) => p.cost_center_uuid === c.uuid)
    .map((p, index) => ({ uuid: `demo-prc-${c.uuid}-${index}`, name: p.name }));
  return {
    categories: linked.map((cat) => ({ uuid: cat.uuid, name: cat.name })),
    default_splits: splits,
    distributions,
    products: productList,
    documents: c.documents,
  };
}

const centerUsageCount = (u: ReturnType<typeof centerUsage>) =>
  u.categories.length + u.default_splits.length + u.distributions.length + u.products.length + u.documents;

function centerRow(c: DemoCenter): CenterRow {
  return {
    uuid: c.uuid,
    code: c.code,
    name: c.name,
    depth: depthOf(c.code),
    parent_uuid: c.parent_uuid,
    analytic: c.analytic,
    catalog: c.catalog,
    active: c.active,
    kind: c.kind,
    farms: c.farm_uuids.flatMap((f) => farmRef(f) ?? []),
    receives_appointment: c.receives_appointment,
    farm_default_of: c.default_of.flatMap((f) => farmRef(f) ?? []),
    activity: c.analytic ? levelActivity(c.parent_uuid) : levelActivity(c.uuid),
    usage_count: centerUsageCount(centerUsage(c)),
    children_count: centers.filter((x) => x.parent_uuid === c.uuid).length,
  };
}

function centerDetail(c: DemoCenter): CenterDetail {
  const parent = findCenter(c.parent_uuid);
  return {
    ...centerRow(c),
    parent: parent ? { uuid: parent.uuid, code: parent.code, name: parent.name } : null,
    distribution: c.distribution.flatMap((d) => {
      const target = findCenter(d.cost_center_uuid);
      return target ? [{ cost_center: centerRef(target), percent: d.percent }] : [];
    }),
    categories: categories
      .filter((cat) => cat.cost_center_uuids.includes(c.uuid))
      .sort(byCode)
      .map((cat) => ({ uuid: cat.uuid, code: cat.code, name: cat.name })),
    usage: centerUsage(c),
  };
}

const centerFacts = (c: DemoCenter): CenterFacts => ({
  uuid: c.uuid,
  name: c.name,
  parent_uuid: c.parent_uuid,
  analytic: c.analytic,
  catalog: c.catalog,
  active: c.active,
  kind: c.kind,
  farm_uuids: c.farm_uuids,
});

// ---- Leitura para o rateio (C-18) e para os outros mocks ---------------------------------------------

/** Categoria como o rateio lê (classificação, conta e centros ligados). */
export function demoApportionmentCategory(uuid: string | null | undefined): ApportionmentCategory | null {
  const c = findCategory(uuid);
  if (!c || !c.analytic) return null;
  return {
    uuid: c.uuid,
    name: c.name,
    classification: c.classification,
    account: account(c.account_code),
    cost_center_uuids: [...c.cost_center_uuids],
  };
}

/** Centros analíticos ativos da fazenda (o centro padrão primeiro). */
export function demoFarmCenters(farmUuid: string): { uuid: string; name: string; is_default: boolean }[] {
  return centers
    .filter((c) => c.analytic && c.active && c.farm_uuids.includes(farmUuid))
    .sort((a, b) => Number(b.default_of.includes(farmUuid)) - Number(a.default_of.includes(farmUuid)) || byCode(a, b))
    .map((c) => ({ uuid: c.uuid, name: c.name, is_default: c.default_of.includes(farmUuid) }));
}

/** Centro da fazenda pelo uuid (analítico e ligado a ela); `null` quando não é. */
export function demoManagementCenterOfFarm(uuid: string | null | undefined, farmUuid: string): RefName | null {
  const c = findCenter(uuid);
  return c && c.analytic && c.farm_uuids.includes(farmUuid) ? centerRef(c) : null;
}

/** Centro padrão da fazenda. */
export function demoManagementFarmDefaultCenter(farmUuid: string): RefName | null {
  const c = centers.find((x) => x.analytic && x.active && x.default_of.includes(farmUuid));
  return c ? centerRef(c) : null;
}

/** Rateio padrão da categoria na fazenda (ESP-31, regra 7), como o rateio que nasce lê. */
export function demoCategoryDefaultShares(categoryUuid: string, farmUuid: string): CategoryDefaultShare[] {
  const c = findCategory(categoryUuid);
  const s = c?.default_split.find((x) => x.farm_uuid === farmUuid);
  return (s?.shares ?? []).flatMap((share) => {
    const center = findCenter(share.cost_center_uuid);
    return center && center.active ? [{ cost_center: centerRef(center), percent: share.percent }] : [];
  });
}

// ---- Gravação -------------------------------------------------------------------------------------------

const parseBody = (body: unknown): Record<string, any> => {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, any>;
    } catch {
      return {};
    }
  }
  return (body as Record<string, any>) ?? {};
};

const norm = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

function paginate<T>(rows: T[], params: Record<string, any>) {
  const perPage = Number(params.per_page) || 25;
  const page = Number(params.page) || 1;
  const start = (page - 1) * perPage;
  return {
    body: rows.slice(start, start + perPage),
    meta: { current_page: page, last_page: Math.max(1, Math.ceil(rows.length / perPage)), per_page: perPage, total: rows.length },
  };
}

const MISSING = { status: 404, body: null };
const refuse = (message: string) => ({ status: 422, body: null, asError: true, message });

const lineOf = (lines: Record<string, LineRef>, uuid: unknown): LineRef | null =>
  (uuid ? Object.values(lines).find((l) => l.uuid === uuid) : undefined) ?? null;

const brPercent = (value: number) => `${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

const splitText = (s: DemoCategory['default_split']): string | null =>
  s.length === 0
    ? null
    : s
        .map((farm) => {
          const name = farmRef(farm.farm_uuid)?.name ?? farm.farm_uuid;
          const parts = farm.shares.map((share) => `${findCenter(share.cost_center_uuid)?.name ?? '?'} ${brPercent(share.percent)}`);
          return `${name}: ${parts.join(', ')}`;
        })
        .join(' · ');

const centersText = (uuids: string[]): string | null =>
  uuids.length ? uuids.map((uuid) => findCenter(uuid)?.name ?? uuid).join(', ') : null;

const accountText = (code: string | null) => {
  const a = account(code);
  return a ? `${a.code} · ${a.name}` : null;
};

/** Valores legíveis da categoria (o histórico mostra antes e depois com os nomes). */
function categorySnapshot(c: DemoCategory): Record<string, ChangeValue> {
  const K = PT.categories.fields;
  return {
    name: c.name,
    kind: K.kinds[c.kind],
    classification: c.classification ? K.classifications[c.classification] : null,
    dre_line: c.dre_line?.name ?? null,
    out_of_result: c.out_of_result ? PT.common.yes : PT.common.no,
    cost_line: c.cost_line?.name ?? null,
    account: accountText(c.account_code),
    cost_centers: centersText(c.cost_center_uuids),
    default_split: splitText(c.default_split),
    active: c.active ? PT.categories.list.active : PT.categories.list.inactive,
  };
}

const CATEGORY_FIELDS = ['name', 'kind', 'classification', 'dre_line', 'out_of_result', 'cost_line', 'account', 'cost_centers', 'default_split', 'active'];

const CATEGORY_TEXTS = {
  nameRequired: CAT_ERR.nameRequired,
  nameDuplicate: CAT_ERR.nameDuplicate,
  classificationRequired: CAT_ERR.classificationRequired,
  dreRequired: CAT_ERR.dreRequired,
  parentNotSynthetic: CAT_ERR.parentNotSynthetic,
};

const hasDefinition = (input: Record<string, any>) =>
  ['name', 'kind', 'classification', 'dre_line_uuid', 'out_of_result', 'cost_line_uuid'].some((key) => input[key] !== undefined);
const hasLinks = (input: Record<string, any>) =>
  ['account_code', 'cost_center_uuids', 'default_split'].some((key) => input[key] !== undefined);

/** Aplica a gravação numa cópia da categoria; devolve a cópia ou a recusa (a mesma frase da tela). */
function applyCategoryInput(base: DemoCategory, input: Record<string, any>, isNew: boolean): DemoCategory | string {
  if (!isNew && base.catalog && hasDefinition(input)) return CAT_ERR.catalogLocked;
  if (!base.analytic && hasLinks(input)) return CAT_ERR.linksAnalyticOnly;
  const next: DemoCategory = { ...base };
  if (input.name !== undefined) next.name = String(input.name ?? '').trim();
  if (input.kind !== undefined) next.kind = input.kind as CategoryKind;
  if (input.classification !== undefined) next.classification = (input.classification || null) as CategoryClassification | null;
  if (input.dre_line_uuid !== undefined) next.dre_line = lineOf(DRE, input.dre_line_uuid);
  if (input.out_of_result !== undefined) next.out_of_result = !!input.out_of_result;
  if (next.out_of_result) next.dre_line = null;
  if (input.cost_line_uuid !== undefined) next.cost_line = lineOf(CP, input.cost_line_uuid);
  if (input.account_code !== undefined) next.account_code = account(input.account_code)?.code ?? null;
  if (input.cost_center_uuids !== undefined) {
    next.cost_center_uuids = (Array.isArray(input.cost_center_uuids) ? input.cost_center_uuids : []).filter(
      (uuid: string) => findCenter(uuid)?.analytic
    );
  }
  if (input.default_split !== undefined) {
    const list = Array.isArray(input.default_split) ? input.default_split : [];
    const parsed: DemoCategory['default_split'] = [];
    for (const farmSplit of list) {
      const farm = farmRef(String(farmSplit?.farm_uuid ?? ''));
      if (!farm) continue;
      const shares: DefaultShare[] = (Array.isArray(farmSplit.shares) ? farmSplit.shares : []).map((s: Record<string, unknown>) => ({
        cost_center_uuid: String(s.cost_center_uuid ?? ''),
        hectares: s.hectares == null || s.hectares === '' ? null : Number(s.hectares),
        percent: Number(s.percent) || 0,
      }));
      const allowed = demoFarmCenters(farm.uuid).map((c) => c.uuid);
      const problem = defaultSharesMessage(checkDefaultShares(shares, allowed), farm.name, PT.categories.defaultSplit.errors);
      if (problem) return problem;
      if (shares.length) parsed.push({ farm_uuid: farm.uuid, shares });
    }
    next.default_split = parsed;
  }
  // A definição da categoria do catálogo é do Cerne: o contratante só mexe nos vínculos (não confere aqui).
  if (!isNew && base.catalog) return next;
  const problem = categoryProblemMessage(
    categoryProblems(
      {
        uuid: isNew ? null : next.uuid,
        name: next.name,
        parent_uuid: next.parent_uuid,
        analytic: next.analytic,
        kind: next.kind,
        classification: next.classification,
        dre_line: next.dre_line,
        out_of_result: next.out_of_result,
        cost_line: next.cost_line,
      },
      allFacts()
    ),
    CATEGORY_TEXTS
  );
  return problem ?? next;
}

function nextChildCode<T extends { code: string; parent_uuid: string | null }>(list: T[], parent: { uuid: string; code: string }): string {
  const used = list
    .filter((x) => x.parent_uuid === parent.uuid)
    .map((x) => Number(x.code.split('.').pop()) || 0);
  const next = (used.length ? Math.max(...used) : 0) + 1;
  return `${parent.code}.${String(next).padStart(2, '0')}`;
}

let categoryCounter = 100;
let centerCounter = 100;

/** Grava no histórico; devolve a recusa (motivo, vigência, nada mudou) ou `null`. */
function logChange(
  area: 'financial_category' | 'cost_center',
  record: { uuid: string; name: string },
  before: Record<string, ChangeValue>,
  after: Record<string, ChangeValue>,
  fields: string[],
  input: Record<string, any>
): string | null {
  const result = recordDemoChange({
    area,
    record_uuid: record.uuid,
    record_label: record.name,
    before,
    after,
    fields,
    reason: input.reason ?? null,
    effective_from: input.effective_from ?? null,
  });
  return 'error' in result ? result.error : null;
}

const syncOption = (c: DemoCategory) => {
  if (c.analytic && c.kind !== 'income' && c.classification) {
    registerDemoFinancialCategory({ uuid: c.uuid, name: c.name, classification: c.classification });
  }
};

// ---- Rotas: referência e categorias --------------------------------------------------------------------

const referenceRoute: MockRoute = {
  method: 'get',
  pattern: /^\/prototype\/management\/reference$/,
  handler: (): { body: ManagementReference } => ({
    body: {
      farms: FARMS,
      dre_lines: Object.values(DRE),
      cost_lines: Object.values(CP),
      accounts: ACCOUNTS,
      activity_levels: MODEL_ACTIVITIES.map((activity) => {
        const c = findCenter(LEVEL[activity]) as DemoCenter;
        return { activity, uuid: c.uuid, name: c.name };
      }),
      centers: [...centers].sort(byCode).map((c) => ({
        uuid: c.uuid,
        code: c.code,
        name: c.name,
        parent_uuid: c.parent_uuid,
        analytic: c.analytic,
        active: c.active,
        farm_uuids: [...c.farm_uuids],
      })),
    },
  }),
};

const categoryRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/management\/categories\/options$/,
    handler: ({ params }) => {
      const kind = params.kind === 'income' ? 'income' : 'expense';
      const rows = categories
        .filter((c) => c.analytic && c.active && (c.kind === kind || c.kind === 'both'))
        .sort(byCode)
        .map((c) => demoApportionmentCategory(c.uuid) as ApportionmentCategory);
      return { body: rows };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/management\/categories$/,
    handler: ({ params }) => {
      const search = norm(params.search).trim();
      const attention = params.attention === '1' || params.attention === 1 || params.attention === true;
      const rows = [...categories]
        .sort(byCode)
        .map(categoryRow)
        .filter((row) => !search || norm(`${row.code} ${row.name}`).includes(search))
        .filter((row) => !attention || row.attention);
      return paginate(rows, params);
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/management\/categories\/([^/]+)$/,
    handler: ({ match }) => {
      const found = findCategory(match[1]);
      return found ? { body: categoryDetail(found) } : MISSING;
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/management\/categories$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const parent = findCategory(input.parent_uuid);
      if (!parent) return refuse(CAT_ERR.parentNotSynthetic);
      if (parent.analytic) return refuse(CAT_ERR.parentNotSynthetic);
      categoryCounter += 1;
      const base: DemoCategory = {
        uuid: `demo-fc-${categoryCounter}`,
        code: nextChildCode(categories, parent),
        name: '',
        parent_uuid: parent.uuid,
        analytic: true,
        catalog: false,
        active: true,
        kind: parent.kind,
        classification: parent.classification,
        dre_line: null,
        out_of_result: false,
        cost_line: null,
        account_code: null,
        cost_center_uuids: [...parent.cost_center_uuids],
        default_split: [],
        documents: 0,
      };
      const applied = applyCategoryInput(base, input, true);
      if (typeof applied === 'string') return refuse(applied);
      const empty = Object.fromEntries(CATEGORY_FIELDS.map((f) => [f, null])) as Record<string, ChangeValue>;
      const logError = logChange('financial_category', applied, empty, categorySnapshot(applied), CATEGORY_FIELDS, input);
      if (logError) return refuse(logError);
      categories = [...categories, applied];
      syncOption(applied);
      return { status: 201, body: categoryDetail(applied) };
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/management\/categories\/([^/]+)$/,
    handler: ({ match, body }) => {
      const found = findCategory(match[1]);
      if (!found) return MISSING;
      const input = parseBody(body);
      const applied = applyCategoryInput(found, input, false);
      if (typeof applied === 'string') return refuse(applied);
      const logError = logChange('financial_category', applied, categorySnapshot(found), categorySnapshot(applied), CATEGORY_FIELDS, input);
      if (logError) return refuse(logError);
      categories = categories.map((c) => (c.uuid === found.uuid ? applied : c));
      syncOption(applied);
      return { body: categoryDetail(applied) };
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/management\/categories\/([^/]+)\/status$/,
    handler: ({ match, body }) => {
      const found = findCategory(match[1]);
      if (!found) return MISSING;
      if (!found.analytic) return refuse(CAT_ERR.linksAnalyticOnly);
      const next = { ...found, active: !!parseBody(body).active };
      const logError = logChange('financial_category', next, categorySnapshot(found), categorySnapshot(next), ['active'], {});
      if (logError) return refuse(logError);
      categories = categories.map((c) => (c.uuid === found.uuid ? next : c));
      return { body: categoryDetail(next) };
    },
  },
  {
    method: 'delete',
    pattern: /^\/prototype\/management\/categories\/([^/]+)$/,
    handler: ({ match }) => {
      const found = findCategory(match[1]);
      if (!found) return MISSING;
      if (found.catalog) return refuse(CAT_ERR.catalogLocked);
      if (categories.some((c) => c.parent_uuid === found.uuid)) return refuse(CAT_ERR.hasChildren);
      if (usageCount(categoryUsage(found)) > 0) return refuse(CAT_ERR.inUse);
      categories = categories.filter((c) => c.uuid !== found.uuid);
      return { status: 204, body: null };
    },
  },
  // Operação e Serviço: as categorias de despesa ativas (inclui as criadas aqui). Antes da de `fiscalOperationsDemo`.
  {
    method: 'get',
    pattern: /^\/prototype\/financial-categories\/options$/,
    handler: () => ({
      body: categories
        .filter((c) => c.analytic && c.active && c.kind !== 'income' && c.classification)
        .map((c) => ({ uuid: c.uuid, name: c.name, classification: c.classification }))
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    }),
  },
];

// ---- Rotas: centros de custo ---------------------------------------------------------------------------

function centerSnapshot(c: DemoCenter): Record<string, ChangeValue> {
  const K = PT.costCenters.fields;
  return {
    name: c.name,
    kind: K.kinds[c.kind],
    farms: c.farm_uuids.map((f) => farmRef(f)?.name ?? f).join(', ') || null,
    receives_appointment: c.receives_appointment ? PT.common.yes : PT.common.no,
    distribution:
      c.kind === 'apportioned' && c.distribution.length
        ? c.distribution.map((d) => `${findCenter(d.cost_center_uuid)?.name ?? '?'} ${brPercent(d.percent)}`).join(', ')
        : null,
    active: c.active ? PT.costCenters.list.active : PT.costCenters.list.inactive,
  };
}

const CENTER_FIELDS = ['name', 'kind', 'farms', 'receives_appointment', 'distribution', 'active'];

const CENTER_TEXTS = {
  nameRequired: CC_ERR.nameRequired,
  parentRequired: CC_ERR.parentRequired,
  parentNotSynthetic: CC_ERR.parentNotSynthetic,
  farmsRequired: CC_ERR.farmsRequired,
  distribution: CC_ERR.distribution,
};

function applyCenterInput(base: DemoCenter, input: Record<string, any>, isNew: boolean): DemoCenter | string {
  if (!isNew && base.catalog) return CC_ERR.catalogLocked;
  const next: DemoCenter = { ...base };
  if (input.name !== undefined) next.name = String(input.name ?? '').trim();
  if (input.kind !== undefined) next.kind = input.kind === 'apportioned' ? 'apportioned' : 'productive';
  if (input.farm_uuids !== undefined) {
    next.farm_uuids = (Array.isArray(input.farm_uuids) ? input.farm_uuids : []).filter((f: string) => farmRef(f));
  }
  if (input.receives_appointment !== undefined) next.receives_appointment = !!input.receives_appointment;
  if (input.distribution !== undefined) {
    next.distribution = (Array.isArray(input.distribution) ? input.distribution : []).map((d: Record<string, unknown>) => ({
      cost_center_uuid: String(d.cost_center_uuid ?? ''),
      percent: Number(d.percent) || 0,
    }));
  }
  if (next.kind === 'productive') next.distribution = [];
  const problem = centerProblemMessage(
    centerProblems(
      {
        uuid: isNew ? null : next.uuid,
        name: next.name,
        parent_uuid: next.parent_uuid,
        kind: next.kind,
        farm_uuids: next.farm_uuids,
        distribution: next.distribution,
      },
      centers.map(centerFacts)
    ),
    CENTER_TEXTS
  );
  return problem ?? next;
}

const centerRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/cost-centers\/options$/,
    handler: ({ params }) => ({ body: params.farm_uuid ? demoFarmCenters(String(params.farm_uuid)) : [] }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/management\/cost-centers\/farm-count$/,
    handler: ({ params }) => ({
      body: { count: centers.filter((c) => c.analytic && c.farm_uuids.includes(String(params.farm_uuid ?? ''))).length },
    }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/management\/cost-centers$/,
    handler: ({ params }) => {
      const search = norm(params.search).trim();
      const farm = params.farm_uuid ? String(params.farm_uuid) : null;
      const rows = [...centers]
        .sort(byCode)
        .filter((c) => !farm || !c.analytic || c.farm_uuids.includes(farm))
        .map(centerRow)
        .filter((row) => !search || norm(`${row.code} ${row.name}`).includes(search));
      return paginate(rows, params);
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/management\/cost-centers\/model$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const farm = farmRef(String(input.farm_uuid ?? ''));
      if (!farm) return refuse(CC_ERR.farmsRequired);
      const wanted = (Array.isArray(input.activities) ? input.activities : []).filter((a: string) =>
        (MODEL_ACTIVITIES as readonly string[]).includes(a)
      ) as Activity[];
      const model = activityModel(
        farm,
        wanted,
        (activity) => LEVEL[activity],
        (activity) => PT.costCenters.model.activities[activity],
        centers.filter((c) => c.analytic).map((c) => ({ activity: levelActivity(c.parent_uuid), farm_uuids: c.farm_uuids }))
      );
      if (model.length === 0) return refuse(PT.costCenters.model.nothing);
      const created: DemoCenter[] = [];
      for (const item of model) {
        const parent = findCenter(item.parent_uuid) as DemoCenter;
        centerCounter += 1;
        const center: DemoCenter = {
          uuid: `demo-cc-${centerCounter}`,
          code: nextChildCode([...centers, ...created], parent),
          name: item.name,
          parent_uuid: parent.uuid,
          analytic: true,
          catalog: false,
          active: true,
          kind: 'productive',
          farm_uuids: [item.farm_uuid],
          receives_appointment: item.receives_appointment,
          // O primeiro centro do modelo vira o padrão da fazenda que não tinha nenhum.
          default_of: created.length === 0 && !demoManagementFarmDefaultCenter(farm.uuid) ? [farm.uuid] : [],
          distribution: [],
          documents: 0,
        };
        const empty = Object.fromEntries(CENTER_FIELDS.map((f) => [f, null])) as Record<string, ChangeValue>;
        logChange('cost_center', center, empty, centerSnapshot(center), CENTER_FIELDS, {});
        created.push(center);
      }
      centers = [...centers, ...created];
      return { status: 201, body: created.map(centerRow) };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/management\/cost-centers\/([^/]+)$/,
    handler: ({ match }) => {
      const found = findCenter(match[1]);
      return found ? { body: centerDetail(found) } : MISSING;
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/management\/cost-centers$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const parent = findCenter(input.parent_uuid);
      if (!parent) return refuse(CC_ERR.parentRequired);
      if (parent.analytic) return refuse(CC_ERR.parentNotSynthetic);
      centerCounter += 1;
      const base: DemoCenter = {
        uuid: `demo-cc-${centerCounter}`,
        code: nextChildCode(centers, parent),
        name: '',
        parent_uuid: parent.uuid,
        analytic: true,
        catalog: false,
        active: true,
        kind: 'productive',
        farm_uuids: [],
        receives_appointment: false,
        default_of: [],
        distribution: [],
        documents: 0,
      };
      const applied = applyCenterInput(base, input, true);
      if (typeof applied === 'string') return refuse(applied);
      const empty = Object.fromEntries(CENTER_FIELDS.map((f) => [f, null])) as Record<string, ChangeValue>;
      const logError = logChange('cost_center', applied, empty, centerSnapshot(applied), CENTER_FIELDS, input);
      if (logError) return refuse(logError);
      centers = [...centers, applied];
      return { status: 201, body: centerDetail(applied) };
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/management\/cost-centers\/([^/]+)$/,
    handler: ({ match, body }) => {
      const found = findCenter(match[1]);
      if (!found) return MISSING;
      const input = parseBody(body);
      const applied = applyCenterInput(found, input, false);
      if (typeof applied === 'string') return refuse(applied);
      const logError = logChange('cost_center', applied, centerSnapshot(found), centerSnapshot(applied), CENTER_FIELDS, input);
      if (logError) return refuse(logError);
      centers = centers.map((c) => (c.uuid === found.uuid ? applied : c));
      return { body: centerDetail(applied) };
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/management\/cost-centers\/([^/]+)\/status$/,
    handler: ({ match, body }) => {
      const found = findCenter(match[1]);
      if (!found) return MISSING;
      if (found.catalog) return refuse(CC_ERR.catalogLocked);
      const next = { ...found, active: !!parseBody(body).active };
      const logError = logChange('cost_center', next, centerSnapshot(found), centerSnapshot(next), ['active'], {});
      if (logError) return refuse(logError);
      centers = centers.map((c) => (c.uuid === found.uuid ? next : c));
      return { body: centerDetail(next) };
    },
  },
  {
    method: 'delete',
    pattern: /^\/prototype\/management\/cost-centers\/([^/]+)$/,
    handler: ({ match }) => {
      const found = findCenter(match[1]);
      if (!found) return MISSING;
      if (found.catalog) return refuse(CC_ERR.catalogLocked);
      if (centers.some((c) => c.parent_uuid === found.uuid)) return refuse(CC_ERR.hasChildren);
      if (centerUsageCount(centerUsage(found)) > 0) return refuse(CC_ERR.inUse);
      centers = centers.filter((c) => c.uuid !== found.uuid);
      return { status: 204, body: null };
    },
  },
];

/** Mensagem da recusa do rateio (PT-BR), para os mocks que gravam rateio. */
export const DEMO_APPORTIONMENT_ERRORS = languageFiscalKit.apportionment.errors;

export const managementStructureDemoRoutes: MockRoute[] = [referenceRoute, ...categoryRoutes, ...centerRoutes];
