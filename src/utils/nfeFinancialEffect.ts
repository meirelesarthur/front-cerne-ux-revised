// src/utils/nfeFinancialEffect.ts
// -----------------------------------------------------------------------------
// Regra PURA do EFEITO FINANCEIRO da NF-e (ESP-15, regra 8 e aceite 4; onda F6 da fila fiscal, 03/12/2026).
// Portável. A tela e o simulador (`mocks/dev-api/handlers/nfeDemo.ts`) usam a mesma regra:
//   - "Gerar financeiro" SEGUE A OPERAÇÃO (o tipo de operação diz se gera; ESP-03, ESP-08 regra 6). Nada começa
//     em "sim" para qualquer Operação;
//   - mudar exige permissão e motivo; a nota guarda quem mudou e por quê (etiqueta "Alterado", C-01);
//   - só a nota que gera financeiro cria título a receber ao ser autorizada, com as parcelas e o rateio (C-18);
//     a que não gera é emitida sem título (aceite 4);
//   - as parcelas fecham o total a receber (`nfePayable.ts`), igual ao total da nota quando a regra do ano não soma
//     IBS/CBS (29/12/2026, front oficial);
//   - a nota que veio de uma origem que já gerou financeiro (Venda com adiantamento, Venda de animais) nasce sem
//     financeiro e travada: não se muda nem com permissão (29/12/2026, front oficial).
// -----------------------------------------------------------------------------

import { overrideReasonProblem } from './fiscalValueOverride';

export interface FinancialOverride {
  value: boolean;
  reason: string;
  by: { name: string; at: string } | null;
}

export interface FinancialEffect {
  generates: boolean;
  /** De onde veio: a Operação, alterado na nota, ou travado pela origem que já gerou financeiro. */
  origin: 'operation' | 'changed' | 'source';
  override: FinancialOverride | null;
}

/** O que vale na nota: a origem que já gerou financeiro trava em "não"; senão, a Operação ou a alteração. */
export function financialEffect(
  operationGenerates: boolean,
  override: FinancialOverride | null | undefined,
  lockedBySource = false
): FinancialEffect {
  if (lockedBySource) return { generates: false, origin: 'source', override: null };
  if (override && override.value !== operationGenerates) {
    return { generates: override.value, origin: 'changed', override };
  }
  return { generates: operationGenerates, origin: 'operation', override: null };
}

export type FinancialOverrideProblem =
  | 'permission'
  | 'reason'
  | 'reasonMin'
  | 'reasonMax'
  | 'unchanged';

/** Pode mudar "Gerar financeiro" para `value`? Sem permissão, sem motivo ou sem mudança = recusa. */
export function financialOverrideProblem(input: {
  canChange: boolean;
  operationGenerates: boolean;
  current: boolean;
  value: boolean;
  reason: string | null | undefined;
}): FinancialOverrideProblem | null {
  if (!input.canChange) return 'permission';
  if (input.value === input.current) return 'unchanged';
  // Voltar ao que a Operação diz não pede motivo: é desfazer a alteração.
  if (input.value === input.operationGenerates) return null;
  return overrideReasonProblem(input.reason);
}

export interface NfeInstallment {
  due_date: string | null;
  value: number;
}

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100;

/** AAAA-MM-DD + dias. */
function addDays(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/**
 * Parcelas iniciais: `count` parcelas a cada 30 dias a partir de `firstDue`, com o mesmo valor; a última leva a
 * sobra do arredondamento e as parcelas fecham o total.
 */
export function defaultInstallments(total: number, firstDue: string, count = 1): NfeInstallment[] {
  const n = Math.max(1, Math.floor(count));
  const each = round2(round2(total) / n);
  const list = Array.from({ length: n }, (_, index) => ({
    due_date: addDays(firstDue, index * 30),
    value: each,
  }));
  const others = round2(list.slice(0, -1).reduce((sum, i) => sum + i.value, 0));
  list[n - 1] = { ...list[n - 1], value: round2(round2(total) - others) };
  return list;
}

/** Espalha o novo total pelas parcelas na mesma proporção (o total da nota mudou). */
export function rescaleInstallments(
  installments: NfeInstallment[],
  total: number
): NfeInstallment[] {
  if (installments.length === 0) return installments;
  const current = round2(installments.reduce((sum, i) => sum + (Number(i.value) || 0), 0));
  if (current === round2(total)) return installments;
  const next = installments.map((i) => ({
    ...i,
    value:
      current > 0
        ? round2(((Number(i.value) || 0) * round2(total)) / current)
        : round2(round2(total) / installments.length),
  }));
  const others = round2(next.slice(0, -1).reduce((sum, i) => sum + i.value, 0));
  next[next.length - 1] = { ...next[next.length - 1], value: round2(round2(total) - others) };
  return next;
}

export interface ReceivableDraft {
  installments: NfeInstallment[];
  total: number;
}

/** O título a receber que a autorização cria; `null` = a nota não gera financeiro (aceite 4). */
export function receivableOnAuthorization(
  effect: Pick<FinancialEffect, 'generates'>,
  total: number,
  installments: NfeInstallment[]
): ReceivableDraft | null {
  if (!effect.generates) return null;
  return {
    total: round2(total),
    installments: installments.map((i) => ({ ...i, value: round2(i.value) })),
  };
}
