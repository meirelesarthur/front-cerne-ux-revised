// src/pages/Administrativo/Cotacoes/prototype/quotationAward.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (Onda 4, 01/12/2026) — "Finalizar e gerar ordens" da Cotação: a
// partir do mapa de cotações (`buildQuotationMap`), o comprador escolhe o
// fornecedor de cada item (sugestão: o menor preço do item) e nasce UMA Ordem
// por fornecedor escolhido, com o PREÇO COTADO (não o valor da Solicitação).
// O agrupamento por fornecedor reaproveita `buildGenerateOrdersPayload`
// (`Solicitacao/prototype/generateOrders.ts`, a regra do antigo "Gerar ordens").
// Regra pura, testada.
// -----------------------------------------------------------------------------

import { buildGenerateOrdersPayload } from '../../Solicitacao/prototype/generateOrders';
import type { QuotationMap } from '../../Solicitacao/prototype/quotationMap';

/** Fornecedor escolhido em cada item (uuid da resposta do fornecedor; `null` = item fica sem ordem). */
export type AwardChoices = Record<string, string | null>;

/** Quem pode ganhar o item: respondeu e cotou o item; do menor para o maior preço. */
export function awardOptions(map: QuotationMap, itemUuid: string): { uuid: string; name: string; price: number }[] {
  const index = map.items.findIndex((item) => item.uuid === itemUuid);
  if (index < 0) return [];
  return map.suppliers
    .filter((s) => s.received && s.prices[index] !== null && s.prices[index] !== undefined)
    .map((s) => ({ uuid: s.uuid, name: s.name, price: s.prices[index] as number }))
    .sort((a, b) => a.price - b.price);
}

/** Sugestão: cada item com quem cobra menos (`null` quando ninguém cotou o item). */
export function suggestAward(map: QuotationMap): AwardChoices {
  return Object.fromEntries(map.items.map((item) => [item.uuid, map.cheapest[item.uuid]?.supplierUuid ?? null]));
}

export interface AwardOrderItem {
  item_uuid: string;
  quantity: number;
  unit_price: number;
}

/** Uma Ordem a gerar: o fornecedor (pela resposta dele) e os itens com o preço cotado. */
export interface AwardOrder {
  quotation_uuid: string;
  supplier_name: string;
  items: AwardOrderItem[];
  total: number;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Agrupa as escolhas por fornecedor: uma Ordem para cada um, com o preço que ele cotou. */
export function buildAwardOrders(map: QuotationMap, choices: AwardChoices): AwardOrder[] {
  const rows = map.items.map((item) => ({
    item_uuid: item.uuid,
    quantity: item.quantity,
    provider_uuid: choices[item.uuid] ?? null,
  }));
  return buildGenerateOrdersPayload(rows).orders.map((order) => {
    const supplier = map.suppliers.find((s) => s.uuid === order.provider_uuid);
    const items = order.items.map((row) => {
      const index = map.items.findIndex((item) => item.uuid === row.item_uuid);
      return { ...row, unit_price: supplier?.prices[index] ?? 0 };
    });
    return {
      quotation_uuid: order.provider_uuid,
      supplier_name: supplier?.name ?? '',
      items,
      total: round2(items.reduce((sum, row) => sum + row.quantity * row.unit_price, 0)),
    };
  });
}

export type AwardError = 'empty' | 'notQuoted';

/** Confere: ao menos um item com fornecedor e cada escolhido cotou mesmo aquele item. */
export function validateAward(map: QuotationMap, choices: AwardChoices): AwardError | null {
  const chosen = map.items.filter((item) => choices[item.uuid]);
  if (chosen.length === 0) return 'empty';
  const quotedByChoice = chosen.every((item) =>
    awardOptions(map, item.uuid).some((option) => option.uuid === choices[item.uuid])
  );
  return quotedByChoice ? null : 'notQuoted';
}

/** Itens que ficam sem ordem (ninguém escolhido). */
export function itemsWithoutAward(map: QuotationMap, choices: AwardChoices): number {
  return map.items.filter((item) => !choices[item.uuid]).length;
}

export function awardTotal(orders: AwardOrder[]): number {
  return round2(orders.reduce((sum, order) => sum + order.total, 0));
}
