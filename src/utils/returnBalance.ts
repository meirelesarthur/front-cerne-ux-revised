// src/utils/returnBalance.ts
// -----------------------------------------------------------------------------
// Devolução a partir do documento (T-14, ESP-16; onda F8 da fila fiscal, 03/12/2026). Regra pura, sem React; a
// MESMA na tela e no simulador (`mocks/dev-api/handlers/returnsDemo.ts`; critério geral 11: mesma recusa, mesma
// frase).
//
//   - Saldo por item (C-17): comprado (ou vendido), já devolvido e saldo. O "já devolvido" conta as devoluções
//     autorizadas e as que estão no envio; a devolução cancelada não conta (o saldo volta; ESP-16, regra 6).
//   - A quantidade a devolver nunca passa do saldo; aceita fração de embalagem (até 3 casas; ESP-16, "Entra").
//   - Impostos na proporção da quantidade devolvida, só leitura (ESP-16, regra 5): quantidade ÷ original × imposto
//     da origem, em centavos. A devolução que zera o saldo do item fecha exatamente: leva o imposto da origem
//     menos o que já foi devolvido (a soma das devoluções nunca passa do imposto da nota de origem).
//   - A origem precisa estar lançada e não cancelada; sem saldo em nenhum item, nada a devolver (ESP-16, regra 1).
//   - Só as Operações cujo tipo desfaz o tipo da origem (ESP-03, aceite 4); a lista já vem filtrada, e a recusa
//     cobre a Operação que não desfaz.
//   - Parceiro é o da origem; trocar exige a permissão própria e o motivo (ESP-16, regra 4), de 15 a 255 caracteres
//     (29/12/2026, front oficial).
//   - A devolução em digitação já reserva o saldo (29/12/2026, front oficial).
//   - O motivo da devolução é opcional (decisão do dono, 04/12/2026, presunção 19; substitui PF8-4): até 255
//     caracteres e vai para a nota quando preenchido.
// -----------------------------------------------------------------------------

export type ReturnTaxField = 'icms' | 'ipi' | 'pis' | 'cofins';
export type ReturnTaxes = Record<ReturnTaxField, number>;

export const RETURN_TAX_FIELDS: ReturnTaxField[] = ['icms', 'ipi', 'pis', 'cofins'];

/** Casas da quantidade (fração de embalagem). */
export const RETURN_QUANTITY_DECIMALS = 3;
/** Tamanho máximo do motivo da devolução e do motivo da troca de parceiro. */
export const RETURN_REASON_MAX = 255;
/** Tamanho mínimo do motivo da troca de parceiro. */
export const RETURN_PARTNER_REASON_MIN = 15;

export const ZERO_TAXES: ReturnTaxes = { icms: 0, ipi: 0, pis: 0, cofins: 0 };

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100;
const round3 = (value: number) => Math.round((Number(value) || 0) * 1000) / 1000;

/** Item da nota de origem, com o que já foi devolvido. */
export interface ReturnSourceItem {
  key: string;
  description: string;
  unit: string;
  /** Quantidade da nota de origem. */
  quantity: number;
  unit_price: number;
  /** Impostos do item inteiro na nota de origem. */
  taxes: ReturnTaxes;
  /** Quantidade já devolvida (autorizada ou no envio). */
  returned: number;
  /** Impostos já devolvidos (das mesmas devoluções). */
  returned_taxes: ReturnTaxes;
}

/** Situação da nota de origem para a devolução. */
export type ReturnSourceState = 'active' | 'cancelled' | 'notLaunched';

/** Por que a origem não oferece devolução. */
export type ReturnSourceBlock = 'cancelled' | 'notLaunched' | 'exhausted';

/** Saldo do item: original − já devolvido, nunca negativo. */
export function returnItemBalance(item: Pick<ReturnSourceItem, 'quantity' | 'returned'>): number {
  return Math.max(0, round3(item.quantity - item.returned));
}

/** Nenhum item com saldo. */
export function returnSourceExhausted(items: readonly Pick<ReturnSourceItem, 'quantity' | 'returned'>[]): boolean {
  return items.every((item) => returnItemBalance(item) <= 0);
}

/** O que impede devolver a partir da origem; `null` = pode devolver. */
export function returnSourceBlock(
  state: ReturnSourceState,
  items: readonly Pick<ReturnSourceItem, 'quantity' | 'returned'>[]
): ReturnSourceBlock | null {
  if (state === 'cancelled') return 'cancelled';
  if (state === 'notLaunched') return 'notLaunched';
  if (returnSourceExhausted(items)) return 'exhausted';
  return null;
}

/** A origem oferece a ação "Devolver" (lançada, não cancelada e com saldo). */
export const offersReturn = (
  state: ReturnSourceState,
  items: readonly Pick<ReturnSourceItem, 'quantity' | 'returned'>[]
): boolean => returnSourceBlock(state, items) === null;

const decimalsOf = (value: number) => {
  const text = String(value);
  if (text.includes('e-')) return Number(text.split('e-')[1]) || 0;
  return text.includes('.') ? text.split('.')[1].length : 0;
};

export type ReturnQuantityProblem = 'invalid' | 'overBalance';

/** Confere a quantidade de um item; vazio ou zero = o item não entra (sem problema). */
export function returnQuantityProblem(
  item: Pick<ReturnSourceItem, 'quantity' | 'returned'>,
  quantity: number | null | undefined
): ReturnQuantityProblem | null {
  if (quantity === null || quantity === undefined) return null;
  if (!Number.isFinite(quantity) || quantity < 0 || decimalsOf(quantity) > RETURN_QUANTITY_DECIMALS) return 'invalid';
  if (quantity === 0) return null;
  if (round3(quantity) > returnItemBalance(item)) return 'overBalance';
  return null;
}

/** Os impostos da quantidade devolvida (só leitura); a devolução que zera o saldo fecha o imposto da origem. */
export function proportionalTaxes(item: ReturnSourceItem, quantity: number): ReturnTaxes {
  if (!(quantity > 0) || item.quantity <= 0) return { ...ZERO_TAXES };
  const balance = returnItemBalance(item);
  const closes = round3(quantity) >= balance;
  const taxes = { ...ZERO_TAXES };
  for (const field of RETURN_TAX_FIELDS) {
    taxes[field] = closes
      ? Math.max(0, round2(item.taxes[field] - item.returned_taxes[field]))
      : round2((item.taxes[field] * quantity) / item.quantity);
  }
  return taxes;
}

/** Valor dos produtos devolvidos. */
export const returnLineValue = (item: Pick<ReturnSourceItem, 'unit_price'>, quantity: number): number =>
  quantity > 0 ? round2(item.unit_price * quantity) : 0;

// ---- a conferência da devolução ------------------------------------------------------------------------------------

export interface ReturnOperationRef {
  uuid: string;
  name: string;
  /** O tipo da Operação desfaz o tipo da origem. */
  undoes: boolean;
}

export interface ReturnPartnerChange {
  /** O parceiro escolhido é outro que não o da origem. */
  changed: boolean;
  /** Quem confere tem a permissão de trocar o parceiro. */
  allowed: boolean;
  reason: string;
}

export interface ReturnCheckInput {
  state: ReturnSourceState;
  items: readonly ReturnSourceItem[];
  operation: ReturnOperationRef | null;
  /** Quantidade a devolver por item (vazio = não devolve o item). */
  quantities: Readonly<Record<string, number | null | undefined>>;
  partner: ReturnPartnerChange;
  reason: string;
}

export type ReturnProblem =
  | { code: 'source'; block: ReturnSourceBlock }
  | { code: 'overBalance'; key: string; item: string; balance: number; unit: string }
  | { code: 'invalid'; key: string; item: string }
  | { code: 'empty' }
  | { code: 'noOperation' }
  | { code: 'operation'; operation: string }
  | { code: 'partnerPermission' }
  | { code: 'partnerReason' }
  | { code: 'reasonLength' };

export interface ReturnCheckLine {
  key: string;
  item: ReturnSourceItem;
  balance: number;
  /** Quantidade que vai na devolução (0 quando o item não entra ou tem problema). */
  quantity: number;
  /** Saldo depois desta devolução. */
  after: number;
  value: number;
  taxes: ReturnTaxes;
  problem: ReturnQuantityProblem | null;
}

export interface ReturnTotals extends ReturnTaxes {
  products: number;
  /** Valor da nota: produtos + IPI (o ICMS, o PIS e a COFINS estão no preço). */
  total: number;
}

export interface ReturnCheck {
  lines: ReturnCheckLine[];
  totals: ReturnTotals;
  problems: ReturnProblem[];
  blocked: boolean;
}

/** Confere a devolução inteira; os problemas vêm na ordem em que a tela mostra (o primeiro é o motivo da recusa). */
export function returnCheck(input: ReturnCheckInput): ReturnCheck {
  const lines: ReturnCheckLine[] = input.items.map((item) => {
    const raw = input.quantities[item.key];
    const problem = returnQuantityProblem(item, raw);
    const balance = returnItemBalance(item);
    const quantity = problem || raw === null || raw === undefined ? 0 : round3(raw);
    return {
      key: item.key,
      item,
      balance,
      quantity,
      after: Math.max(0, round3(balance - quantity)),
      value: returnLineValue(item, quantity),
      taxes: proportionalTaxes(item, quantity),
      problem,
    };
  });

  const totals: ReturnTotals = { products: 0, icms: 0, ipi: 0, pis: 0, cofins: 0, total: 0 };
  for (const line of lines) {
    totals.products = round2(totals.products + line.value);
    for (const field of RETURN_TAX_FIELDS) totals[field] = round2(totals[field] + line.taxes[field]);
  }
  totals.total = round2(totals.products + totals.ipi);

  const problems: ReturnProblem[] = [];
  const block = returnSourceBlock(input.state, input.items);
  if (block) problems.push({ code: 'source', block });
  for (const line of lines) {
    if (line.problem === 'overBalance')
      problems.push({ code: 'overBalance', key: line.key, item: line.item.description, balance: line.balance, unit: line.item.unit });
  }
  for (const line of lines) {
    if (line.problem === 'invalid') problems.push({ code: 'invalid', key: line.key, item: line.item.description });
  }
  if (!block && lines.every((line) => line.quantity <= 0 && !line.problem)) problems.push({ code: 'empty' });
  if (!input.operation) problems.push({ code: 'noOperation' });
  else if (!input.operation.undoes) problems.push({ code: 'operation', operation: input.operation.name });
  if (input.partner.changed && !input.partner.allowed) problems.push({ code: 'partnerPermission' });
  else if (input.partner.changed) {
    const { length } = input.partner.reason.trim();
    if (length < RETURN_PARTNER_REASON_MIN || length > RETURN_REASON_MAX) problems.push({ code: 'partnerReason' });
  }
  // Presunção 19 (04/12/2026): o motivo é opcional; só o tamanho é conferido.
  if (input.reason.trim().length > RETURN_REASON_MAX) problems.push({ code: 'reasonLength' });

  return { lines, totals, problems, blocked: problems.length > 0 };
}

// ---- a frase de cada impedimento (a mesma na tela e no simulador) --------------------------------------------------

export interface ReturnBlockText {
  reason: string;
  nextStep: string;
}

export interface ReturnProblemTexts {
  cancelled: ReturnBlockText;
  notLaunched: ReturnBlockText;
  exhausted: ReturnBlockText;
  overBalance: ReturnBlockText;
  invalid: ReturnBlockText;
  empty: ReturnBlockText;
  noOperation: ReturnBlockText;
  operation: ReturnBlockText;
  partnerPermission: ReturnBlockText;
  partnerReason: ReturnBlockText;
  reasonLength: ReturnBlockText;
}

const fill = (template: string, params: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (whole, name: string) => (params[name] === undefined ? whole : String(params[name])));

/** Motivo e próximo passo do impedimento (C-16). `quantity` formata a quantidade como a tela. */
export function returnProblemText(
  problem: ReturnProblem,
  texts: ReturnProblemTexts,
  quantity: (value: number) => string = (value) => String(value)
): ReturnBlockText {
  switch (problem.code) {
    case 'source':
      return texts[problem.block];
    case 'overBalance':
      return {
        reason: fill(texts.overBalance.reason, { item: problem.item, balance: quantity(problem.balance), unit: problem.unit }),
        nextStep: texts.overBalance.nextStep,
      };
    case 'invalid':
      return { reason: fill(texts.invalid.reason, { item: problem.item }), nextStep: texts.invalid.nextStep };
    case 'operation':
      return { reason: fill(texts.operation.reason, { operation: problem.operation }), nextStep: texts.operation.nextStep };
    case 'partnerReason':
      return {
        reason: fill(texts.partnerReason.reason, { min: RETURN_PARTNER_REASON_MIN, max: RETURN_REASON_MAX }),
        nextStep: texts.partnerReason.nextStep,
      };
    case 'reasonLength':
      return { reason: fill(texts.reasonLength.reason, { max: RETURN_REASON_MAX }), nextStep: texts.reasonLength.nextStep };
    default:
      return texts[problem.code];
  }
}
