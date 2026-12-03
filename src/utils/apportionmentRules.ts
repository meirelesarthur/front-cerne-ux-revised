// src/utils/apportionmentRules.ts
// -----------------------------------------------------------------------------
// Regras PURAS da peça única de rateio (C-18; ESP-30; onda F2 da fila fiscal, 02/12/2026). Portável: não
// depende de tela nem de mock. Usada pela peça do kit (`components/ui/CostApportionment.tsx`), pelas telas que
// rateiam (Ordem e Cotação, Contas a Pagar, Contas a Receber, Adiantamento, Mov. Caixa / Bancário) e pelos
// dados de demonstração, que recusam o mesmo que a tela, com a mesma mensagem (critério geral 11).
//
// ESP-30:
//   - regra 1: toda linha tem categoria financeira, centro de custo e a parte, em valor e em percentual; o
//     usuário edita um dos dois e o outro é calculado (`withPercent`, `withValue`);
//   - regra 2: regra ÚNICA de fechamento — a soma fecha 100% e o valor total do documento
//     (`checkApportionment`);
//   - regra 3: só categorias e centros analíticos ativos (quem lista as opções já filtra);
//   - regra 4: os centros ligados à categoria vêm primeiro (`centersForCategory`); a conta contábil da
//     categoria aparece em leitura; categoria sem conta segue sem bloquear;
//   - regra 9: "Custeio / Investimento" vem da categoria (não é pedido de novo);
//   - regra 10: o erro aponta a linha e a diferença; nada é ajustado em silêncio (`apportionmentProblem`).
// -----------------------------------------------------------------------------

/** "Custeio / Investimento" (D-21), herdado da categoria; `null` em categoria de receita. */
export type ApportionmentClassification = 'custeio' | 'investimento';

/** Conta contábil padrão da categoria (D-19 = a conta vem da categoria, em leitura). */
export interface ApportionmentAccount {
  code: string;
  name: string;
}

/** Categoria financeira como o rateio lê: classificação, conta e centros ligados vêm dela. */
export interface ApportionmentCategory {
  uuid: string;
  name: string;
  classification: ApportionmentClassification | null;
  account?: ApportionmentAccount | null;
  /** Centros ligados à categoria (ESP-31, regra 5): vêm primeiro na lista de centros. */
  cost_center_uuids?: string[];
}

export interface ApportionmentCenter {
  uuid: string;
  name: string;
}

/**
 * De onde veio a linha (ESP-30, regra 5; C-01): Operação → produto (ou Serviço) → fornecedor → rateio padrão
 * da categoria na fazenda; `document` = veio da etapa anterior (ordem → nota → título); `adjusted` = mudada
 * por alguém nesta etapa (regra 6).
 */
export type ApportionmentOrigin = 'operation' | 'product' | 'service' | 'provider' | 'category' | 'document' | 'adjusted';

export interface ApportionmentLine {
  category: ApportionmentCategory | null;
  cost_center: ApportionmentCenter | null;
  /** Parte em valor (R$). */
  value: number;
  /** Parte em percentual do total. */
  percent: number;
  /** `null` = a linha nasceu sem padrão (alguém escolheu). */
  origin: ApportionmentOrigin | null;
}

export const APPORTIONMENT_PERCENT = 100;

export const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100;

/** Valor da parte a partir do percentual (2 casas). */
export function valueFromPercent(total: number, percent: number): number {
  return round2((round2(total) * (Number(percent) || 0)) / APPORTIONMENT_PERCENT);
}

/** Percentual da parte a partir do valor (2 casas); total zero = 0%. */
export function percentFromValue(total: number, value: number): number {
  const base = round2(total);
  return base === 0 ? 0 : round2(((Number(value) || 0) * APPORTIONMENT_PERCENT) / base);
}

/** Linha com o percentual digitado: o valor é calculado (regra 1). */
export function withPercent<T extends ApportionmentLine>(line: T, total: number, percent: number): T {
  return { ...line, percent: round2(percent), value: valueFromPercent(total, percent) };
}

/** Linha com o valor digitado: o percentual é calculado (regra 1). */
export function withValue<T extends ApportionmentLine>(line: T, total: number, value: number): T {
  return { ...line, value: round2(value), percent: percentFromValue(total, value) };
}

/**
 * Valores das linhas a partir dos percentuais, para um total (novo documento, ou o total mudou): quando os
 * percentuais fecham 100%, a última linha leva a sobra do arredondamento e os valores fecham o total.
 */
export function spreadByPercent<T extends ApportionmentLine>(lines: T[], total: number): T[] {
  const next = lines.map((line) => ({ ...line, value: valueFromPercent(total, line.percent) }));
  const percents = round2(next.reduce((sum, line) => sum + (Number(line.percent) || 0), 0));
  if (next.length > 0 && percents === APPORTIONMENT_PERCENT) {
    const others = round2(next.slice(0, -1).reduce((sum, line) => sum + line.value, 0));
    next[next.length - 1] = { ...next[next.length - 1], value: round2(round2(total) - others) };
  }
  return next;
}

export type ApportionmentError = 'empty' | 'category' | 'cost_center' | 'amount' | 'duplicate' | 'percent_sum' | 'value_sum';

export interface ApportionmentCheck {
  /** Soma dos percentuais. */
  percent: number;
  /** Soma dos valores. */
  value: number;
  /** O que falta (> 0) ou passou (< 0) para fechar 100%. */
  percentDiff: number;
  /** O que falta (> 0) ou passou (< 0) para fechar o total do documento. */
  valueDiff: number;
  error: ApportionmentError | null;
  /** Linha (base 0) com o erro; `null` nos erros do rateio inteiro. */
  rowIndex: number | null;
}

const pairKey = (line: Pick<ApportionmentLine, 'category' | 'cost_center'>) =>
  `${line.category?.uuid ?? ''}|${line.cost_center?.uuid ?? ''}`;

/**
 * Regra única de fechamento (ESP-30, regras 1, 2 e 10), a mesma em todas as telas e no simulador: ao menos uma
 * linha; cada linha com categoria, centro e parte maior que zero; sem repetir categoria e centro; a soma fecha
 * 100% e o total do documento (tolerância de 1 centavo e de 0,01 ponto, só do arredondamento). O erro aponta
 * a linha e a diferença; nada é corrigido em silêncio. `total` ausente = só os percentuais (sem valor à vista).
 */
export function checkApportionment(
  lines: Pick<ApportionmentLine, 'category' | 'cost_center' | 'value' | 'percent'>[],
  total?: number | null
): ApportionmentCheck {
  const percent = round2(lines.reduce((sum, line) => sum + (Number(line.percent) || 0), 0));
  const value = round2(lines.reduce((sum, line) => sum + (Number(line.value) || 0), 0));
  const percentDiff = round2(APPORTIONMENT_PERCENT - percent);
  const valueDiff = total == null ? 0 : round2(round2(total) - value);
  const fail = (error: ApportionmentError, rowIndex: number | null): ApportionmentCheck => ({
    percent,
    value,
    percentDiff,
    valueDiff,
    error,
    rowIndex,
  });
  if (lines.length === 0) return fail('empty', null);
  const noCategory = lines.findIndex((line) => !line.category);
  if (noCategory >= 0) return fail('category', noCategory);
  const noCenter = lines.findIndex((line) => !line.cost_center);
  if (noCenter >= 0) return fail('cost_center', noCenter);
  const noAmount = lines.findIndex((line) => !(Number(line.percent) > 0) && !(Number(line.value) > 0));
  if (noAmount >= 0) return fail('amount', noAmount);
  const seen = new Map<string, number>();
  for (let index = 0; index < lines.length; index += 1) {
    const key = pairKey(lines[index]);
    if (seen.has(key)) return fail('duplicate', index);
    seen.set(key, index);
  }
  if (Math.abs(percentDiff) > 0.01) return fail('percent_sum', null);
  if (total != null && Math.abs(valueDiff) > 0.01) return fail('value_sum', null);
  return { percent, value, percentDiff, valueDiff, error: null, rowIndex: null };
}

/** Textos das recusas (do i18n da tela; o simulador usa os de PT-BR). Marcas: {row}, {percent}, {diff}, {value}. */
export interface ApportionmentProblemTexts {
  empty: string;
  category: string;
  cost_center: string;
  amount: string;
  duplicate: string;
  percent_sum: string;
  value_sum: string;
}

const brNumber = (value: number) => value.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const brMoney = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/**
 * A recusa em frase (a mesma na tela e no simulador): aponta a linha (base 1) e a diferença. `null` = fecha.
 */
export function apportionmentProblem(check: ApportionmentCheck, texts: ApportionmentProblemTexts): string | null {
  if (!check.error) return null;
  return texts[check.error]
    .replace('{row}', String((check.rowIndex ?? 0) + 1))
    .replace('{percent}', brNumber(check.percent))
    .replace('{diff}', check.error === 'value_sum' ? brMoney(Math.abs(check.valueDiff)) : brNumber(Math.abs(check.percentDiff)))
    .replace('{value}', brMoney(check.value));
}

/** Centros da lista com os ligados à categoria primeiro (ESP-30, regra 4); a ordem de cada grupo é mantida. */
export function centersForCategory<T extends { uuid: string }>(
  centers: T[],
  category: Pick<ApportionmentCategory, 'cost_center_uuids'> | null | undefined
): { linked: T[]; others: T[] } {
  const linkedUuids = new Set(category?.cost_center_uuids ?? []);
  return {
    linked: centers.filter((center) => linkedUuids.has(center.uuid)),
    others: centers.filter((center) => !linkedUuids.has(center.uuid)),
  };
}

/** O rateio mudou? (categoria, centro e percentual, na ordem). Serve para marcar "ajustado" (regra 6). */
export function sameLines(
  a: Pick<ApportionmentLine, 'category' | 'cost_center' | 'percent'>[],
  b: Pick<ApportionmentLine, 'category' | 'cost_center' | 'percent'>[]
): boolean {
  if (a.length !== b.length) return false;
  return a.every(
    (line, index) =>
      line.category?.uuid === b[index].category?.uuid &&
      line.cost_center?.uuid === b[index].cost_center?.uuid &&
      round2(line.percent) === round2(b[index].percent)
  );
}

/** Uma parte do rateio padrão da categoria numa fazenda (ESP-31, regra 7): centro e percentual. */
export interface CategoryDefaultShare {
  cost_center: ApportionmentCenter;
  percent: number;
}

/** Padrões que alimentam o rateio que nasce (ESP-30, regra 5). Os que não existirem ficam de fora. */
export interface ApportionmentDefaults {
  /** Categoria financeira padrão da Operação (ESP-08). A Operação nunca traz centro (D-25). */
  operation?: ApportionmentCategory | null;
  /** O produto (ou o Serviço) da linha, com categoria e centro padrão (ESP-33, regra 8). */
  item?: { kind: 'product' | 'service'; category: ApportionmentCategory | null; cost_center?: ApportionmentCenter | null } | null;
  /** O fornecedor, com categoria e centro padrão. */
  provider?: { category: ApportionmentCategory | null; cost_center?: ApportionmentCenter | null } | null;
  /** Rateio padrão da categoria na fazenda do documento (vazio = a categoria não tem). */
  categoryDefault?: (categoryUuid: string) => CategoryDefaultShare[];
  /** Centro padrão da fazenda, quando nenhum outro padrão dá o centro. */
  farmCenter?: ApportionmentCenter | null;
}

/**
 * Rateio que nasce preenchido (ESP-30, regra 5; premissa PF2-3 do protótipo): a categoria é a primeira que
 * existir na ordem Operação → produto (ou Serviço) → fornecedor; o centro vem do produto ou do fornecedor; sem
 * eles, do rateio padrão da categoria na fazenda (várias linhas, com os percentuais dele); sem ele, do centro
 * padrão da fazenda. Cada linha leva a origem (C-01). Os valores fecham o total.
 */
export function bornApportionment(defaults: ApportionmentDefaults, total: number): ApportionmentLine[] {
  const fromOperation = defaults.operation ? { category: defaults.operation, origin: 'operation' as const } : null;
  const fromItem = defaults.item?.category ? { category: defaults.item.category, origin: defaults.item.kind } : null;
  const fromProvider = defaults.provider?.category ? { category: defaults.provider.category, origin: 'provider' as const } : null;
  const found = fromOperation ?? fromItem ?? fromProvider;
  const category = found?.category ?? null;
  const origin: ApportionmentOrigin | null = found?.origin ?? null;
  const ownCenter = defaults.item?.cost_center ?? defaults.provider?.cost_center ?? null;

  if (!ownCenter && category && defaults.categoryDefault) {
    const shares = defaults.categoryDefault(category.uuid).filter((share) => Number(share.percent) > 0);
    if (shares.length > 0) {
      return spreadByPercent(
        shares.map((share) => ({
          category,
          cost_center: share.cost_center,
          value: 0,
          percent: round2(share.percent),
          origin: 'category' as const,
        })),
        total
      );
    }
  }
  return spreadByPercent(
    [{ category, cost_center: ownCenter ?? defaults.farmCenter ?? null, value: 0, percent: APPORTIONMENT_PERCENT, origin }],
    total
  );
}

/** Linha nova para "Adicionar": a mesma categoria da primeira e o que falta para fechar. */
export function nextLine(lines: ApportionmentLine[], total: number): ApportionmentLine {
  const check = checkApportionment(lines, total);
  const missing = Math.max(0, check.percentDiff);
  return withPercent(
    { category: lines[0]?.category ?? null, cost_center: null, value: 0, percent: 0, origin: 'adjusted' },
    total,
    missing
  );
}
