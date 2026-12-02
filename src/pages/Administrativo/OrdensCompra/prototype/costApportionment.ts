// src/pages/Administrativo/OrdensCompra/prototype/costApportionment.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (decisões do dono de 02/12/2026; não portar enquanto a API não existir)
// — o RATEIO DO CUSTO na Ordem de compra (peça C-18 do Doc. 2 fiscal, regra da
// ESP-30), só para o que vira custo NA COMPRA (Q-22 / ESP-34):
//   - item SEM armazém e SERVIÇO: o rateio (categoria financeira, centro de custo
//     e percentual) nasce dos padrões, nesta ordem de origens (ESP-30, regra 5):
//     Operação (categoria padrão) → produto (ou o Serviço) → fornecedor →
//     categoria na fazenda. O centro de custo vem da FAZENDA da Ordem (o centro
//     padrão dela), nunca da Operação. Cada linha fecha 100%;
//   - item de ARMAZÉM: sem rateio na Ordem — o custo nasce na saída do estoque
//     (requisição ou apontamento);
//   - BONIFICAÇÃO (tipo que não gera financeiro): sem rateio (não há custo).
// A classificação Custeio/Investimento é só leitura, herdada da categoria
// (D-21), e a conta contábil é "definida pela categoria" (D-19 = A).
// Quem ajusta: o ORDENADOR DE DESPESAS que está na vez da aprovação (ESP-30,
// regra 7); os demais veem em leitura (`canAdjustApportionment`).
//
// Regras puras (sem React), testadas; usadas pelas telas e pelos dados de
// demonstração (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`).
// -----------------------------------------------------------------------------

import type { FinancialCategoryOption } from '@/pages/CadastrosBase/OperacoesFiscais/financialCategories';

/**
 * Onde nasce o custo da linha:
 *   - `purchase`: item sem armazém — custo na compra (rateio);
 *   - `service`: serviço — custo na compra (rateio);
 *   - `warehouse`: item de armazém — custo na saída do estoque (sem rateio na Ordem);
 *   - `bonus`: bonificação — não gera financeiro (sem rateio).
 */
export type LineCostMode = 'purchase' | 'service' | 'warehouse' | 'bonus';

/** O que a linha sabe para decidir onde nasce o custo. */
export interface CostLineFacts {
  /** O Tipo da operação da linha gera financeiro? (bonificação recebida não gera). */
  generates_financial: boolean;
  /** Produto ou serviço do Tipo da operação da linha. */
  item_kind: 'produto' | 'servico' | 'ambos' | null;
  /** O produto entra em armazém? `null` = a linha não tem produto cadastrado (descrição livre). */
  product_warehouse: boolean | null;
  /**
   * Premissa (02/12/2026): sem produto cadastrado, vale o Tipo da operação — "Movimenta estoque" Sim
   * (ex.: Compra de insumos) conta como item de armazém; Não (ex.: Compra para consumo), sem armazém.
   */
  operation_moves_stock: boolean;
}

export function lineCostMode(facts: CostLineFacts): LineCostMode {
  if (!facts.generates_financial) return 'bonus';
  if (facts.item_kind === 'servico') return 'service';
  const warehouse = facts.product_warehouse ?? facts.operation_moves_stock;
  return warehouse ? 'warehouse' : 'purchase';
}

/** A linha vira custo na compra (e tem rateio na Ordem)? Só item sem armazém e serviço. */
export function costInPurchase(mode: LineCostMode): boolean {
  return mode === 'purchase' || mode === 'service';
}

/** Categoria financeira com a classificação (D-21). */
export type CategoryRef = FinancialCategoryOption;

export interface CostCenterRef {
  uuid: string;
  name: string;
}

/** De onde veio a categoria padrão (ESP-30, regra 5). */
export type CategoryOrigin = 'operation' | 'product' | 'service' | 'provider' | 'farm';

/** Origem mostrada em cada divisão: o padrão de onde veio, ou "ajustado" (pelo ordenador). */
export type ApportionmentOrigin = CategoryOrigin | 'adjusted';

/** Ordem das origens (ESP-30, regra 5): Operação → produto (ou Serviço) → fornecedor → categoria na fazenda. */
export const CATEGORY_ORIGIN_ORDER: readonly ('operation' | 'item' | 'provider' | 'farm')[] = [
  'operation',
  'item',
  'provider',
  'farm',
];

/** Padrões disponíveis para a linha. No protótipo, fornecedor e categoria na fazenda ainda não existem. */
export interface CategorySources {
  operation?: CategoryRef | null;
  /** O produto da linha (item) ou o Serviço (linha de serviço), com a categoria padrão dele. */
  item?: { kind: 'product' | 'service'; category: CategoryRef | null } | null;
  provider?: CategoryRef | null;
  farm?: CategoryRef | null;
}

/** A primeira categoria que existir na ordem das origens; `null` = nenhum padrão. */
export function defaultCategory(sources: CategorySources): { category: CategoryRef; origin: CategoryOrigin } | null {
  for (const slot of CATEGORY_ORIGIN_ORDER) {
    if (slot === 'operation' && sources.operation) return { category: sources.operation, origin: 'operation' };
    if (slot === 'item' && sources.item?.category) return { category: sources.item.category, origin: sources.item.kind };
    if (slot === 'provider' && sources.provider) return { category: sources.provider, origin: 'provider' };
    if (slot === 'farm' && sources.farm) return { category: sources.farm, origin: 'farm' };
  }
  return null;
}

/** Uma divisão do rateio da linha: categoria, centro de custo e a parte (percentual). */
export interface ApportionmentRow {
  category: CategoryRef | null;
  cost_center: CostCenterRef | null;
  percent: number;
  /** `null` = a linha não tem categoria padrão (alguém precisa escolher). */
  origin: ApportionmentOrigin | null;
}

export const APPORTIONMENT_TOTAL = 100;

/**
 * Rateio que nasce na linha: uma divisão de 100% com a categoria padrão (pela ordem das origens) e o
 * centro de custo padrão da FAZENDA da Ordem. Linha que não vira custo na compra: sem rateio.
 */
export function defaultApportionment(
  mode: LineCostMode,
  sources: CategorySources,
  farmCostCenter: CostCenterRef | null
): ApportionmentRow[] {
  if (!costInPurchase(mode)) return [];
  const found = defaultCategory(sources);
  return [
    {
      category: found?.category ?? null,
      cost_center: farmCostCenter,
      percent: APPORTIONMENT_TOTAL,
      origin: found?.origin ?? null,
    },
  ];
}

const round2 = (value: number) => Math.round(value * 100) / 100;

export type ApportionmentError = 'empty' | 'category' | 'costCenter' | 'percent' | 'sum';

export interface ApportionmentCheck {
  /** Soma dos percentuais. */
  total: number;
  /** O que falta (> 0) ou passou (< 0) para fechar 100%. */
  diff: number;
  error: ApportionmentError | null;
  /** Divisão (base 0) com o erro (categoria, centro ou percentual); `null` nos erros da linha inteira. */
  rowIndex: number | null;
}

/**
 * Regra única de fechamento (ESP-30, regras 1, 2 e 10), por LINHA da Ordem: ao menos uma divisão; cada
 * uma com categoria, centro de custo e percentual maior que zero; a soma fecha 100%. O erro aponta a
 * divisão e a diferença; nada é ajustado em silêncio.
 */
export function checkApportionment(
  rows: Pick<ApportionmentRow, 'category' | 'cost_center' | 'percent'>[]
): ApportionmentCheck {
  const total = round2(rows.reduce((sum, row) => sum + (Number(row.percent) || 0), 0));
  const diff = round2(APPORTIONMENT_TOTAL - total);
  const fail = (error: ApportionmentError, rowIndex: number | null): ApportionmentCheck => ({ total, diff, error, rowIndex });
  if (rows.length === 0) return fail('empty', null);
  const noCategory = rows.findIndex((row) => !row.category);
  if (noCategory >= 0) return fail('category', noCategory);
  const noCenter = rows.findIndex((row) => !row.cost_center);
  if (noCenter >= 0) return fail('costCenter', noCenter);
  const noPercent = rows.findIndex((row) => !(Number(row.percent) > 0));
  if (noPercent >= 0) return fail('percent', noPercent);
  if (diff !== 0) return fail('sum', null);
  return { total, diff, error: null, rowIndex: null };
}

/**
 * Valor de cada divisão (o total da linha × o percentual), em centavos; com a soma em 100%, a última
 * divisão leva a sobra do arredondamento e os valores fecham o total da linha.
 */
export function apportionmentValues(lineTotal: number, rows: Pick<ApportionmentRow, 'percent'>[]): number[] {
  const values = rows.map((row) => round2((lineTotal * (Number(row.percent) || 0)) / APPORTIONMENT_TOTAL));
  const percents = round2(rows.reduce((sum, row) => sum + (Number(row.percent) || 0), 0));
  if (rows.length > 0 && percents === APPORTIONMENT_TOTAL) {
    const others = values.slice(0, -1).reduce((sum, value) => sum + value, 0);
    values[values.length - 1] = round2(lineTotal - others);
  }
  return values;
}

/** O rateio mudou? (categoria, centro e percentual, na ordem). Serve para marcar "ajustado". */
export function sameApportionment(
  a: Pick<ApportionmentRow, 'category' | 'cost_center' | 'percent'>[],
  b: Pick<ApportionmentRow, 'category' | 'cost_center' | 'percent'>[]
): boolean {
  if (a.length !== b.length) return false;
  return a.every(
    (row, index) =>
      row.category?.uuid === b[index].category?.uuid &&
      row.cost_center?.uuid === b[index].cost_center?.uuid &&
      round2(Number(row.percent) || 0) === round2(Number(b[index].percent) || 0)
  );
}

/**
 * Quem ajusta o rateio na aprovação (ESP-30, regra 7; decisão do dono de 02/12/2026): o aprovador ATIVO
 * que é ORDENADOR DE DESPESAS (ficha do Aprovador) e está NA VEZ de decidir. Os demais veem em leitura.
 */
export function canAdjustApportionment(
  approver: { active: boolean; expense_organizer: boolean } | null | undefined,
  inTurn: boolean
): boolean {
  return !!approver && approver.active && approver.expense_organizer && inTurn;
}

/** Linha com rateio como as telas leem (Ordem e Cotação). */
export interface CostLineView {
  /** Item da Ordem (ou, na Cotação, o item do pedido). */
  uuid: string;
  name: string;
  operation: { uuid: string; name: string } | null;
  /** Valor da linha (quantidade × unitário). */
  total: number;
  cost_mode: LineCostMode;
  apportionment: ApportionmentRow[];
  /** Ajustado pelo ordenador de despesas na aprovação (quem e quando). */
  adjusted?: { by: { uuid: string; name: string }; at: string } | null;
}
