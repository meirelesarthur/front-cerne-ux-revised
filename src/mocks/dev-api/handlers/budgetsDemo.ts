// src/mocks/dev-api/handlers/budgetsDemo.ts
// -----------------------------------------------------------------------------
// DEMONSTRAÇÃO (não portar; só `yarn dev` com os dados fictícios e o deploy de revisão) — Orçamentos de venda com a
// Operação e o IBS/CBS estimado (ajustes fiscais de 18–21/12/2026, telas 18 a 20), no contrato do front oficial:
//   GET    /budgets                    lista (busca por código, cliente ou produto)
//   GET    /budgets/next-code          próximo código
//   GET    /budgets/defaults           `{ operation: null }` — a Operação padrão da empresa foi ADIADA (21/12/2026)
//   GET    /budgets/{uuid}             detalhe com itens, Operação efetiva de cada item e tributos
//   POST   /budgets  · PUT /budgets/{uuid}   grava e RECALCULA os tributos (a cada gravação, como a API)
//   DELETE /budgets/{uuid}
//   GET    /public/budgets/{hash} · PUT /public/budgets/{hash}   link do cliente (só `taxes_total` por item)
//   GET    /fiscal-operations/options  lookup das Operações (`direction`, `is_active`, `document`, `search`)
// O lookup lê as Operações do protótipo fiscal (`fiscalOperationsDemo.ts`: os mesmos nomes da tela de Operações) e o
// número de cada uma sai do uuid (`demo-op-017` → 17). Duas Operações de saída que o protótipo ainda não tem entram SÓ
// aqui (ver `EXTRA_OPERATIONS`): a venda de mercadoria (nome do modelo "Venda de mercadoria para revenda") e uma
// prestação de serviço (Tipo de serviço), para a regra "item de serviço só aceita Operação de serviço".
// O cálculo é de DEMONSTRAÇÃO (o real é do motor da API): ano-teste de 2026 (CBS 0,9%, IBS UF 0,1%, IBS município
// 0%), insumo agropecuário com redução de 60% (CST 200), demais CST 000; pendências do motor como na NF-e.
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { languageNfeEmission as PT } from '@/constants/languages/languagePtBr/languageNfeEmission';

import { taxEngineWarningText } from '@/pages/Fiscal/NfeEmitidas/taxEngineWarnings';

import type {
  BudgetClientRef,
  BudgetData,
  BudgetItemData,
  BudgetItemTaxes,
  BudgetOperationRef,
  BudgetPaymentData,
  BudgetStatus,
  PublicBudgetData,
} from '@/@types/v2/Budgets';
import type { OperationOption } from '@/@types/v2/Operations/operation-options';

import { demoOperations, demoOperationTypeByUuid } from './fiscalOperationsDemo';
import { demoProductUuid } from './productCatalogDemoData';
import { demoFiscalProducts } from './productFiscalDemo';

// ---- Operações (lookup) --------------------------------------------------------------------------------------------

/** Número da Operação a partir do uuid de demonstração (`demo-op-017` → 17); criada na sessão = sem número. */
export function demoOperationCode(uuid: string): number | null {
  const match = /^demo-op-(\d+)$/.exec(uuid);
  return match ? Number(match[1]) : null;
}

/** Operações de saída que só existem no lookup (o protótipo de Operações ainda não as tem). */
const EXTRA_OPERATIONS: OperationOption[] = [
  {
    uuid: 'demo-op-901',
    code: 901,
    name: 'Venda de mercadoria para revenda',
    direction: 'saida',
    is_active: true,
    operation_type: { uuid: 'demo-ot-025', name: 'Venda de mercadoria', is_service: false, is_freight: false },
  },
  {
    uuid: 'demo-op-902',
    code: 902,
    name: 'Prestação de serviço de pulverização',
    direction: 'saida',
    is_active: true,
    operation_type: { uuid: 'demo-ot-901', name: 'Prestação de serviço', is_service: true, is_freight: false },
  },
];

const norm = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Todas as Operações do lookup (protótipo + as do orçamento), ativas ou não. */
export function demoOperationOptions(): OperationOption[] {
  const fromPrototype = demoOperations().map((operation): OperationOption => {
    const type = demoOperationTypeByUuid(operation.operation_type_uuid);
    const characteristics = (type?.characteristics ?? {}) as Partial<Record<'is_service' | 'is_freight', boolean>>;
    return {
      uuid: operation.uuid,
      code: demoOperationCode(operation.uuid),
      name: operation.name,
      direction: operation.direction ?? null,
      is_active: operation.is_enabled,
      operation_type: type
        ? {
            uuid: type.uuid,
            name: type.name,
            is_service: !!characteristics.is_service,
            is_freight: !!characteristics.is_freight,
          }
        : null,
    };
  });
  return [...fromPrototype, ...EXTRA_OPERATIONS];
}

/** Filtro do lookup, como a API: direção, ativas, documento (CT-e = Tipo de frete) e busca por número ou nome. */
export function filterOperationOptions(params: Record<string, unknown>): OperationOption[] {
  const search = norm(params.search).trim();
  const isActive = params.is_active === undefined ? undefined : String(params.is_active) === 'true';
  return demoOperationOptions()
    .filter((o) => !params.direction || o.direction === params.direction)
    .filter((o) => isActive === undefined || o.is_active === isActive)
    .filter((o) => {
      if (params.document === 'cte') return !!o.operation_type?.is_freight;
      if (params.document === 'nfse') return !!o.operation_type?.is_service;
      if (params.document === 'nfe_in' || params.document === 'nfe_out')
        return !o.operation_type?.is_service && !o.operation_type?.is_freight;
      return true;
    })
    .filter((o) => !search || norm(`${o.code ?? ''} ${o.name}`).includes(search))
    .sort((a, b) => (a.code ?? 9999) - (b.code ?? 9999) || a.name.localeCompare(b.name, 'pt-BR'));
}

function operationRef(uuid: string | null | undefined): BudgetOperationRef | null {
  if (!uuid) return null;
  const found = demoOperationOptions().find((o) => o.uuid === uuid);
  return found ? { uuid: found.uuid, code: found.code, description: found.name } : null;
}

function operationIsService(uuid: string | null | undefined): boolean | null {
  const found = uuid ? demoOperationOptions().find((o) => o.uuid === uuid) : undefined;
  return found ? !!found.operation_type?.is_service : null;
}

// ---- Cálculo de demonstração ---------------------------------------------------------------------------------------

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Ano-teste de 2026. */
const RATES_2026 = { cbs: 0.9, ibs_state: 0.1, ibs_municipal: 0 };
/** Insumo agropecuário: redução de 60% das alíquotas (demonstração). */
const INPUT_REDUCTION = 60;

/** Clientes sem a classificação do destinatário (geram a pendência do motor). */
const CLIENTS_WITHOUT_CLASSIFICATION = new Set<string>();

function productTypeOf(uuid: string): string | null {
  return demoFiscalProducts().find((p) => p.uuid === uuid)?.product_type ?? null;
}

export interface DemoTaxInput {
  productUuid: string;
  total: number;
  operationUuid: string | null;
  clientUuid: string | null;
}

/** IBS/CBS estimado do item (demonstração do motor; o servidor real recalcula a cada gravação). */
export function demoBudgetItemTaxes(input: DemoTaxInput): BudgetItemTaxes {
  const empty = {
    total: 0,
    cst: null,
    classification: null,
    cbs: null,
    ibs_state: null,
    ibs_municipal: null,
    deferral_percent: null,
    regular: null,
    selective_tax: { status: 'not_calculated', value: null },
  };
  if (!input.operationUuid) {
    return { ...empty, status: 'no_operation', status_label: 'Sem Operação', pendencies: [] };
  }
  const isInput = productTypeOf(input.productUuid) === 'insumo';
  const reduction = isInput ? INPUT_REDUCTION : 0;
  const base = round2(input.total);
  const group = (rate: number) => {
    const effective = round2((rate * (100 - reduction)) / 100);
    return {
      base,
      rate,
      reduction,
      effective_rate: effective,
      value: round2((base * effective) / 100),
      deferred_value: 0,
    };
  };
  const cbs = group(RATES_2026.cbs);
  const ibsState = group(RATES_2026.ibs_state);
  const ibsMunicipal = group(RATES_2026.ibs_municipal);
  const pendencies: { code: string; context: Record<string, unknown> }[] = [];
  if (input.clientUuid && CLIENTS_WITHOUT_CLASSIFICATION.has(input.clientUuid))
    pendencies.push({ code: 'ibs_cbs.recipient_classification_missing', context: {} });
  if (input.productUuid === demoProductUuid(2))
    pendencies.push({ code: 'ibs_cbs.not_calculated', context: { groups: ['presumed_credit'] } });
  return {
    status: 'calculated',
    status_label: 'Calculado',
    total: round2(cbs.value + ibsState.value + ibsMunicipal.value),
    cst: isInput ? '200' : '000',
    classification: isInput ? '200038' : '000001',
    cbs,
    ibs_state: ibsState,
    ibs_municipal: ibsMunicipal,
    deferral_percent: null,
    regular: null,
    selective_tax: { status: 'not_calculated', value: null },
    pendencies: pendencies.map((p) => ({ ...p, field: null, message: taxEngineWarningText(p, PT) ?? p.code })),
  };
}

// ---- Dados ---------------------------------------------------------------------------------------------------------

const CLIENTS = {
  boaEsperanca: { uuid: 'demo-cli-001', name: 'Fazenda Boa Esperança', nif: '41.287.330/0001-62' },
  saoJudas: { uuid: 'demo-cli-002', name: 'Fazenda São Judas Tadeu', nif: '318.442.906-15' },
  coopAraguaia: { uuid: 'demo-cli-003', name: 'Cooperativa Agroindustrial do Araguaia', nif: '07.915.604/0001-38' },
  tresIrmaos: { uuid: 'demo-cli-004', name: 'Fazenda Três Irmãos', nif: '52.160.871/0001-09' },
  cerealistaJavaes: { uuid: 'demo-cli-005', name: 'Cerealista Vale do Javaés Ltda.', nif: '23.604.118/0001-77' },
  rioFormoso: { uuid: 'demo-cli-006', name: 'Fazenda Rio Formoso', nif: '609.271.354-80' },
} satisfies Record<string, BudgetClientRef>;
CLIENTS_WITHOUT_CLASSIFICATION.add(CLIENTS.coopAraguaia.uuid);

/** Produtos do catálogo de demonstração (`productCatalogDemoData.ts`), com a unidade de venda. */
const PRODUCTS = {
  soja: { n: 1, unit: 'KG' },
  milho: { n: 2, unit: 'KG' },
  ureia: { n: 7, unit: 'KG' },
  npk: { n: 8, unit: 'KG' },
  calcario: { n: 14, unit: 'T' },
  sementeSoja: { n: 18, unit: 'KG' },
  plantadeira: { n: 34, unit: 'UN' },
  pulverizacao: { n: 6, unit: 'HA' },
} as const;

const OP = {
  sojaTo: 'demo-op-017',
  sojaGo: 'demo-op-018',
  milho: 'demo-op-015',
  maquina: 'demo-op-020',
  mercadoria: 'demo-op-901',
  servico: 'demo-op-902',
} as const;

const STATUS_LABEL: Record<BudgetStatus, string> = {
  1: 'Aguardando Envio',
  2: 'Enviado',
  3: 'Confirmado',
  9: 'Negado',
};

interface StoredItem {
  uuid: string;
  product: keyof typeof PRODUCTS | string;
  productUuid: string;
  unit: string;
  quantity: number;
  amount: number;
  discount: number;
  /** Operação própria do item (`null` = a do cabeçalho). */
  operation_uuid: string | null;
}

interface StoredBudget {
  uuid: string;
  code: string;
  date: string;
  client: BudgetClientRef | null;
  status: BudgetStatus;
  freight: number;
  note: string | null;
  hash: string;
  operation_uuid: string | null;
  items: StoredItem[];
  payments: BudgetPaymentData[];
  responsavel: string | null;
  taxes_calculated_at: string | null;
}

const budgetUuid = (n: number) => `0b6d0000-0000-4000-8000-${String(n).padStart(12, '0')}`;
let itemCounter = 0;

function item(
  key: keyof typeof PRODUCTS,
  quantity: number,
  amount: number,
  discount = 0,
  operation_uuid: string | null = null
): StoredItem {
  itemCounter += 1;
  const product = PRODUCTS[key];
  return {
    uuid: `0b6e0000-0000-4000-8000-${String(itemCounter).padStart(12, '0')}`,
    product: key,
    productUuid: demoProductUuid(product.n),
    unit: product.unit,
    quantity,
    amount,
    discount,
    operation_uuid,
  };
}

function payment(n: number, method: BudgetPaymentData['payment_method'], installments: number, dueDate: string): BudgetPaymentData {
  return {
    uuid: `0b6f0000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    payment_method: method,
    installments,
    interval: installments > 1 ? 30 : 0,
    due_date: dueDate,
    amount: null,
    total: 0,
    is_selected: false,
    installment_details: null,
  };
}

function seed(): StoredBudget[] {
  itemCounter = 0;
  const base = (n: number, over: Partial<StoredBudget> & Pick<StoredBudget, 'date' | 'client' | 'items'>): StoredBudget => ({
    uuid: budgetUuid(n),
    code: String(n).padStart(6, '0'),
    status: 1,
    freight: 0,
    note: null,
    hash: `demo-orcamento-${String(n).padStart(3, '0')}`,
    operation_uuid: null,
    payments: [payment(n * 10 + 1, '15', 1, over.date)],
    responsavel: 'Helena Prado',
    taxes_calculated_at: `${over.date}T10:00:00.000Z`,
    ...over,
  });
  return [
    base(1, {
      date: '2026-12-02',
      client: CLIENTS.cerealistaJavaes,
      operation_uuid: OP.sojaTo,
      status: 3,
      freight: 1850,
      items: [item('soja', 120000, 2.12, 1200)],
      note: 'Entrega no armazém do comprador em Formoso do Araguaia.',
      payments: [payment(11, '15', 1, '2026-12-20'), payment(12, '15', 3, '2027-01-05')],
    }),
    base(2, {
      date: '2026-12-05',
      client: CLIENTS.coopAraguaia,
      operation_uuid: OP.sojaTo,
      status: 2,
      // Milho com Operação própria; a Cooperativa está sem classificação do destinatário (pendência do motor).
      items: [item('soja', 60000, 2.1), item('milho', 90000, 1.05, 0, OP.milho)],
    }),
    base(3, {
      date: '2026-12-08',
      client: CLIENTS.saoJudas,
      operation_uuid: OP.mercadoria,
      items: [item('ureia', 8000, 3.4, 400), item('npk', 12000, 3.05), item('calcario', 40, 185)],
      note: 'Retirada na fazenda.',
    }),
    base(4, {
      date: '2026-12-10',
      client: CLIENTS.tresIrmaos,
      operation_uuid: OP.mercadoria,
      // Serviço com a Operação de serviço própria (produto de serviço só aceita Operação de serviço).
      items: [item('sementeSoja', 2400, 9.8, 0), item('pulverizacao', 350, 78, 1050, OP.servico)],
      freight: 620,
    }),
    base(5, {
      date: '2026-12-12',
      client: CLIENTS.rioFormoso,
      operation_uuid: OP.maquina,
      status: 9,
      items: [item('plantadeira', 1, 185000, 5000)],
      note: 'Plantadeira 13 linhas, ano 2019, revisada.',
    }),
    base(6, {
      date: '2026-12-15',
      client: CLIENTS.boaEsperanca,
      operation_uuid: OP.sojaGo,
      status: 2,
      freight: 2400,
      items: [item('soja', 150000, 2.08), item('milho', 60000, 1.02, 600, OP.milho)],
    }),
    base(7, {
      date: '2026-12-18',
      client: CLIENTS.boaEsperanca,
      operation_uuid: OP.servico,
      items: [item('pulverizacao', 800, 74)],
      note: 'Pulverização de fungicida na soja, talhões 3 a 7.',
    }),
    // Orçamento ainda sem Operação no cabeçalho (antes do parâmetro da empresa): situação "Sem Operação".
    base(8, {
      date: '2026-12-21',
      client: CLIENTS.tresIrmaos,
      items: [item('milho', 45000, 1.04)],
      taxes_calculated_at: null,
    }),
  ];
}

let budgets: StoredBudget[] = seed();
let nextCode = budgets.length + 1;

/** Volta os dados ao estado inicial (testes). */
export function resetBudgetsDemo(): void {
  budgets = seed();
  nextCode = budgets.length + 1;
}

// ---- Montagem das respostas ----------------------------------------------------------------------------------------

function productDescription(uuid: string): string {
  return demoFiscalProducts().find((p) => p.uuid === uuid)?.name ?? 'Produto';
}

function itemView(budget: StoredBudget, stored: StoredItem): BudgetItemData {
  const gross = round2(stored.quantity * stored.amount);
  const total = round2(gross - stored.discount);
  const effective = stored.operation_uuid ?? budget.operation_uuid;
  return {
    uuid: stored.uuid,
    product: { uuid: stored.productUuid, description: productDescription(stored.productUuid), unit: stored.unit },
    quantity: stored.quantity,
    amount: stored.amount,
    discount: stored.discount,
    total,
    operation: operationRef(effective),
    taxes: demoBudgetItemTaxes({
      productUuid: stored.productUuid,
      total,
      operationUuid: effective,
      clientUuid: budget.client?.uuid ?? null,
    }),
  };
}

export function demoBudgetView(budget: StoredBudget): BudgetData {
  const items = budget.items.map((stored) => itemView(budget, stored));
  const subtotal = round2(items.reduce((sum, i) => sum + i.quantity * i.amount, 0));
  const discount = round2(items.reduce((sum, i) => sum + (i.discount ?? 0), 0));
  const total = round2(subtotal + budget.freight - discount);
  const taxesTotal = round2(items.reduce((sum, i) => sum + (i.taxes?.total ?? 0), 0));
  return {
    uuid: budget.uuid,
    code: budget.code,
    date: budget.date,
    client: budget.client,
    status: budget.status,
    status_label: STATUS_LABEL[budget.status],
    subtotal,
    freight: budget.freight,
    discount,
    total,
    note: budget.note,
    hash: budget.hash,
    operation: operationRef(budget.operation_uuid),
    taxes_total: taxesTotal,
    total_with_taxes: round2(total + taxesTotal),
    taxes_in_total: false,
    taxes_calculated_at: budget.taxes_calculated_at,
    items,
    payments: budget.payments.map((p) => ({ ...p, total })),
    responsavel: budget.responsavel,
  };
}

function publicView(budget: StoredBudget): PublicBudgetData {
  const view = demoBudgetView(budget);
  return {
    ...view,
    // Link do cliente: só o total estimado do item; sem CST, classe nem Operação (decisão "A").
    operation: null,
    items: view.items.map(({ taxes, operation: _operation, ...rest }) => ({ ...rest, taxes_total: taxes?.total ?? 0 })),
    payments: view.payments.map((p) => ({ ...p, schedule: { rows: [], total: view.total } })),
  };
}

const parseBody = (body: unknown): Record<string, any> => {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch {
      return {};
    }
  }
  return body as Record<string, any>;
};

function paginate<T>(rows: T[], params: Record<string, any>) {
  const perPage = Number(params.per_page) || 10;
  const page = Number(params.page) || 1;
  const start = (page - 1) * perPage;
  return {
    body: rows.slice(start, start + perPage),
    meta: { current_page: page, last_page: Math.max(1, Math.ceil(rows.length / perPage)), per_page: perPage, total: rows.length },
  };
}

const find = (uuid: string) => budgets.find((b) => b.uuid === uuid);
const missing = { status: 404, body: null, asError: true, message: 'Orçamento não encontrado.' };

/** Recusa 422 como a API: item de serviço só com Operação de serviço (e vice-versa). */
function incompatibleItems(input: StoredBudget): Record<string, string[]> | null {
  const errors: Record<string, string[]> = {};
  input.items.forEach((stored, index) => {
    const effective = stored.operation_uuid ?? input.operation_uuid;
    const opService = operationIsService(effective);
    if (opService === null) return;
    const productService = productTypeOf(stored.productUuid) === 'servico';
    if (opService !== productService)
      errors[`items.${index}.operation_uuid`] = [
        productService
          ? 'Produto de serviço só aceita Operação de serviço.'
          : 'Operação de serviço só aceita produto de serviço.',
      ];
  });
  return Object.keys(errors).length ? errors : null;
}

function fromPayload(raw: Record<string, any>, current: StoredBudget | undefined): StoredBudget {
  const headerOperation =
    raw.operation_uuid === undefined ? (current?.operation_uuid ?? null) : (raw.operation_uuid ?? null);
  const units = new Map(Object.values(PRODUCTS).map((p) => [demoProductUuid(p.n), p.unit]));
  const items: StoredItem[] = (Array.isArray(raw.items) ? raw.items : []).map((row: Record<string, any>) => {
    itemCounter += 1;
    const productUuid = String(row.product_uuid ?? '');
    return {
      uuid: row.uuid ?? `0b6e0000-0000-4000-8000-${String(itemCounter).padStart(12, '0')}`,
      product: productUuid,
      productUuid,
      unit: units.get(productUuid) ?? 'UN',
      quantity: Number(row.quantity) || 0,
      amount: Number(row.amount) || 0,
      discount: Number(row.discount) || 0,
      operation_uuid: row.operation_uuid && row.operation_uuid !== headerOperation ? String(row.operation_uuid) : null,
    };
  });
  const clientUuid = raw.client_uuid ? String(raw.client_uuid) : (current?.client?.uuid ?? null);
  const knownClient = Object.values(CLIENTS).find((c) => c.uuid === clientUuid);
  return {
    uuid: current?.uuid ?? budgetUuid(nextCode + 100),
    code: current?.code ?? String(nextCode).padStart(6, '0'),
    date: raw.date ?? current?.date ?? '2026-12-22',
    client:
      knownClient ??
      (clientUuid
        ? { uuid: clientUuid, name: current?.client?.name ?? 'Cliente', nif: current?.client?.nif ?? null }
        : null),
    status: current?.status ?? 1,
    freight: Number(raw.freight) || 0,
    note: raw.note ?? null,
    hash: current?.hash ?? `demo-orcamento-${String(nextCode).padStart(3, '0')}`,
    operation_uuid: headerOperation,
    items,
    payments: (Array.isArray(raw.payments) ? raw.payments : current?.payments ?? []).map(
      (p: Record<string, any>, index: number): BudgetPaymentData => ({
        uuid: p.uuid ?? `0b6f0000-0000-4000-8000-${String(nextCode * 10 + index).padStart(12, '0')}`,
        payment_method: p.payment_method,
        installments: Number(p.installments) || 1,
        interval: Number(p.interval) || 0,
        due_date: p.due_date ?? '2026-12-22',
        amount: p.amount ?? null,
        total: Number(p.total) || 0,
        is_selected: false,
        installment_details: p.installment_details ?? null,
      })
    ),
    responsavel: current?.responsavel ?? 'Helena Prado',
    taxes_calculated_at: new Date().toISOString(),
  };
}

function save(raw: unknown, current?: StoredBudget) {
  const next = fromPayload(parseBody(raw), current);
  const errors = incompatibleItems(next);
  if (errors) return { status: 422, body: null, asError: true, message: 'Dados inválidos.', errors };
  if (current) budgets = budgets.map((b) => (b.uuid === current.uuid ? next : b));
  else {
    budgets = [...budgets, next];
    nextCode += 1;
  }
  return { body: demoBudgetView(next) };
}

export const budgetsDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/fiscal-operations\/options$/,
    handler: ({ params }) => ({ body: filterOperationOptions(params) }),
  },
  {
    method: 'get',
    pattern: /^\/budgets\/next-code$/,
    handler: () => ({ body: { code: String(nextCode).padStart(6, '0') } }),
  },
  {
    method: 'get',
    pattern: /^\/budgets\/defaults$/,
    // Decisão de 21/12/2026: a Operação padrão da empresa foi adiada; o orçamento novo abre sem Operação sugerida.
    handler: () => ({ body: { operation: null } }),
  },
  {
    method: 'get',
    pattern: /^\/budgets$/,
    handler: ({ params }) => {
      const search = norm(params.search).trim();
      const rows = budgets
        .map(demoBudgetView)
        .filter((b) => !params.client_uuid || b.client?.uuid === params.client_uuid)
        .filter((b) => !params.product_uuid || b.items.some((i) => i.product.uuid === params.product_uuid))
        .filter(
          (b) =>
            !search ||
            norm(`${b.code} ${b.client?.name ?? ''} ${b.items.map((i) => i.product.description).join(' ')}`).includes(search)
        )
        .sort((a, b) => b.date.localeCompare(a.date) || b.code.localeCompare(a.code))
        .map(({ items: _items, payments: _payments, ...rest }) => rest);
      return paginate(rows, params);
    },
  },
  {
    method: 'post',
    pattern: /^\/budgets$/,
    handler: ({ body }) => save(body),
  },
  {
    method: 'get',
    pattern: /^\/budgets\/(0b6d0000-0000-4000-8000-\d{12})$/,
    handler: ({ match }) => {
      const budget = find(match[1]);
      return budget ? { body: demoBudgetView(budget) } : missing;
    },
  },
  {
    method: 'put',
    pattern: /^\/budgets\/(0b6d0000-0000-4000-8000-\d{12})$/,
    handler: ({ match, body }) => {
      const budget = find(match[1]);
      return budget ? save(body, budget) : missing;
    },
  },
  {
    method: 'delete',
    pattern: /^\/budgets\/(0b6d0000-0000-4000-8000-\d{12})$/,
    handler: ({ match }) => {
      if (!find(match[1])) return missing;
      budgets = budgets.filter((b) => b.uuid !== match[1]);
      return { status: 204 };
    },
  },
  {
    method: 'get',
    pattern: /^\/public\/budgets\/(demo-orcamento-\d{3})$/,
    handler: ({ match }) => {
      const budget = budgets.find((b) => b.hash === match[1]);
      return budget ? { body: publicView(budget) } : missing;
    },
  },
  {
    method: 'put',
    pattern: /^\/public\/budgets\/(demo-orcamento-\d{3})$/,
    handler: ({ match, body }) => {
      const budget = budgets.find((b) => b.hash === match[1]);
      if (!budget) return missing;
      if (budget.status > 2)
        return { status: 422, body: null, asError: true, message: 'Este orçamento já foi respondido.' };
      const raw = parseBody(body);
      budget.status = raw.answer ? 3 : 9;
      budget.payments = budget.payments.map((p) => ({ ...p, is_selected: !!raw.answer && p.uuid === raw.payment_uuid }));
      return { body: null };
    },
  },
];
