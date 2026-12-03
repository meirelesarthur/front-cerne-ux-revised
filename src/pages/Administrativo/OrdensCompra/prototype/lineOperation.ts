// src/pages/Administrativo/OrdensCompra/prototype/lineOperation.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (onda F7b da fila fiscal, 03/12/2026; não portar enquanto a API não existir) — OPERAÇÃO POR LINHA também
// na Ordem gerada pela Cotação (ESP-23, regra 2: "A Operação é informada por item"), como na Ordem avulsa. Regra
// pura, a mesma da tela e do simulador (`purchaseOrdersDemo.ts`, `POST …/:uuid/line-operation`), com a mesma frase:
//   - muda enquanto a Ordem aguarda a compra (6) e a linha não recebeu nada nem foi cancelada;
//   - premissa PF7-26: só para uma Operação da MESMA classe "gera financeiro" (compra ↔ compra, bonificação ↔
//     bonificação): a troca não muda o total financeiro, que decidiu a alçada e as parcelas;
//   - o produto da linha tem de ser aceito pelo Tipo da nova Operação (ESP-03, regra 4; `productNotAcceptedText`).
// -----------------------------------------------------------------------------

/** A Ordem aguardando a compra: a única situação em que a Operação da linha muda. */
export const LINE_OPERATION_STATUS = 6;

export type LineOperationProblem = 'locked' | 'class';

export interface LineOperationFacts {
  status: number;
  line: { received_quantity: number; cancelled: boolean; generates_financial: boolean };
}

/** A linha aceita troca de Operação agora? */
export function lineOperationEditable(facts: LineOperationFacts): boolean {
  return facts.status === LINE_OPERATION_STATUS && !facts.line.cancelled && !(Number(facts.line.received_quantity) > 0);
}

/** Confere a troca: `null` = pode; senão, o motivo (texto em `purchaseOrder.lineOperationLocked`/`lineOperationClass`). */
export function lineOperationProblem(facts: LineOperationFacts, next: { generates_financial: boolean }): LineOperationProblem | null {
  if (!lineOperationEditable(facts)) return 'locked';
  return next.generates_financial === facts.line.generates_financial ? null : 'class';
}

/** As Operações que a linha pode escolher: as da mesma classe "gera financeiro". */
export function lineOperationOptions<T extends { generates_financial?: boolean }>(options: readonly T[], lineGeneratesFinancial: boolean): T[] {
  return options.filter((option) => (option.generates_financial ?? true) === lineGeneratesFinancial);
}

export function lineOperationProblemText(problem: LineOperationProblem, texts: { lineOperationLocked: string; lineOperationClass: string }): string {
  return problem === 'locked' ? texts.lineOperationLocked : texts.lineOperationClass;
}
