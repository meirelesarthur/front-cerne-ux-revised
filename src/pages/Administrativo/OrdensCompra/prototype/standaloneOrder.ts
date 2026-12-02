// src/pages/Administrativo/OrdensCompra/prototype/standaloneOrder.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (26/11/2026) — Ordem de compra AVULSA, que começa sozinha, sem
// Solicitação. Um fornecedor, uma fazenda, a Operação (obrigatória; cadastro
// de Operações, só as ativas de entrada), uma previsão de entrega da ordem e
// os itens com quantidade e valor unitário. Reunião de Suprimentos de
// 01/12/2026: a marcação saiu (Onda 1) e a Operação substituiu a categoria
// (Onda 2). Onda 5 (02/12/2026):
//   - cada item tem a sua Operação (padrão = a da Ordem); o mesmo produto pode
//     vir em outra linha com uma operação de bonificação (tipo que não gera
//     financeiro): ela fica fora do total financeiro e das parcelas e o valor
//     unitário é só informativo (pode ficar vazio);
//   - as parcelas viram uma TABELA editável (vencimento e valor): nascem iguais
//     a partir do nº de parcelas, do 1º vencimento e do intervalo e podem ser
//     ajustadas; a conferência "soma das parcelas × total" é a mesma do detalhe
//     (`paymentCheck`). Mudar nº, 1º vencimento ou intervalo gera de novo.
// Decisão do dono (02/12/2026): a avulsa ACIMA da aprovação automática passa pela
// alçada, com a mesma regra da Cotação (`finishDecision`: tipo de operação da
// Ordem, faixa pelo TOTAL FINANCEIRO — sem a bonificação —, aprovadores da faixa
// que controlam a fazenda, ordem pela hierarquia e 2ª aprovação pelo encarregado
// de quem aprovou). Nasce "Aguardando aprovação" e só fica ativa ("Aguardando a
// compra") quando aprovada; a recusa (com motivo) encerra. Sem ciência: a ciência
// vem depois da cotação, e a avulsa não tem cotação. Dentro da aprovação
// automática (ou no perfil Simples), nasce direto. Ver `nextStandaloneOrderStatus`.
// Regra pura, testada: validação, total, parcelas, montagem do envio e situação.
// -----------------------------------------------------------------------------

import { paymentCheck } from '../../Solicitacao/prototype/prototypeFields';
import type { FinishRoute } from '../parametrizacoes/purchaseParameters';

export interface StandaloneOrderItemForm {
  key: string;
  description: string;
  quantity: number | null;
  unit_price: number | null;
  /** Onda 5: Operação da linha; `null` = a mesma da Ordem. */
  operation_uuid?: string | null;
}

/** Entrega combinada com o fornecedor (opcional: só vai se tiver o local). */
export interface StandaloneDeliveryForm {
  freight_type: 'CIF' | 'FOB';
  place: string;
  carrier: string;
  needs_unloading: boolean;
  note: string;
}

/** Pagamento (opcional: só vai se tiver a condição): parcelas a partir do 1º vencimento. */
export interface StandalonePaymentForm {
  condition: string;
  installments: number | null;
  first_due: string;
  interval_days: number | null;
  freight: number | null;
  insurance: number | null;
  other: number | null;
  /**
   * Onda 5: parcelas ajustadas à mão na tabela. `null`/ausente = automáticas (iguais, geradas de nº de
   * parcelas, 1º vencimento e intervalo, e acompanham o total).
   */
  rows?: InstallmentRow[] | null;
}

export interface StandaloneOrderForm {
  provider_uuid: string | null;
  farm_uuid: string | null;
  operation_uuid: string | null;
  delivery_forecast: string;
  items: StandaloneOrderItemForm[];
  delivery: StandaloneDeliveryForm;
  payment: StandalonePaymentForm;
}

export interface InstallmentRow {
  seq: number;
  due_date: string;
  value: number;
  status: 'open';
}

export interface StandaloneOrderPayload {
  provider_uuid: string;
  farm_uuid: string;
  operation_uuid: string;
  delivery_forecast: string | null;
  items: { description: string; quantity: number; unit_price: number; operation_uuid: string }[];
  delivery: {
    freight_type: 'CIF' | 'FOB';
    place: string;
    carrier: string | null;
    needs_unloading: boolean;
    note: string | null;
  } | null;
  payment: {
    condition: string;
    installments: InstallmentRow[];
    expenses: { freight: number; insurance: number; other: number };
  } | null;
}

export type StandaloneOrderError =
  | 'provider'
  | 'farm'
  | 'operation'
  | 'items'
  | 'itemIncomplete'
  | 'paymentIncomplete'
  | 'installmentIncomplete'
  | 'installmentsMismatch';

/**
 * A Operação gera financeiro? Quem chama sabe pelas opções do seletor (`generates_financial` do Tipo).
 * Sem a função, toda linha é financeira (comportamento de antes da Onda 5).
 */
export type GeneratesFinancial = (operationUuid: string | null) => boolean;

const ALWAYS_FINANCIAL: GeneratesFinancial = () => true;

/** Soma `days` dias a uma data `yyyy-MM-dd` (sem fuso). */
function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + days));
  return next.toISOString().slice(0, 10);
}

/** Parcelas iguais (centavos), a última absorve o arredondamento. */
export function buildInstallments(total: number, count: number, firstDue: string, intervalDays: number): InstallmentRow[] {
  if (count <= 0 || !firstDue) return [];
  const cents = Math.round(total * 100);
  const base = Math.floor(cents / count);
  return Array.from({ length: count }, (_, i) => ({
    seq: i + 1,
    due_date: addDays(firstDue, i * intervalDays),
    value: (i === count - 1 ? cents - base * (count - 1) : base) / 100,
    status: 'open' as const,
  }));
}

const expensesOf = (p: StandalonePaymentForm) => ({
  freight: p.freight ?? 0,
  insurance: p.insurance ?? 0,
  other: p.other ?? 0,
});

let seq = 0;
export const newStandaloneItem = (patch: Partial<Omit<StandaloneOrderItemForm, 'key'>> = {}): StandaloneOrderItemForm => ({
  key: `novo-${++seq}`,
  description: '',
  quantity: null,
  unit_price: null,
  operation_uuid: null,
  ...patch,
});

export const emptyStandaloneOrder = (): StandaloneOrderForm => ({
  provider_uuid: null,
  farm_uuid: null,
  operation_uuid: null,
  delivery_forecast: '',
  items: [newStandaloneItem()],
  delivery: { freight_type: 'CIF', place: '', carrier: '', needs_unloading: false, note: '' },
  payment: { condition: '', installments: 1, first_due: '', interval_days: 30, freight: null, insurance: null, other: null, rows: null },
});

/** Operação efetiva da linha: a dela ou, sem ela, a da Ordem. */
export function itemOperation(form: Pick<StandaloneOrderForm, 'operation_uuid'>, item: StandaloneOrderItemForm): string | null {
  return item.operation_uuid ?? form.operation_uuid;
}

const isBlank = (item: StandaloneOrderItemForm) => !item.description.trim() && !item.quantity && !item.unit_price;

/** Completa: descrição e quantidade; valor unitário só é exigido na linha que gera financeiro. */
function isComplete(item: StandaloneOrderItemForm, financial: boolean) {
  return !!item.description.trim() && (item.quantity ?? 0) > 0 && (!financial || (item.unit_price ?? 0) > 0);
}

const completeItems = (form: StandaloneOrderForm, generatesFinancial: GeneratesFinancial) =>
  form.items.filter((item) => isComplete(item, generatesFinancial(itemOperation(form, item))));

/** A linha é de bonificação (não gera financeiro)? */
export function isBonusItem(
  form: Pick<StandaloneOrderForm, 'operation_uuid'>,
  item: StandaloneOrderItemForm,
  generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL
): boolean {
  return !generatesFinancial(itemOperation(form, item));
}

/** Total FINANCEIRO da ordem: só linhas completas cuja Operação gera financeiro. */
export function standaloneOrderTotal(form: StandaloneOrderForm, generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL): number {
  const total = completeItems(form, generatesFinancial)
    .filter((item) => generatesFinancial(itemOperation(form, item)))
    .reduce((sum, item) => sum + (item.quantity ?? 0) * (item.unit_price ?? 0), 0);
  return Math.round(total * 100) / 100;
}

/** Valor só informativo das linhas de bonificação. */
export function standaloneOrderBonusTotal(form: StandaloneOrderForm, generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL): number {
  const total = completeItems(form, generatesFinancial)
    .filter((item) => !generatesFinancial(itemOperation(form, item)))
    .reduce((sum, item) => sum + (item.quantity ?? 0) * (item.unit_price ?? 0), 0);
  return Math.round(total * 100) / 100;
}

/** Valor a parcelar: total financeiro + despesas (frete, seguro, outras). */
export function standaloneOrderPayable(form: StandaloneOrderForm, generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL): number {
  const e = expensesOf(form.payment);
  return standaloneOrderTotal(form, generatesFinancial) + e.freight + e.insurance + e.other;
}

/** Parcelas da tabela: as ajustadas à mão ou, sem elas, as iguais geradas do nº, 1º vencimento e intervalo. */
export function standaloneInstallments(form: StandaloneOrderForm, generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL): InstallmentRow[] {
  if (form.payment.rows) return form.payment.rows;
  return buildInstallments(
    standaloneOrderPayable(form, generatesFinancial),
    form.payment.installments ?? 0,
    form.payment.first_due,
    form.payment.interval_days ?? 30
  );
}

/** Ajusta uma parcela (vencimento ou valor); a tabela passa a ser "à mão". */
export function editInstallment(
  rows: InstallmentRow[],
  seqToEdit: number,
  patch: Partial<Pick<InstallmentRow, 'due_date' | 'value'>>
): InstallmentRow[] {
  return rows.map((row) => (row.seq === seqToEdit ? { ...row, ...patch } : row));
}

/** Conferência "soma das parcelas × total" (mesma regra do detalhe, `paymentCheck`). */
export function standaloneInstallmentsCheck(form: StandaloneOrderForm, generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL) {
  return paymentCheck(standaloneOrderTotal(form, generatesFinancial), {
    condition: form.payment.condition,
    installments: standaloneInstallments(form, generatesFinancial),
    expenses: expensesOf(form.payment),
  });
}

/** Primeiro problema do formulário, na ordem em que aparece na tela; `null` quando dá para salvar. */
export function validateStandaloneOrder(
  form: StandaloneOrderForm,
  generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL
): StandaloneOrderError | null {
  if (!form.provider_uuid) return 'provider';
  if (!form.farm_uuid) return 'farm';
  if (!form.operation_uuid) return 'operation';
  const filled = form.items.filter((item) => !isBlank(item));
  if (filled.length === 0) return 'items';
  if (filled.some((item) => !isComplete(item, generatesFinancial(itemOperation(form, item))))) return 'itemIncomplete';
  // Com condição de pagamento, precisa de nº de parcelas e 1º vencimento, e as parcelas conferem com o total.
  const p = form.payment;
  if (!p.condition.trim()) return null;
  if (!(p.installments ?? 0) || !p.first_due) return 'paymentIncomplete';
  const rows = standaloneInstallments(form, generatesFinancial);
  if (rows.some((row) => !row.due_date || !(row.value > 0))) return 'installmentIncomplete';
  if (standaloneInstallmentsCheck(form, generatesFinancial).diff !== 0) return 'installmentsMismatch';
  return null;
}

/** Monta o envio: ignora linhas em branco; exige um formulário válido. Cada item leva a sua Operação. */
export function buildStandaloneOrderPayload(
  form: StandaloneOrderForm,
  generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL
): StandaloneOrderPayload {
  if (validateStandaloneOrder(form, generatesFinancial)) throw new Error('Ordem avulsa inválida');
  return {
    provider_uuid: form.provider_uuid as string,
    farm_uuid: form.farm_uuid as string,
    operation_uuid: form.operation_uuid as string,
    delivery_forecast: form.delivery_forecast || null,
    items: completeItems(form, generatesFinancial).map((item) => ({
      description: item.description.trim(),
      quantity: item.quantity as number,
      unit_price: item.unit_price ?? 0,
      operation_uuid: itemOperation(form, item) as string,
    })),
    delivery: form.delivery.place.trim()
      ? {
          freight_type: form.delivery.freight_type,
          place: form.delivery.place.trim(),
          carrier: form.delivery.carrier.trim() || null,
          needs_unloading: form.delivery.needs_unloading,
          note: form.delivery.note.trim() || null,
        }
      : null,
    payment: form.payment.condition.trim()
      ? {
          condition: form.payment.condition.trim(),
          installments: standaloneInstallments(form, generatesFinancial),
          expenses: expensesOf(form.payment),
        }
      : null,
  };
}

// ---- aprovação da avulsa pela alçada (decisão do dono de 02/12/2026) ------------

/**
 * Situações da Ordem avulsa na aprovação (os números da Solicitação, por baixo, como as outras
 * situações da Ordem no protótipo): 3 "Aguardando aprovação", 5 recusada e 6 "Aguardando a compra"
 * (ativa). A API deve ganhar as situações da Ordem de verdade.
 */
export const STANDALONE_ORDER_STATUS = { awaitingApproval: 3, rejected: 5, active: 6 } as const;

/**
 * Valor que decide o caminho da avulsa (aprovação automática e faixa da alçada): o TOTAL FINANCEIRO
 * da Ordem — sem a bonificação e sem as despesas (frete, seguro, outras), como o "Total" da Ordem
 * (premissa P5-3). Mesma conta do formulário (`standaloneOrderTotal`).
 */
export function standaloneApprovalValue(
  form: StandaloneOrderForm,
  generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL
): number {
  return standaloneOrderTotal(form, generatesFinancial);
}

export type StandaloneOrderEvent =
  /** Criar: o caminho decidido por `finishDecision` (o mesmo da Cotação). */
  | { type: 'create'; route: FinishRoute }
  /** Uma aprovação; `complete` = atingiu o número necessário da faixa. */
  | { type: 'approve'; complete: boolean }
  /** Recusa (com motivo): encerra, a Ordem não segue para a compra. */
  | { type: 'reject' };

/**
 * Situação da avulsa depois do evento; `null` = não vale (não cria ou a ação não cabe agora):
 *   criar ─direto (Simples) ou dentro da aprovação automática→ 6 (ativa)
 *         ─acima dela, com alçada e aprovador na fazenda→ 3 (Aguardando aprovação)
 *         ─sem alçada para o tipo ou sem aprovador que possa começar→ não cria
 *   3 ─aprovar→ 3 (falta aprovação) ou 6 (completa)
 *   3 ─recusar→ 5 (recusada; não volta)
 * Sem ciência: a avulsa não tem cotação.
 */
export function nextStandaloneOrderStatus(current: number | null, event: StandaloneOrderEvent): number | null {
  const { awaitingApproval, rejected, active } = STANDALONE_ORDER_STATUS;
  switch (event.type) {
    case 'create':
      if (current !== null) return null;
      if (event.route === 'direct' || event.route === 'auto') return active;
      return event.route === 'approval' ? awaitingApproval : null;
    case 'approve':
      if (current !== awaitingApproval) return null;
      return event.complete ? active : awaitingApproval;
    case 'reject':
      return current === awaitingApproval ? rejected : null;
    default:
      return null;
  }
}
