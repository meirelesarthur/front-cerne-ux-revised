// src/mocks/dev-api/handlers/budgetsDemo.ts
// -----------------------------------------------------------------------------
// DEMONSTRAÇÃO (não portar; só `yarn dev` com os dados fictícios e o deploy de revisão) — Orçamentos de venda com a
// Operação e o IBS/CBS estimado, no contrato do front oficial (regras de 29/12/2026):
//   GET    /budgets                    lista (busca por código, cliente ou produto)
//   GET    /budgets/next-code          próximo código
//   GET    /budgets/defaults           Operação padrão da empresa (tela "Parâmetros comerciais"); a decisão de
//                                      21/12/2026 (sempre sem Operação) foi substituída em 29/12/2026
//   GET    /budgets/{uuid}             detalhe com itens, tributos, foto fiscal, pedidos gerados e conversão
//   POST   /budgets  · PUT /budgets/{uuid}   grava, calcula os tributos e confere cada forma de pagamento com o total
//   DELETE /budgets/{uuid}
//   POST   /budgets/{uuid}/convert     converte em pedidos (um de produtos, outro de serviços)
//   GET    /budgets/{uuid}/whatsapp · POST /budgets/{uuid}/email   passam a Enviado (a foto fiscal vira a versão 1)
//   GET    /public/budgets/{hash} · PUT /public/budgets/{hash}   link do cliente (só `taxes_total` por item)
//   GET    /fiscal-operations/options  lookup das Operações (`direction`, `is_active`, `document`, `search`)
// O lookup, o cálculo de demonstração e a foto fiscal ficam em `salesFiscalDemo.ts` (comuns com Pedido e venda); aqui
// seguem reexportados para quem já os usava.
// -----------------------------------------------------------------------------

import type { MockResult, MockRoute } from '../index';

import { calcInstallments } from '@/utils/budgetInstallments';

import type {
  BudgetClientRef,
  BudgetConversion,
  BudgetData,
  BudgetItemData,
  BudgetItemTaxes,
  BudgetPaymentData,
  BudgetStatus,
  PublicBudgetData,
} from '@/@types/v2/Budgets';
import type { OrderInstallmentDetails } from '@/@types/v2/Orders';

import { createDemoOrder, DEMO_SELLER, demoOrdersOfBudget } from './ordersDemo';
import { demoProductUuid } from './productCatalogDemoData';
import {
  DEMO_CLIENTS as CLIENTS,
  DEMO_SALE_PRODUCTS as PRODUCTS,
  decideTaxSheet,
  demoBudgetItemTaxes,
  demoClient,
  demoItemGroup,
  demoOperationErrors,
  demoOperationReference,
  demoPaymentSchedule,
  demoProductDescription,
  demoProductUnit,
  demoTaxSheetView,
  demoTaxTotals,
  filterOperationOptions,
  fiscalSignature,
  INVALID_DATA,
  newTaxSheet,
  norm,
  paginate,
  parseBody,
  refuseFields,
  refuseRule,
  round2,
  splitDemoSchedule,
} from './salesFiscalDemo';
import type { DemoSaleProduct, StoredTaxSheet } from './salesFiscalDemo';
import { demoBudgetDefaultOperation } from './tenantParametersDemo';

export { demoBudgetItemTaxes, demoOperationCode, demoOperationOptions, filterOperationOptions } from './salesFiscalDemo';
export type { DemoTaxInput } from './salesFiscalDemo';

export const BUDGET_MESSAGES = {
  finished: 'Orçamento já finalizado.',
  editClosed: 'Orçamento confirmado ou negado não pode ser editado.',
  deleteClosed: 'Orçamento confirmado ou negado não pode ser excluído.',
  payments: 'O total da forma de pagamento deve ser igual ao total do orçamento.',
  paymentsWithTaxes: 'O total da forma de pagamento deve ser igual ao total do orçamento com IBS/CBS.',
  taxNotice: 'Os valores de tributos são estimados e podem sofrer alterações até o fechamento do pedido.',
} as const;

// ---- Dados ---------------------------------------------------------------------------------------------------------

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
  productUuid: string;
  unit: string;
  quantity: number;
  amount: number;
  discount: number;
  /** Operação própria do item (`null` = a do cabeçalho). */
  operation_uuid: string | null;
  /** Tributos da última gravação (a foto fiscal não muda sozinha). */
  taxes: BudgetItemTaxes;
  sheet: StoredTaxSheet | null;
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
  conversion: BudgetConversion | null;
}

type SeedItem = Omit<StoredItem, 'taxes' | 'sheet'>;

const budgetUuid = (n: number) => `0b6d0000-0000-4000-8000-${String(n).padStart(12, '0')}`;
let itemCounter = 0;
let paymentCounter = 0;
const newItemUuid = () => `0b6e0000-0000-4000-8000-${String((itemCounter += 1)).padStart(12, '0')}`;
const paymentUuid = (n: number) => `0b6f0000-0000-4000-8000-${String(n).padStart(12, '0')}`;

function item(
  key: DemoSaleProduct,
  quantity: number,
  amount: number,
  discount = 0,
  operation_uuid: string | null = null
): SeedItem {
  return {
    uuid: newItemUuid(),
    productUuid: demoProductUuid(PRODUCTS[key].n),
    unit: PRODUCTS[key].unit,
    quantity,
    amount,
    discount,
    operation_uuid,
  };
}

function payment(
  n: number,
  method: BudgetPaymentData['payment_method'],
  installments: number,
  dueDate: string
): BudgetPaymentData {
  return {
    uuid: paymentUuid(n),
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

const itemTotal = (line: { quantity: number; amount: number; discount: number }) =>
  round2(round2(line.quantity * line.amount) - line.discount);

function totalsOf(budget: Pick<StoredBudget, 'items' | 'freight' | 'date'>) {
  const subtotal = round2(budget.items.reduce((sum, i) => sum + i.quantity * i.amount, 0));
  const discount = round2(budget.items.reduce((sum, i) => sum + i.discount, 0));
  const total = round2(subtotal + budget.freight - discount);
  return { subtotal, discount, total, ...demoTaxTotals(budget.items.map((i) => i.taxes), total, budget.date) };
}

const itemTaxes = (
  line: SeedItem,
  header: { operation_uuid: string | null; client: BudgetClientRef | null; date: string }
) =>
  demoBudgetItemTaxes({
    productUuid: line.productUuid,
    total: itemTotal(line),
    operationUuid: line.operation_uuid ?? header.operation_uuid,
    clientUuid: header.client?.uuid ?? null,
    date: header.date,
  });

/** Parcelas da forma de pagamento parcelada, sobre o total a pagar. */
function withInstallments(row: BudgetPaymentData, total: number): BudgetPaymentData {
  if (row.installments <= 1) return { ...row, total };
  return {
    ...row,
    total,
    installment_details: {
      has_input: false,
      input_date: null,
      input_value: null,
      qtd_installments: row.installments,
      first_installment: row.due_date,
      int_installments: row.interval,
      fiscal_document: true,
      installments: calcInstallments({
        total,
        inputValue: null,
        qtdInstallments: row.installments,
        firstInstallment: row.due_date,
        intervalDays: row.interval,
      }),
    },
  };
}

function seed(): StoredBudget[] {
  itemCounter = 0;
  paymentCounter = 1000;
  const base = (
    n: number,
    over: Partial<Omit<StoredBudget, 'items'>> & Pick<StoredBudget, 'date' | 'client'> & { items: SeedItem[] }
  ): StoredBudget => {
    const header = { operation_uuid: over.operation_uuid ?? null, client: over.client, date: over.date };
    const calculatedAt =
      over.taxes_calculated_at === undefined ? `${over.date}T10:00:00.000Z` : over.taxes_calculated_at;
    const budget: StoredBudget = {
      uuid: budgetUuid(n),
      code: String(n).padStart(6, '0'),
      status: 1,
      freight: 0,
      note: null,
      hash: `demo-orcamento-${String(n).padStart(3, '0')}`,
      operation_uuid: null,
      payments: [payment(n * 10 + 1, '15', 1, over.date)],
      responsavel: DEMO_SELLER.name,
      conversion: null,
      ...over,
      taxes_calculated_at: calculatedAt,
      items: over.items.map((line) => ({
        ...line,
        taxes: itemTaxes(line, header),
        // A foto só passa a ter versão depois do envio.
        sheet: calculatedAt ? newTaxSheet((over.status ?? 1) >= 2 ? 1 : 0, null, calculatedAt) : null,
      })),
    };
    const { total_payable } = totalsOf(budget);
    budget.payments = budget.payments.map((row) => withInstallments(row, total_payable));
    return budget;
  };
  return [
    base(1, {
      date: '2026-12-02',
      client: CLIENTS.cerealistaJavaes,
      operation_uuid: OP.sojaTo,
      status: 3,
      freight: 1850,
      items: [item('soja', 120000, 2.12, 1200)],
      note: 'Entrega no armazém do comprador em Formoso do Araguaia.',
      payments: [
        { ...payment(11, '15', 1, '2026-12-20'), is_selected: true },
        payment(12, '15', 3, '2027-01-05'),
      ],
      // Convertido pelo sistema no pedido 000001 (`ordersDemo.ts`).
      conversion: { by: DEMO_SELLER, at: '2026-12-03T14:20:00.000Z', source: 'internal' },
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
      // Serviço com a Operação de serviço própria (produto de serviço só aceita Operação de serviço): a conversão gera
      // dois pedidos.
      items: [item('sementeSoja', 2400, 9.8, 0), item('pulverizacao', 350, 78, 1050, OP.servico)],
      freight: 620,
      payments: [payment(41, '17', 1, '2026-12-10'), payment(42, '15', 3, '2027-01-10')],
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
    // Data já na linha de 2027 (vale desde 01/03/2027): o total a pagar segue a chave "Soma no total da NF?".
    base(9, {
      date: '2027-03-08',
      client: CLIENTS.boaEsperanca,
      operation_uuid: OP.mercadoria,
      items: [item('ureia', 5000, 3.5), item('calcario', 60, 188)],
      note: 'Entrega em março.',
      payments: [payment(91, '15', 1, '2027-03-20'), payment(92, '15', 3, '2027-04-08')],
    }),
  ];
}

let store: StoredBudget[] | null = null;
let nextCode = 1;

function all(): StoredBudget[] {
  if (!store) {
    store = seed();
    nextCode = store.length + 1;
  }
  return store;
}

/** Volta os dados ao estado inicial (testes). */
export function resetBudgetsDemo(): void {
  store = null;
}

// ---- Montagem das respostas ----------------------------------------------------------------------------------------

function itemView(budget: StoredBudget, stored: StoredItem): BudgetItemData {
  const effective = stored.operation_uuid ?? budget.operation_uuid;
  return {
    uuid: stored.uuid,
    product: {
      uuid: stored.productUuid,
      description: demoProductDescription(stored.productUuid),
      unit: stored.unit,
    },
    quantity: stored.quantity,
    amount: stored.amount,
    discount: stored.discount,
    total: itemTotal(stored),
    operation: demoOperationReference(effective),
    taxes: stored.taxes,
    tax_sheet: demoTaxSheetView(stored.sheet, {
      productUuid: stored.productUuid,
      operationUuid: effective,
      date: budget.date,
    }),
  };
}

export function demoBudgetView(budget: StoredBudget): BudgetData {
  const totals = totalsOf(budget);
  return {
    uuid: budget.uuid,
    code: budget.code,
    date: budget.date,
    client: budget.client,
    status: budget.status,
    status_label: STATUS_LABEL[budget.status],
    freight: budget.freight,
    note: budget.note,
    hash: budget.hash,
    operation: demoOperationReference(budget.operation_uuid),
    ...totals,
    total_with_taxes: round2(totals.total + totals.taxes_total),
    tax_notice: BUDGET_MESSAGES.taxNotice,
    taxes_calculated_at: budget.taxes_calculated_at,
    orders: demoOrdersOfBudget(budget.uuid),
    conversion: budget.conversion,
    items: budget.items.map((stored) => itemView(budget, stored)),
    payments: budget.payments,
    responsavel: budget.responsavel,
  };
}

function publicView(budget: StoredBudget): PublicBudgetData {
  // Link do cliente: só o total estimado do item; sem CST, classe, Operação, foto fiscal nem dados internos.
  const { orders: _orders, conversion: _conversion, ...view } = demoBudgetView(budget);
  return {
    ...view,
    operation: null,
    items: view.items.map(({ taxes, operation: _operation, tax_sheet: _sheet, ...rest }) => ({
      ...rest,
      taxes_total: taxes?.total ?? 0,
    })),
    payments: view.payments.map((p) => ({
      ...p,
      schedule: demoPaymentSchedule(p.installment_details, p.total, view.total_payable ?? view.total),
    })),
  };
}

const find = (uuid: string) => all().find((b) => b.uuid === uuid);
const missing = { status: 404, body: null, asError: true, message: 'Orçamento não encontrado.' };

// ---- Gravação ------------------------------------------------------------------------------------------------------

const signatureOf = (budget: Pick<StoredBudget, 'client' | 'date' | 'freight' | 'operation_uuid'> & { items: SeedItem[] }) =>
  fiscalSignature({
    clientUuid: budget.client?.uuid ?? null,
    date: budget.date,
    freight: budget.freight,
    operationUuid: budget.operation_uuid,
    lines: budget.items.map((line) => ({
      productUuid: line.productUuid,
      quantity: line.quantity,
      price: line.amount,
      discount: line.discount,
      operationUuid: line.operation_uuid ?? budget.operation_uuid,
    })),
  });

/** Cada forma de pagamento é uma alternativa e fecha com o total a pagar. */
function paymentsRefusal(budget: StoredBudget): MockResult | null {
  const { total, taxes_total, taxes_in_total, total_payable } = totalsOf(budget);
  const errors: Record<string, string[]> = {};
  budget.payments.forEach((row, index) => {
    if (Math.abs(row.total - total_payable) > 0.0101)
      errors[`payments.${index}.total`] = [
        taxes_in_total ? BUDGET_MESSAGES.paymentsWithTaxes : BUDGET_MESSAGES.payments,
      ];
  });
  if (!Object.keys(errors).length) return null;
  return {
    status: 422,
    body: null,
    asError: true,
    message: INVALID_DATA,
    code: 'budget.payments_total',
    errors,
    errorData: { expected_total: total_payable, total, taxes_total, taxes_in_total },
  };
}

function save(body: unknown, current?: StoredBudget): MockResult {
  const budgets = all();
  if (current && current.status >= 3) return refuseRule(BUDGET_MESSAGES.editClosed);
  const raw = parseBody(body);
  // Ausente no novo = a padrão da empresa; ausente na edição = a que está gravada; `null` tira.
  const operation_uuid: string | null =
    raw.operation_uuid === undefined
      ? current
        ? current.operation_uuid
        : demoBudgetDefaultOperation()
      : raw.operation_uuid || null;
  const rows = (Array.isArray(raw.items) ? raw.items : []) as Record<string, any>[];
  const errors = demoOperationErrors(
    operation_uuid,
    rows.map((row) => ({ productUuid: String(row.product_uuid ?? ''), operation_uuid: row.operation_uuid || null }))
  );
  if (Object.keys(errors).length) return refuseFields(errors);

  const header = {
    date: String(raw.date ?? current?.date ?? new Date().toISOString()).slice(0, 10),
    client: demoClient(raw.client_uuid ?? current?.client?.uuid ?? null, current?.client),
    freight: Number(raw.freight) || 0,
    operation_uuid,
  };
  const existing = new Map((current?.items ?? []).map((line) => [line.uuid, line]));
  let recreated = false;
  const lines = rows.map((row): SeedItem => {
    const old = existing.get(String(row.uuid ?? ''));
    recreated = recreated || !old;
    const productUuid = String(row.product_uuid ?? '');
    return {
      uuid: old?.uuid ?? newItemUuid(),
      productUuid,
      unit: demoProductUnit(productUuid),
      quantity: Number(row.quantity) || 0,
      amount: Number(row.amount) || 0,
      discount: Number(row.discount) || 0,
      operation_uuid: row.operation_uuid && row.operation_uuid !== operation_uuid ? String(row.operation_uuid) : null,
    };
  });
  const decision = decideTaxSheet({
    milestone: (current?.status ?? 1) >= 2,
    storedVersion: Math.max(0, ...(current?.items ?? []).map((line) => line.sheet?.version ?? 0)),
    changed: !current || signatureOf(current) !== signatureOf({ ...header, items: lines }),
    recreated,
    reason: raw.tax_reason,
  });
  const now = new Date().toISOString();
  const next: StoredBudget = {
    ...header,
    uuid: current?.uuid ?? budgetUuid(nextCode + 100),
    code: current?.code ?? String(nextCode).padStart(6, '0'),
    status: current?.status ?? 1,
    note: raw.note ?? null,
    hash: current?.hash ?? `demo-orcamento-${String(nextCode).padStart(3, '0')}`,
    items: lines.map((line) => {
      const old = existing.get(line.uuid);
      if (!decision.recalculate && old) return { ...line, taxes: old.taxes, sheet: old.sheet };
      return { ...line, taxes: itemTaxes(line, header), sheet: newTaxSheet(decision.version, decision.reason, now) };
    }),
    payments: (Array.isArray(raw.payments) ? raw.payments : (current?.payments ?? [])).map(
      (p: Record<string, any>): BudgetPaymentData => ({
        uuid: p.uuid ?? paymentUuid((paymentCounter += 1)),
        payment_method: p.payment_method,
        installments: Number(p.installments) || 1,
        interval: Number(p.interval) || 0,
        due_date: p.due_date ?? header.date,
        amount: p.amount ?? null,
        total: Number(p.total) || 0,
        is_selected: false,
        installment_details: p.installment_details ?? null,
      })
    ),
    responsavel: current?.responsavel ?? DEMO_SELLER.name,
    taxes_calculated_at: decision.recalculate ? now : (current?.taxes_calculated_at ?? now),
    conversion: null,
  };
  const refusal = paymentsRefusal(next);
  if (refusal) return refusal;
  if (current) store = budgets.map((b) => (b.uuid === current.uuid ? next : b));
  else {
    budgets.push(next);
    nextCode += 1;
  }
  return { status: current ? 200 : 201, body: demoBudgetView(next) };
}

/** Passa a Enviado e carimba a foto fiscal com a versão 1 (WhatsApp e e-mail). */
function markSent(budget: StoredBudget): void {
  if (budget.status >= 2) return;
  budget.status = 2;
  budget.items = budget.items.map((line) => ({
    ...line,
    sheet: line.sheet ? { ...line.sheet, version: Math.max(1, line.sheet.version) } : null,
  }));
}

// ---- Conversão em pedidos ------------------------------------------------------------------------------------------

function convert(budget: StoredBudget, chosenUuid: string, source: 'internal' | 'link'): MockResult | null {
  if (budget.status > 2) return refuseRule(BUDGET_MESSAGES.finished);
  const chosen = budget.payments.find((p) => p.uuid === chosenUuid);
  if (!chosen) return { status: 404, body: null, asError: true, message: 'Pagamento não encontrado.' };

  const totals = totalsOf(budget);
  const groups = (['produto', 'servico'] as const)
    .map((group) => ({ group, items: budget.items.filter((line) => demoItemGroup(line.productUuid) === group) }))
    .filter(({ items }) => items.length > 0);
  const single = groups.length === 1;
  const headers = groups.map(({ group, items }) => {
    if (single) return { subtotal: totals.subtotal, freight: budget.freight, discount: totals.discount, total: totals.total, taxes: totals.taxes_total };
    // O frete vai inteiro para os produtos.
    const freight = group === 'produto' ? budget.freight : 0;
    const itemsTotal = items.reduce((acc, line) => acc + itemTotal(line), 0);
    const discount = items.reduce((acc, line) => acc + line.discount, 0);
    return {
      subtotal: round2(itemsTotal + discount),
      freight,
      discount: round2(discount),
      total: round2(itemsTotal + freight),
      taxes: round2(items.reduce((acc, line) => acc + line.taxes.total, 0)),
    };
  });
  const { rows } = demoPaymentSchedule(chosen.installment_details, chosen.total, totals.total_payable);
  const schedules = single
    ? [rows]
    : splitDemoSchedule(
        rows,
        headers.map((h) => round2(h.total + (totals.taxes_in_total ? h.taxes : 0)))
      );

  budget.status = 3;
  budget.payments = budget.payments.map((p) => ({ ...p, is_selected: p.uuid === chosen.uuid }));
  budget.conversion = {
    by: source === 'internal' ? DEMO_SELLER : null,
    at: new Date().toISOString(),
    source,
  };
  groups.forEach(({ group, items }, index) => {
    const effective = items.map((line) => line.operation_uuid ?? budget.operation_uuid);
    const operation_uuid = new Set(effective).size === 1 ? effective[0] : null;
    const { taxes: _taxes, ...header } = headers[index];
    const details = chosen.installment_details;
    const schedule = schedules[index];
    const entry = schedule.find((row) => row.kind === 'entry');
    const installment_details: OrderInstallmentDetails | null = details
      ? {
          has_input: details.has_input,
          input_date: details.input_date,
          input_value: !single && entry ? entry.value : details.input_value,
          qtt_installments: details.qtd_installments,
          first_installment: details.first_installment,
          installment_interval: details.int_installments,
          fiscal_document: details.fiscal_document,
          installments: schedule.map((row) => ({ date_installment: row.date ?? '', value_installment: row.value })),
        }
      : null;
    createDemoOrder({
      ...header,
      date: new Date().toISOString().slice(0, 10),
      client: budget.client,
      budget_uuid: budget.uuid,
      group,
      operation_uuid,
      note: budget.note,
      payment_method: chosen.payment_method,
      installments: chosen.installments,
      interval: chosen.interval,
      due_date: chosen.due_date,
      installment_details,
      // Os tributos vêm copiados do orçamento, sem novo cálculo.
      tax_date: budget.date,
      taxes_calculated_at: budget.taxes_calculated_at,
      items: items.map((line, position) => ({
        productUuid: line.productUuid,
        quantity: line.quantity,
        price: line.amount,
        discount: line.discount,
        operation_uuid: effective[position] !== operation_uuid ? effective[position] : null,
        taxes: line.taxes,
        sheet: line.sheet
          ? { ...line.sheet, version: 1, reason: null, origin: { type: 'budget', item_uuid: line.uuid } }
          : null,
      })),
    });
  });
  return null;
}

const DETAIL = '(0b6d0000-0000-4000-8000-\\d{12})';
const route = (suffix = '') => new RegExp(`^/budgets/${DETAIL}${suffix}$`);

export const budgetsDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/fiscal-operations\/options$/,
    handler: ({ params }) => ({ body: filterOperationOptions(params) }),
  },
  {
    method: 'get',
    pattern: /^\/budgets\/next-code$/,
    handler: () => {
      all();
      return { body: { code: String(nextCode).padStart(6, '0') } };
    },
  },
  {
    method: 'get',
    pattern: /^\/budgets\/defaults$/,
    handler: () => ({ body: { operation: demoOperationReference(demoBudgetDefaultOperation()) } }),
  },
  {
    method: 'get',
    pattern: /^\/budgets$/,
    handler: ({ params }) => {
      const search = norm(params.search).trim();
      const rows = all()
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
    usesSynthetic: true,
    handler: ({ body }) => save(body),
  },
  {
    method: 'get',
    pattern: route(),
    handler: ({ match }) => {
      const budget = find(match[1]);
      return budget ? { body: demoBudgetView(budget) } : missing;
    },
  },
  {
    method: 'put',
    pattern: route(),
    usesSynthetic: true,
    handler: ({ match, body }) => {
      const budget = find(match[1]);
      return budget ? save(body, budget) : missing;
    },
  },
  {
    method: 'delete',
    pattern: route(),
    handler: ({ match }) => {
      const budget = find(match[1]);
      if (!budget) return missing;
      if (budget.status >= 3) return refuseRule(BUDGET_MESSAGES.deleteClosed);
      store = all().filter((b) => b.uuid !== match[1]);
      return { status: 204 };
    },
  },
  {
    method: 'post',
    pattern: route('/convert'),
    handler: ({ match, body }) => {
      const budget = find(match[1]);
      if (!budget) return missing;
      return convert(budget, String(parseBody(body).payment_uuid ?? ''), 'internal') ?? { body: demoBudgetView(budget) };
    },
  },
  {
    method: 'get',
    pattern: route('/whatsapp'),
    handler: ({ match }) => {
      const budget = find(match[1]);
      if (!budget) return missing;
      markSent(budget);
      const text = [
        '*Orçamento*',
        '',
        `Código: ${budget.code}`,
        '',
        'Cliente:',
        budget.client?.name ?? '',
        '',
        'Atenciosamente:',
        budget.responsavel ?? '',
        '',
        'Link do formulário:',
        `/orcamento-aprovacao/${budget.hash}`,
      ].join('\n');
      return { body: { url: `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}` } };
    },
  },
  {
    method: 'post',
    pattern: route('/email'),
    handler: ({ match }) => {
      const budget = find(match[1]);
      if (!budget) return missing;
      markSent(budget);
      return { body: null };
    },
  },
  {
    method: 'get',
    pattern: /^\/public\/budgets\/(demo-orcamento-\d{3})$/,
    handler: ({ match }) => {
      const budget = all().find((b) => b.hash === match[1]);
      return budget ? { body: publicView(budget) } : missing;
    },
  },
  {
    method: 'put',
    pattern: /^\/public\/budgets\/(demo-orcamento-\d{3})$/,
    handler: ({ match, body }) => {
      const budget = all().find((b) => b.hash === match[1]);
      if (!budget) return missing;
      if (budget.status > 2) return refuseRule(BUDGET_MESSAGES.finished);
      const raw = parseBody(body);
      // O "sim" do cliente converte em pedidos, como o botão interno.
      if (raw.answer) return convert(budget, String(raw.payment_uuid ?? ''), 'link') ?? { body: null };
      budget.status = 9;
      return { body: null };
    },
  },
];
