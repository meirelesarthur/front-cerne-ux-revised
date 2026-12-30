// src/utils/returnEffects.ts
// -----------------------------------------------------------------------------
// Estoque e título da devolução (29/12/2026, front oficial). Regra pura, sem React; a mesma da API
// (`ReturnEffectsPreview` e `AbateReturnTitleAction`):
//   - compra: o estoque dos itens sai; o valor devolvido compensa as parcelas em aberto do título a pagar, da última
//     para a primeira, sem movimento no banco; o que passa do saldo vira "Crédito por devolução" do fornecedor;
//   - venda: o estoque volta; o valor abate o título a receber, até o saldo; o que passa fica como crédito a tratar;
//   - o cancelamento desfaz todos os efeitos.
// -----------------------------------------------------------------------------

export type ReturnEffectKind =
  | 'stock_out'
  | 'stock_in'
  | 'payable_compensation'
  | 'supplier_credit'
  | 'income_reduction'
  | 'credit_pending';

export interface ReturnEffect {
  kind: ReturnEffectKind;
  /** Item do estoque (só nos efeitos de estoque). */
  item: string | null;
  /** Quantidade (estoque); nula nos efeitos de título. */
  quantity: number | null;
  /** Valor (título, crédito); nulo nos efeitos de estoque. */
  amount: number | null;
  /** Título e parcela da compensação ou do abatimento. */
  title_number: string | null;
  installment_label: string | null;
  /** O cancelamento da devolução desfez este efeito. */
  reversed: boolean;
}

export interface ReturnEffectsPreview {
  stock_items: number;
  title_amount: number;
  title_label: string | null;
  compensation_amount: number;
  credit: { amount: number } | null;
}

/** Título da nota de origem, com o saldo de cada parcela (na ordem da nota). */
export interface ReturnTitle {
  number: string;
  installments: { label: string; balance: number }[];
}

export interface ReturnEffectsInput {
  kind: 'entry' | 'sale';
  total: number;
  lines: { description: string; quantity: number }[];
  title: ReturnTitle | null;
}

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100;

/** Quanto o valor devolvido tira de cada parcela, da última para a primeira, e o que sobra. */
function takeFromTitle(total: number, title: ReturnTitle | null) {
  let remaining = round2(total);
  const taken: { label: string; amount: number }[] = [];
  for (const installment of [...(title?.installments ?? [])].reverse()) {
    const amount = round2(Math.min(remaining, installment.balance));
    if (amount > 0) {
      taken.push({ label: installment.label, amount });
      remaining = round2(remaining - amount);
    }
  }
  return { taken, remaining };
}

/** Os efeitos que a autorização grava. */
export function returnEffects({ kind, total, lines, title }: ReturnEffectsInput): ReturnEffect[] {
  const base = {
    item: null,
    quantity: null,
    amount: null,
    title_number: null,
    installment_label: null,
    reversed: false,
  };
  const effects: ReturnEffect[] = lines
    .filter((line) => line.quantity > 0)
    .map((line) => ({
      ...base,
      kind: kind === 'entry' ? 'stock_out' : 'stock_in',
      item: line.description,
      quantity: line.quantity,
    }));
  // Nota sem título: nada a abater nem a creditar.
  if (!title) return effects;
  const { taken, remaining } = takeFromTitle(total, title);
  for (const part of taken)
    effects.push({
      ...base,
      kind: kind === 'entry' ? 'payable_compensation' : 'income_reduction',
      amount: part.amount,
      title_number: title.number,
      installment_label: part.label,
    });
  if (remaining > 0)
    effects.push({
      ...base,
      kind: kind === 'entry' ? 'supplier_credit' : 'credit_pending',
      amount: remaining,
    });
  return effects;
}

/** Soma dos efeitos vigentes de um tipo. */
export const effectAmount = (effects: readonly ReturnEffect[], kind: ReturnEffectKind): number =>
  round2(
    effects
      .filter((effect) => effect.kind === kind && !effect.reversed)
      .reduce((sum, effect) => sum + (effect.amount ?? 0), 0)
  );

/** A prévia antes de emitir: o que a autorização faria, com as mesmas contas. */
export function returnEffectsPreview(input: ReturnEffectsInput): ReturnEffectsPreview {
  const effects = returnEffects(input);
  const compensation = effectAmount(effects, 'payable_compensation');
  const credit = effectAmount(effects, 'supplier_credit');
  return {
    stock_items: effects.filter((e) => e.kind === 'stock_out' || e.kind === 'stock_in').length,
    title_amount: round2(compensation + effectAmount(effects, 'income_reduction')),
    title_label: input.title?.number ?? null,
    compensation_amount: compensation,
    credit: credit > 0 ? { amount: credit } : null,
  };
}

export interface CancelEffectTexts {
  summaryStockBack: string;
  summaryStockOut: string;
  summaryIncome: string;
  summaryCredit: string;
  summaryReturnCredit: string;
  summaryCompensation: string;
}

/** O que o cancelamento desfaz, uma frase por efeito vigente (estoque, título, crédito). */
export function cancelEffectLines(
  effects: readonly ReturnEffect[],
  texts: CancelEffectTexts,
  money: (value: number) => string
): string[] {
  const has = (kind: ReturnEffectKind) => effects.some((e) => e.kind === kind && !e.reversed);
  const withAmount = (template: string, kind: ReturnEffectKind) =>
    template.replace('{amount}', money(effectAmount(effects, kind)));
  return [
    has('stock_out') && texts.summaryStockBack,
    has('stock_in') && texts.summaryStockOut,
    has('income_reduction') && texts.summaryIncome,
    has('payable_compensation') && withAmount(texts.summaryCompensation, 'payable_compensation'),
    has('supplier_credit') && withAmount(texts.summaryReturnCredit, 'supplier_credit'),
    has('credit_pending') && texts.summaryCredit,
  ].filter((line): line is string => !!line);
}
