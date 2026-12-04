// src/utils/entryInvoiceFinance.ts
// -----------------------------------------------------------------------------
// Parcelas e rateio da nota de entrada HERDADOS da ordem e revisáveis (ESP-19, regra 8; ESP-30, regra 6; ESP-25,
// aceites 3 e 4 na parte da nota; onda F7a da fila fiscal, 03/12/2026). Regra pura, sem React; a mesma da tela e
// do simulador. É a base do título a pagar da onda F7b (`payableFromPurchase`): um título só, com estas parcelas
// e este rateio, sem redigitação.
//
//   - Parcelas: as parcelas EM ABERTO da ordem, com as mesmas datas e a mesma proporção, ajustadas ao valor da
//     nota (a última leva a sobra do arredondamento); sem ordem, as duplicatas do documento; sem elas, uma
//     parcela EM BRANCO (data e valor vazios) para quem confere informar — decisão do dono, 04/12/2026, presunção
//     18 (saiu a parcela única 30 dias depois da emissão). As parcelas somam o valor da nota.
//   - Rateio: a soma, por categoria e centro, das partes de cada item que vira custo na compra (ESP-34, regra 3),
//     com os percentuais da linha da ordem (origem "Do documento") ou dos padrões (sem ordem). O total é o valor
//     desses itens; o rateio usa a peça única (C-18) e fecha 100% e o valor.
// -----------------------------------------------------------------------------

import {
  type ApportionmentCategory,
  type ApportionmentCenter,
  type ApportionmentLine,
  type ApportionmentOrigin,
  APPORTIONMENT_PERCENT,
  percentFromValue,
  round2,
} from './apportionmentRules';

export interface EntryInstallment {
  seq: number;
  due_date: string;
  value: number;
}

export interface OrderInstallmentRef extends EntryInstallment {
  status?: 'open' | 'paid';
}

/** Parcela em branco: data e valor vazios, para quem confere informar (a gravação recusa até preencher). */
export const blankInstallment = (seq = 1): EntryInstallment => ({ seq, due_date: '', value: 0 });

/**
 * Parcelas da nota a partir das parcelas da ordem: as em aberto, na mesma proporção entre si, fechando `total`.
 * Sem parcela em aberto (ou ordem sem parcelas), uma parcela em `fallbackDue`; com `fallbackDue` nulo (a nota de
 * entrada, desde 04/12/2026), uma parcela em branco.
 */
export function inheritInstallments(
  order: readonly OrderInstallmentRef[],
  total: number,
  fallbackDue: string | null
): EntryInstallment[] {
  const open = order.filter((item) => item.status !== 'paid' && Number(item.value) > 0);
  const amount = round2(total);
  if (open.length === 0 || amount <= 0) {
    return fallbackDue === null ? [blankInstallment()] : [{ seq: 1, due_date: fallbackDue, value: amount }];
  }
  const base = open.reduce((sum, item) => sum + Number(item.value), 0);
  const values = open.map((item) => round2((amount * Number(item.value)) / base));
  const others = round2(values.slice(0, -1).reduce((sum, value) => sum + value, 0));
  values[values.length - 1] = round2(amount - others);
  return open.map((item, index) => ({ seq: index + 1, due_date: item.due_date, value: values[index] }));
}

/** Parcelas ajustadas a outro total (a nota mudou): mesma proporção, a última fecha. */
export function respreadInstallments(list: readonly EntryInstallment[], total: number): EntryInstallment[] {
  if (list.length === 0) return [];
  return inheritInstallments(list, total, list[list.length - 1].due_date);
}

export type InstallmentsProblem = 'empty' | 'date' | 'value' | 'sum';

/** Conferência das parcelas: ao menos uma; cada uma com data e valor; a soma fecha o valor da nota. */
export function installmentsProblem(list: readonly EntryInstallment[], total: number): InstallmentsProblem | null {
  if (list.length === 0) return 'empty';
  if (list.some((item) => !item.due_date)) return 'date';
  if (list.some((item) => !(Number(item.value) > 0))) return 'value';
  const sum = round2(list.reduce((acc, item) => acc + (Number(item.value) || 0), 0));
  return Math.abs(sum - round2(total)) > 0.01 ? 'sum' : null;
}

/** Uma parte do rateio de um item: categoria, centro e percentual (da linha da ordem ou dos padrões). */
export interface ApportionmentShare {
  category: ApportionmentCategory | null;
  cost_center: ApportionmentCenter | null;
  percent: number;
  origin: ApportionmentOrigin | null;
}

/**
 * Rateio da nota: cada item (valor) com as suas partes; soma por categoria + centro. O total é a soma dos
 * valores; os percentuais fecham 100% (a última linha leva a sobra) e os valores fecham o total.
 */
export function mergeApportionmentShares(parts: readonly { value: number; shares: readonly ApportionmentShare[] }[]): ApportionmentLine[] {
  const merged = new Map<string, ApportionmentLine>();
  parts.forEach((part) => {
    const value = Number(part.value) || 0;
    if (value <= 0 || part.shares.length === 0) return;
    const shareTotal = part.shares.reduce((sum, share) => sum + (Number(share.percent) || 0), 0) || APPORTIONMENT_PERCENT;
    part.shares.forEach((share) => {
      const key = `${share.category?.uuid ?? ''}|${share.cost_center?.uuid ?? ''}`;
      const amount = (value * (Number(share.percent) || 0)) / shareTotal;
      const current = merged.get(key);
      if (current) {
        merged.set(key, {
          ...current,
          value: current.value + amount,
          origin: current.origin === share.origin ? current.origin : 'document',
        });
      } else {
        merged.set(key, { category: share.category, cost_center: share.cost_center, value: amount, percent: 0, origin: share.origin });
      }
    });
  });
  const lines = [...merged.values()];
  const total = round2(lines.reduce((sum, line) => sum + line.value, 0));
  if (lines.length === 0) return [];
  const rounded = lines.map((line) => ({ ...line, value: round2(line.value) }));
  const otherValues = round2(rounded.slice(0, -1).reduce((sum, line) => sum + line.value, 0));
  rounded[rounded.length - 1].value = round2(total - otherValues);
  const withPercents = rounded.map((line) => ({ ...line, percent: percentFromValue(total, line.value) }));
  const otherPercents = round2(withPercents.slice(0, -1).reduce((sum, line) => sum + line.percent, 0));
  withPercents[withPercents.length - 1].percent = round2(APPORTIONMENT_PERCENT - otherPercents);
  return withPercents;
}
