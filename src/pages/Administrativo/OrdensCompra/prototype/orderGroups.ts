// src/pages/Administrativo/OrdensCompra/prototype/orderGroups.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, novidade do front oficial) — cada linha da Ordem é
// baixada pelo documento do TIPO dela: produto pela NF-e, serviço pela NFS-e e
// frete pelo CT-e. O tipo vem do Tipo da operação da linha. Regras puras:
//   - saldo por tipo de documento, em R$ (só aparece com serviço ou frete);
//   - "Vincular CT-e": o valor do CT-e baixa as linhas de frete na proporção do
//     saldo de cada uma; acima do saldo, exige aceitar e fechar o frete;
//   - avulsa com produto e serviço vira DUAS ordens: a de produto fica com as
//     linhas de frete e as despesas, a de serviço ganha o código "-2" e cada
//     parcela é repartida na proporção do total a pagar de cada uma.
// Usadas pela tela e pelo simulador.
// -----------------------------------------------------------------------------

import { scaleInstallments } from './orderInstallments';
import { cancelledQuantity, lineBalance, type PurchaseOrderLine } from './purchaseOrderLines';

export type OrderLineGroup = 'product' | 'service' | 'freight';

export const ORDER_LINE_GROUPS: readonly OrderLineGroup[] = ['product', 'service', 'freight'];

/** O documento fiscal que baixa as linhas de cada tipo (sigla igual nos 3 idiomas). */
export const GROUP_DOCUMENT: Record<OrderLineGroup, string> = { product: 'NF-e', service: 'NFS-e', freight: 'CT-e' };

/** O tipo da linha pelas características do Tipo da operação dela. */
export function lineGroupOf(type: { is_service?: boolean; is_freight?: boolean } | null | undefined): OrderLineGroup {
  if (type?.is_freight) return 'freight';
  return type?.is_service ? 'service' : 'product';
}

export interface OrderGroupSummary {
  group: OrderLineGroup;
  ordered: number;
  received: number;
  canceled: number;
  balance: number;
}

type GroupedLine = PurchaseOrderLine & { group?: OrderLineGroup };

const round2 = (value: number) => Math.round(value * 100) / 100;
const round4 = (value: number) => Math.round(value * 10000) / 10000;

/** Pedido, recebido, cancelado e saldo em R$ de cada tipo que a Ordem tem. */
export function orderGroupSummaries(lines: GroupedLine[]): OrderGroupSummary[] {
  return ORDER_LINE_GROUPS.flatMap((group) => {
    const own = lines.filter((line) => (line.group ?? 'product') === group);
    if (own.length === 0) return [];
    const sum = (quantityOf: (line: GroupedLine) => number) =>
      round2(own.reduce((total, line) => total + quantityOf(line) * line.unit_price, 0));
    return [
      {
        group,
        ordered: sum((line) => line.quantity),
        received: sum((line) => line.received_quantity),
        canceled: sum(cancelledQuantity),
        balance: sum(lineBalance),
      },
    ];
  });
}

/** O quadro só aparece quando a Ordem tem serviço ou frete. */
export function showGroupBalance(groups: Pick<OrderGroupSummary, 'group'>[]): boolean {
  return groups.some((group) => group.group !== 'product');
}

/** Saldo em R$ das linhas de frete. */
export function freightBalanceOf(lines: GroupedLine[]): number {
  return round2(
    lines.filter((line) => line.group === 'freight').reduce((sum, line) => sum + lineBalance(line) * line.unit_price, 0)
  );
}

/** O CT-e passa do saldo do frete (tolerância de R$ 0,01)? */
export function cteAboveBalance(cteValue: number, freightBalance: number): boolean {
  return round2(round2(cteValue) - round2(freightBalance)) > 0.01;
}

/**
 * Quanto o CT-e baixa de cada linha de frete (por uuid): na proporção do saldo em R$ de cada uma. CT-e igual ou
 * acima do saldo fecha todas.
 */
export function allocateCte(cteValue: number, lines: (GroupedLine & { uuid: string })[]): Record<string, number> {
  const open = lines.filter((line) => line.group === 'freight' && lineBalance(line) > 0 && line.unit_price > 0);
  const total = freightBalanceOf(open);
  if (total <= 0 || !(cteValue > 0)) return {};
  const closes = cteValue >= total - 0.01;
  return Object.fromEntries(
    open.map((line) => {
      const balance = lineBalance(line);
      return [line.uuid, closes ? balance : Math.min(balance, round4((balance * cteValue) / total))];
    })
  );
}

// ---- Avulsa com produto e serviço: duas ordens -----------------------------------------------------------------

export interface StandaloneSplitPart {
  group: 'product' | 'service';
  /** Posições dos itens (as do envio) que vão para esta ordem. */
  indexes: number[];
}

/** As ordens que a avulsa gera: uma ou, com produto e serviço, a de produto (com o frete) e a de serviço. */
export function splitStandaloneLines(groups: OrderLineGroup[]): StandaloneSplitPart[] {
  const service = groups.flatMap((group, index) => (group === 'service' ? [index] : []));
  const goods = groups.flatMap((group, index) => (group === 'service' ? [] : [index]));
  if (service.length === 0 || goods.length === 0) {
    return [{ group: goods.length === 0 && service.length > 0 ? 'service' : 'product', indexes: groups.map((_, index) => index) }];
  }
  return [
    { group: 'product', indexes: goods },
    { group: 'service', indexes: service },
  ];
}

/** Reparte cada parcela na proporção do total a pagar da ordem de produto; os vencimentos não mudam. */
export function splitInstallments<T extends { seq: number; value: number }>(rows: T[], goodsTotal: number): [T[], T[]] {
  const scaled = scaleInstallments(rows, goodsTotal);
  const goodsValues = rows.map((_, index) => scaled[index]?.value ?? 0);
  const numbered = (values: number[]) =>
    rows.map((row, index) => ({ ...row, value: values[index] })).filter((row) => row.value > 0).map((row, index) => ({ ...row, seq: index + 1 }));
  return [numbered(goodsValues), numbered(rows.map((row, index) => round2(row.value - goodsValues[index])))];
}
