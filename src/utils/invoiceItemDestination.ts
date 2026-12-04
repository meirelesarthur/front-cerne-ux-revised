// src/utils/invoiceItemDestination.ts
// -----------------------------------------------------------------------------
// Destino do item da nota de entrada e QUANDO ele entra no custo (ESP-19, regra 6 e aceite 5; ESP-34, regras 1 a 3
// e aceite 6; onda F7a da fila fiscal, 03/12/2026). Regra pura, sem React; a mesma da tela e do simulador.
//
//   - O destino vem do TIPO DO PRODUTO (ESP-03), nunca de um "gera estoque?" item a item:
//       imobilizado → patrimônio; serviço → despesa;
//       insumo, uso e consumo e produção própria (~~revenda~~ saiu em 04/12/2026, presunção 5) → estoque quando o
//       produto fica em armazém, despesa
//       quando não fica (ex.: diesel consumido direto no tanque da máquina).
//   - Sem produto cadastrado (linha de serviço da ordem só com descrição), vale o Tipo da Operação: serviço →
//     despesa; produto → estoque se o tipo movimenta estoque (mesma premissa de `lineCostMode`, da Ordem).
//   - Custo: o item de estoque "fica em estoque e entra no custo quando sair"; a despesa "entra no custo agora";
//     o imobilizado vai para o patrimônio (premissa PF7-3: não é custo da compra nem da saída).
//   - Armazém só para o item de estoque. O rateio da nota (C-18) cobre o que NÃO vai para o estoque; os itens de
//     estoque aparecem à parte, e as partes somam o total (ESP-34, regra 3).
// -----------------------------------------------------------------------------

import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';

export type ItemDestination = 'stock' | 'asset' | 'expense';

/** Quando o item entra no custo: agora, na saída do estoque, ou não é custo (vai para o patrimônio). */
export type ItemCostTiming = 'now' | 'onExit' | 'asset';

export interface ItemDestinationFacts {
  /** Tipo de produto fiscal; `null` = sem produto cadastrado. */
  product_type: FiscalProductType | null;
  /** O produto fica em armazém; `null` = sem produto cadastrado. */
  product_warehouse: boolean | null;
  /** "Produto ou serviço" do Tipo da Operação do item. */
  operation_item_kind: 'produto' | 'servico' | 'ambos' | null;
  /** O Tipo da Operação movimenta estoque. */
  operation_moves_stock: boolean;
}

/** Destino do item pelo tipo do produto (ESP-19, regra 6). */
export function itemDestination(facts: ItemDestinationFacts): ItemDestination {
  if (facts.product_type === 'imobilizado') return 'asset';
  if (facts.product_type === 'servico') return 'expense';
  if (facts.product_type) return facts.product_warehouse ? 'stock' : 'expense';
  if (facts.operation_item_kind === 'servico') return 'expense';
  return facts.operation_moves_stock ? 'stock' : 'expense';
}

/** Quando entra no custo (ESP-34, regra 2): decorre do destino, o usuário não escolhe. */
export function itemCostTiming(destination: ItemDestination): ItemCostTiming {
  if (destination === 'stock') return 'onExit';
  if (destination === 'asset') return 'asset';
  return 'now';
}

/** O armazém é informado só para o item de estoque. */
export function destinationNeedsWarehouse(destination: ItemDestination): boolean {
  return destination === 'stock';
}

/** O item entra no rateio da nota (C-18): tudo o que não vai para o estoque (mesma regra da Ordem). */
export function destinationInApportionment(destination: ItemDestination): boolean {
  return destination !== 'stock';
}

export interface DestinationPart {
  destination: ItemDestination;
  /** Valor do item que gera financeiro (a bonificação entra com zero). */
  value: number;
}

export interface DestinationTotals {
  stock: number;
  asset: number;
  expense: number;
  /** O que o rateio cobre (despesa + patrimônio). */
  apportioned: number;
  total: number;
}

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100;

/** As partes da nota por destino: estoque à parte, o resto no rateio; somam o total (ESP-34, regra 3). */
export function destinationTotals(parts: DestinationPart[]): DestinationTotals {
  const sum = (destination: ItemDestination) =>
    round2(parts.filter((part) => part.destination === destination).reduce((acc, part) => acc + (Number(part.value) || 0), 0));
  const stock = sum('stock');
  const asset = sum('asset');
  const expense = sum('expense');
  return { stock, asset, expense, apportioned: round2(asset + expense), total: round2(stock + asset + expense) };
}

/** Itens de estoque sem armazém (os que impedem confirmar), pela chave do item. */
export function missingWarehouses(items: { key: string; destination: ItemDestination; warehouse_uuid: string | null; enters: boolean }[]): string[] {
  return items
    .filter((item) => item.enters && destinationNeedsWarehouse(item.destination) && !item.warehouse_uuid)
    .map((item) => item.key);
}
