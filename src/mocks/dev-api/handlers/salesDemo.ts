// src/mocks/dev-api/handlers/salesDemo.ts
// -----------------------------------------------------------------------------
// DEMONSTRAÇÃO (não portar) — Vendas (29/12/2026), com o contrato e as regras do oficial:
//   GET /sales · GET/PUT/DELETE /sales/{uuid} · POST /sales
//   GET /orders/{uuid}/sale-draft · POST /orders/{uuid}/sales   venda a partir do pedido (saldo por produto)
//   GET/POST /sales/{uuid}/advance-income                       adiantamento da venda
//   - `total` nunca inclui os tributos; `total_payable` soma quando a chave "Soma no total da NF?" do ano da venda é Sim;
//   - a venda do pedido herda a Operação e o cliente dele, e o pedido passa a Em Processamento;
//   - venda com NF-e não muda nem é excluída; com adiantamento, não é excluída.
// A emissão da NF-e (`/sales/{uuid}/nfe-draft`) não é daqui.
// -----------------------------------------------------------------------------

import type { MockResult, MockRoute } from '../index';

import type { BudgetClientRef, BudgetItemTaxes } from '@/@types/v2/Budgets';
import type { SaleDetail, SalePaymentMethod, SaleStatus } from '@/@types/v2/Sales';

import { saleStatusColor } from '@/constants/Sales/sale-status';

import { syntheticHandle } from '../synthetic';
import {
  DEMO_PAYMENT_METHODS,
  DEMO_SELLER,
  demoOrderStatusRef,
  demoPaymentMethod,
  findDemoOrder,
  setDemoOrderStatus,
} from './ordersDemo';
import type { StoredOrder } from './ordersDemo';
import { demoProductUuid } from './productCatalogDemoData';
import {
  DEMO_CLIENTS,
  DEMO_SALE_PRODUCTS,
  demoBudgetItemTaxes,
  demoClient,
  demoClientInfo,
  demoOperationReference,
  demoProductDescription,
  demoProductUnit,
  demoTaxTotals,
  norm,
  paginate,
  parseBody,
  refuseFields,
  refuseRule,
  round2,
} from './salesFiscalDemo';
import type { DemoSaleProduct } from './salesFiscalDemo';

export const SALE_MESSAGES = {
  orderClosed: 'Pedido não está mais elegível para gerar venda.',
  productNotInOrder: 'O produto informado não pertence a este Pedido.',
  overBalance: 'A quantidade informada excede o saldo restante do Pedido para este produto.',
  updateWithNfe: 'Venda com NFe vinculada não pode ser alterada. Cancele a NFe primeiro.',
  orderClient: 'O cliente de uma venda originada de um Pedido não pode ser alterado.',
  deleteWithNfe: 'Venda com NFe vinculada não pode ser excluída. Cancele a NFe primeiro.',
  deleteWithIncome: 'Exclua o adiantamento vinculado antes de excluir a venda.',
  advanceCanceled: 'Venda cancelada não pode receber adiantamento.',
  advanceExists: 'Esta Venda já possui um adiantamento vinculado.',
  // As mesmas frases da tela (`advanceIncome.validation`).
  advanceDeductible: 'Informe se o título é dedutível.',
  advanceSumMismatch: 'A soma do rateio deve ser igual ao valor do título.',
  advanceSumExceeds: 'A soma do rateio ultrapassa o valor do título.',
} as const;

const STATUS: Record<SaleStatus, { label: string; color: string }> = {
  1: { label: 'Aguardando Emissão NFe', color: saleStatusColor[1] },
  2: { label: 'Fechado (Venda Concluída)', color: saleStatusColor[2] },
  9: { label: 'Cancelado', color: saleStatusColor[9] },
};

interface NamedRef {
  uuid: string;
  name: string;
}

interface StoredSaleItem {
  uuid: string;
  productUuid: string;
  warehouse: NamedRef | null;
  quantity: number;
  price: number;
  discount: number;
  note: string | null;
  /** Operação herdada da linha do pedido (`null` = a do cabeçalho). */
  operation_uuid: string | null;
  taxes: BudgetItemTaxes;
}

interface StoredSale {
  uuid: string;
  code: string;
  dt_sale: string;
  dt_shipping: string;
  due_date: string | null;
  status: SaleStatus;
  order_uuid: string | null;
  client: BudgetClientRef | null;
  icms: number;
  freight: number;
  other_values: number;
  payment_method: SalePaymentMethod;
  note: string | null;
  driver: string | null;
  transporter: NamedRef | null;
  proprietary: NamedRef | null;
  nfe: { uuid: string; numero_nfe: string } | null;
  installment_details: Record<string, unknown> | null;
  operation_uuid: string | null;
  income: { uuid: string; code: string; number: string } | null;
  items: StoredSaleItem[];
  created_at: string;
}

const saleUuid = (n: number) => `0b720000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const itemUuid = (n: number) => `0b730000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const round4 = (value: number) => Math.round(value * 10000) / 10000;

let store: StoredSale[] | null = null;
let nextCode = 1;
let itemCounter = 0;
let incomeCounter = 0;

const newItemUuid = () => itemUuid((itemCounter += 1));
const lineTotal = (line: { quantity: number; price: number; discount: number }) =>
  round2(line.quantity * line.price - line.discount);

function seedSale(
  n: number,
  input: Partial<StoredSale> & {
    date: string;
    lines: [DemoSaleProduct, number, number, number?][];
  }
): StoredSale {
  const { date, lines, ...over } = input;
  const operation = over.operation_uuid ?? null;
  return {
    uuid: saleUuid(n),
    code: String(n).padStart(6, '0'),
    dt_sale: date,
    dt_shipping: date,
    due_date: date,
    status: 1,
    order_uuid: null,
    client: null,
    icms: 0,
    freight: 0,
    other_values: 0,
    payment_method: '15',
    note: null,
    driver: null,
    transporter: null,
    proprietary: null,
    nfe: null,
    installment_details: null,
    operation_uuid: null,
    income: null,
    created_at: `${date}T10:00:00.000Z`,
    ...over,
    items: lines.map(([key, quantity, price, discount = 0]) => {
      const productUuid = demoProductUuid(DEMO_SALE_PRODUCTS[key].n);
      return {
        uuid: newItemUuid(),
        productUuid,
        warehouse: { uuid: 'demo-wh-001', name: 'Armazém Sede' },
        quantity,
        price,
        discount,
        note: null,
        operation_uuid: null,
        taxes: demoBudgetItemTaxes({
          productUuid,
          total: lineTotal({ quantity, price, discount }),
          operationUuid: operation,
          clientUuid: over.client?.uuid ?? null,
          date,
        }),
      };
    }),
  };
}

function seed(): StoredSale[] {
  itemCounter = 0;
  incomeCounter = 0;
  const rows = [
    // Venda parcial do pedido 000001 (sobram 70.000 kg para a próxima).
    seedSale(1, {
      date: '2026-12-10',
      client: DEMO_CLIENTS.cerealistaJavaes,
      order_uuid: '0b700000-0000-4000-8000-000000000001',
      operation_uuid: 'demo-op-017',
      lines: [['soja', 50000, 2.12]],
    }),
    seedSale(2, {
      date: '2026-12-18',
      client: DEMO_CLIENTS.saoJudas,
      order_uuid: '0b700000-0000-4000-8000-000000000004',
      operation_uuid: 'demo-op-901',
      status: 2,
      nfe: { uuid: 'demo-venda-nfe-001', numero_nfe: '1842' },
      lines: [['sementeSoja', 1800, 9.9]],
    }),
    seedSale(3, {
      date: '2026-12-19',
      client: DEMO_CLIENTS.boaEsperanca,
      income: { uuid: 'demo-venda-adt-001', code: '000001', number: 'ADT-1' },
      lines: [['milho', 20000, 1.06]],
    }),
    seedSale(4, {
      date: '2026-12-11',
      client: DEMO_CLIENTS.tresIrmaos,
      status: 9,
      lines: [['calcario', 30, 190]],
    }),
  ];
  nextCode = rows.length + 1;
  return rows;
}

function all(): StoredSale[] {
  if (!store) store = seed();
  return store;
}

/** Volta os dados ao estado inicial (testes). */
export function resetSalesDemo(): void {
  store = null;
}

const findSale = (uuid: string) => all().find((s) => s.uuid === uuid);

/** NF-e da venda (`nfeDemo.ts`, 29/12/2026): a venda, se já gerou adiantamento e a Operação de cada item. */
export function demoSaleForNote(uuid: string) {
  const sale = findSale(uuid);
  return sale
    ? {
        view: saleView(sale),
        advanced: !!sale.income,
        // A Operação do item; sem ela, a do cabeçalho.
        operations: sale.items.map((line) => demoOperationReference(line.operation_uuid ?? sale.operation_uuid)),
      }
    : null;
}

/** NF-e da venda (`nfeDemo.ts`, 29/12/2026): a nota autorizada fica na venda. */
export function linkDemoSaleNfe(uuid: string, nfe: { uuid: string; numero_nfe: string }): void {
  const sale = findSale(uuid);
  if (sale && !sale.nfe) Object.assign(sale, { nfe, status: 2 });
}

/** Cadastro escolhido na tela (armazém, transportador, proprietário), com o nome do mock sintético. */
function named(path: string, uuid: unknown, current: NamedRef | null | undefined, fallback: string): NamedRef | null {
  if (!uuid) return null;
  const id = String(uuid);
  if (current?.uuid === id) return current;
  const found = syntheticHandle({ method: 'get', path: `${path}/${id}`, params: {}, body: undefined });
  const data = (found?.data as { data?: { name?: string } } | undefined)?.data;
  return { uuid: id, name: data?.name ?? fallback };
}

function totalsOf(sale: StoredSale) {
  const subtotal = round2(sale.items.reduce((acc, line) => acc + line.quantity * line.price, 0));
  const discount = round2(sale.items.reduce((acc, line) => acc + line.discount, 0));
  const total = round2(subtotal + sale.icms + sale.freight + sale.other_values - discount);
  return { subtotal, discount, total, ...demoTaxTotals(sale.items.map((line) => line.taxes), total, sale.dt_sale) };
}

const statusRef = (status: SaleStatus) => ({ value: status, ...STATUS[status] });
const clientRef = (client: BudgetClientRef | null) => ({
  uuid: client?.uuid ?? '',
  info: client ? demoClientInfo(client) : '',
});

function saleView(sale: StoredSale): SaleDetail {
  const order = sale.order_uuid ? findDemoOrder(sale.order_uuid) : undefined;
  const operation = demoOperationReference(sale.operation_uuid);
  return {
    uuid: sale.uuid,
    code: sale.code,
    dt_sale: sale.dt_sale,
    dt_shipping: sale.dt_shipping,
    due_date: sale.due_date,
    status: statusRef(sale.status),
    order: order ? { uuid: order.uuid, code: order.code } : null,
    client: clientRef(sale.client),
    user: DEMO_SELLER,
    ...totalsOf(sale),
    icms: sale.icms,
    freight: sale.freight,
    other_values: sale.other_values,
    payment_method: demoPaymentMethod(sale.payment_method),
    note: sale.note,
    driver: sale.driver,
    transporter: sale.transporter,
    proprietary: sale.proprietary,
    nfe: sale.nfe,
    installment_details: sale.installment_details,
    operation: operation
      ? { uuid: operation.uuid, code: operation.code ?? '', description: operation.description ?? '' }
      : null,
    items: sale.items.map((line) => ({
      uuid: line.uuid,
      product: {
        uuid: line.productUuid,
        description: demoProductDescription(line.productUuid),
        measurement: demoProductUnit(line.productUuid),
      },
      warehouse: line.warehouse,
      quantity: line.quantity,
      price: line.price,
      discount: line.discount,
      total: lineTotal(line),
      note: line.note,
    })),
    created_at: sale.created_at,
    updated_at: sale.created_at,
  };
}

/** Quantidade já vendida do produto neste pedido (vendas canceladas não contam). */
const soldOf = (orderUuid: string, productUuid: string) =>
  round4(
    all()
      .filter((sale) => sale.order_uuid === orderUuid && sale.status !== 9)
      .flatMap((sale) => sale.items)
      .filter((line) => line.productUuid === productUuid)
      .reduce((acc, line) => acc + line.quantity, 0)
  );

/** Operação da linha da venda: a da linha do pedido em consumo; linhas com Operações diferentes = nenhuma. */
function inheritedOperation(order: StoredOrder, productUuid: string, alreadySold: number): string | null {
  const lines = order.items.filter((line) => line.productUuid === productUuid);
  const effective = new Set(lines.map((line) => line.operation_uuid ?? order.operation_uuid));
  if (effective.size > 1) return null;
  let consumed = alreadySold;
  const chosen =
    lines.find((line) => {
      if (round4(consumed - line.quantity) < 0) return true;
      consumed -= line.quantity;
      return false;
    }) ?? lines[lines.length - 1];
  return chosen?.operation_uuid ?? null;
}

function build(raw: Record<string, any>, base: Partial<StoredSale>, order?: StoredOrder): StoredSale | string {
  const date = String(raw.dt_sale ?? base.dt_sale ?? new Date().toISOString()).slice(0, 10);
  const existing = new Map((base.items ?? []).map((line) => [line.uuid, line]));
  const client = order ? order.client : demoClient(raw.client_uuid ?? base.client?.uuid ?? null, base.client);
  const operation = base.operation_uuid ?? null;
  const items: StoredSaleItem[] = [];
  for (const row of (Array.isArray(raw.items) ? raw.items : []) as Record<string, any>[]) {
    const productUuid = String(row.product_uuid ?? '');
    const old = existing.get(String(row.uuid ?? ''));
    let own = old?.operation_uuid ?? null;
    if (order) {
      const lines = order.items.filter((line) => line.productUuid === productUuid);
      if (!lines.length) return SALE_MESSAGES.productNotInOrder;
      const sold = soldOf(order.uuid, productUuid);
      const remaining = round4(lines.reduce((acc, line) => acc + line.quantity, 0) - sold);
      if (Number(row.quantity) > remaining) return SALE_MESSAGES.overBalance;
      own = inheritedOperation(order, productUuid, sold);
    }
    const line = {
      uuid: old?.uuid ?? newItemUuid(),
      productUuid,
      warehouse: named('/warehouses', row.warehouse_uuid, old?.warehouse, 'Armazém'),
      quantity: Number(row.quantity) || 0,
      price: Number(row.price) || 0,
      discount: Number(row.discount) || 0,
      note: row.note ?? null,
      operation_uuid: own,
    };
    items.push({
      ...line,
      taxes: demoBudgetItemTaxes({
        productUuid,
        total: lineTotal(line),
        operationUuid: own ?? operation,
        clientUuid: client?.uuid ?? null,
        date,
      }),
    });
  }
  return {
    uuid: base.uuid ?? saleUuid(nextCode),
    code: base.code ?? String(nextCode).padStart(6, '0'),
    dt_sale: date,
    dt_shipping: String(raw.dt_shipping ?? date).slice(0, 10),
    due_date: raw.due_date ? String(raw.due_date).slice(0, 10) : null,
    status: base.status ?? 1,
    order_uuid: base.order_uuid ?? null,
    client,
    icms: Number(raw.icms) || 0,
    freight: Number(raw.freight) || 0,
    other_values: Number(raw.other_values) || 0,
    payment_method: (raw.payment_method ?? '15') as SalePaymentMethod,
    note: raw.note ?? null,
    driver: raw.driver ?? null,
    transporter: named('/providers', raw.transporter_uuid, base.transporter, 'Transportador'),
    proprietary: named('/proprietaries', raw.proprietary_uuid, base.proprietary, 'Proprietário'),
    nfe: base.nfe ?? null,
    installment_details: base.installment_details ?? null,
    operation_uuid: operation,
    income: base.income ?? null,
    items,
    created_at: base.created_at ?? new Date().toISOString(),
  };
}

function create(raw: Record<string, any>, base: Partial<StoredSale>, order?: StoredOrder): MockResult {
  const sales = all();
  const sale = build(raw, base, order);
  if (typeof sale === 'string') return refuseRule(sale);
  nextCode += 1;
  sales.push(sale);
  if (order) setDemoOrderStatus(order.uuid, 2);
  return { status: 201, body: saleView(sale) };
}

const missingSale = { status: 404, body: null, asError: true, message: 'Venda não encontrada.' };
const missingOrder = { status: 404, body: null, asError: true, message: 'Pedido não encontrado.' };
const SALE = '(0b720000-0000-4000-8000-\\d{12})';
const ORDER = '(0b700000-0000-4000-8000-\\d{12})';

export const salesDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/sales$/,
    handler: ({ params }) => {
      const search = norm(params.search).trim();
      const rows = all()
        .filter((s) => !params.client_uuid || s.client?.uuid === params.client_uuid)
        .filter((s) => !params.product_uuid || s.items.some((line) => line.productUuid === params.product_uuid))
        .filter((s) => !params.start_date || s.dt_sale >= String(params.start_date).slice(0, 10))
        .filter((s) => !params.end_date || s.dt_sale <= String(params.end_date).slice(0, 10))
        .filter((s) => !search || norm(`${s.code} ${s.client?.name ?? ''}`).includes(search))
        .sort((a, b) => b.code.localeCompare(a.code))
        .map((s) => ({
          uuid: s.uuid,
          code: s.code,
          dt_sale: s.dt_sale,
          dt_shipping: s.dt_shipping,
          client: clientRef(s.client),
          user: DEMO_SELLER,
          total: totalsOf(s).total,
          status: statusRef(s.status),
          nfe: s.nfe,
          has_income: !!s.income,
          can_advance_income: !s.income,
          can_edit: !s.nfe,
          can_delete: !s.nfe && !s.income,
        }));
      return paginate(rows, params);
    },
  },
  {
    method: 'post',
    pattern: /^\/sales$/,
    usesSynthetic: true,
    handler: ({ body }) => create(parseBody(body), {}),
  },
  {
    method: 'get',
    pattern: new RegExp(`^/sales/${SALE}$`),
    handler: ({ match }) => {
      const sale = findSale(match[1]);
      return sale ? { body: saleView(sale) } : missingSale;
    },
  },
  {
    method: 'put',
    pattern: new RegExp(`^/sales/${SALE}$`),
    usesSynthetic: true,
    handler: ({ match, body }) => {
      const sale = findSale(match[1]);
      if (!sale) return missingSale;
      if (sale.nfe) return refuseRule(SALE_MESSAGES.updateWithNfe);
      const raw = parseBody(body);
      if (sale.order_uuid && raw.client_uuid && raw.client_uuid !== sale.client?.uuid)
        return refuseRule(SALE_MESSAGES.orderClient);
      const next = build(raw, sale);
      if (typeof next === 'string') return refuseRule(next);
      Object.assign(sale, next);
      return { body: saleView(sale) };
    },
  },
  {
    method: 'delete',
    pattern: new RegExp(`^/sales/${SALE}$`),
    handler: ({ match }) => {
      const sale = findSale(match[1]);
      if (!sale) return missingSale;
      if (sale.nfe) return refuseRule(SALE_MESSAGES.deleteWithNfe);
      if (sale.income) return refuseRule(SALE_MESSAGES.deleteWithIncome);
      store = all().filter((s) => s !== sale);
      return { status: 204 };
    },
  },
  {
    method: 'get',
    pattern: new RegExp(`^/sales/${SALE}/advance-income$`),
    handler: ({ match }) => {
      const sale = findSale(match[1]);
      if (!sale) return missingSale;
      const { total, total_payable, taxes_total } = totalsOf(sale);
      return {
        body: {
          sale: { uuid: sale.uuid, code: sale.code, total, total_payable, taxes_total, client: clientRef(sale.client) },
        },
      };
    },
  },
  {
    method: 'post',
    pattern: new RegExp(`^/sales/${SALE}/advance-income$`),
    handler: ({ match, body }) => {
      const sale = findSale(match[1]);
      if (!sale) return missingSale;
      if (sale.status === 9) return refuseRule(SALE_MESSAGES.advanceCanceled);
      if (sale.income) return refuseRule(SALE_MESSAGES.advanceExists);
      const raw = parseBody(body);
      if (typeof raw.fiscal_document !== 'boolean')
        return refuseFields({ fiscal_document: [SALE_MESSAGES.advanceDeductible] });
      const lines = Array.isArray(raw.categories) ? (raw.categories as { value?: unknown }[]) : [];
      const difference = lines.reduce((sum, line) => sum + (Number(line.value) || 0), 0) - (Number(raw.amount) || 0);
      if (!lines.length || Math.abs(difference) >= 0.01)
        return refuseFields({
          categories: [difference > 0 ? SALE_MESSAGES.advanceSumExceeds : SALE_MESSAGES.advanceSumMismatch],
        });
      incomeCounter += 1;
      const uuid = `demo-venda-adt-${String(incomeCounter + 1).padStart(3, '0')}`;
      sale.income = {
        uuid,
        code: String(incomeCounter + 1).padStart(6, '0'),
        number: String(raw.number ?? ''),
      };
      return {
        status: 201,
        body: { income: sale.income, sale: { uuid: sale.uuid, code: sale.code }, writeoff_hint: uuid },
      };
    },
  },
  {
    method: 'get',
    pattern: new RegExp(`^/orders/${ORDER}/sale-draft$`),
    handler: ({ match }) => {
      const order = findDemoOrder(match[1]);
      if (!order) return missingOrder;
      if (order.status >= 3) return refuseRule(SALE_MESSAGES.orderClosed);
      return {
        body: {
          order: {
            uuid: order.uuid,
            code: order.code,
            status: demoOrderStatusRef(order.status),
            client: clientRef(order.client),
            installment_details: order.installment_details,
          },
          payment_methods: DEMO_PAYMENT_METHODS.map(demoPaymentMethod),
          items: order.items.map((line) => ({
            product: {
              uuid: line.productUuid,
              description: demoProductDescription(line.productUuid),
              measurement: demoProductUnit(line.productUuid),
            },
            ordered_quantity: line.quantity,
            remaining_quantity: round4(line.quantity - soldOf(order.uuid, line.productUuid)),
          })),
        },
      };
    },
  },
  {
    method: 'post',
    pattern: new RegExp(`^/orders/${ORDER}/sales$`),
    usesSynthetic: true,
    handler: ({ match, body }) => {
      const order = findDemoOrder(match[1]);
      if (!order) return missingOrder;
      if (order.status >= 3) return refuseRule(SALE_MESSAGES.orderClosed);
      return create(
        parseBody(body),
        {
          order_uuid: order.uuid,
          operation_uuid: order.operation_uuid,
          installment_details: order.installment_details as Record<string, unknown> | null,
        },
        order
      );
    },
  },
];
