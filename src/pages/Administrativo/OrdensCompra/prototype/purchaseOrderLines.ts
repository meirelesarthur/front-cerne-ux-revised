// src/pages/Administrativo/OrdensCompra/prototype/purchaseOrderLines.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 5) — as LINHAS da Ordem
// de compra. Cada linha tem a sua Operação (padrão = a operação da Ordem) e o seu
// saldo; o mesmo produto pode aparecer em duas linhas, uma em "compra" e outra em
// "bonificação" (tipo de operação que não gera financeiro). O total financeiro e
// as parcelas consideram só as linhas que geram financeiro; a bonificação tem
// valor só informativo. A Ordem fica "Parcialmente recebida" enquanto houver
// saldo em qualquer linha e só fecha quando todos os saldos chegam a zero.
//
// 29/12/2026 (front oficial): o saldo é cancelado POR LINHA, com a quantidade
// (`cancelled_quantity`), e o TOTAL A PAGAR é uma conta só (`orderTotals`): itens
// que geram financeiro − saldo cancelado + frete, seguro e outras despesas
// (desconto entra negativo) + IBS e CBS estimados. É o que as parcelas somam.
//
// Regras puras (sem import), testadas; usadas pela tela e pelos dados de
// demonstração (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`).
// -----------------------------------------------------------------------------

/** O mínimo de uma linha para as contas de saldo e de total. */
export interface PurchaseOrderLine {
  quantity: number;
  unit_price: number;
  received_quantity: number;
  /** A linha deixou de ser esperada. Sem `cancelled_quantity`, cancela tudo o que faltava receber. */
  cancelled: boolean;
  /** 29/12/2026: quanto do saldo foi cancelado. */
  cancelled_quantity?: number;
  /** A Operação da linha gera financeiro? (bonificação recebida não gera). Sem a informação, gera. */
  generates_financial?: boolean;
}

type LineQuantities = Pick<PurchaseOrderLine, 'quantity' | 'received_quantity' | 'cancelled' | 'cancelled_quantity'>;

const round4 = (value: number) => Math.round(value * 10000) / 10000;

/** Quantidade cancelada: a informada ou, na linha cancelada por inteiro, tudo o que faltava receber. */
export function cancelledQuantity(line: LineQuantities): number {
  const missing = Math.max(0, round4(line.quantity - line.received_quantity));
  if (line.cancelled_quantity !== undefined) return Math.min(missing, line.cancelled_quantity);
  return line.cancelled ? missing : 0;
}

/** Saldo da linha: pedido − recebido − cancelado (0 quando cancelada). */
export function lineBalance(line: LineQuantities): number {
  if (line.cancelled) return 0;
  return Math.max(0, round4(line.quantity - line.received_quantity - cancelledQuantity(line)));
}

/** A linha entra no financeiro (total da Ordem e parcelas)? */
export function lineIsFinancial(line: Pick<PurchaseOrderLine, 'generates_financial'>): boolean {
  return line.generates_financial !== false;
}

const cents = (value: number) => Math.round(value * 100) / 100;

/** Total financeiro: só as linhas cuja Operação gera financeiro. */
export function financialTotal(lines: Pick<PurchaseOrderLine, 'quantity' | 'unit_price' | 'generates_financial'>[]): number {
  return cents(lines.filter(lineIsFinancial).reduce((sum, line) => sum + line.quantity * line.unit_price, 0));
}

/** Valor informativo das linhas que não geram financeiro (bonificação). */
export function nonFinancialTotal(lines: Pick<PurchaseOrderLine, 'quantity' | 'unit_price' | 'generates_financial'>[]): number {
  return cents(lines.filter((line) => !lineIsFinancial(line)).reduce((sum, line) => sum + line.quantity * line.unit_price, 0));
}

/** Quantas linhas ainda têm saldo (coluna "Com saldo" da lista). */
export function pendingLines(lines: LineQuantities[]): number {
  return lines.filter((line) => lineBalance(line) > 0).length;
}

/**
 * Situação do recebimento: nada recebido, parcial (algo recebido e ainda há saldo em alguma linha)
 * ou completo (nenhuma linha com saldo).
 */
export type PurchaseOrderReceiptState = 'none' | 'partial' | 'full';

export function receiptState(lines: LineQuantities[]): PurchaseOrderReceiptState {
  if (pendingLines(lines) === 0) return 'full';
  return lines.some((line) => line.received_quantity > 0) ? 'partial' : 'none';
}

/** O que impede cancelar o saldo (a mesma regra na tela e no simulador). */
export type CancelBalanceProblem = 'nothing' | 'line' | 'above' | 'justification';

/** Ao menos uma quantidade, nenhuma acima do saldo da linha, e a justificativa. */
export function cancelBalanceProblem(
  items: (LineQuantities & { uuid: string })[],
  input: { lines: { item_uuid: string; quantity: number }[]; justification: string }
): CancelBalanceProblem | null {
  const lines = input.lines.filter((line) => line.quantity > 0);
  if (lines.length === 0) return 'nothing';
  for (const line of lines) {
    const item = items.find((row) => row.uuid === line.item_uuid);
    if (!item) return 'line';
    if (line.quantity - lineBalance(item) > 0.00005) return 'above';
  }
  return input.justification.trim() ? null : 'justification';
}

// ---- Total a pagar (29/12/2026, front oficial) --------------------------------------------------------------

export interface OrderExpenses {
  freight: number;
  insurance: number;
  /** Negativo = desconto da proposta. */
  other: number;
}

/** A linha com o IBS + CBS estimados da quantidade pedida; `null` ou ausente = sem estimativa. */
export type TaxedOrderLine = PurchaseOrderLine & { tax_value?: number | null };

export interface OrderTotals {
  /** Itens que geram financeiro (a bonificação fica fora). */
  items: number;
  /** Bonificação: só informativo. */
  bonus: number;
  /** Valor das quantidades canceladas nas linhas que geram financeiro. */
  canceled: number;
  expenses: number;
  /** IBS e CBS que somam, já sem a parte das quantidades canceladas. */
  taxes: number;
  /** Total a pagar: o que as parcelas somam. */
  payable: number;
}

/** O imposto da linha que soma no total: o da quantidade pedida, sem a proporção cancelada. */
export function payableLineTax(line: TaxedOrderLine): number {
  if (!lineIsFinancial(line) || !line.tax_value || !(line.quantity > 0)) return 0;
  return cents(line.tax_value * (1 - cancelledQuantity(line) / line.quantity));
}

export function orderTotals(lines: TaxedOrderLine[], expenses?: OrderExpenses | null): OrderTotals {
  const items = financialTotal(lines);
  const canceled = cents(lines.filter(lineIsFinancial).reduce((sum, line) => sum + cancelledQuantity(line) * line.unit_price, 0));
  const extra = cents((expenses?.freight ?? 0) + (expenses?.insurance ?? 0) + (expenses?.other ?? 0));
  const taxes = cents(lines.reduce((sum, line) => sum + payableLineTax(line), 0));
  return {
    items,
    bonus: nonFinancialTotal(lines),
    canceled,
    expenses: extra,
    taxes,
    payable: Math.max(0, cents(items - canceled + extra + taxes)),
  };
}

/**
 * O que o título da Ordem soma além do recebido × preço (29/12/2026, como a API): as despesas (frete, seguro e outras,
 * já com o desconto) na fração recebida e o IBS/CBS só do que chegou. O saldo cancelado não volta a ser cobrado.
 * Tudo recebido = a diferença entre o total a pagar e os itens.
 */
export function orderReceivedExtras(lines: TaxedOrderLine[], expenses?: OrderExpenses | null): number {
  const financial = lines.filter(lineIsFinancial);
  const purchased = (line: TaxedOrderLine) => Math.max(0, round4(line.quantity - cancelledQuantity(line)));
  const received = (line: TaxedOrderLine) => Math.min(Number(line.received_quantity) || 0, purchased(line));
  const receivedValue = financial.reduce((sum, line) => sum + cents(received(line) * line.unit_price), 0);
  const purchasedValue = financial.reduce((sum, line) => sum + cents(purchased(line) * line.unit_price), 0);
  const fraction = purchasedValue > 0 ? Math.min(1, receivedValue / purchasedValue) : 0;
  const extra = (expenses?.freight ?? 0) + (expenses?.insurance ?? 0) + (expenses?.other ?? 0);
  const taxes = financial.reduce(
    (sum, line) => (purchased(line) > 0 ? sum + cents((payableLineTax(line) * received(line)) / purchased(line)) : sum),
    0
  );
  return cents(extra * fraction + taxes);
}
