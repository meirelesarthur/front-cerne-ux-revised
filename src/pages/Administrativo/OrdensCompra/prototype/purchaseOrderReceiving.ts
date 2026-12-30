// src/pages/Administrativo/OrdensCompra/prototype/purchaseOrderReceiving.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (decisões do dono de 02/12/2026; não portar enquanto a API não existir)
// — o que mexe no SALDO da Ordem de compra:
//   1. "VINCULAR NOTA" (no lugar do antigo "Registrar recebimento"): a nota
//      (número, série, emissão, fornecedor) e os itens dela casam ITEM A ITEM com
//      as linhas da Ordem pela chave produto + operação (compra e bonificação são
//      linhas separadas). A tela mostra nota × ordem × saldo × recebido (C-12 e
//      C-17 do Doc. 2) e, ao confirmar, baixa o saldo. Regras (ESP-19, regras 3 a
//      5, 9 e 10):
//        - fornecedor diferente do da Ordem BLOQUEIA;
//        - a mesma nota (número + série) já vinculada BLOQUEIA;
//        - item da nota sem linha de mesmo produto e operação BLOQUEIA (premissa);
//        - quantidade acima do saldo da linha BLOQUEIA;
//        - preço acima da ordem além da TOLERÂNCIA (premissa: 2%) marca a linha e
//          manda a Ordem para a aprovação da ALÇADA; o saldo só baixa depois de
//          aprovada. Preço abaixo além da tolerância só é destacado (premissa). A
//          bonificação não confere preço (o valor é informativo);
//   2. "CONFERÊNCIA FÍSICA" (o antigo recebimento): registra a chegada (quem
//      conferiu, quando, observação e as quantidades) SEM mexer no saldo.
//      Premissa: para SERVIÇO sem nota, é o único jeito de concluir a linha — a
//      quantidade conferida, marcada "concluir", baixa o saldo daquela linha.
//      29/12/2026 (front oficial): quem conferiu e a hora são do SISTEMA (quem está
//      logado, agora); ~~"Conferido por" e a data informados na tela~~. O serviço
//      sem nota é "Dar baixa sem nota": exige a quantidade, até o saldo.
// "Parcialmente recebida" continua (`receiptState`), agora movida pela nota.
//
// Regras puras (sem React), testadas; usadas pelas telas e pelos dados de
// demonstração (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`).
// -----------------------------------------------------------------------------

import { type LineCostMode } from './costApportionment';
import { cancelledQuantity, lineBalance, lineIsFinancial } from './purchaseOrderLines';

/** Premissa (02/12/2026): tolerância de preço da nota sobre o preço da ordem, em % ("Vincular nota" sem a flag fiscal). */
export const PRICE_TOLERANCE_PERCENT = 2;

/**
 * Nota de entrada por conferência (decisão do dono, 04/12/2026, presunção 9): sem tolerância fixa e sem alçada.
 * Qualquer preço acima da ordem é divergência que pede decisão; "Aceitar" lança, e a diferença fica registrada.
 */
export const ENTRY_PRICE_TOLERANCE_PERCENT = 0;

/** Linha da Ordem como a conferência lê. */
export interface ReceivingLine {
  uuid: string;
  /** Produto (ou, sem produto cadastrado, a descrição). */
  product: string;
  /** Operação da LINHA (já resolvida: a dela ou a da Ordem). */
  operation_uuid: string | null;
  quantity: number;
  received_quantity: number;
  cancelled: boolean;
  /** 29/12/2026: quanto do saldo foi cancelado (cancelamento por linha). */
  cancelled_quantity?: number;
  unit_price: number;
  /** Bonificação não gera financeiro (o preço é só informativo). */
  generates_financial?: boolean;
}

/** Item da nota (no protótipo, digitado; na API, lido do XML). */
export interface InvoiceItemInput {
  key: string;
  product: string;
  operation_uuid: string | null;
  quantity: number | null;
  unit_price: number | null;
}

export type InvoiceItemStatus = 'ok' | 'empty' | 'unmatched' | 'overBalance' | 'priceAbove' | 'priceBelow';

export interface InvoiceMatchRow {
  key: string;
  /** Linha da Ordem casada (mesmo produto e operação); `null` = sem linha. */
  line: ReceivingLine | null;
  status: InvoiceItemStatus;
  /** Saldo da linha antes desta nota. */
  balance: number;
  /** Diferença do preço da nota sobre o da ordem, em % (só linhas que geram financeiro). */
  price_diff_percent: number | null;
}

export type InvoiceBlockReason = 'supplier' | 'duplicate' | 'unmatched' | 'overBalance' | 'empty';

export interface InvoiceMatch {
  rows: InvoiceMatchRow[];
  supplier_mismatch: boolean;
  duplicate: boolean;
  /** O primeiro motivo de bloqueio, na ordem: fornecedor, nota repetida, sem linha, acima do saldo, vazia. */
  block_reason: InvoiceBlockReason | null;
  blocked: boolean;
  /** Preço acima da tolerância em alguma linha (e nada bloqueia): vai para a alçada. */
  needs_approval: boolean;
  /** Quanto baixa de cada linha da Ordem (por uuid da linha). */
  receive: Record<string, number>;
  /** Valor da nota: soma dos itens que geram financeiro (premissa: a bonificação não entra). */
  value: number;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Chave de casamento: produto (sem acento e sem caixa) + operação da linha. */
export function invoiceMatchKey(product: string, operationUuid: string | null): string {
  const name = product
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  return `${name}::${operationUuid ?? ''}`;
}

/** Diferença do preço da nota sobre o da ordem, em % (2 casas). Ordem sem preço: sem conta. */
export function priceDiffPercent(orderPrice: number, invoicePrice: number): number | null {
  if (!(orderPrice > 0)) return null;
  return round2(((invoicePrice - orderPrice) / orderPrice) * 100);
}

export interface MatchInvoiceInput {
  order_provider_uuid: string;
  invoice_provider_uuid: string | null;
  invoice_number: string;
  invoice_series: string;
  /** Notas já vinculadas à Ordem (para não vincular a mesma duas vezes). */
  existing: { number: string; series: string }[];
  items: InvoiceItemInput[];
  lines: ReceivingLine[];
  tolerance?: number;
}

const sameDocument = (a: { number: string; series: string }, b: { number: string; series: string }) =>
  a.number.trim() !== '' &&
  a.number.trim() === b.number.trim() &&
  (a.series.trim() || '1') === (b.series.trim() || '1');

/**
 * Casa a nota com a Ordem, item a item. Cada item procura a linha de mesmo produto e operação (que não
 * esteja cancelada); dois itens na mesma linha somam para a conferência do saldo.
 */
export function matchInvoice(input: MatchInvoiceInput): InvoiceMatch {
  const tolerance = input.tolerance ?? PRICE_TOLERANCE_PERCENT;
  const byKey = new Map<string, ReceivingLine>();
  input.lines
    .filter((line) => !line.cancelled)
    .forEach((line) => {
      const key = invoiceMatchKey(line.product, line.operation_uuid);
      if (!byKey.has(key)) byKey.set(key, line);
    });

  const used = new Map<string, number>();
  const rows: InvoiceMatchRow[] = input.items.map((item) => {
    const line = byKey.get(invoiceMatchKey(item.product, item.operation_uuid)) ?? null;
    const quantity = Number(item.quantity) || 0;
    const balance = line ? lineBalance(line) : 0;
    if (!line) return { key: item.key, line: null, status: quantity > 0 ? 'unmatched' : 'empty', balance, price_diff_percent: null };
    if (quantity <= 0) return { key: item.key, line, status: 'empty', balance, price_diff_percent: null };
    const already = used.get(line.uuid) ?? 0;
    used.set(line.uuid, already + quantity);
    const financial = lineIsFinancial(line);
    const diff = financial ? priceDiffPercent(line.unit_price, Number(item.unit_price) || 0) : null;
    let status: InvoiceItemStatus = 'ok';
    if (already + quantity > balance) status = 'overBalance';
    else if (diff !== null && diff > tolerance) status = 'priceAbove';
    else if (diff !== null && diff < -tolerance) status = 'priceBelow';
    return { key: item.key, line, status, balance, price_diff_percent: diff };
  });

  const supplier_mismatch = !!input.invoice_provider_uuid && input.invoice_provider_uuid !== input.order_provider_uuid;
  const duplicate = input.existing.some((doc) =>
    sameDocument({ number: input.invoice_number, series: input.invoice_series }, doc)
  );
  const anyQuantity = rows.some((row) => row.status !== 'empty');
  const block_reason: InvoiceBlockReason | null = supplier_mismatch
    ? 'supplier'
    : duplicate
      ? 'duplicate'
      : rows.some((row) => row.status === 'unmatched')
        ? 'unmatched'
        : rows.some((row) => row.status === 'overBalance')
          ? 'overBalance'
          : !anyQuantity
            ? 'empty'
            : null;
  const blocked = block_reason !== null;

  const receive: Record<string, number> = {};
  let value = 0;
  input.items.forEach((item, index) => {
    const row = rows[index];
    if (!row.line || row.status === 'empty') return;
    const quantity = Number(item.quantity) || 0;
    receive[row.line.uuid] = (receive[row.line.uuid] ?? 0) + quantity;
    if (lineIsFinancial(row.line)) value += quantity * (Number(item.unit_price) || 0);
  });

  return {
    rows,
    supplier_mismatch,
    duplicate,
    block_reason,
    blocked,
    needs_approval: !blocked && rows.some((row) => row.status === 'priceAbove'),
    receive,
    value: round2(value),
  };
}

/** Recebido de cada linha depois de baixar `receive` (nunca passa do pedido menos o cancelado). */
export function applyReceipt<T extends Pick<ReceivingLine, 'uuid' | 'quantity' | 'received_quantity' | 'cancelled_quantity'>>(
  lines: T[],
  receive: Record<string, number>
): T[] {
  return lines.map((line) =>
    receive[line.uuid]
      ? {
          ...line,
          received_quantity: Math.min(
            line.quantity - (line.cancelled_quantity ?? 0),
            line.received_quantity + receive[line.uuid]
          ),
        }
      : line
  );
}

// ---- Conferência física -----------------------------------------------------

/** Premissa (02/12/2026): só a linha de SERVIÇO pode ser concluída pela conferência (serviço sem nota). */
export function conferenceCanConclude(mode: LineCostMode): boolean {
  return mode === 'service';
}

export interface ConferenceItemInput {
  item_uuid: string;
  quantity: number | null;
  /** Serviço sem nota: a quantidade conferida conclui (baixa o saldo da) linha. */
  concludes?: boolean;
}

type ConferenceLine = Pick<ReceivingLine, 'uuid' | 'quantity' | 'received_quantity' | 'cancelled' | 'cancelled_quantity'> & {
  cost_mode: LineCostMode;
};

/** Linhas que podem ser conferidas: as que ainda têm quantidade não cancelada. */
export function conferenceLines<T extends Omit<ConferenceLine, 'cost_mode'>>(lines: T[]): T[] {
  return lines.filter((line) => line.quantity - cancelledQuantity(line) > 0);
}

/** "Dar baixa sem nota": só na linha de serviço com saldo. */
export function canConcludeLine(line: ConferenceLine): boolean {
  return conferenceCanConclude(line.cost_mode) && lineBalance(line) > 0;
}

/** Conferido − saldo (positivo = passou do saldo); `null` sem quantidade ou sem saldo em aberto. */
export function conferenceDifference(quantity: number | null | undefined, balance: number): number | null {
  const checked = Number(quantity) || 0;
  return checked > 0 && balance > 0 ? Math.round((checked - balance) * 10000) / 10000 : null;
}

/** O que impede a baixa sem nota: sem quantidade ou acima do saldo. */
export function concludeIssue(
  line: ConferenceLine,
  concludes: boolean | undefined,
  quantity: number | null | undefined
): 'empty' | 'exceeds' | null {
  if (!concludes || !canConcludeLine(line)) return null;
  if ((Number(quantity) || 0) <= 0) return 'empty';
  return (conferenceDifference(quantity, lineBalance(line)) ?? 0) > 0 ? 'exceeds' : null;
}

export type ConferenceError = 'items' | 'concludeEmpty' | 'overBalance';

/**
 * Conferência válida: ao menos uma quantidade conferida; a linha com "Dar baixa sem nota" precisa da quantidade,
 * até o saldo dela.
 */
export function validateConference(input: { items: ConferenceItemInput[] }, lines: ConferenceLine[]): ConferenceError | null {
  const issues = input.items.map((item) => {
    const line = lines.find((l) => l.uuid === item.item_uuid);
    return line ? concludeIssue(line, item.concludes, item.quantity) : null;
  });
  if (issues.includes('empty')) return 'concludeEmpty';
  if (!input.items.some((item) => (Number(item.quantity) || 0) > 0)) return 'items';
  return issues.includes('exceeds') ? 'overBalance' : null;
}

/**
 * O que a conferência baixa do saldo: SÓ as linhas de serviço marcadas "concluir" (serviço sem nota).
 * Produto nunca baixa pela conferência — quem baixa é a nota vinculada.
 */
export function conferenceReceipt(
  lines: ConferenceLine[],
  items: ConferenceItemInput[]
): Record<string, number> {
  const receive: Record<string, number> = {};
  items.forEach((item) => {
    const line = lines.find((l) => l.uuid === item.item_uuid);
    const quantity = Number(item.quantity) || 0;
    if (!line || !item.concludes || !conferenceCanConclude(line.cost_mode) || quantity <= 0) return;
    receive[line.uuid] = Math.min(quantity, lineBalance(line));
  });
  return receive;
}

// ---- Conferência da nota de entrada (C-12; onda F7a da fila fiscal, 03/12/2026) -------------------------------
// O MESMO motor casa a nota de entrada (Doc. Fiscal / Entrada) com a Ordem, linha a linha, pela chave produto +
// Operação (`invoiceMatchKey`; compra e bonificação são linhas separadas, Q-27 e PR-7). Diferente do "Vincular
// nota" antigo (`matchInvoice`, que segue valendo sem a flag fiscal), a divergência NÃO é bloqueio duro: é
// destacada e pede DECISÃO por item (ESP-19, regra 5 e aceite 4):
//   - "aceitar" — a quantidade acima do saldo entra (a linha fecha e o excedente entra sem baixar a ordem;
//     premissa PF7-1, mantida pelo dono em 04/12/2026, presunção 11); o preço acima da ordem entra com o preço da
//     nota, sem alçada e sem tolerância fixa (decisão do dono, 04/12/2026, presunção 9): a diferença fica registrada
//     na conferência e no vínculo com a ordem. A nota de entrada nunca vai à alçada;
//   - "pedir ajuste" — a nota não é confirmada; o documento fica "Com divergência" (rascunho preservado).
// "Recusar o item" saiu até o especialista fiscal decidir (decisão do dono, 04/12/2026, presunção 10): quem não quer
// o item lança a nota e faz a devolução depois.
// Linha sem saldo (C-17) e item sem linha na ordem não podem ser aceitos: só pedir ajuste (PR-7; PF7-4).
// Bloqueiam (C-16): documento já lançado, fornecedor diferente do da ordem, ordem cancelada, nota já vinculada à
// ordem, Operação que exige ordem sem ordem vinculada (ESP-08, aceite 12), item sem produto, divergência sem
// decisão, ajuste pedido e nota sem item que entre (ESP-19, regras 4, 5 e 10). Preço abaixo da ordem só é
// destacado. O valor da nota é só o que gera financeiro (PR-8: a bonificação fica fora).

export type EntryDecision = 'accept' | 'adjust';

/** O que diverge no item: quantidade acima do saldo, preço acima da ordem, sem linha, linha sem saldo. */
export type EntryDivergence = 'quantity' | 'price' | 'unmatched' | 'noBalance';

export type EntryRowStatus = 'ok' | 'priceBelow' | 'divergent' | 'noOrder' | 'noProduct';

/** Item da nota de entrada (os valores vêm do documento; produto e Operação, da memória ou da escolha). */
export interface EntryItemInput {
  key: string;
  /** Produto (ou a descrição da linha da ordem sem produto); `null` = falta escolher. */
  product: string | null;
  operation_uuid: string | null;
  quantity: number;
  unit_price: number;
  /** A Operação do item gera financeiro (vale sem ordem; com ordem vale a linha casada). */
  generates_financial?: boolean;
  /** A Operação do item exige ordem de compra na entrada (ESP-08). */
  requires_order?: boolean;
  decision?: EntryDecision | null;
}

export interface EntryOrderInput {
  provider_uuid: string;
  /** Ordem cancelada (ESP-19, regra 10). */
  cancelled: boolean;
  lines: ReceivingLine[];
  /** Notas já vinculadas à ordem. */
  existing: { number: string; series: string }[];
}

export interface EntryConferenceInput {
  invoice: { provider_uuid: string; number: string; series: string };
  /** O documento já foi lançado (ESP-18, regra 3; ESP-19, regra 10). */
  launched: boolean;
  /** Ordem vinculada; `null` = sem ordem (despesa direta, quando a Operação não exige). */
  order: EntryOrderInput | null;
  items: EntryItemInput[];
  tolerance?: number;
}

export interface EntryConferenceRow {
  key: string;
  /** Linha da ordem casada; `null` = sem ordem ou sem linha. */
  line: ReceivingLine | null;
  /** Saldo da linha antes desta nota. */
  balance: number;
  price_diff_percent: number | null;
  divergences: EntryDivergence[];
  /** Decisões possíveis (vazio = o item não pede decisão). */
  options: EntryDecision[];
  /** A decisão tomada, quando é uma das possíveis. */
  decision: EntryDecision | null;
  status: EntryRowStatus;
  /**
   * O item entra no destino e no valor. Sem "Recusar o item" (04/12/2026, presunção 10), todo item entra; o campo
   * fica para quando o especialista fiscal decidir a recusa parcial (PF7-2).
   */
  enters: boolean;
  /** Quanto baixa da linha da ordem (nunca passa do saldo). */
  receive: number;
}

export type EntryBlockReason =
  | 'launched'
  | 'supplier'
  | 'orderCancelled'
  | 'duplicate'
  | 'orderRequired'
  | 'noProduct'
  | 'undecided'
  | 'adjust'
  | 'empty';

export interface EntryConference {
  rows: EntryConferenceRow[];
  /** O primeiro motivo de bloqueio, na ordem do tipo `EntryBlockReason`. */
  block_reason: EntryBlockReason | null;
  blocked: boolean;
  /** Quanto baixa de cada linha da ordem (por uuid da linha). */
  receive: Record<string, number>;
  /** Valor da nota: os itens que entram e geram financeiro (PR-8). */
  value: number;
  /** Itens com divergência. */
  divergent: number;
  /** Itens com divergência ainda sem decisão. */
  undecided: number;
}

const ACCEPTABLE: EntryDecision[] = ['accept', 'adjust'];
const ADJUST_ONLY: EntryDecision[] = ['adjust'];

function entryRow(
  item: EntryItemInput,
  order: EntryOrderInput | null,
  byKey: Map<string, ReceivingLine>,
  used: Map<string, number>,
  tolerance: number
): EntryConferenceRow {
  const quantity = Number(item.quantity) || 0;
  const plain = { key: item.key, balance: 0, price_diff_percent: null, divergences: [], options: [], decision: null, receive: 0 };
  if (!item.product) return { ...plain, line: null, status: 'noProduct', enters: true };
  if (!order) return { ...plain, line: null, status: 'noOrder', enters: true };

  const line = byKey.get(invoiceMatchKey(item.product, item.operation_uuid)) ?? null;
  const divergences: EntryDivergence[] = [];
  let balance = 0;
  let available = 0;
  let diff: number | null = null;
  if (!line) {
    divergences.push('unmatched');
  } else {
    balance = lineBalance(line);
    const already = used.get(line.uuid) ?? 0;
    used.set(line.uuid, already + quantity);
    available = Math.max(0, balance - already);
    if (quantity > available) divergences.push(available > 0 ? 'quantity' : 'noBalance');
    diff = lineIsFinancial(line) ? priceDiffPercent(line.unit_price, Number(item.unit_price) || 0) : null;
    if (diff !== null && diff > tolerance) divergences.push('price');
  }
  const options: EntryDecision[] = !divergences.length
    ? []
    : divergences.includes('unmatched') || divergences.includes('noBalance')
      ? ADJUST_ONLY
      : ACCEPTABLE;
  const decision = item.decision && options.includes(item.decision) ? item.decision : null;
  const enters = true;
  const status: EntryRowStatus = divergences.length
    ? 'divergent'
    : diff !== null && diff < -tolerance
      ? 'priceBelow'
      : 'ok';
  return {
    key: item.key,
    line,
    balance,
    price_diff_percent: diff,
    divergences,
    options,
    decision,
    status,
    enters,
    receive: line && enters ? Math.min(quantity, available) : 0,
  };
}

/** Conferência da nota de entrada com a ordem (C-12), item a item, com as decisões. */
export function conferEntryInvoice(input: EntryConferenceInput): EntryConference {
  const tolerance = input.tolerance ?? ENTRY_PRICE_TOLERANCE_PERCENT;
  const order = input.order;
  const byKey = new Map<string, ReceivingLine>();
  (order?.lines ?? [])
    .filter((line) => !line.cancelled)
    .forEach((line) => {
      const key = invoiceMatchKey(line.product, line.operation_uuid);
      if (!byKey.has(key)) byKey.set(key, line);
    });
  const used = new Map<string, number>();
  const rows = input.items.map((item) => entryRow(item, order, byKey, used, tolerance));

  const receive: Record<string, number> = {};
  let value = 0;
  let entering = 0;
  rows.forEach((row, index) => {
    if (!row.enters) return;
    const item = input.items[index];
    const quantity = Number(item.quantity) || 0;
    if (quantity > 0) entering += 1;
    if (row.line && row.receive > 0) receive[row.line.uuid] = (receive[row.line.uuid] ?? 0) + row.receive;
    const financial = row.line ? lineIsFinancial(row.line) : item.generates_financial !== false;
    if (financial) value += quantity * (Number(item.unit_price) || 0);
  });

  const divergent = rows.filter((row) => row.divergences.length > 0).length;
  const undecided = rows.filter((row) => row.options.length > 0 && !row.decision).length;
  const supplier = !!order && order.provider_uuid !== input.invoice.provider_uuid;
  const duplicate =
    !!order && order.existing.some((doc) => sameDocument({ number: input.invoice.number, series: input.invoice.series }, doc));
  const orderRequired = !order && input.items.some((item) => item.requires_order);
  const reasons: [boolean, EntryBlockReason][] = [
    [input.launched, 'launched'],
    [supplier, 'supplier'],
    [!!order?.cancelled, 'orderCancelled'],
    [duplicate, 'duplicate'],
    [orderRequired, 'orderRequired'],
    [rows.some((row) => row.status === 'noProduct'), 'noProduct'],
    [undecided > 0, 'undecided'],
    [rows.some((row) => row.decision === 'adjust'), 'adjust'],
    [entering === 0, 'empty'],
  ];
  const block_reason = reasons.find(([hit]) => hit)?.[1] ?? null;
  const blocked = block_reason !== null;
  return {
    rows,
    block_reason,
    blocked,
    receive,
    value: round2(value),
    divergent,
    undecided,
  };
}
