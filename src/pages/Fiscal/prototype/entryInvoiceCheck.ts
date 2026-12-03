// src/pages/Fiscal/prototype/entryInvoiceCheck.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7a, 03/12/2026; não portar enquanto a API não existir) — a conferência da NOTA DE
// ENTRADA (T-13, ESP-19), a MESMA na tela e no simulador (`receivedDocumentsDemo.ts`; critério geral 11). Junta as
// regras puras da onda:
//   - C-12 (`conferEntryInvoice`): casa cada item da nota com a linha da ordem por produto + Operação, com saldo,
//     preço e a decisão obrigatória da divergência; bonificação casa com a linha de bonificação e fica fora do
//     valor (Q-27, PR-7, PR-8);
//   - memória do produto por fornecedor (`supplierProductMemory`); a semelhança da descrição só sugere;
//   - Operação de entrada sugerida pela linha da ordem e editável (Q-06): o CFOP de bonificação escolhe a linha de
//     bonificação quando o mesmo produto tem as duas;
//   - destino pelo tipo do produto e quando entra no custo (`invoiceItemDestination`; ESP-34, regras 1 a 3);
//   - parcelas e rateio herdados e revisáveis (`entryInvoiceFinance`; ESP-19, regra 8; ESP-30, regra 6);
//   - o que impede confirmar (C-16), na ordem: documento já lançado, fornecedor, ordem cancelada, nota repetida,
//     ordem exigida pela Operação (ESP-08, aceite 12), produto, Operação, tipo de produto aceito, divergência sem
//     decisão, ajuste pedido, nada entra, armazém, parcelas e rateio.
// -----------------------------------------------------------------------------

import {
  type ApportionmentCheck,
  type ApportionmentLine,
  apportionmentProblem,
  type ApportionmentProblemTexts,
  checkApportionment,
  round2,
  spreadByPercent,
} from '@/utils/apportionmentRules';
import {
  type ApportionmentShare,
  type EntryInstallment,
  inheritInstallments,
  installmentsProblem,
  type InstallmentsProblem,
  mergeApportionmentShares,
} from '@/utils/entryInvoiceFinance';
import {
  type DestinationTotals,
  destinationInApportionment,
  destinationNeedsWarehouse,
  destinationTotals,
  type ItemCostTiming,
  itemCostTiming,
  type ItemDestination,
  itemDestination,
  missingWarehouses,
} from '@/utils/invoiceItemDestination';
import {
  DESCRIPTION_SUGGESTION_MIN,
  descriptionSimilarity,
  normalizeSupplierCode,
  suggestByDescription,
} from '@/utils/supplierProductMemory';

import type { ModuleReceivedDocuments } from '@/@types/language/module-received-documents';

import { lineBalance } from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderLines';
import {
  conferEntryInvoice,
  type EntryConference,
  type EntryConferenceRow,
  type EntryDecision,
  type EntryOrderInput,
} from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderReceiving';
import { type ProductFilterTexts, productNotAcceptedText } from '@/pages/CadastrosBase/OperacoesFiscais/productFilterText';

import type {
  EntryApportionmentRow,
  EntryDocItem,
  EntryDocument,
  EntryDocumentDetail,
  EntryDraft,
  EntryDraftItem,
  EntryMemoryHit,
  EntryOperationOption,
  EntryOptions,
  EntryOrderLine,
  EntryOrderView,
  EntryProductOption,
  EntryProductRef,
  EntryWarehouseOption,
} from './receivedDocumentsService';

// ---- leituras básicas --------------------------------------------------------------------------------------------

const plain = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

/** Mesmo produto pelo nome (sem acento, caixa e espaços a mais), como o casamento da C-12. */
export const sameProductName = (a: string | null | undefined, b: string | null | undefined) => !!a && !!b && plain(a) === plain(b);

/** CFOP de bonificação, doação ou brinde (x910): o item casa com a linha de bonificação da ordem. */
export const isBonusCfop = (cfop: string | null | undefined) => !!cfop && /910$/.test(cfop.replace(/\D/g, ''));

export function memoryHit(memory: readonly EntryMemoryHit[], supplierCode: string): EntryMemoryHit | null {
  const code = normalizeSupplierCode(supplierCode);
  return memory.find((hit) => normalizeSupplierCode(hit.supplier_code) === code) ?? null;
}

export const findOperation = (operations: readonly EntryOperationOption[], uuid: string | null | undefined) =>
  (uuid ? operations.find((operation) => operation.uuid === uuid) : undefined) ?? null;

export function findProduct(products: readonly EntryProductOption[], ref: EntryProductRef | null): EntryProductOption | null {
  if (!ref) return null;
  return (
    (ref.uuid ? products.find((product) => product.uuid === ref.uuid) : undefined) ??
    products.find((product) => sameProductName(product.name, ref.name)) ??
    null
  );
}

/** Produtos que o item pode ter: o catálogo e as linhas de serviço da ordem sem produto cadastrado. */
export function productCandidates(products: readonly EntryProductOption[], order: EntryOrderView | null): EntryProductRef[] {
  const lines = (order?.lines ?? [])
    .filter((line) => !line.registered && !line.cancelled)
    .map((line) => ({ uuid: null, name: line.product }));
  return [...lines, ...products.map((product) => ({ uuid: product.uuid, name: product.name }))];
}

/** Sugestão de produto pela descrição do documento (só sugere; ESP-19, regra 2). */
export function productSuggestion(
  item: Pick<EntryDocItem, 'description'>,
  candidates: readonly EntryProductRef[]
): EntryProductRef | null {
  const keyed = candidates.map((candidate) => ({ uuid: candidate.uuid ?? `line:${candidate.name}`, name: candidate.name, ref: candidate }));
  const found = suggestByDescription(item.description, keyed);
  return found ? found.product.ref : null;
}

/**
 * Operação de entrada sugerida (Q-06): a da linha da ordem com o mesmo produto (com bonificação e compra do mesmo
 * produto, o CFOP de bonificação escolhe a linha que não gera financeiro); sem linha, a que a memória guardou.
 */
export function suggestItemOperation(
  item: Pick<EntryDocItem, 'cfop'>,
  product: EntryProductRef | null,
  order: EntryOrderView | null,
  memoryOperation: string | null
): { operation_uuid: string | null; origin: 'order' | 'memory' | null } {
  if (product && order) {
    const lines = order.lines.filter((line) => !line.cancelled && sameProductName(line.product, product.name));
    if (lines.length > 0) {
      const bonus = isBonusCfop(item.cfop);
      const line =
        lines.length === 1
          ? lines[0]
          : (lines.find((candidate) => (candidate.generates_financial === false) === bonus) ?? lines[0]);
      if (line.operation_uuid) return { operation_uuid: line.operation_uuid, origin: 'order' };
    }
  }
  return memoryOperation ? { operation_uuid: memoryOperation, origin: 'memory' } : { operation_uuid: null, origin: null };
}

/** Armazém padrão do produto na fazenda do documento (o tipo de armazém do produto). */
export function defaultWarehouse(
  product: EntryProductOption | null,
  farmUuid: string | null,
  warehouses: readonly EntryWarehouseOption[]
): string | null {
  if (!product?.warehouse || !product.warehouse_kind || !farmUuid) return null;
  return warehouses.find((warehouse) => warehouse.farm_uuid === farmUuid && warehouse.kind === product.warehouse_kind)?.uuid ?? null;
}

/**
 * Ordem sugerida (ESP-19, regra 3): a ordem em aberto do fornecedor com mais itens da nota casando (pela memória
 * ou pela descrição); empate fica com a mais antiga (a lista vem da mais antiga para a mais nova). Sem casamento,
 * nenhuma.
 */
export function suggestOrder(
  orders: readonly EntryOrderView[],
  items: readonly EntryDocItem[],
  memory: readonly EntryMemoryHit[]
): string | null {
  let best: string | null = null;
  let bestScore = 0;
  orders
    .filter((order) => order.open && !order.cancelled)
    .forEach((order) => {
      const score = items.filter((item) => {
        const hit = memoryHit(memory, item.supplier_code);
        return order.lines.some(
          (line) =>
            !line.cancelled &&
            lineBalance(line) > 0 &&
            (hit
              ? sameProductName(hit.product.name, line.product)
              : descriptionSimilarity(item.description, line.product) >= DESCRIPTION_SUGGESTION_MIN)
        );
      }).length;
      if (score > bestScore) {
        best = order.uuid;
        bestScore = score;
      }
    });
  return best;
}

// ---- rascunho: começo e mudanças ---------------------------------------------------------------------------------

function itemDraftFor(
  item: EntryDocItem,
  product: EntryProductRef | null,
  productOrigin: EntryDraftItem['product_origin'],
  order: EntryOrderView | null,
  memory: EntryMemoryHit | null,
  options: EntryOptions,
  farmUuid: string | null
): EntryDraftItem {
  const operation = suggestItemOperation(item, product, order, memory?.operation_uuid ?? null);
  const warehouse = defaultWarehouse(findProduct(options.products, product), farmUuid, options.warehouses);
  return {
    key: item.key,
    product,
    product_origin: productOrigin,
    operation_uuid: operation.operation_uuid,
    operation_origin: operation.origin,
    decision: null,
    warehouse_uuid: warehouse,
    warehouse_origin: warehouse ? 'product' : null,
  };
}

/** O rascunho que nasce do documento: ordem sugerida (ou a escolhida), produto da memória, Operação e armazém. */
export function initialEntryDraft(detail: EntryDocumentDetail, options: EntryOptions, preferredOrderUuid?: string | null): EntryDraft {
  const preferred = preferredOrderUuid ? detail.orders.find((order) => order.uuid === preferredOrderUuid) : undefined;
  const orderUuid = preferred?.uuid ?? detail.suggested_order_uuid;
  const order = detail.orders.find((candidate) => candidate.uuid === orderUuid) ?? null;
  const farmUuid = detail.document.farm?.uuid ?? null;
  return {
    order_uuid: order?.uuid ?? null,
    order_origin: preferred ? 'chosen' : order ? 'suggested' : null,
    items: detail.document.items.map((item) => {
      const hit = memoryHit(detail.memory, item.supplier_code);
      return itemDraftFor(item, hit?.product ?? null, hit ? 'memory' : null, order, hit, options, farmUuid);
    }),
    installments: null,
    apportionment: null,
    apportionment_adjusted_by: null,
  };
}

/** Troca a ordem: as Operações sugeridas seguem a ordem nova (a escolhida por quem confere fica). */
export function withOrder(draft: EntryDraft, detail: EntryDocumentDetail, options: EntryOptions, orderUuid: string | null): EntryDraft {
  const order = detail.orders.find((candidate) => candidate.uuid === orderUuid) ?? null;
  return {
    ...draft,
    order_uuid: order?.uuid ?? null,
    order_origin: order ? 'chosen' : null,
    items: draft.items.map((current) => {
      const item = detail.document.items.find((candidate) => candidate.key === current.key);
      if (!item || current.operation_origin === 'changed') return { ...current, decision: null };
      const hit = memoryHit(detail.memory, item.supplier_code);
      const operation = suggestItemOperation(item, current.product, order, hit?.operation_uuid ?? null);
      return { ...current, operation_uuid: operation.operation_uuid, operation_origin: operation.origin, decision: null };
    }),
    installments: null,
    apportionment: null,
    apportionment_adjusted_by: null,
  };
}

/** Troca o produto de um item: a Operação e o armazém sugeridos acompanham (os escolhidos ficam). */
export function withProduct(
  draft: EntryDraft,
  detail: EntryDocumentDetail,
  options: EntryOptions,
  key: string,
  product: EntryProductRef | null
): EntryDraft {
  const order = detail.orders.find((candidate) => candidate.uuid === draft.order_uuid) ?? null;
  const farmUuid = detail.document.farm?.uuid ?? null;
  return {
    ...draft,
    items: draft.items.map((current) => {
      if (current.key !== key) return current;
      const item = detail.document.items.find((candidate) => candidate.key === key);
      if (!item) return current;
      const hit = memoryHit(detail.memory, item.supplier_code);
      const fromMemory = !!hit && !!product && sameProductName(hit.product.name, product.name);
      const operation =
        current.operation_origin === 'changed'
          ? { operation_uuid: current.operation_uuid, origin: 'changed' as const }
          : suggestItemOperation(item, product, order, hit?.operation_uuid ?? null);
      const warehouse =
        current.warehouse_origin === 'changed'
          ? current.warehouse_uuid
          : defaultWarehouse(findProduct(options.products, product), farmUuid, options.warehouses);
      return {
        ...current,
        product,
        product_origin: product ? (fromMemory ? 'memory' : 'changed') : null,
        operation_uuid: operation.operation_uuid,
        operation_origin: operation.origin,
        warehouse_uuid: warehouse,
        warehouse_origin: current.warehouse_origin === 'changed' ? 'changed' : warehouse ? 'product' : null,
        decision: null,
      };
    }),
    installments: null,
    apportionment: null,
    apportionment_adjusted_by: null,
  };
}

// ---- a conferência -----------------------------------------------------------------------------------------------

export type EntryProblem =
  | { code: 'launched' }
  | { code: 'supplier'; order: string }
  | { code: 'orderCancelled'; order: string }
  | { code: 'duplicate'; order: string; number: string }
  | { code: 'orderRequired'; operation: { uuid: string; name: string } }
  | { code: 'noProduct'; count: number }
  | { code: 'noOperation'; count: number }
  | { code: 'productType'; key: string; product: string; operation: EntryOperationOption }
  | { code: 'undecided'; count: number }
  | { code: 'adjust'; count: number }
  | { code: 'empty' }
  | { code: 'warehouse'; count: number; keys: string[] }
  | { code: 'installments'; problem: InstallmentsProblem; sum: number; total: number }
  | { code: 'apportionment'; check: ApportionmentCheck };

export interface EntryCheckItem {
  key: string;
  doc: EntryDocItem;
  draft: EntryDraftItem;
  product: EntryProductOption | null;
  operation: EntryOperationOption | null;
  line: EntryOrderLine | null;
  row: EntryConferenceRow;
  destination: ItemDestination;
  timing: ItemCostTiming;
  needs_warehouse: boolean;
  /** Gera financeiro (a bonificação não gera). */
  financial: boolean;
  /** Valor que vai para o financeiro (0 quando recusado ou bonificação). */
  value: number;
  type_refused: boolean;
}

export interface EntryCheck {
  items: EntryCheckItem[];
  conference: EntryConference;
  order: EntryOrderView | null;
  totals: DestinationTotals;
  /** Valor da nota que gera financeiro (PR-8). */
  value: number;
  installments: EntryInstallment[];
  apportionment: ApportionmentLine[];
  apportionment_check: ApportionmentCheck | null;
  problems: EntryProblem[];
  blocked: boolean;
  needs_approval: boolean;
  price_divergences: { line_uuid: string; invoice_price: number; diff_percent: number }[];
  /** Quanto baixa de cada linha da ordem. */
  receive: { line_uuid: string; quantity: number; unit_price: number }[];
}

export interface EntryCheckInput {
  document: EntryDocument;
  launched: boolean;
  draft: EntryDraft;
  orders: readonly EntryOrderView[];
  options: EntryOptions;
  /** Rateio dos padrões por item (sem linha de ordem). */
  shares: Readonly<Record<string, readonly ApportionmentShare[]>>;
}

const addDays = (ymd: string, days: number) => {
  const date = new Date(`${ymd.slice(0, 10)}T12:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

/** Linhas do rateio ajustado (rascunho) no formato da peça C-18. */
export function apportionmentRowsToLines(rows: readonly EntryApportionmentRow[]): ApportionmentLine[] {
  return rows.map((row) => ({
    category: row.category ? { uuid: row.category.uuid, name: row.category.name, classification: null } : null,
    cost_center: row.cost_center ? { uuid: row.cost_center.uuid, name: row.cost_center.name } : null,
    value: row.value,
    percent: row.percent,
    origin: row.origin,
  }));
}

export function apportionmentLinesToRows(lines: readonly ApportionmentLine[]): EntryApportionmentRow[] {
  return lines.map((line) => ({
    category: line.category ? { uuid: line.category.uuid, name: line.category.name } : null,
    cost_center: line.cost_center ? { uuid: line.cost_center.uuid, name: line.cost_center.name } : null,
    value: line.value,
    percent: line.percent,
    origin: line.origin,
  }));
}

export function entryCheck(input: EntryCheckInput): EntryCheck {
  const { document, draft, options } = input;
  const order = input.orders.find((candidate) => candidate.uuid === draft.order_uuid) ?? null;
  const drafts = new Map(draft.items.map((item) => [item.key, item]));
  const resolved = document.items.map((doc) => {
    const itemDraft: EntryDraftItem = drafts.get(doc.key) ?? {
      key: doc.key,
      product: null,
      product_origin: null,
      operation_uuid: null,
      operation_origin: null,
      decision: null,
      warehouse_uuid: null,
      warehouse_origin: null,
    };
    return {
      doc,
      itemDraft,
      product: findProduct(options.products, itemDraft.product),
      operation: findOperation(options.operations, itemDraft.operation_uuid),
    };
  });

  const orderInput: EntryOrderInput | null = order
    ? {
        provider_uuid: order.provider_uuid,
        cancelled: order.cancelled,
        lines: order.lines.map((line) => ({
          uuid: line.uuid,
          product: line.product,
          operation_uuid: line.operation_uuid,
          quantity: line.quantity,
          received_quantity: line.received_quantity,
          cancelled: line.cancelled,
          unit_price: line.unit_price,
          generates_financial: line.generates_financial,
        })),
        existing: order.existing,
      }
    : null;

  const conference = conferEntryInvoice({
    invoice: { provider_uuid: document.supplier.uuid ?? '', number: document.number, series: document.series ?? '' },
    launched: input.launched,
    order: orderInput,
    items: resolved.map(({ doc, itemDraft, operation }) => ({
      key: doc.key,
      product: itemDraft.product?.name ?? null,
      operation_uuid: itemDraft.operation_uuid,
      quantity: doc.quantity,
      unit_price: doc.unit_price,
      generates_financial: operation ? operation.generates_financial : true,
      requires_order: operation?.requires_order ?? false,
      decision: itemDraft.decision as EntryDecision | null,
    })),
  });

  const items: EntryCheckItem[] = resolved.map(({ doc, itemDraft, product, operation }, index) => {
    const row = conference.rows[index];
    const line = row.line ? (order?.lines.find((candidate) => candidate.uuid === row.line?.uuid) ?? null) : null;
    const destination = itemDestination({
      product_type: product?.product_type ?? null,
      product_warehouse: product ? product.warehouse : null,
      operation_item_kind: operation?.item_kind ?? null,
      operation_moves_stock: operation?.moves_stock ?? false,
    });
    const financial = line ? line.generates_financial !== false : operation ? operation.generates_financial : true;
    const value = row.enters && financial ? round2(doc.quantity * doc.unit_price) : 0;
    const typeRefused =
      !!product?.product_type && !!operation && !operation.accepted_product_types.includes(product.product_type);
    return {
      key: doc.key,
      doc,
      draft: itemDraft,
      product,
      operation,
      line,
      row,
      destination,
      timing: itemCostTiming(destination),
      needs_warehouse: destinationNeedsWarehouse(destination),
      financial,
      value,
      type_refused: typeRefused,
    };
  });

  const entering = items.filter((item) => item.row.enters);
  const totals = destinationTotals(entering.map((item) => ({ destination: item.destination, value: item.value })));
  const value = conference.value;

  // ---- parcelas: as do rascunho, ou herdadas (da ordem; sem ordem, das duplicatas) ----
  const fallbackDue = addDays(document.issued_at, 30);
  const installments =
    value <= 0
      ? []
      : (draft.installments ??
        inheritInstallments(order ? order.installments : document.duplicates.map((d) => ({ ...d, status: 'open' as const })), value, fallbackDue));

  // ---- rateio: o ajustado (proporcional ao total de agora) ou o herdado da ordem e dos padrões ----
  const apportionedTotal = totals.apportioned;
  const apportionment =
    apportionedTotal <= 0
      ? []
      : draft.apportionment
        ? spreadByPercent(apportionmentRowsToLines(draft.apportionment), apportionedTotal)
        : mergeApportionmentShares(
            entering
              .filter((item) => destinationInApportionment(item.destination) && item.value > 0)
              .map((item) => ({
                value: item.value,
                shares: item.line
                  ? item.line.apportionment.map((share) => ({ ...share, origin: 'document' as const }))
                  : (input.shares[item.key] ?? []),
              }))
          );
  const apportionmentCheck = apportionedTotal > 0 ? checkApportionment(apportionment, apportionedTotal) : null;

  // ---- o que impede confirmar ----
  const problems: EntryProblem[] = [];
  const hard = conference.block_reason;
  if (hard === 'launched') problems.push({ code: 'launched' });
  if (hard === 'supplier' && order) problems.push({ code: 'supplier', order: order.code });
  if (hard === 'orderCancelled' && order) problems.push({ code: 'orderCancelled', order: order.code });
  if (hard === 'duplicate' && order) problems.push({ code: 'duplicate', order: order.code, number: document.number });
  if (hard === 'orderRequired') {
    const requiring = items.find((item) => item.operation?.requires_order)?.operation;
    if (requiring) problems.push({ code: 'orderRequired', operation: { uuid: requiring.uuid, name: requiring.name } });
  }
  const noProduct = items.filter((item) => !item.draft.product).length;
  if (noProduct) problems.push({ code: 'noProduct', count: noProduct });
  const noOperation = items.filter((item) => item.row.enters && !item.draft.operation_uuid).length;
  if (noOperation) problems.push({ code: 'noOperation', count: noOperation });
  const refused = items.find((item) => item.row.enters && item.type_refused);
  if (refused?.operation && refused.product)
    problems.push({ code: 'productType', key: refused.key, product: refused.product.name, operation: refused.operation });
  if (conference.undecided) problems.push({ code: 'undecided', count: conference.undecided });
  const adjust = conference.rows.filter((row) => row.decision === 'adjust').length;
  if (adjust) problems.push({ code: 'adjust', count: adjust });
  if (hard === 'empty' || (!hard && entering.length === 0)) problems.push({ code: 'empty' });
  const missing = missingWarehouses(
    items.map((item) => ({
      key: item.key,
      destination: item.destination,
      warehouse_uuid: item.draft.warehouse_uuid,
      enters: item.row.enters,
    }))
  );
  if (missing.length) problems.push({ code: 'warehouse', count: missing.length, keys: missing });
  const installmentProblem = value > 0 ? installmentsProblem(installments, value) : null;
  if (installmentProblem)
    problems.push({
      code: 'installments',
      problem: installmentProblem,
      sum: round2(installments.reduce((sum, item) => sum + (Number(item.value) || 0), 0)),
      total: value,
    });
  if (apportionmentCheck?.error) problems.push({ code: 'apportionment', check: apportionmentCheck });

  const blocked = problems.length > 0;
  return {
    items,
    conference,
    order,
    totals,
    value,
    installments,
    apportionment,
    apportionment_check: apportionmentCheck,
    problems,
    blocked,
    needs_approval: !blocked && conference.needs_approval,
    price_divergences: items
      .filter((item) => item.row.decision === 'accept' && item.row.divergences.includes('price') && item.line)
      .map((item) => ({
        line_uuid: item.line?.uuid as string,
        invoice_price: item.doc.unit_price,
        diff_percent: item.row.price_diff_percent ?? 0,
      })),
    receive: items
      .filter((item) => item.line && item.row.receive > 0)
      .map((item) => ({ line_uuid: item.line?.uuid as string, quantity: item.row.receive, unit_price: item.doc.unit_price })),
  };
}

// ---- a frase de cada impedimento (a mesma na tela e no simulador) -----------------------------------------------

export interface EntryProblemTexts {
  blocks: ModuleReceivedDocuments['entry']['blocks'];
  fiscalOperations: ProductFilterTexts;
  apportionment: ApportionmentProblemTexts;
  money: (value: number) => string;
}

const fillText = (template: string, params: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (whole, name: string) => (params[name] === undefined ? whole : String(params[name])));

const countText = (count: number, one: string, many: string) => (count === 1 ? one : fillText(many, { count }));

export function entryProblemText(problem: EntryProblem, texts: EntryProblemTexts): { reason: string; nextStep: string } {
  const B = texts.blocks;
  switch (problem.code) {
    case 'launched':
      return B.launched;
    case 'supplier':
      return { reason: fillText(B.supplier.reason, { order: problem.order }), nextStep: B.supplier.nextStep };
    case 'orderCancelled':
      return { reason: fillText(B.orderCancelled.reason, { order: problem.order }), nextStep: B.orderCancelled.nextStep };
    case 'duplicate':
      return {
        reason: fillText(B.duplicate.reason, { number: problem.number, order: problem.order }),
        nextStep: B.duplicate.nextStep,
      };
    case 'orderRequired':
      return { reason: fillText(B.orderRequired.reason, { operation: problem.operation.name }), nextStep: B.orderRequired.nextStep };
    case 'noProduct':
      return { reason: countText(problem.count, B.noProduct.reasonOne, B.noProduct.reasonMany), nextStep: B.noProduct.nextStep };
    case 'noOperation':
      return { reason: countText(problem.count, B.noOperation.reasonOne, B.noOperation.reasonMany), nextStep: B.noOperation.nextStep };
    case 'productType':
      return {
        reason: productNotAcceptedText(texts.fiscalOperations, {
          product: problem.product,
          operation: problem.operation.name,
          type: problem.operation.type_name,
          acceptedTypes: problem.operation.accepted_product_types,
        }),
        nextStep: B.productTypeNext,
      };
    case 'undecided':
      return { reason: countText(problem.count, B.undecided.reasonOne, B.undecided.reasonMany), nextStep: B.undecided.nextStep };
    case 'adjust':
      return { reason: countText(problem.count, B.adjust.reasonOne, B.adjust.reasonMany), nextStep: B.adjust.nextStep };
    case 'empty':
      return B.empty;
    case 'warehouse':
      return { reason: countText(problem.count, B.warehouse.reasonOne, B.warehouse.reasonMany), nextStep: B.warehouse.nextStep };
    case 'installments':
      return {
        reason: fillText(B.installments[problem.problem], { sum: texts.money(problem.sum), total: texts.money(problem.total) }),
        nextStep: B.installmentsNext,
      };
    case 'apportionment':
      return { reason: apportionmentProblem(problem.check, texts.apportionment) ?? '', nextStep: B.apportionmentNext };
    default:
      return { reason: '', nextStep: '' };
  }
}
