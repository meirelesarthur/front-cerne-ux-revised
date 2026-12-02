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
// "Parcialmente recebida" continua (`receiptState`), agora movida pela nota.
//
// Regras puras (sem React), testadas; usadas pelas telas e pelos dados de
// demonstração (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`).
// -----------------------------------------------------------------------------

import { type LineCostMode } from './costApportionment';
import { lineBalance, lineIsFinancial } from './purchaseOrderLines';

/** Premissa (02/12/2026): tolerância de preço da nota sobre o preço da ordem, em %. */
export const PRICE_TOLERANCE_PERCENT = 2;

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

/** Recebido de cada linha depois de baixar `receive` (nunca passa da quantidade pedida). */
export function applyReceipt<T extends Pick<ReceivingLine, 'uuid' | 'quantity' | 'received_quantity'>>(
  lines: T[],
  receive: Record<string, number>
): T[] {
  return lines.map((line) =>
    receive[line.uuid]
      ? { ...line, received_quantity: Math.min(line.quantity, line.received_quantity + receive[line.uuid]) }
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

export interface ConferenceInput {
  checked_by_uuid: string | null;
  checked_at: string;
  items: ConferenceItemInput[];
}

export type ConferenceError = 'person' | 'date' | 'items' | 'overBalance';

/**
 * Conferência válida: quem conferiu, a data e ao menos uma quantidade. A linha de serviço marcada
 * "concluir" não pode passar do saldo dela.
 */
export function validateConference(
  input: ConferenceInput,
  lines: (Pick<ReceivingLine, 'uuid' | 'quantity' | 'received_quantity' | 'cancelled'> & { cost_mode: LineCostMode })[]
): ConferenceError | null {
  if (!input.checked_by_uuid) return 'person';
  if (!input.checked_at) return 'date';
  if (!input.items.some((item) => (Number(item.quantity) || 0) > 0)) return 'items';
  const over = input.items.some((item) => {
    const line = lines.find((l) => l.uuid === item.item_uuid);
    return !!line && !!item.concludes && conferenceCanConclude(line.cost_mode) && (Number(item.quantity) || 0) > lineBalance(line);
  });
  return over ? 'overBalance' : null;
}

/**
 * O que a conferência baixa do saldo: SÓ as linhas de serviço marcadas "concluir" (serviço sem nota).
 * Produto nunca baixa pela conferência — quem baixa é a nota vinculada.
 */
export function conferenceReceipt(
  lines: (Pick<ReceivingLine, 'uuid' | 'quantity' | 'received_quantity' | 'cancelled'> & { cost_mode: LineCostMode })[],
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
