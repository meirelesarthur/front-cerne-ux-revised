// src/pages/Administrativo/OrdensCompra/prototype/standaloneOrder.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (26/11/2026) — Ordem de compra AVULSA, que começa sozinha, sem
// Solicitação. Um fornecedor, uma fazenda, a Operação (obrigatória; cadastro
// de Operações, só as ativas de entrada), uma previsão de entrega da ordem e
// os itens com quantidade e valor unitário. Reunião de Suprimentos de
// 01/12/2026: a marcação saiu (Onda 1) e a Operação substituiu a categoria
// (Onda 2). Onda 5 (02/12/2026): cada item tem a sua Operação (padrão = a da
// Ordem); o mesmo produto pode vir em outra linha com uma operação de
// bonificação (tipo que não gera financeiro): ela fica fora do total financeiro
// e das parcelas e o valor unitário é só informativo (pode ficar vazio).
// 29/12/2026 (front oficial):
//   - a fazenda é a ATIVA (não há campo) e a SAFRA é opcional;
//   - a FORMA DE PAGAMENTO é do cadastro (à vista, boleto, cartão, pix, cheque) e
//     cada parcela pode ter a sua; ~~condição em texto~~;
//   - o TOTAL A PAGAR soma itens, despesas e IBS/CBS estimados, e com valor a
//     pagar as parcelas são obrigatórias e têm de fechar com ele
//     (`installmentsProblem`, em `orderInstallments.ts`); ~~parcelas automáticas
//     pelo nº, 1º vencimento e intervalo~~ (viraram o gerador do editor);
//   - produto repetido com a mesma Operação não entra.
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

import type { FinishRoute } from '../parametrizacoes/purchaseParameters';

import { type InstallmentRow, installmentsProblem, payableInstallments, withDefaultInstallment } from './orderInstallments';

export interface StandaloneOrderItemForm {
  key: string;
  description: string;
  quantity: number | null;
  unit_price: number | null;
  /** Onda 5: Operação da linha; `null` = a mesma da Ordem. */
  operation_uuid?: string | null;
}

/** Entrega combinada com o fornecedor (opcional: vai quando algo foi preenchido). */
export interface StandaloneDeliveryForm {
  freight_type: 'CIF' | 'FOB' | null;
  place: string;
  carrier: string;
  needs_unloading: boolean;
  note: string;
}

/** Pagamento: a forma do topo (vale para as parcelas que não trocarem), as despesas e as parcelas. */
export interface StandalonePaymentForm {
  payment_method: number | null;
  freight: number | null;
  insurance: number | null;
  other: number | null;
  rows: InstallmentRow[];
}

export interface StandaloneOrderForm {
  provider_uuid: string | null;
  /** A fazenda ativa (29/12/2026: sem campo na tela). */
  farm_uuid: string | null;
  operation_uuid: string | null;
  delivery_forecast: string;
  /** Safra (opcional): só as ativas na data da compra. */
  harvest_uuid: string | null;
  items: StandaloneOrderItemForm[];
  delivery: StandaloneDeliveryForm;
  payment: StandalonePaymentForm;
}

export interface StandaloneOrderPayload {
  provider_uuid: string;
  farm_uuid: string;
  operation_uuid: string;
  delivery_forecast: string | null;
  harvest_uuid: string | null;
  items: { description: string; quantity: number; unit_price: number; operation_uuid: string }[];
  delivery: {
    freight_type: 'CIF' | 'FOB' | null;
    place: string;
    carrier: string | null;
    needs_unloading: boolean;
    note: string | null;
  } | null;
  payment: {
    payment_method: number | null;
    installments: { seq: number; due_date: string; value: number; payment_method: number | null }[];
    expenses: { freight: number; insurance: number; other: number };
  };
}

export type StandaloneOrderError =
  | 'provider'
  | 'farm'
  | 'operation'
  | 'items'
  | 'itemIncomplete'
  | 'duplicateItem'
  | 'installments';

/**
 * A Operação gera financeiro? Quem chama sabe pelas opções do seletor (`generates_financial` do Tipo).
 * Sem a função, toda linha é financeira (comportamento de antes da Onda 5).
 */
export type GeneratesFinancial = (operationUuid: string | null) => boolean;

const ALWAYS_FINANCIAL: GeneratesFinancial = () => true;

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

/** A previsão nasce com a data de hoje (29/12/2026, front oficial). */
export const emptyStandaloneOrder = (today = '', farmUuid: string | null = null): StandaloneOrderForm => ({
  provider_uuid: null,
  farm_uuid: farmUuid,
  operation_uuid: null,
  delivery_forecast: today,
  harvest_uuid: null,
  items: [newStandaloneItem()],
  delivery: { freight_type: null, place: '', carrier: '', needs_unloading: false, note: '' },
  payment: { payment_method: null, freight: null, insurance: null, other: null, rows: withDefaultInstallment([]) },
});

/** Operação efetiva da linha: a dela ou, sem ela, a da Ordem. */
export function itemOperation(form: Pick<StandaloneOrderForm, 'operation_uuid'>, item: StandaloneOrderItemForm): string | null {
  return item.operation_uuid ?? form.operation_uuid;
}

const isBlank = (item: StandaloneOrderItemForm) => !item.description.trim() && !item.quantity && !item.unit_price;

/** A linha tem algo preenchido? (com um item só, "Limpar item" no lugar da lixeira). */
export const isItemFilled = (item: StandaloneOrderItemForm) => !isBlank(item) || !!item.operation_uuid;

/** Completa: descrição e quantidade; valor unitário só é exigido na linha que gera financeiro. */
function isComplete(item: StandaloneOrderItemForm, financial: boolean) {
  return !!item.description.trim() && (item.quantity ?? 0) > 0 && (!financial || (item.unit_price ?? 0) > 0);
}

/** As linhas completas, na ordem do envio (as posições da prévia da divisão são destas). */
export const completeStandaloneItems = (
  form: Pick<StandaloneOrderForm, 'operation_uuid' | 'items'>,
  generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL
) => form.items.filter((item) => isComplete(item, generatesFinancial(itemOperation(form, item))));

/** Posição (a partir de 1) da primeira linha começada e incompleta; `null` quando não há. */
export function incompleteItemPosition(
  form: Pick<StandaloneOrderForm, 'operation_uuid' | 'items'>,
  generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL
): number | null {
  const single = form.items.length === 1;
  const index = form.items.findIndex(
    (item) => (single || !isBlank(item)) && !isComplete(item, generatesFinancial(itemOperation(form, item)))
  );
  return index < 0 ? null : index + 1;
}

/**
 * Posição (a partir de 1) da linha que repete o produto de outra com a MESMA Operação (29/12/2026); `null` quando
 * nenhuma repete. Compra e bonificação do mesmo produto são linhas diferentes. Mesma regra na tela e no simulador.
 */
export function repeatedItemPosition(items: { description: string; operation_uuid: string | null }[]): number | null {
  const seen = new Set<string>();
  const index = items.findIndex((item) => {
    const name = item.description.trim().toLocaleLowerCase('pt-BR');
    if (!name) return false;
    const key = `${name}::${item.operation_uuid ?? ''}`;
    if (seen.has(key)) return true;
    seen.add(key);
    return false;
  });
  return index < 0 ? null : index + 1;
}

/** A linha é de bonificação (não gera financeiro)? */
export function isBonusItem(
  form: Pick<StandaloneOrderForm, 'operation_uuid'>,
  item: StandaloneOrderItemForm,
  generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL
): boolean {
  return !generatesFinancial(itemOperation(form, item));
}

const round2 = (value: number) => Math.round(value * 100) / 100;

const itemsSum = (items: StandaloneOrderItemForm[]) =>
  round2(items.reduce((sum, item) => sum + (item.quantity ?? 0) * (item.unit_price ?? 0), 0));

/** Total FINANCEIRO da ordem: só linhas completas cuja Operação gera financeiro. */
export function standaloneOrderTotal(form: StandaloneOrderForm, generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL): number {
  return itemsSum(completeStandaloneItems(form, generatesFinancial).filter((item) => !isBonusItem(form, item, generatesFinancial)));
}

/** Valor só informativo das linhas de bonificação. */
export function standaloneOrderBonusTotal(form: StandaloneOrderForm, generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL): number {
  return itemsSum(completeStandaloneItems(form, generatesFinancial).filter((item) => isBonusItem(form, item, generatesFinancial)));
}

/** Total a pagar: itens que geram financeiro + despesas + IBS e CBS estimados. É o que as parcelas somam. */
export function standaloneOrderPayable(
  form: StandaloneOrderForm,
  generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL,
  taxes = 0
): number {
  const e = expensesOf(form.payment);
  return round2(standaloneOrderTotal(form, generatesFinancial) + e.freight + e.insurance + e.other + taxes);
}

/** Primeiro problema do formulário, na ordem em que aparece na tela; `null` quando dá para salvar. */
export function validateStandaloneOrder(
  form: StandaloneOrderForm,
  generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL,
  taxes = 0,
  orderDate = ''
): StandaloneOrderError | null {
  if (!form.provider_uuid) return 'provider';
  if (!form.farm_uuid) return 'farm';
  if (!form.operation_uuid) return 'operation';
  const filled = form.items.filter((item) => !isBlank(item));
  if (filled.length === 0) return 'items';
  if (filled.some((item) => !isComplete(item, generatesFinancial(itemOperation(form, item))))) return 'itemIncomplete';
  if (repeatedItemPosition(form.items.map((item) => ({ description: item.description, operation_uuid: itemOperation(form, item) })))) {
    return 'duplicateItem';
  }
  const payable = standaloneOrderPayable(form, generatesFinancial, taxes);
  return installmentsProblem(payableInstallments(form.payment.rows, payable), payable, orderDate) ? 'installments' : null;
}

/** Monta o envio: ignora linhas em branco; exige um formulário válido. Cada item leva a sua Operação. */
export function buildStandaloneOrderPayload(
  form: StandaloneOrderForm,
  generatesFinancial: GeneratesFinancial = ALWAYS_FINANCIAL,
  taxes = 0,
  orderDate = ''
): StandaloneOrderPayload {
  if (validateStandaloneOrder(form, generatesFinancial, taxes, orderDate)) throw new Error('Ordem avulsa inválida');
  const { delivery, payment } = form;
  const hasDelivery =
    !!delivery.freight_type || !!delivery.place.trim() || !!delivery.carrier.trim() || delivery.needs_unloading || !!delivery.note.trim();
  const payable = standaloneOrderPayable(form, generatesFinancial, taxes);
  return {
    provider_uuid: form.provider_uuid as string,
    farm_uuid: form.farm_uuid as string,
    operation_uuid: form.operation_uuid as string,
    delivery_forecast: form.delivery_forecast || null,
    harvest_uuid: form.harvest_uuid,
    items: completeStandaloneItems(form, generatesFinancial).map((item) => ({
      description: item.description.trim(),
      quantity: item.quantity as number,
      unit_price: item.unit_price ?? 0,
      operation_uuid: itemOperation(form, item) as string,
    })),
    delivery: hasDelivery
      ? {
          freight_type: delivery.freight_type,
          place: delivery.place.trim(),
          carrier: delivery.carrier.trim() || null,
          needs_unloading: delivery.needs_unloading,
          note: delivery.note.trim() || null,
        }
      : null,
    payment: {
      payment_method: payment.payment_method,
      installments: payableInstallments(payment.rows, payable).map((row, index) => ({
        seq: index + 1,
        due_date: row.due_date as string,
        value: row.value as number,
        payment_method: row.payment_method ?? payment.payment_method,
      })),
      expenses: expensesOf(payment),
    },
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
 *         ─sem alçada para o tipo, acima da maior alçada ou sem aprovador que possa começar→ não cria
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
