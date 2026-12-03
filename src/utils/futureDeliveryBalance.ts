// src/utils/futureDeliveryBalance.ts
// -----------------------------------------------------------------------------
// Entrega futura e simples remessa (T-27, ESP-20; onda F8 da fila fiscal, 03/12/2026). Regra pura, sem React; a
// MESMA na tela (nota de entrada e painel do saldo) e no simulador (`mocks/dev-api/handlers/futureDeliveryDemo.ts`;
// critério geral 11: mesma recusa, mesma frase).
//
//   - A nota de entrega futura abre um saldo a receber por item: comprado, recebido e saldo (C-17).
//   - A simples remessa só entra vinculada a uma entrega futura em aberto, do mesmo fornecedor e do mesmo produto,
//     com saldo; o sistema propõe a mais antiga com saldo (ESP-20, regra 2). Sem entrega futura, ou acima do saldo,
//     é bloqueada (regra 3).
//   - O saldo nunca fica negativo (regra 7): aplicar a remessa confere de novo; acima do saldo, não aplica.
//   - Saldo zero conclui a entrega futura (regra 5). Encerrar o saldo à mão exige permissão e motivo (regra 6).
//   - Safra pela data de emissão: julho a junho (premissa PF8-7, em `entrega-futura.md`).
// -----------------------------------------------------------------------------

export type FutureDeliveryStatus = 'open' | 'concluded' | 'closed';

/** Tamanho máximo do motivo do encerramento. */
export const FUTURE_DELIVERY_REASON_MAX = 255;

const round3 = (value: number) => Math.round((Number(value) || 0) * 1000) / 1000;

const plain = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

const sameProduct = (a: string | null | undefined, b: string | null | undefined) => !!a && !!b && plain(a) === plain(b);

export interface FutureDeliveryItemFacts {
  key: string;
  product: string;
  unit: string;
  purchased: number;
  received: number;
}

export interface FutureDeliveryFacts {
  uuid: string;
  /** Rótulo da nota de entrega futura (ex.: "NF-e 8801 série 1"). */
  label: string;
  supplier_uuid: string | null;
  issued_at: string;
  status: FutureDeliveryStatus;
  items: FutureDeliveryItemFacts[];
}

/** Saldo do item: comprado − recebido, nunca negativo. */
export function deliveryItemBalance(item: Pick<FutureDeliveryItemFacts, 'purchased' | 'received'>): number {
  return Math.max(0, round3(item.purchased - item.received));
}

/** Saldo da entrega futura somado (na unidade de cada item; usado só para "tem saldo?"). */
export function deliveryHasBalance(delivery: Pick<FutureDeliveryFacts, 'items'>): boolean {
  return delivery.items.some((item) => deliveryItemBalance(item) > 0);
}

/** Situação depois de receber: saldo zero conclui; encerrada continua encerrada. */
export function deliveryStatusAfter(delivery: Pick<FutureDeliveryFacts, 'status' | 'items'>): FutureDeliveryStatus {
  if (delivery.status === 'closed') return 'closed';
  return deliveryHasBalance(delivery) ? 'open' : 'concluded';
}

/** Item da entrega futura com o produto; `null` quando não tem. */
export function deliveryItemFor(delivery: Pick<FutureDeliveryFacts, 'items'>, product: string | null): FutureDeliveryItemFacts | null {
  return delivery.items.find((item) => sameProduct(item.product, product)) ?? null;
}

/** A entrega futura serve à remessa: em aberto, mesmo fornecedor, mesmo produto e com saldo nele. */
export function deliveryServes(delivery: FutureDeliveryFacts, supplierUuid: string | null, product: string | null): boolean {
  if (delivery.status !== 'open' || !supplierUuid || delivery.supplier_uuid !== supplierUuid) return false;
  const item = deliveryItemFor(delivery, product);
  return !!item && deliveryItemBalance(item) > 0;
}

/** Entregas futuras que servem à remessa, da mais antiga para a mais nova. */
export function deliveriesFor(
  deliveries: readonly FutureDeliveryFacts[],
  supplierUuid: string | null,
  product: string | null
): FutureDeliveryFacts[] {
  return deliveries
    .filter((delivery) => deliveryServes(delivery, supplierUuid, product))
    .sort((a, b) => a.issued_at.localeCompare(b.issued_at) || a.label.localeCompare(b.label));
}

/** A entrega futura proposta para a remessa (ESP-20, regra 2): a mais antiga com saldo. */
export function proposeFutureDelivery(
  deliveries: readonly FutureDeliveryFacts[],
  supplierUuid: string | null,
  product: string | null
): string | null {
  return deliveriesFor(deliveries, supplierUuid, product)[0]?.uuid ?? null;
}

// ---- conferência da remessa ------------------------------------------------------------------------------------

export interface ShipmentLine {
  key: string;
  product: string | null;
  unit: string;
  quantity: number;
  /** Entrega futura escolhida (ou proposta). */
  delivery_uuid: string | null;
}

export type ShipmentProblem =
  | { code: 'noDelivery'; key: string; product: string }
  | { code: 'overBalance'; key: string; product: string; quantity: number; balance: number; unit: string; delivery: string };

/** Quanto cada remessa baixa de cada entrega futura (o que o simulador aplica). */
export interface ShipmentReceive {
  key: string;
  delivery_uuid: string;
  item_key: string;
  quantity: number;
}

/**
 * Confere as linhas de remessa de uma nota: cada uma precisa de entrega futura que sirva (mesmo fornecedor e
 * produto, em aberto, com saldo); duas linhas do mesmo produto somam contra o mesmo saldo.
 */
export function shipmentCheck(
  lines: readonly ShipmentLine[],
  deliveries: readonly FutureDeliveryFacts[],
  supplierUuid: string | null
): { problems: ShipmentProblem[]; receive: ShipmentReceive[] } {
  const problems: ShipmentProblem[] = [];
  const receive: ShipmentReceive[] = [];
  const used = new Map<string, number>();
  for (const line of lines) {
    const product = line.product ?? '';
    const delivery = line.delivery_uuid ? deliveries.find((candidate) => candidate.uuid === line.delivery_uuid) : undefined;
    if (!delivery || !deliveryServes(delivery, supplierUuid, line.product)) {
      problems.push({ code: 'noDelivery', key: line.key, product });
      continue;
    }
    const item = deliveryItemFor(delivery, line.product) as FutureDeliveryItemFacts;
    const slot = `${delivery.uuid}:${item.key}`;
    const already = used.get(slot) ?? 0;
    const balance = Math.max(0, round3(deliveryItemBalance(item) - already));
    if (round3(line.quantity) > balance) {
      problems.push({
        code: 'overBalance',
        key: line.key,
        product,
        quantity: round3(line.quantity),
        balance,
        unit: item.unit || line.unit,
        delivery: delivery.label,
      });
      continue;
    }
    used.set(slot, round3(already + line.quantity));
    receive.push({ key: line.key, delivery_uuid: delivery.uuid, item_key: item.key, quantity: round3(line.quantity) });
  }
  return { problems, receive };
}

/**
 * Aplica a remessa a uma entrega futura. O saldo nunca fica negativo: acima do saldo, não aplica (devolve o
 * problema). Saldo zero conclui.
 */
export function applyShipment<T extends FutureDeliveryFacts>(
  delivery: T,
  lines: readonly { item_key: string; quantity: number }[]
): { delivery: T; concluded: boolean } | { error: 'overBalance' | 'notOpen' } {
  if (delivery.status !== 'open') return { error: 'notOpen' };
  const items = delivery.items.map((item) => ({ ...item }));
  for (const line of lines) {
    const item = items.find((candidate) => candidate.key === line.item_key);
    if (!item || round3(line.quantity) > deliveryItemBalance(item)) return { error: 'overBalance' };
    item.received = round3(item.received + line.quantity);
  }
  const next = { ...delivery, items } as T;
  const status = deliveryStatusAfter(next);
  return { delivery: { ...next, status } as T, concluded: status === 'concluded' };
}

// ---- encerrar o saldo ------------------------------------------------------------------------------------------

export type CloseDeliveryProblem = 'notOpen' | 'permission' | 'reason' | 'reasonLength';

/** Encerrar o saldo à mão: só a aberta, com permissão e motivo (ESP-20, regra 6). */
export function closeDeliveryProblem(input: {
  status: FutureDeliveryStatus;
  allowed: boolean;
  reason: string;
}): CloseDeliveryProblem | null {
  if (input.status !== 'open') return 'notOpen';
  if (!input.allowed) return 'permission';
  const reason = input.reason.trim();
  if (!reason) return 'reason';
  if (reason.length > FUTURE_DELIVERY_REASON_MAX) return 'reasonLength';
  return null;
}

// ---- safra e textos --------------------------------------------------------------------------------------------

/** Safra pela data de emissão: julho a junho ("Safra 2026/2027" para 05/10/2026). */
export function harvestOf(ymd: string): string {
  const year = Number(ymd.slice(0, 4));
  const month = Number(ymd.slice(5, 7));
  const start = month >= 7 ? year : year - 1;
  return `Safra ${start}/${start + 1}`;
}

export interface FutureDeliveryBlockText {
  reason: string;
  nextStep: string;
}

export interface FutureDeliveryProblemTexts {
  noDelivery: FutureDeliveryBlockText;
  overBalance: FutureDeliveryBlockText;
  close: Record<CloseDeliveryProblem, string>;
}

const fill = (template: string, params: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (whole, name: string) => (params[name] === undefined ? whole : String(params[name])));

/** Motivo e próximo passo da remessa bloqueada (C-16). `quantity` formata a quantidade como a tela. */
export function shipmentProblemText(
  problem: ShipmentProblem,
  texts: FutureDeliveryProblemTexts,
  quantity: (value: number) => string = (value) => String(value)
): FutureDeliveryBlockText {
  if (problem.code === 'noDelivery')
    return { reason: fill(texts.noDelivery.reason, { product: problem.product }), nextStep: texts.noDelivery.nextStep };
  return {
    reason: fill(texts.overBalance.reason, {
      product: problem.product,
      quantity: quantity(problem.quantity),
      balance: quantity(problem.balance),
      unit: problem.unit,
      delivery: problem.delivery,
    }),
    nextStep: texts.overBalance.nextStep,
  };
}

/** A frase da recusa do encerramento. */
export function closeDeliveryProblemText(problem: CloseDeliveryProblem, texts: FutureDeliveryProblemTexts): string {
  return fill(texts.close[problem], { max: FUTURE_DELIVERY_REASON_MAX });
}
