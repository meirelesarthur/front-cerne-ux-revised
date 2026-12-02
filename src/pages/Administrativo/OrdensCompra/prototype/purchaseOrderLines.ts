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
// Regras puras (sem import), testadas; usadas pela tela e pelos dados de
// demonstração (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`).
// -----------------------------------------------------------------------------

/** O mínimo de uma linha para as contas de saldo e de total. */
export interface PurchaseOrderLine {
  quantity: number;
  unit_price: number;
  received_quantity: number;
  cancelled: boolean;
  /** A Operação da linha gera financeiro? (bonificação recebida não gera). Sem a informação, gera. */
  generates_financial?: boolean;
}

/** Saldo da linha: o que falta receber (0 quando cancelada). */
export function lineBalance(line: Pick<PurchaseOrderLine, 'quantity' | 'received_quantity' | 'cancelled'>): number {
  return line.cancelled ? 0 : Math.max(0, line.quantity - line.received_quantity);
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
export function pendingLines(lines: Pick<PurchaseOrderLine, 'quantity' | 'received_quantity' | 'cancelled'>[]): number {
  return lines.filter((line) => lineBalance(line) > 0).length;
}

/**
 * Situação do recebimento: nada recebido, parcial (algo recebido e ainda há saldo em alguma linha)
 * ou completo (nenhuma linha com saldo).
 */
export type PurchaseOrderReceiptState = 'none' | 'partial' | 'full';

export function receiptState(
  lines: Pick<PurchaseOrderLine, 'quantity' | 'received_quantity' | 'cancelled'>[]
): PurchaseOrderReceiptState {
  if (pendingLines(lines) === 0) return 'full';
  return lines.some((line) => line.received_quantity > 0) ? 'partial' : 'none';
}
