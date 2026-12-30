// src/utils/supplierGroups.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (decisão do dono de 08/12/2026) — perfil Simples, "Aceitar e cotar":
// o sistema agrupa os itens da Solicitação pelo FORNECEDOR PADRÃO de cada
// produto (ficha do produto, D-50) e cada grupo vira uma Ordem. Regras puras,
// testadas; usadas pela tela e pelos dados de demonstração.
//
//   - Item cujo produto não tem fornecedor padrão cai em "Sem fornecedor
//     definido" e precisa ser atribuído antes de aceitar.
//   - Dá para mover itens entre fornecedores, atribuir todos os pendentes a um
//     fornecedor ou pôr o mesmo fornecedor em todos.
//   - "Aceitar e gerar N ordens" só libera sem item pendente e, desde 29/12/2026
//     (front oficial), com o preço unitário de cada item maior que zero.
//   - Premissa de 02/12/2026: o grupo de MAIOR valor mantém o código da
//     Solicitação; os outros viram "-2", "-3"… (~~mostrado como "Ordem
//     prevista"~~, saiu da tela em 29/12/2026).
//   - Um fornecedor e poucos itens: diálogo pequeno; a partir de 8 itens ou de
//     2 grupos, painel lateral largo (`acceptLayout`).
// -----------------------------------------------------------------------------

import { childCode, splitOrdersBySupplier } from '@/pages/Administrativo/OrdensCompra/prototype/purchaseStage';

export interface GroupableItem {
  uuid: string;
  name: string;
  quantity: number;
  /** Valor do item na Solicitação (quantidade × preço). */
  amount: number;
  /** Fornecedor padrão do produto; `null` = o produto não tem. */
  defaultSupplierUuid: string | null;
}

/** Fornecedor de cada item (`null` = sem fornecedor definido). */
export type SupplierAssignment = Record<string, string | null>;

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Ponto de partida: cada item com o fornecedor padrão do produto. */
export function defaultAssignment(items: GroupableItem[]): SupplierAssignment {
  return Object.fromEntries(items.map((item) => [item.uuid, item.defaultSupplierUuid]));
}

export interface SupplierGroup {
  /** `null` = "Sem fornecedor definido". */
  supplierUuid: string | null;
  items: GroupableItem[];
  total: number;
  /** Código da Ordem prevista; `null` no grupo sem fornecedor (não vira Ordem). */
  code: string | null;
}

/**
 * Os grupos: um por fornecedor, do maior para o menor valor (o maior mantém o código do pedido; os outros,
 * "-2", "-3"…), e por último o grupo "Sem fornecedor definido", quando há item pendente.
 */
export function groupBySupplier(items: GroupableItem[], assignment: SupplierAssignment, code: string): SupplierGroup[] {
  const bySupplier = new Map<string | null, GroupableItem[]>();
  items.forEach((item) => {
    const supplier = assignment[item.uuid] ?? null;
    bySupplier.set(supplier, [...(bySupplier.get(supplier) ?? []), item]);
  });
  const groupOf = (supplierUuid: string | null, rows: GroupableItem[]) => ({
    supplierUuid,
    items: rows,
    total: round2(rows.reduce((sum, item) => sum + item.amount, 0)),
  });
  const withSupplier = [...bySupplier.entries()]
    .filter(([supplier]) => supplier !== null)
    .map(([supplier, rows]) => groupOf(supplier, rows));
  const { main, children } = splitOrdersBySupplier(withSupplier);
  const groups: SupplierGroup[] = main
    ? [{ ...main, code }, ...children.map(({ order, seq }) => ({ ...order, code: childCode(code, seq) }))]
    : [];
  const pending = bySupplier.get(null);
  if (pending?.length) groups.push({ ...groupOf(null, pending), code: null });
  return groups;
}

/** "Mover para outro fornecedor": os itens escolhidos passam para o fornecedor. */
export function moveItems(assignment: SupplierAssignment, itemUuids: string[], supplierUuid: string | null): SupplierAssignment {
  return { ...assignment, ...Object.fromEntries(itemUuids.map((uuid) => [uuid, supplierUuid])) };
}

/** "Atribuir todos a um fornecedor": só os itens sem fornecedor definido. */
export function assignPending(items: GroupableItem[], assignment: SupplierAssignment, supplierUuid: string): SupplierAssignment {
  return moveItems(
    assignment,
    items.filter((item) => !assignment[item.uuid]).map((item) => item.uuid),
    supplierUuid
  );
}

/** "Mesmo fornecedor para todos": todos os itens no mesmo fornecedor (uma Ordem só). */
export function assignAll(items: GroupableItem[], supplierUuid: string): SupplierAssignment {
  return Object.fromEntries(items.map((item) => [item.uuid, supplierUuid]));
}

/** Itens ainda sem fornecedor definido. */
export function pendingCount(items: GroupableItem[], assignment: SupplierAssignment): number {
  return items.filter((item) => !assignment[item.uuid]).length;
}

/** Quantas Ordens nascem (grupos com fornecedor). */
export function ordersCount(items: GroupableItem[], assignment: SupplierAssignment): number {
  return new Set(items.map((item) => assignment[item.uuid]).filter(Boolean)).size;
}

/** "Aceitar e gerar N ordens": há item e nenhum está pendente. */
export function canAcceptGroups(items: GroupableItem[], assignment: SupplierAssignment): boolean {
  return items.length > 0 && pendingCount(items, assignment) === 0;
}

/** A partir de quantos itens o diálogo pequeno dá lugar ao painel lateral. */
export const ACCEPT_PANEL_MIN_ITEMS = 8;

/**
 * Diálogo pequeno (um fornecedor e poucos itens, como antes) ou painel lateral largo: a partir de 8 itens ou de 2
 * grupos (dois fornecedores padrão, ou um fornecedor e itens sem fornecedor definido).
 */
export function acceptLayout(items: GroupableItem[]): 'dialog' | 'panel' {
  const groups = new Set(items.map((item) => item.defaultSupplierUuid ?? null)).size;
  return items.length >= ACCEPT_PANEL_MIN_ITEMS || groups >= 2 ? 'panel' : 'dialog';
}

/** Busca dentro do grupo, pelo nome do item (sem diferenciar maiúsculas e acentos). */
export function searchGroupItems(items: GroupableItem[], term: string): GroupableItem[] {
  const norm = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLocaleLowerCase('pt-BR');
  const wanted = norm(term.trim());
  return wanted ? items.filter((item) => norm(item.name).includes(wanted)) : items;
}

// ~~Operação por Ordem (`groupsNeedingOperation`)~~ — 29/12/2026 (front oficial): vale a Operação da Solicitação.

/** Preço unitário de cada item (29/12/2026, front oficial); `null` = ainda sem preço. */
export type SupplierPrices = Record<string, number | null>;

/** Ponto de partida: o preço que já está na Solicitação (valor do item ÷ quantidade), quando há. */
export function initialPrices(items: GroupableItem[]): SupplierPrices {
  return Object.fromEntries(
    items.map((item) => [item.uuid, item.amount > 0 && item.quantity > 0 ? round2(item.amount / item.quantity) : null])
  );
}

const hasPrice = (item: GroupableItem, prices: SupplierPrices) => (prices[item.uuid] ?? 0) > 0;

/** Os mesmos itens, com o valor pelo preço informado (0 = sem preço): os grupos somam por ele. */
export function pricedItems<T extends GroupableItem>(items: T[], prices: SupplierPrices): T[] {
  return items.map((item) => ({
    ...item,
    amount: hasPrice(item, prices) ? round2((prices[item.uuid] as number) * item.quantity) : 0,
  }));
}

/** Itens sem preço maior que zero: também travam o "Aceitar e gerar N ordens". */
export const missingPriceItems = <T extends GroupableItem>(items: T[], prices: SupplierPrices): T[] =>
  items.filter((item) => !hasPrice(item, prices));

/** Envio: cada fornecedor com os itens e o preço de cada um (o grupo sem fornecedor não vai). */
export const acceptGroupsPayload = (groups: SupplierGroup[], prices: SupplierPrices) =>
  groups
    .filter((group) => group.supplierUuid !== null)
    .map((group) => ({
      provider_uuid: group.supplierUuid as string,
      items: group.items.map((item) => ({ item_uuid: item.uuid, unit_price: prices[item.uuid] ?? 0 })),
    }));
