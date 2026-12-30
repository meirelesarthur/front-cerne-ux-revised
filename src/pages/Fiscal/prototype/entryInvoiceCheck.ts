// src/pages/Fiscal/prototype/entryInvoiceCheck.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7a, 03/12/2026; não portar enquanto a API não existir) — a conferência da NOTA DE
// ENTRADA (T-13, ESP-19), a MESMA na tela e no simulador (`receivedDocumentsDemo.ts`; critério geral 11). Junta as
// regras puras da onda:
//   - C-12 (`conferEntryInvoice`): casa cada item da nota com a linha da ordem por produto + Operação, com saldo,
//     preço e a decisão obrigatória da divergência; bonificação casa com a linha de bonificação e fica fora do
//     valor (Q-27, PR-7, PR-8);
//   - memória do produto por fornecedor (`supplierProductMemory`); sem memória, a descrição com 90% ou mais de
//     semelhança preenche o produto (API-13; decisão do dono, 04/12/2026, presunção 23); abaixo, a pessoa escolhe;
//   - Operação de entrada sugerida pela linha da ordem e editável (Q-06): o CFOP de bonificação escolhe a linha de
//     bonificação quando o mesmo produto tem as duas;
//   - destino pelo tipo do produto e quando entra no custo (`invoiceItemDestination`; ESP-34, regras 1 a 3); o
//     armazém começa vazio, como no Cerne de hoje (decisão do dono, 04/12/2026, presunção 20);
//   - parcelas e rateio herdados e revisáveis (`entryInvoiceFinance`; ESP-19, regra 8; ESP-30, regra 6); sem ordem e
//     sem duplicata no XML, a parcela começa em branco (decisão do dono, 04/12/2026, presunção 18);
//   - a nota de entrada nunca vai à alçada: o preço acima da ordem aceito fica registrado (presunção 9);
//   - o que impede confirmar (C-16), na ordem: documento já lançado, fornecedor, ordem cancelada, nota repetida,
//     ordem exigida pela Operação (ESP-08, aceite 12), produto, Operação, tipo de produto aceito, remessa sem
//     entrega futura ou acima do saldo, divergência sem decisão, ajuste pedido, nada entra, armazém, parcelas e
//     rateio.
//   - Onda F8 (03/12/2026; ESP-20): a Operação diz o efeito. Entrega futura gera o título e não mexe no estoque (sem
//     armazém; o valor fica a receber); simples remessa entra no estoque e não gera título, vinculada à entrega
//     futura proposta (a mais antiga com saldo do mesmo fornecedor e produto) pela regra pura
//     `utils/futureDeliveryBalance.ts`; o saldo nunca fica negativo. A Operação é sugerida pelo CFOP do documento
//     (x922 entrega futura; x116 e x117 simples remessa; premissa PF8-5) quando não há linha de ordem;
//   - 29/12/2026 (front oficial): o item de patrimônio pede a família do bem (a última usada para o produto já vem
//     sugerida); quando o documento soma IBS/CBS/IS no total, as parcelas fecham com ou sem esses tributos, e o
//     título nasce com o total que elas fecham.
//-----------------------------------------------------------------------------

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
  type FutureDeliveryProblemTexts,
  proposeFutureDelivery,
  shipmentCheck,
  type ShipmentProblem,
  shipmentProblemText,
  type ShipmentReceive,
} from '@/utils/futureDeliveryBalance';
import {
  DESCRIPTION_MATCH_MIN,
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

import { entryItemRtc, entryItemTotal } from './entryInvoiceTaxes';
import type {
  EntryApportionmentRow,
  EntryDocItem,
  EntryDocument,
  EntryDocumentDetail,
  EntryDraft,
  EntryDraftItem,
  EntryFutureDelivery,
  EntryMemoryHit,
  EntryOperationOption,
  EntryOptions,
  EntryOrderLine,
  EntryOrderView,
  EntryProductOption,
  EntryProductRef,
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

/** Onda F8: CFOP da compra para entrega futura (x922) e da simples remessa (x116, x117), do lado de quem vende. */
export const isFutureDeliveryCfop = (cfop: string | null | undefined) => !!cfop && /922$/.test(cfop.replace(/\D/g, ''));
export const isShipmentCfop = (cfop: string | null | undefined) => !!cfop && /11[67]$/.test(cfop.replace(/\D/g, ''));

/** Onda F8: a primeira Operação de entrega futura e a de simples remessa das opções (sugestão pelo CFOP). */
export function deliveryOperations(operations: readonly EntryOperationOption[]): { future: string | null; shipment: string | null } {
  return {
    future: operations.find((operation) => operation.delivery === 'future')?.uuid ?? null,
    shipment: operations.find((operation) => operation.delivery === 'shipment')?.uuid ?? null,
  };
}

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

/**
 * Produto pela descrição do documento, com 90% ou mais de semelhança (API-13; decisão do dono, 04/12/2026, presunção
 * 23): preenche o item, com a etiqueta de origem. Abaixo do limite, nenhum (a pessoa escolhe).
 */
export function productByDescription(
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
  memoryOperation: string | null,
  delivery: { future: string | null; shipment: string | null } = { future: null, shipment: null }
): { operation_uuid: string | null; origin: 'order' | 'memory' | 'cfop' | null } {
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
  // Onda F8: sem linha de ordem, o CFOP da entrega futura ou da simples remessa escolhe a Operação (PF8-5).
  if (isFutureDeliveryCfop(item.cfop) && delivery.future) return { operation_uuid: delivery.future, origin: 'cfop' };
  if (isShipmentCfop(item.cfop) && delivery.shipment) return { operation_uuid: delivery.shipment, origin: 'cfop' };
  return memoryOperation ? { operation_uuid: memoryOperation, origin: 'memory' } : { operation_uuid: null, origin: null };
}

/**
 * Ordem sugerida (ESP-19, regra 3): a ordem em aberto do fornecedor com mais itens da nota casando (pela memória
 * ou pela descrição, com o mesmo limite de 90% que preenche o produto); empate fica com a mais antiga (a lista vem
 * da mais antiga para a mais nova). Sem casamento, nenhuma.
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
              : descriptionSimilarity(item.description, line.product) >= DESCRIPTION_MATCH_MIN)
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

/**
 * O produto que o item já traz: o da memória do fornecedor ("Do fornecedor"); sem memória, o da descrição com 90% ou
 * mais ("Do documento"); senão, nenhum.
 */
function knownProduct(
  item: EntryDocItem,
  memory: EntryMemoryHit | null,
  candidates: readonly EntryProductRef[]
): { product: EntryProductRef | null; origin: EntryDraftItem['product_origin'] } {
  if (memory) return { product: memory.product, origin: 'memory' };
  const found = productByDescription(item, candidates);
  return found ? { product: found, origin: 'description' } : { product: null, origin: null };
}

function itemDraftFor(
  item: EntryDocItem,
  order: EntryOrderView | null,
  memory: EntryMemoryHit | null,
  options: EntryOptions
): EntryDraftItem {
  const known = knownProduct(item, memory, productCandidates(options.products, order));
  const operation = suggestItemOperation(item, known.product, order, memory?.operation_uuid ?? null, deliveryOperations(options.operations));
  // O armazém começa vazio, como no Cerne de hoje (decisão do dono, 04/12/2026, presunção 20; saiu a PF7-16).
  return {
    key: item.key,
    product: known.product,
    product_origin: known.origin,
    operation_uuid: operation.operation_uuid,
    operation_origin: operation.origin,
    decision: null,
    warehouse_uuid: null,
    warehouse_origin: null,
  };
}

/** O rascunho que nasce do documento: ordem sugerida (ou a escolhida), produto (memória ou descrição) e Operação. */
export function initialEntryDraft(detail: EntryDocumentDetail, options: EntryOptions, preferredOrderUuid?: string | null): EntryDraft {
  const preferred = preferredOrderUuid ? detail.orders.find((order) => order.uuid === preferredOrderUuid) : undefined;
  const orderUuid = preferred?.uuid ?? detail.suggested_order_uuid;
  const order = detail.orders.find((candidate) => candidate.uuid === orderUuid) ?? null;
  return {
    order_uuid: order?.uuid ?? null,
    order_origin: preferred ? 'chosen' : order ? 'suggested' : null,
    items: detail.document.items.map((item) => itemDraftFor(item, order, memoryHit(detail.memory, item.supplier_code), options)),
    installments: null,
    apportionment: null,
    apportionment_adjusted_by: null,
  };
}

/**
 * Troca a ordem: as Operações sugeridas seguem a ordem nova (a escolhida por quem confere fica); o item ainda sem
 * produto tenta de novo pela descrição (a ordem nova pode trazer a linha de serviço que casa).
 */
export function withOrder(draft: EntryDraft, detail: EntryDocumentDetail, options: EntryOptions, orderUuid: string | null): EntryDraft {
  const order = detail.orders.find((candidate) => candidate.uuid === orderUuid) ?? null;
  const candidates = productCandidates(options.products, order);
  return {
    ...draft,
    order_uuid: order?.uuid ?? null,
    order_origin: order ? 'chosen' : null,
    items: draft.items.map((current) => {
      const item = detail.document.items.find((candidate) => candidate.key === current.key);
      if (!item) return { ...current, decision: null };
      const hit = memoryHit(detail.memory, item.supplier_code);
      const known = current.product ? null : knownProduct(item, hit, candidates);
      const withKnown = known?.product ? { ...current, product: known.product, product_origin: known.origin } : current;
      if (withKnown.operation_origin === 'changed') return { ...withKnown, decision: null };
      const operation = suggestItemOperation(item, withKnown.product, order, hit?.operation_uuid ?? null, deliveryOperations(options.operations));
      return { ...withKnown, operation_uuid: operation.operation_uuid, operation_origin: operation.origin, decision: null };
    }),
    installments: null,
    apportionment: null,
    apportionment_adjusted_by: null,
  };
}

/** Troca o produto de um item: a Operação sugerida acompanha (a escolhida fica); o armazém escolhido fica. */
export function withProduct(
  draft: EntryDraft,
  detail: EntryDocumentDetail,
  options: EntryOptions,
  key: string,
  product: EntryProductRef | null
): EntryDraft {
  const order = detail.orders.find((candidate) => candidate.uuid === draft.order_uuid) ?? null;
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
          : suggestItemOperation(item, product, order, hit?.operation_uuid ?? null, deliveryOperations(options.operations));
      return {
        ...current,
        product,
        product_origin: product ? (fromMemory ? 'memory' : 'changed') : null,
        operation_uuid: operation.operation_uuid,
        operation_origin: operation.origin,
        decision: null,
      };
    }),
    installments: null,
    apportionment: null,
    apportionment_adjusted_by: null,
  };
}

// ---- itens da nota digitada (29/12/2026, front oficial) ----------------------------------------------------------

/** O documento com a correção dos itens digitados aplicada (o XML nunca muda). */
export function withManualItems(document: EntryDocument, edits: EntryDraft['manual_items']): EntryDocument {
  if (document.source !== 'manual' || !edits || Object.keys(edits).length === 0) return document;
  const items = document.items.map((item) => {
    const edit = edits[item.key];
    if (!edit) return item;
    const next = {
      ...item,
      description: edit.description.trim(),
      unit: edit.unit.trim(),
      quantity: edit.quantity ?? 0,
      unit_price: edit.unit_price ?? 0,
      discount: edit.discount ?? 0,
    };
    return { ...next, total: entryItemTotal(next) };
  });
  return { ...document, items, value: round2(items.reduce((sum, item) => sum + item.total, 0)) };
}

/**
 * O rascunho depois de incluir ou remover item da nota digitada: o que já foi escolhido fica; o item novo nasce como
 * na abertura; as parcelas e o rateio voltam a ser calculados.
 */
export function withDocumentItems(draft: EntryDraft, detail: EntryDocumentDetail, options: EntryOptions): EntryDraft {
  const order = detail.orders.find((candidate) => candidate.uuid === draft.order_uuid) ?? null;
  const known = new Map(draft.items.map((item) => [item.key, item]));
  const keys = new Set(detail.document.items.map((item) => item.key));
  return {
    ...draft,
    items: detail.document.items.map(
      (item) => known.get(item.key) ?? itemDraftFor(item, order, memoryHit(detail.memory, item.supplier_code), options)
    ),
    manual_items: draft.manual_items
      ? Object.fromEntries(Object.entries(draft.manual_items).filter(([key]) => keys.has(key)))
      : undefined,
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
  | { code: 'shipment'; key: string; problem: ShipmentProblem }
  | { code: 'undecided'; count: number }
  | { code: 'adjust'; count: number }
  | { code: 'empty' }
  | { code: 'warehouse'; count: number; keys: string[] }
  | { code: 'assetFamily'; count: number; keys: string[] }
  | { code: 'installments'; problem: InstallmentsProblem; sum: number; total: number; without_rtc?: number }
  | { code: 'apportionment'; check: ApportionmentCheck };

/** Tamanho máximo da descrição do bem (como na API). */
export const ASSET_DESCRIPTION_MAX = 40;

/** O bem que nasce do item de patrimônio (29/12/2026). */
export interface EntryCheckAsset {
  description: string;
  family_uuid: string | null;
  /** A família veio da última usada para este produto (não foi escolhida por quem confere). */
  suggested: boolean;
  /** Um bem por unidade inteira. */
  units: number;
}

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
  /** Onda F8: efeito de entrega da Operação do item (entrega futura ou simples remessa). */
  delivery: 'future' | 'shipment' | null;
  /** Onda F8: a entrega futura da remessa (a escolhida ou a proposta); `null` fora da remessa ou sem nenhuma. */
  future_delivery_uuid: string | null;
  /** Onda F8: a entrega futura veio da proposta (não foi escolhida por quem confere). */
  future_delivery_proposed: boolean;
  /** 29/12/2026: o bem que nasce do item de patrimônio; `null` nos outros destinos. */
  asset: EntryCheckAsset | null;
}

export interface EntryCheck {
  items: EntryCheckItem[];
  conference: EntryConference;
  order: EntryOrderView | null;
  totals: DestinationTotals;
  /** Valor da nota que gera financeiro (PR-8): o total que as parcelas fecham, quando há dois. */
  value: number;
  /** O documento soma IBS/CBS/IS no total: os dois totais a pagar. `null` = um total só. */
  payable_rtc: { with_rtc: number; without_rtc: number } | null;
  installments: EntryInstallment[];
  apportionment: ApportionmentLine[];
  apportionment_check: ApportionmentCheck | null;
  problems: EntryProblem[];
  blocked: boolean;
  /**
   * Preço acima da ordem aceito: não vai à alçada (decisão do dono, 04/12/2026, presunção 9); fica registrado no
   * vínculo com a ordem e na conferência gravada.
   */
  price_divergences: { line_uuid: string; invoice_price: number; diff_percent: number }[];
  /** Quanto baixa de cada linha da ordem. */
  receive: { line_uuid: string; quantity: number; unit_price: number }[];
  /** Onda F8: quanto a remessa baixa de cada entrega futura. */
  shipments: ShipmentReceive[];
  /** Onda F8: itens que ficam a receber pela entrega futura que esta nota abre. */
  future_items: EntryCheckItem[];
}

export interface EntryCheckInput {
  document: EntryDocument;
  launched: boolean;
  draft: EntryDraft;
  orders: readonly EntryOrderView[];
  options: EntryOptions;
  /** Rateio dos padrões por item (sem linha de ordem). */
  shares: Readonly<Record<string, readonly ApportionmentShare[]>>;
  /** Onda F8: entregas futuras do fornecedor (para a simples remessa). */
  deliveries?: readonly EntryFutureDelivery[];
}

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

/** O bem do item: a descrição do produto e a última família usada, até quem confere mudar. */
function checkAsset(
  doc: EntryDocItem,
  draft: EntryDraftItem,
  product: EntryProductOption | null,
  options: EntryOptions
): EntryCheckAsset {
  const last = product?.last_asset_family_uuid ?? null;
  const known = last && (options.asset_families ?? []).some((family) => family.uuid === last) ? last : null;
  const family = draft.asset ? draft.asset.family_uuid : known;
  return {
    description: (draft.asset?.description ?? draft.product?.name ?? doc.description).slice(0, ASSET_DESCRIPTION_MAX),
    family_uuid: family,
    suggested: !!family && family === known,
    units: Math.max(1, Math.floor(doc.quantity)),
  };
}

const sumInstallments = (list: readonly EntryInstallment[]) =>
  round2(list.reduce((sum, item) => sum + (Number(item.value) || 0), 0));

export function entryCheck(input: EntryCheckInput): EntryCheck {
  const { draft, options } = input;
  const document = withManualItems(input.document, draft.manual_items);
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
    const value = row.enters && financial ? entryItemTotal(doc) : 0;
    const typeRefused =
      !!product?.product_type && !!operation && !operation.accepted_product_types.includes(product.product_type);
    // Onda F8: entrega futura não mexe no estoque agora (sem armazém); a remessa usa a entrega futura escolhida ou a
    // proposta (a mais antiga com saldo do mesmo fornecedor e produto).
    const delivery = operation?.delivery ?? null;
    const chosen = itemDraft.future_delivery_uuid;
    const proposed =
      delivery === 'shipment' && chosen === undefined
        ? proposeFutureDelivery(input.deliveries ?? [], document.supplier.uuid, itemDraft.product?.name ?? null)
        : null;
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
      needs_warehouse: delivery !== 'future' && destinationNeedsWarehouse(destination),
      financial,
      value,
      type_refused: typeRefused,
      delivery,
      future_delivery_uuid: delivery === 'shipment' ? (chosen === undefined ? proposed : chosen) : null,
      future_delivery_proposed: delivery === 'shipment' && chosen === undefined && !!proposed,
      asset: destination === 'asset' && delivery !== 'future' ? checkAsset(doc, itemDraft, product, options) : null,
    };
  });

  // Onda F8: a remessa precisa de entrega futura com saldo (ESP-20, regras 2, 3 e 7).
  const shipping = shipmentCheck(
    items
      .filter((item) => item.row.enters && item.delivery === 'shipment')
      .map((item) => ({
        key: item.key,
        product: item.draft.product?.name ?? null,
        unit: item.doc.unit,
        quantity: item.doc.quantity,
        delivery_uuid: item.future_delivery_uuid,
      })),
    input.deliveries ?? [],
    document.supplier.uuid
  );

  const entering = items.filter((item) => item.row.enters);
  // 29/12/2026: o desconto do item digitado sai do valor; com IBS/CBS/IS no total do documento, há dois totais a pagar.
  const withoutRtc = round2(entering.reduce((sum, item) => sum + item.value, 0));
  const rtcOf = (item: EntryCheckItem) => (document.rtc_in_total && item.value > 0 ? entryItemRtc(item.doc) : 0);
  const withRtc = round2(withoutRtc + entering.reduce((sum, item) => sum + rtcOf(item), 0));
  const payableRtc = withRtc - withoutRtc > 0.01 ? { with_rtc: withRtc, without_rtc: withoutRtc } : null;

  // ---- parcelas: as do rascunho, ou herdadas (da ordem; sem ordem, das duplicatas do XML; sem elas, em branco) ----
  const installments =
    withoutRtc <= 0
      ? []
      : (draft.installments ??
        inheritInstallments(order ? order.installments : document.duplicates.map((d) => ({ ...d, status: 'open' as const })), withRtc, null));

  // O total a pagar é o que as parcelas fecham; sem fechar nenhum, o total com os tributos.
  const closesWithoutRtc = !!payableRtc && Math.abs(sumInstallments(installments) - withoutRtc) <= 0.01;
  const value = closesWithoutRtc ? withoutRtc : withRtc;
  const amountOf = (item: EntryCheckItem) => round2(item.value + (closesWithoutRtc ? 0 : rtcOf(item)));
  const totals = destinationTotals(entering.map((item) => ({ destination: item.destination, value: amountOf(item) })));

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
                value: amountOf(item),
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
  // Remessa sem produto fica no "falta o produto"; com produto, sem entrega futura ou acima do saldo, bloqueia.
  shipping.problems
    .filter((problem) => items.find((item) => item.key === problem.key)?.draft.product)
    .forEach((problem) => problems.push({ code: 'shipment', key: problem.key, problem }));
  if (conference.undecided) problems.push({ code: 'undecided', count: conference.undecided });
  const adjust = conference.rows.filter((row) => row.decision === 'adjust').length;
  if (adjust) problems.push({ code: 'adjust', count: adjust });
  if (hard === 'empty' || (!hard && entering.length === 0)) problems.push({ code: 'empty' });
  const missing = missingWarehouses(
    items.map((item) => ({
      key: item.key,
      destination: item.destination,
      warehouse_uuid: item.draft.warehouse_uuid,
      // Onda F8: a entrega futura não entra no estoque agora (o armazém é o da remessa).
      enters: item.row.enters && item.delivery !== 'future',
    }))
  );
  if (missing.length) problems.push({ code: 'warehouse', count: missing.length, keys: missing });
  // 29/12/2026: o item de patrimônio pede a família do bem (o bem nasce no cadastro ao confirmar).
  const familyless = items.filter((item) => item.row.enters && item.asset && !item.asset.family_uuid).map((item) => item.key);
  if (familyless.length) problems.push({ code: 'assetFamily', count: familyless.length, keys: familyless });
  const installmentProblem = value > 0 ? installmentsProblem(installments, value) : null;
  if (installmentProblem)
    problems.push({
      code: 'installments',
      problem: installmentProblem,
      sum: sumInstallments(installments),
      total: value,
      ...(payableRtc ? { without_rtc: payableRtc.without_rtc } : {}),
    });
  if (apportionmentCheck?.error) problems.push({ code: 'apportionment', check: apportionmentCheck });

  const blocked = problems.length > 0;
  return {
    items,
    conference,
    order,
    totals,
    value,
    payable_rtc: payableRtc,
    installments,
    apportionment,
    apportionment_check: apportionmentCheck,
    problems,
    blocked,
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
    shipments: shipping.receive,
    future_items: entering.filter((item) => item.delivery === 'future'),
  };
}

// ---- a frase de cada impedimento (a mesma na tela e no simulador) -----------------------------------------------

export interface EntryProblemTexts {
  blocks: ModuleReceivedDocuments['entry']['blocks'];
  fiscalOperations: ProductFilterTexts;
  apportionment: ApportionmentProblemTexts;
  money: (value: number) => string;
  /** Onda F8: a remessa sem entrega futura ou acima do saldo (`futureDelivery.blocks`). */
  futureDelivery: FutureDeliveryProblemTexts;
  quantity: (value: number) => string;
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
    case 'shipment':
      return shipmentProblemText(problem.problem, texts.futureDelivery, texts.quantity);
    case 'undecided':
      return { reason: countText(problem.count, B.undecided.reasonOne, B.undecided.reasonMany), nextStep: B.undecided.nextStep };
    case 'adjust':
      return { reason: countText(problem.count, B.adjust.reasonOne, B.adjust.reasonMany), nextStep: B.adjust.nextStep };
    case 'empty':
      return B.empty;
    case 'warehouse':
      return { reason: countText(problem.count, B.warehouse.reasonOne, B.warehouse.reasonMany), nextStep: B.warehouse.nextStep };
    case 'assetFamily':
      return { reason: countText(problem.count, B.assetFamily.reasonOne, B.assetFamily.reasonMany), nextStep: B.assetFamily.nextStep };
    case 'installments':
      // Dois totais possíveis (com e sem IBS/CBS/IS): a frase traz os dois.
      return problem.problem === 'sum' && problem.without_rtc !== undefined
        ? {
            reason: fillText(B.installments.sumRtc, {
              sum: texts.money(problem.sum),
              withRtc: texts.money(problem.total),
              withoutRtc: texts.money(problem.without_rtc),
            }),
            nextStep: B.installmentsNext,
          }
        : {
            reason: fillText(B.installments[problem.problem], { sum: texts.money(problem.sum), total: texts.money(problem.total) }),
            nextStep: B.installmentsNext,
          };
    case 'apportionment':
      return { reason: apportionmentProblem(problem.check, texts.apportionment) ?? '', nextStep: B.apportionmentNext };
    default:
      return { reason: '', nextStep: '' };
  }
}
