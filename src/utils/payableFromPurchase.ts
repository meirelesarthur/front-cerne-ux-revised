// src/utils/payableFromPurchase.ts
// -----------------------------------------------------------------------------
// TÍTULO A PAGAR nascido da compra (onda F7b da fila fiscal, 03/12/2026): ESP-19, aceite 6 (o título nasce com as
// parcelas e o rateio da ordem, sem redigitação); ESP-25, regras 5 e 6 e aceites 3 e 4 ("Gerar financeiro" do
// serviço sem nota; com nota vinculada, o financeiro nasce da nota e não nasce um segundo título); ESP-30, aceites
// 1 e 2 (rateio herdado, pela peça única C-18); ESP-34, regra 4 (o título cobre o valor inteiro; a parte de
// estoque fica fora do rateio). Regra pura, sem React: a mesma da tela e do simulador, com a mesma frase.
//
//   - Um título só por documento: a nota de entrada que já tem título não gera outro; a ordem que já tem título
//     (pelo "Gerar financeiro" ou pela nota vinculada a ela) não gera outro.
//   - "Gerar financeiro" só na ordem recebida (8) ou finalizada (9) e sem nota vinculada: com nota, o título nasce
//     da nota.
//   - O título tem fornecedor, valor maior que zero, parcelas que fecham o valor (`installmentsProblem`) e o rateio
//     da parte que entra no custo agora (valor − parte de estoque), pela conferência única (`checkApportionment`).
//   - `orderPayableBase`: o que a ordem já sabe — o valor recebido das linhas que geram financeiro mais as
//     despesas e o IBS/CBS do que chegou (`extras`, 29/12/2026, como a API), a parte de estoque, as parcelas da ordem na mesma proporção e o rateio das linhas (origem "Do documento").
// -----------------------------------------------------------------------------

import {
  type ApportionmentCategory,
  type ApportionmentCenter,
  type ApportionmentCheck,
  type ApportionmentLine,
  apportionmentProblem,
  type ApportionmentProblemTexts,
  checkApportionment,
  round2,
} from './apportionmentRules';
import {
  type EntryInstallment,
  inheritInstallments,
  installmentsProblem,
  type InstallmentsProblem,
  mergeApportionmentShares,
  type OrderInstallmentRef,
} from './entryInvoiceFinance';

/** De onde nasceu o título: da nota de entrada, do "Gerar financeiro" da ordem ou lançado direto no Financeiro. */
export type PayableOrigin = 'document' | 'order' | 'manual';

/** Situações da ordem em que a compra já chegou: recebida (8) e finalizada (9). */
export const PAYABLE_ORDER_DONE_STATUS: readonly number[] = [8, 9];

/** O que identifica um título já existente (para não nascer outro do mesmo documento). */
export interface PayableKey {
  origin: PayableOrigin;
  document_uuid: string | null;
  order_uuid: string | null;
}

/** O título que vai nascer. */
export interface PayableDraft {
  origin: Exclude<PayableOrigin, 'manual'>;
  /** Nota de entrada (origem `document`). */
  document?: { uuid: string; label: string } | null;
  /** Ordem: a da nota (quando vinculada) ou a do "Gerar financeiro". */
  order?: { uuid: string; code: string; status?: number; invoices?: number } | null;
  provider_uuid: string | null;
  value: number;
  /** Parte dos itens de estoque (fica fora do rateio; entra no custo na saída). */
  stock: number;
  installments: readonly EntryInstallment[];
  apportionment: readonly Pick<ApportionmentLine, 'category' | 'cost_center' | 'value' | 'percent'>[];
}

export type PayableProblem =
  | { kind: 'documentHasPayable'; document: string }
  | { kind: 'orderHasPayable'; code: string }
  | { kind: 'orderHasInvoice'; code: string }
  | { kind: 'orderNotDone'; code: string }
  | { kind: 'provider' }
  | { kind: 'value' }
  | { kind: 'installments'; problem: InstallmentsProblem; sum: number; total: number }
  | { kind: 'apportionment'; check: ApportionmentCheck };

/** A parte do título que entra no custo agora (e no rateio). */
export const payableApportionedPart = (value: number, stock: number) => Math.max(0, round2(round2(value) - round2(stock)));

/**
 * Confere o título antes de nascer. `existing` = os títulos que já existem (do simulador ou da tela). Devolve o
 * primeiro problema, na ordem em que a pessoa resolve: duplicidade, ordem, fornecedor, valor, parcelas e rateio.
 */
export function payableFromPurchase(draft: PayableDraft, existing: readonly PayableKey[]): PayableProblem | null {
  if (draft.origin === 'document' && draft.document) {
    const uuid = draft.document.uuid;
    if (existing.some((item) => item.document_uuid === uuid)) return { kind: 'documentHasPayable', document: draft.document.label };
  }
  if (draft.origin === 'order' && draft.order) {
    const { uuid, code } = draft.order;
    const fromOrder = existing.filter((item) => item.order_uuid === uuid);
    if (fromOrder.some((item) => item.origin === 'order')) return { kind: 'orderHasPayable', code };
    if (fromOrder.some((item) => item.origin === 'document') || (draft.order.invoices ?? 0) > 0) {
      return { kind: 'orderHasInvoice', code };
    }
    if (draft.order.status != null && !PAYABLE_ORDER_DONE_STATUS.includes(draft.order.status)) return { kind: 'orderNotDone', code };
  }
  if (!draft.provider_uuid) return { kind: 'provider' };
  const value = round2(draft.value);
  if (!(value > 0)) return { kind: 'value' };
  const installments = installmentsProblem(draft.installments, value);
  if (installments) {
    const sum = round2(draft.installments.reduce((acc, item) => acc + (Number(item.value) || 0), 0));
    return { kind: 'installments', problem: installments, sum, total: value };
  }
  const part = payableApportionedPart(value, draft.stock);
  if (part > 0 || draft.apportionment.length > 0) {
    const check = checkApportionment([...draft.apportionment], part);
    if (check.error) return { kind: 'apportionment', check };
  }
  return null;
}

/** Textos das recusas (do i18n da tela; o simulador usa os de PT-BR). Marcas: {document}, {code}, {sum}, {total}. */
export interface PayableProblemTexts {
  documentHasPayable: string;
  orderHasPayable: string;
  orderHasInvoice: string;
  orderNotDone: string;
  provider: string;
  value: string;
  installments: Record<InstallmentsProblem, string>;
  apportionment: ApportionmentProblemTexts;
}

const brMoney = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** A recusa em frase, a mesma na tela e no simulador. */
export function payableProblemText(problem: PayableProblem, texts: PayableProblemTexts): string {
  switch (problem.kind) {
    case 'documentHasPayable':
      return texts.documentHasPayable.replace('{document}', problem.document);
    case 'orderHasPayable':
      return texts.orderHasPayable.replace('{code}', problem.code);
    case 'orderHasInvoice':
      return texts.orderHasInvoice.replace('{code}', problem.code);
    case 'orderNotDone':
      return texts.orderNotDone.replace('{code}', problem.code);
    case 'provider':
      return texts.provider;
    case 'value':
      return texts.value;
    case 'installments':
      return texts.installments[problem.problem].replace('{sum}', brMoney(problem.sum)).replace('{total}', brMoney(problem.total));
    case 'apportionment':
      return apportionmentProblem(problem.check, texts.apportionment) ?? '';
    default:
      return '';
  }
}

// ---- o que a ordem já sabe ("Gerar financeiro") --------------------------------------------------------------

/** Linha da ordem como o título lê. */
export interface PayableOrderLine {
  received_quantity: number;
  unit_price: number;
  cancelled?: boolean;
  /** `false` = bonificação: fica fora do valor e das parcelas. */
  generates_financial?: boolean;
  cost_mode?: 'purchase' | 'service' | 'warehouse' | 'bonus';
  apportionment?: readonly { category: ApportionmentCategory | null; cost_center: ApportionmentCenter | null; percent: number }[];
}

export interface PayableOrderBase {
  value: number;
  stock: number;
  installments: EntryInstallment[];
  apportionment: ApportionmentLine[];
}

/** Vencimento padrão da parcela única (ordem sem parcelas): 30 dias depois de `fromYmd`, como na nota de entrada. */
export function defaultPayableDue(fromYmd: string, days = 30): string {
  const date = new Date(`${fromYmd}T12:00:00`);
  date.setDate(date.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const lineValue = (line: PayableOrderLine) => round2((Number(line.received_quantity) || 0) * (Number(line.unit_price) || 0));
const isFinancial = (line: PayableOrderLine) => line.generates_financial !== false && line.cost_mode !== 'bonus';

/**
 * A base do título da ordem sem nota: o valor RECEBIDO das linhas que geram financeiro (o serviço concluído pela
 * conferência física) mais `extras` (`orderReceivedExtras`), a parte de estoque na proporção das linhas, as parcelas da ordem na mesma proporção (sem elas, uma parcela em
 * `fallbackDue`) e o rateio das linhas que entram no custo agora, com a origem "Do documento".
 */
export function orderPayableBase(
  order: { items: readonly PayableOrderLine[]; installments: readonly OrderInstallmentRef[]; extras?: number },
  fallbackDue: string
): PayableOrderBase {
  const financial = order.items.filter(isFinancial);
  const received = round2(financial.reduce((sum, line) => sum + lineValue(line), 0));
  const value = received > 0 ? Math.max(0, round2(received + (order.extras ?? 0))) : 0;
  const factor = received > 0 ? value / received : 0;
  const stockLines = financial.filter((line) => line.cost_mode === 'warehouse').reduce((sum, line) => sum + lineValue(line), 0);
  const stock = Math.min(value, round2(stockLines * factor));
  // As despesas e o imposto se dividem pelas linhas na proporção do valor; a última leva o centavo que sobrar.
  const costed = financial.filter((line) => line.cost_mode !== 'warehouse' && lineValue(line) > 0);
  const parts = costed.map((line) => round2(lineValue(line) * factor));
  if (parts.length > 0) {
    parts[parts.length - 1] = round2(value - stock - parts.slice(0, -1).reduce((sum, part) => sum + part, 0));
  }
  const apportionment = mergeApportionmentShares(
    costed
      .map((line, index) => ({
        value: parts[index],
        shares: (line.apportionment ?? []).map((row) => ({
          category: row.category,
          cost_center: row.cost_center,
          percent: row.percent,
          origin: 'document' as const,
        })),
      }))
  );
  return { value, stock, installments: inheritInstallments(order.installments, value, fallbackDue), apportionment };
}

/**
 * O que a ordem oferece no financeiro: `view` (já tem o título do "Gerar financeiro"), `generate` (recebida ou
 * finalizada, sem nota vinculada e com valor) ou nada (o título nasce da nota, ou a compra ainda não chegou).
 */
export function orderFinancialAction(order: {
  status: number;
  invoices: number;
  value: number;
  payable: { origin: PayableOrigin } | null;
}): 'generate' | 'view' | null {
  if (order.payable?.origin === 'order') return 'view';
  if (order.invoices > 0 || order.payable) return null;
  return PAYABLE_ORDER_DONE_STATUS.includes(order.status) && round2(order.value) > 0 ? 'generate' : null;
}
