// src/mocks/dev-api/handlers/ordersDemo.ts
// -----------------------------------------------------------------------------
// DEMONSTRAÇÃO (não portar) — Pedidos (29/12/2026), com o contrato e as regras do oficial:
//   GET /orders · GET /orders/next-code · GET/PUT/DELETE /orders/{uuid} · POST /orders
//   - o pedido é de produtos OU de serviços (misturou = 422 no campo `items`);
//   - Operação no cabeçalho e no item (vazia = a do cabeçalho); pedido novo sem Operação usa a padrão da empresa, se ela
//     servir para o grupo;
//   - os tributos são só informativos (nunca entram no `total`) e guardam a foto fiscal: mudança fiscal sobe a versão;
//   - editar e excluir só com o pedido em aberto.
// Também cria os pedidos da conversão do orçamento (`createDemoOrders`, chamado por `budgetsDemo.ts`). A venda a partir
// do pedido fica em `salesDemo.ts`.
// -----------------------------------------------------------------------------

import type { MockResult, MockRoute } from '../index';

import { languageBudgets } from '@/constants/languages/languagePtBr/languageBudgets';
import { orderStatusColor } from '@/constants/Orders/order-status';

import { calcOrderInstallments, hasEntryRow } from '@/utils/orderInstallments';

import type { BudgetClientRef, BudgetItemTaxes } from '@/@types/v2/Budgets';
import type { OrderDetail, OrderInstallmentDetails, OrderPaymentMethod, OrderStatus } from '@/@types/v2/Orders';

import { demoProductUuid } from './productCatalogDemoData';
import {
  DEMO_CLIENTS,
  DEMO_GROUP_LABEL,
  DEMO_SALE_PRODUCTS,
  decideTaxSheet,
  demoBudgetItemTaxes,
  demoClient,
  demoClientInfo,
  demoItemGroup,
  demoOperationErrors,
  demoOperationMismatch,
  demoOperationReference,
  demoProductDescription,
  demoProductUnit,
  demoTaxSheetView,
  fiscalSignature,
  newTaxSheet,
  norm,
  paginate,
  parseBody,
  refuseFields,
  refuseRule,
  round2,
} from './salesFiscalDemo';
import type { DemoSaleProduct, StoredTaxSheet } from './salesFiscalDemo';
import { demoBudgetDefaultOperation } from './tenantParametersDemo';

export const ORDER_MESSAGES = {
  mixed: 'O pedido não pode misturar produtos e serviços: faça um pedido para cada grupo.',
  editOnlyOpen: 'Só é possível editar pedidos em aberto.',
  deleteOnlyOpen: 'Só é possível excluir pedidos em aberto.',
  entryTooHigh: 'O valor da entrada deve ser menor que o total do pedido.',
  lastInstallment: 'O valor das parcelas resulta em última parcela inválida.',
} as const;

const STATUS: Record<OrderStatus, { label: string; color: string }> = {
  1: { label: 'Em Aberto', color: orderStatusColor[1] },
  2: { label: 'Em Processamento', color: orderStatusColor[2] },
  3: { label: 'Finalizado', color: orderStatusColor[3] },
  9: { label: 'Cancelado', color: orderStatusColor[9] },
};

const METHOD_KEY: Record<OrderPaymentMethod, keyof typeof languageBudgets.budget.paymentMethodOptions> = {
  '01': 'dinheiro',
  '02': 'cheque',
  '03': 'cartaoCredito',
  '04': 'cartaoDebito',
  '05': 'creditoLoja',
  '10': 'valeAlimentacao',
  '11': 'valeRefeicao',
  '12': 'valePresente',
  '13': 'valeCombustivel',
  '14': 'duplicataMercantil',
  '15': 'boletoBancario',
  '16': 'depositoBancario',
  '17': 'pix',
  '90': 'semPagamento',
  '99': 'outros',
};

/** Forma de pagamento com o nome, como a API devolve. */
export const demoPaymentMethod = (value: OrderPaymentMethod) => ({
  value,
  label: languageBudgets.budget.paymentMethodOptions[METHOD_KEY[value] ?? 'outros'],
});

export const DEMO_PAYMENT_METHODS = Object.keys(METHOD_KEY).sort() as OrderPaymentMethod[];

export const DEMO_SELLER = { uuid: 'demo-usr-helena', name: 'Helena Prado' };

export interface StoredOrderItem {
  uuid: string;
  productUuid: string;
  quantity: number;
  price: number;
  discount: number;
  /** Operação própria do item (`null` = a do cabeçalho). */
  operation_uuid: string | null;
  taxes: BudgetItemTaxes;
  /** `null` = o item veio de um orçamento nunca calculado. */
  sheet: StoredTaxSheet | null;
}

export interface StoredOrder {
  uuid: string;
  code: string;
  date: string;
  status: OrderStatus;
  client: BudgetClientRef | null;
  budget_uuid: string | null;
  group: 'produto' | 'servico';
  operation_uuid: string | null;
  freight: number;
  discount: number;
  subtotal: number;
  total: number;
  note: string | null;
  payment_method: OrderPaymentMethod;
  installments: number;
  interval: number;
  due_date: string;
  installment_details: OrderInstallmentDetails | null;
  /** Data usada no cálculo dos tributos (a do orçamento, no pedido vindo da conversão). */
  tax_date: string;
  taxes_calculated_at: string | null;
  items: StoredOrderItem[];
  created_at: string;
}

const orderUuid = (n: number) => `0b700000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const itemUuid = (n: number) => `0b710000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const lineTotal = (line: { quantity: number; price: number; discount: number }) =>
  round2(line.quantity * line.price - line.discount);

let store: StoredOrder[] | null = null;
let nextCode = 1;
let itemCounter = 0;

const newItemUuid = () => itemUuid((itemCounter += 1));

interface InstallmentInput {
  total: number;
  hasInput: boolean;
  inputDate: string | null;
  inputValue: number | null;
  installments: number;
  dueDate: string;
  interval: number;
  fiscalDocument: boolean;
}

/** Cronograma do pedido (`BuildInstallmentDetailsAction`): a mensagem quando não fecha. */
function installmentDetails(input: InstallmentInput): OrderInstallmentDetails | string {
  const entry = hasEntryRow(input);
  if (entry && Number(input.inputValue) >= input.total) return ORDER_MESSAGES.entryTooHigh;
  const rows = calcOrderInstallments({
    total: input.total,
    hasInput: input.hasInput,
    inputDate: input.inputDate,
    inputValue: input.inputValue,
    qtdInstallments: input.installments,
    firstInstallment: input.dueDate,
    intervalDays: input.interval,
  });
  if (!rows.length || rows[rows.length - 1].value <= 0) return ORDER_MESSAGES.lastInstallment;
  return {
    has_input: entry,
    input_date: entry ? input.inputDate : null,
    input_value: entry ? Number(input.inputValue) : null,
    qtt_installments: input.installments,
    first_installment: input.dueDate,
    installment_interval: input.interval,
    fiscal_document: input.fiscalDocument,
    installments: rows.map((row) => ({ date_installment: row.date, value_installment: row.value })),
  };
}

function seedOrder(
  n: number,
  input: {
    date: string;
    client: BudgetClientRef;
    status: OrderStatus;
    operation: string | null;
    lines: [DemoSaleProduct, number, number, number?, (string | null)?][];
    freight?: number;
    installments?: number;
    budget_uuid?: string;
    note?: string;
    method?: OrderPaymentMethod;
  }
): StoredOrder {
  const items = input.lines.map(([key, quantity, price, discount = 0, operation = null]): StoredOrderItem => {
    const productUuid = demoProductUuid(DEMO_SALE_PRODUCTS[key].n);
    return {
      uuid: newItemUuid(),
      productUuid,
      quantity,
      price,
      discount,
      operation_uuid: operation,
      taxes: demoBudgetItemTaxes({
        productUuid,
        total: lineTotal({ quantity, price, discount }),
        operationUuid: operation ?? input.operation,
        clientUuid: input.client.uuid,
        date: input.date,
      }),
      sheet: newTaxSheet(1, null, `${input.date}T10:00:00.000Z`),
    };
  });
  const freight = input.freight ?? 0;
  const subtotal = round2(items.reduce((acc, line) => acc + lineTotal(line), 0));
  const total = round2(subtotal + freight);
  const installments = input.installments ?? 1;
  const interval = installments > 1 ? 30 : 0;
  const details = installmentDetails({
    total,
    hasInput: false,
    inputDate: null,
    inputValue: null,
    installments,
    dueDate: input.date,
    interval,
    fiscalDocument: true,
  });
  return {
    uuid: orderUuid(n),
    code: String(n).padStart(6, '0'),
    date: input.date,
    status: input.status,
    client: input.client,
    budget_uuid: input.budget_uuid ?? null,
    group: demoItemGroup(items[0].productUuid),
    operation_uuid: input.operation,
    freight,
    discount: 0,
    subtotal,
    total,
    note: input.note ?? null,
    payment_method: input.method ?? '15',
    installments,
    interval,
    due_date: input.date,
    installment_details: typeof details === 'string' ? null : details,
    tax_date: input.date,
    taxes_calculated_at: `${input.date}T10:00:00.000Z`,
    items,
    created_at: `${input.date}T10:00:00.000Z`,
  };
}

function seed(): StoredOrder[] {
  itemCounter = 0;
  const rows = [
    // Pedido gerado pelo orçamento 000001 (confirmado pelo sistema).
    seedOrder(1, {
      date: '2026-12-03',
      client: DEMO_CLIENTS.cerealistaJavaes,
      status: 2,
      operation: 'demo-op-017',
      lines: [['soja', 120000, 2.12, 1200]],
      freight: 1850,
      budget_uuid: '0b6d0000-0000-4000-8000-000000000001',
      note: 'Entrega no armazém do comprador em Formoso do Araguaia.',
    }),
    seedOrder(2, {
      date: '2026-12-09',
      client: DEMO_CLIENTS.boaEsperanca,
      status: 1,
      operation: 'demo-op-901',
      lines: [
        ['ureia', 6000, 3.42, 300],
        ['npk', 9000, 3.08],
      ],
      freight: 480,
      installments: 3,
    }),
    seedOrder(3, {
      date: '2026-12-14',
      client: DEMO_CLIENTS.tresIrmaos,
      status: 1,
      operation: 'demo-op-902',
      lines: [['pulverizacao', 420, 76]],
      note: 'Pulverização na soja, talhões 1 e 2.',
      method: '17',
    }),
    seedOrder(4, {
      date: '2026-12-16',
      client: DEMO_CLIENTS.saoJudas,
      status: 3,
      operation: 'demo-op-901',
      lines: [['sementeSoja', 1800, 9.9]],
    }),
    seedOrder(5, {
      date: '2026-12-17',
      client: DEMO_CLIENTS.rioFormoso,
      status: 9,
      operation: 'demo-op-020',
      lines: [['plantadeira', 1, 178000]],
    }),
  ];
  nextCode = rows.length + 1;
  return rows;
}

function all(): StoredOrder[] {
  if (!store) store = seed();
  return store;
}

/** Volta os dados ao estado inicial (testes). */
export function resetOrdersDemo(): void {
  store = null;
}

export const findDemoOrder = (uuid: string): StoredOrder | undefined => all().find((o) => o.uuid === uuid);

export function setDemoOrderStatus(uuid: string, status: OrderStatus): void {
  const order = findDemoOrder(uuid);
  if (order) order.status = status;
}

/** Pedidos gerados pela conversão de um orçamento (um por grupo). */
export const demoOrdersOfBudget = (budgetUuid: string) =>
  all()
    .filter((o) => o.budget_uuid === budgetUuid)
    .map((o) => ({ uuid: o.uuid, code: o.code, items_group: o.group }));

/** Cria um pedido em aberto da conversão do orçamento, com o próximo número. */
export function createDemoOrder(
  input: Omit<StoredOrder, 'uuid' | 'code' | 'status' | 'created_at' | 'items'> & {
    items: Omit<StoredOrderItem, 'uuid'>[];
  }
): StoredOrder {
  const orders = all();
  const order: StoredOrder = {
    ...input,
    uuid: orderUuid(nextCode),
    code: String(nextCode).padStart(6, '0'),
    status: 1,
    created_at: new Date().toISOString(),
    items: input.items.map((line) => ({ ...line, uuid: newItemUuid() })),
  };
  nextCode += 1;
  orders.push(order);
  return order;
}

export const demoOrderStatusRef = (status: OrderStatus) => ({ value: status, ...STATUS[status] });

const clientRef = (client: BudgetClientRef | null) => ({
  uuid: client?.uuid ?? '',
  info: client ? demoClientInfo(client) : '',
});

export function demoOrderView(order: StoredOrder): OrderDetail {
  return {
    uuid: order.uuid,
    code: order.code,
    date: order.date,
    status: demoOrderStatusRef(order.status),
    client: clientRef(order.client),
    user: DEMO_SELLER,
    budget: order.budget_uuid ? { uuid: order.budget_uuid } : null,
    subtotal: order.subtotal,
    freight: order.freight,
    discount: order.discount,
    total: order.total,
    amount: round2(order.total / (order.installments || 1)),
    note: order.note,
    payment_method: demoPaymentMethod(order.payment_method),
    installments: order.installments,
    interval: order.interval,
    due_date: order.due_date,
    installment_details: order.installment_details,
    operation: demoOperationReference(order.operation_uuid),
    taxes_total: round2(order.items.reduce((acc, line) => acc + line.taxes.total, 0)),
    taxes_calculated_at: order.taxes_calculated_at,
    items_group: { value: order.group, label: DEMO_GROUP_LABEL[order.group] },
    items: order.items.map((line) => {
      const effective = line.operation_uuid ?? order.operation_uuid;
      return {
        uuid: line.uuid,
        product: {
          uuid: line.productUuid,
          description: demoProductDescription(line.productUuid),
          measurement: demoProductUnit(line.productUuid),
        },
        quantity: line.quantity,
        price: line.price,
        discount: line.discount,
        total: lineTotal(line),
        operation: demoOperationReference(effective),
        taxes: line.taxes,
        tax_sheet: demoTaxSheetView(line.sheet, {
          productUuid: line.productUuid,
          operationUuid: effective,
          date: order.tax_date,
        }),
      };
    }),
    created_at: order.created_at,
    updated_at: order.created_at,
  };
}

const signatureOf = (order: Omit<StoredOrder, 'uuid' | 'code' | 'status' | 'created_at'>) =>
  fiscalSignature({
    clientUuid: order.client?.uuid ?? null,
    date: order.date,
    freight: order.freight,
    operationUuid: order.operation_uuid,
    lines: order.items.map((line) => ({
      productUuid: line.productUuid,
      quantity: line.quantity,
      price: line.price,
      discount: line.discount,
      operationUuid: line.operation_uuid ?? order.operation_uuid,
    })),
  });

/** Operação do cabeçalho: a informada, a guardada (edição) ou a padrão da empresa, se servir para o grupo. */
function headerOperation(raw: Record<string, any>, current: StoredOrder | undefined, products: string[]): string | null {
  if (raw.operation_uuid !== undefined) return raw.operation_uuid || null;
  if (current) return current.operation_uuid;
  const standard = demoBudgetDefaultOperation();
  return products.some((product) => demoOperationMismatch(product, standard)) ? null : standard;
}

function save(body: unknown, current?: StoredOrder): MockResult {
  if (current && current.status !== 1) return refuseRule(ORDER_MESSAGES.editOnlyOpen);
  const raw = parseBody(body);
  const lines = (Array.isArray(raw.items) ? raw.items : []) as Record<string, any>[];
  const products = lines.map((line) => String(line.product_uuid ?? ''));
  const header = headerOperation(raw, current, products);
  const errors = demoOperationErrors(
    header,
    lines.map((line, index) => ({ productUuid: products[index], operation_uuid: line.operation_uuid || null }))
  );
  if (new Set(products.map(demoItemGroup)).size > 1) errors.items = [ORDER_MESSAGES.mixed];
  if (Object.keys(errors).length) return refuseFields(errors);

  const date = String(raw.date ?? current?.date ?? new Date().toISOString()).slice(0, 10);
  const client = demoClient(raw.client_uuid ?? current?.client?.uuid ?? null, current?.client);
  const existing = new Map((current?.items ?? []).map((line) => [line.uuid, line]));
  let recreated = false;
  const items = lines.map((line, index): StoredOrderItem => {
    const old = existing.get(String(line.uuid ?? line.olds ?? ''));
    recreated = recreated || !old;
    return {
      uuid: old?.uuid ?? newItemUuid(),
      productUuid: products[index],
      quantity: Number(line.quantity) || 0,
      price: Number(line.price) || 0,
      discount: Number(line.discount) || 0,
      operation_uuid: line.operation_uuid && line.operation_uuid !== header ? String(line.operation_uuid) : null,
      taxes: old?.taxes as BudgetItemTaxes,
      sheet: old?.sheet ?? null,
    };
  });
  const freight = Number(raw.freight) || 0;
  const discount = Number(raw.discount) || 0;
  // Os tributos ficam de fora do total do pedido.
  const subtotal = round2(items.reduce((acc, line) => acc + lineTotal(line), 0));
  const total = round2(subtotal + freight - discount);
  const installments = Number(raw.installments) || 1;
  const interval = Number(raw.interval) || 0;
  const dueDate = String(raw.due_date ?? date).slice(0, 10);
  const details = installmentDetails({
    total,
    hasInput: !!raw.has_input,
    inputDate: raw.input_date ?? null,
    inputValue: raw.input_value ?? null,
    installments,
    dueDate,
    interval,
    fiscalDocument: !!raw.fiscal_document,
  });
  if (typeof details === 'string') return refuseRule(details);

  const next = {
    date,
    client,
    budget_uuid: current?.budget_uuid ?? null,
    group: demoItemGroup(products[0] ?? ''),
    operation_uuid: header,
    freight,
    discount,
    subtotal,
    total,
    note: raw.note ?? null,
    payment_method: (raw.payment_method ?? '15') as OrderPaymentMethod,
    installments,
    interval,
    due_date: dueDate,
    installment_details: details,
    tax_date: current?.tax_date ?? date,
    taxes_calculated_at: current?.taxes_calculated_at ?? null,
    items,
  };
  // O marco do pedido é a criação: a primeira foto (também a do pedido nunca calculado) já é a versão 1.
  const decision = current?.taxes_calculated_at
    ? decideTaxSheet({
        milestone: true,
        storedVersion: Math.max(...current.items.map((line) => line.sheet?.version ?? 1), 1),
        changed: signatureOf(current) !== signatureOf(next),
        recreated,
        reason: raw.tax_reason,
      })
    : { recalculate: true, version: 1, reason: null };
  if (decision.recalculate) {
    next.tax_date = date;
    next.taxes_calculated_at = new Date().toISOString();
    next.items = items.map((line) => ({
      ...line,
      taxes: demoBudgetItemTaxes({
        productUuid: line.productUuid,
        total: lineTotal(line),
        operationUuid: line.operation_uuid ?? header,
        clientUuid: client?.uuid ?? null,
        date,
      }),
      sheet: newTaxSheet(decision.version, decision.reason),
    }));
  }
  if (!current) return { status: 201, body: demoOrderView(createDemoOrder(next)) };
  Object.assign(current, next);
  return { body: demoOrderView(current) };
}

const missing = { status: 404, body: null, asError: true, message: 'Pedido não encontrado.' };
const DETAIL = /^\/orders\/(0b700000-0000-4000-8000-\d{12})$/;

export const ordersDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/orders\/next-code$/,
    handler: () => {
      all();
      return { body: { code: String(nextCode).padStart(6, '0') } };
    },
  },
  {
    method: 'get',
    pattern: /^\/orders$/,
    handler: ({ params }) => {
      const search = norm(params.search).trim();
      const rows = all()
        .filter((o) => !params.client_id || o.client?.uuid === params.client_id)
        .filter((o) => !params.product || o.items.some((line) => line.productUuid === params.product))
        .filter((o) => !params.start_date || o.date >= String(params.start_date).slice(0, 10))
        .filter((o) => !params.end_date || o.date <= String(params.end_date).slice(0, 10))
        .filter((o) => !search || norm(`${o.code} ${o.client?.name ?? ''}`).includes(search))
        .sort((a, b) => b.code.localeCompare(a.code))
        .map((o) => ({
          uuid: o.uuid,
          code: o.code,
          date: o.date,
          status: demoOrderStatusRef(o.status),
          client: clientRef(o.client),
          user: DEMO_SELLER,
          total: o.total,
          items_group: o.group,
          created_at: o.created_at,
        }));
      return paginate(rows, params);
    },
  },
  { method: 'post', pattern: /^\/orders$/, usesSynthetic: true, handler: ({ body }) => save(body) },
  {
    method: 'get',
    pattern: DETAIL,
    handler: ({ match }) => {
      const order = findDemoOrder(match[1]);
      return order ? { body: demoOrderView(order) } : missing;
    },
  },
  {
    method: 'put',
    pattern: DETAIL,
    usesSynthetic: true,
    handler: ({ match, body }) => {
      const order = findDemoOrder(match[1]);
      return order ? save(body, order) : missing;
    },
  },
  {
    method: 'delete',
    pattern: DETAIL,
    handler: ({ match }) => {
      const order = findDemoOrder(match[1]);
      if (!order) return missing;
      if (order.status !== 1) return refuseRule(ORDER_MESSAGES.deleteOnlyOpen);
      store = all().filter((o) => o !== order);
      return { status: 204 };
    },
  },
];
