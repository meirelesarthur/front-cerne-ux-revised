// src/pages/Fiscal/Complementar/complementaryRules.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026, front oficial; não portar enquanto a API não existir) — regras PURAS da nota
// complementar, usadas pela tela e pelo simulador: o campo corrigível de cada modo, a diferença da linha, a recusa de
// redução (a complementar só aumenta valor), o par base e imposto, o bloqueio da origem, o aviso de prazo, o aviso da
// cooperativa no ES com "Li e confirmo", o corpo da gravação e a leitura das recusas.
// -----------------------------------------------------------------------------

import { isAxiosError } from 'axios';

import { round2 } from '@/utils/apportionmentRules';

import type {
  ComplementaryBlock,
  ComplementaryField,
  ComplementaryLineInput,
  ComplementaryMode,
  ComplementaryPayload,
  ComplementaryPayloadLine,
  ComplementaryProblem,
  ComplementarySource,
  ComplementarySourceLine,
  ComplementaryTotals,
  ComplementaryWarning,
} from '@/@types/v2/ComplementaryNfe';

export const COMPLEMENTARY_MODES: ComplementaryMode[] = ['price', 'quantity', 'tax'];

/** Rota da tela (registrada em `src/router/index.tsx`). */
export const COMPLEMENTARY_ROUTE = '/fiscal/nfe-emitidas/:nfeId/complementar';

/** Caminho da complementar a partir da NF-e de origem; com `draftUuid`, abre a complementar já salva em leitura. */
export const complementaryPath = (nfeUuid: string, draftUuid?: string | null): string =>
  draftUuid
    ? `/fiscal/nfe-emitidas/${nfeUuid}/complementar?nota=${draftUuid}`
    : `/fiscal/nfe-emitidas/${nfeUuid}/complementar`;

const FIELDS_BY_MODE: Record<ComplementaryMode, ComplementaryField[]> = {
  price: ['new_unit_price'],
  quantity: ['quantity'],
  tax: ['icms_base', 'icms_amount', 'ipi_base', 'ipi_amount'],
};

/** Pares base e imposto do modo imposto: os dois andam juntos. */
const TAX_PAIRS = [
  ['icms_base', 'icms_amount'],
  ['ipi_base', 'ipi_amount'],
] as const;

/** Campos que o modo abre para digitar: só o corrigível. */
export const editableFields = (mode: ComplementaryMode): ComplementaryField[] =>
  FIELDS_BY_MODE[mode];

const isFilled = (value: number | null | undefined): value is number =>
  value !== null && value !== undefined && !Number.isNaN(Number(value));

const positive = (value: number | null | undefined): value is number =>
  isFilled(value) && value > 0;

/**
 * A linha tem valor que entra na nota. Preço e quantidade: campo preenchido (zero conta, e é recusado). Imposto: zero
 * ou vazio é "sem imposto" naquele par, não é redução (só negativo é).
 */
export function lineIsFilled(
  mode: ComplementaryMode,
  input: ComplementaryLineInput | undefined
): boolean {
  if (mode === 'tax') {
    return editableFields('tax').some(
      (field) => positive(input?.[field]) || (input?.[field] ?? 0) < 0
    );
  }
  return editableFields(mode).some((field) => isFilled(input?.[field]));
}

/**
 * Valor que a linha acrescenta (R$): preço = (novo − original) × quantidade; quantidade = a mais × unitário original;
 * imposto = ICMS + IPI informados. Linha vazia = 0.
 */
export function lineDifference(
  mode: ComplementaryMode,
  line: ComplementarySourceLine,
  input: ComplementaryLineInput | undefined
): number {
  if (mode === 'price') {
    const price = input?.new_unit_price;
    return isFilled(price) ? round2((price - line.unit_price) * line.quantity) : 0;
  }
  if (mode === 'quantity') {
    return isFilled(input?.quantity) ? round2(input.quantity * line.unit_price) : 0;
  }
  const icms = input?.icms_amount;
  const ipi = input?.ipi_amount;
  return round2((positive(icms) ? icms : 0) + (positive(ipi) ? ipi : 0));
}

/** Problema local do campo: `reduction` (não aumenta valor) ou `taxPair` (base e imposto andam juntos). */
export type ComplementaryFieldProblem = 'reduction' | 'taxPair';

/** Recusa local da linha. Campo vazio não é erro. */
export function validateLine(
  mode: ComplementaryMode,
  line: ComplementarySourceLine,
  input: ComplementaryLineInput | undefined
): Partial<Record<ComplementaryField, ComplementaryFieldProblem>> {
  const problems: Partial<Record<ComplementaryField, ComplementaryFieldProblem>> = {};
  if (mode === 'price') {
    const value = input?.new_unit_price;
    if (isFilled(value) && value <= line.unit_price) problems.new_unit_price = 'reduction';
    return problems;
  }
  if (mode === 'quantity') {
    if (isFilled(input?.quantity) && input.quantity <= 0) problems.quantity = 'reduction';
    return problems;
  }
  TAX_PAIRS.forEach(([baseField, amountField]) => {
    const base = input?.[baseField];
    const amount = input?.[amountField];
    const negativeBase = isFilled(base) && base < 0;
    const negativeAmount = isFilled(amount) && amount < 0;
    if (negativeBase) problems[baseField] = 'reduction';
    if (negativeAmount) problems[amountField] = 'reduction';
    if (negativeBase || negativeAmount) return;
    if (positive(base) && !positive(amount)) problems[amountField] = 'taxPair';
    if (positive(amount) && !positive(base)) problems[baseField] = 'taxPair';
  });
  return problems;
}

// ---- avisos ----

/** Aviso da cooperativa credenciada no ES: não bloqueia, mas a gravação exige "Li e confirmo". */
export const COOPERATIVE_WARNING_CODE = 'complement.cooperative_accredited_es';
/** Recusa da gravação sem a confirmação. */
export const COOPERATIVE_ACK_REQUIRED_CODE = 'complement.cooperative_es_acknowledgement_required';
/** Prazo, em dias, da complementar de reajuste de preço. */
export const PRICE_DEADLINE_DAYS = 3;

export function cooperativeWarning(
  source: ComplementarySource | null | undefined
): ComplementaryWarning | null {
  return source?.warnings.find((warning) => warning.code === COOPERATIVE_WARNING_CODE) ?? null;
}

const dayOf = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
};

/**
 * Avisos de prazo da conferência (não impedem): reajuste de preço depois de 3 dias da nota de origem; e mês diferente
 * do da nota de origem, quando o ICMS complementar vai em DUA com acréscimos.
 */
export function deadlineWarnings(
  mode: ComplementaryMode,
  issuedAt: string | null,
  today: string
): ComplementaryWarning[] {
  if (!issuedAt) return [];
  const warnings: ComplementaryWarning[] = [];
  if (mode === 'price' && dayOf(today) - dayOf(issuedAt) > PRICE_DEADLINE_DAYS) {
    warnings.push({
      code: 'complement.price_deadline',
      message:
        'Reajuste de preço: o prazo é de 3 dias da data do reajuste. Confira a data do fato.',
    });
  }
  if (issuedAt.slice(0, 7) !== today.slice(0, 7)) {
    warnings.push({
      code: 'complement.out_of_period',
      message:
        'Fora do período da nota de origem: o ICMS complementar vai em DUA com acréscimos.',
    });
  }
  return warnings;
}

/** Acrescenta ao corpo a confirmação do aviso da cooperativa, só quando o aviso se aplica. */
export function withCooperativeAck(
  payload: ComplementaryPayload,
  required: boolean,
  acknowledged: boolean
): ComplementaryPayload {
  return required ? { ...payload, cooperative_es_acknowledged: acknowledged } : payload;
}

// ---- bloqueio da origem ----

export type BlockedTextKey = 'notAuthorized' | 'ofComplementary' | 'cancelled';

const BLOCKED_TEXT: Record<string, BlockedTextKey> = {
  'complement.source_not_authorized': 'notAuthorized',
  'complement.source_is_complement': 'ofComplementary',
  'complement.source_cancelled': 'cancelled',
};

/** Bloqueio da origem: cancelada, não autorizada ou já complementar (nesta ordem). */
export function complementaryBlock(source: {
  state: string;
  finality: string;
}): ComplementaryBlock | null {
  if (source.state === 'cancelled')
    return {
      code: 'complement.source_cancelled',
      message: 'A NF-e de origem está cancelada e não pode ser complementada.',
    };
  if (source.state !== 'authorized')
    return {
      code: 'complement.source_not_authorized',
      message: 'Só é possível complementar uma NF-e autorizada pela SEFAZ.',
    };
  if (source.finality === '2')
    return {
      code: 'complement.source_is_complement',
      message:
        'Não é possível complementar uma nota complementar; complemente a nota original.',
    };
  return null;
}

/** A origem aceita iniciar a complementar? */
export const canStart = (source: ComplementarySource | null | undefined): boolean =>
  !!source && source.can_complement && source.block === null;

export const blockedTextKey = (
  block: { code: string } | null | undefined
): BlockedTextKey | null => (block ? (BLOCKED_TEXT[block.code] ?? null) : null);

// ---- corpo da gravação ----

/**
 * `source_uuid`, `mode` e só as linhas preenchidas, só com os campos do modo. No preço, vai a diferença (R$) da linha;
 * no imposto, só o par com valor positivo.
 */
export function toPayload(
  sourceUuid: string,
  mode: ComplementaryMode,
  sourceLines: ComplementarySourceLine[],
  inputs: Record<string, ComplementaryLineInput>
): ComplementaryPayload {
  const lines: ComplementaryPayloadLine[] = [];
  sourceLines.forEach((line) => {
    const input = inputs[line.uuid];
    if (!lineIsFilled(mode, input)) return;
    const row: ComplementaryPayloadLine = { source_line_uuid: line.uuid };
    if (mode === 'price') row.difference = lineDifference(mode, line, input);
    if (mode === 'quantity') row.quantity = Number(input?.quantity);
    if (mode === 'tax') {
      TAX_PAIRS.forEach(([baseField, amountField]) => {
        const base = input?.[baseField];
        const amount = input?.[amountField];
        if (positive(base) && positive(amount)) {
          row[baseField] = base;
          row[amountField] = amount;
        }
      });
    }
    lines.push(row);
  });
  return { source_uuid: sourceUuid, mode, lines };
}

const text = (template: string, position: number) => template.replace('%d', String(position));

/** Conferência do corpo contra a origem (a do servidor): as mesmas travas da tela, com a linha recusada. */
export function complementaryProblems(
  payload: ComplementaryPayload,
  sourceLines: ComplementarySourceLine[]
): ComplementaryProblem[] {
  const problems: ComplementaryProblem[] = [];
  const add = (code: string, message: string, uuid?: string) =>
    problems.push({
      code: `complement.${code}`,
      message,
      ...(uuid ? { source_line_uuid: uuid } : {}),
    });
  const reduction =
    'A nota complementar só aumenta valor. Para reduzir, use devolução ou carta de correção conforme o caso.';
  if (payload.lines.length === 0) {
    add('no_lines', 'Marque ao menos um item da nota de origem para complementar.');
    return problems;
  }
  const seen = new Set<string>();
  payload.lines.forEach((row) => {
    const uuid = row.source_line_uuid;
    const line = sourceLines.find((candidate) => candidate.uuid === uuid);
    if (!line) return add('line_not_in_source', 'O item informado não pertence à nota de origem.', uuid);
    if (seen.has(uuid)) return add('line_duplicated', 'O item foi informado mais de uma vez.', uuid);
    seen.add(uuid);
    if (payload.mode !== 'tax') {
      const value = payload.mode === 'price' ? row.difference : row.quantity;
      if (!isFilled(value))
        return add(
          'value_not_informed',
          text('Informe o valor do complemento do item %d.', line.position),
          uuid
        );
      if (value <= 0) return add('reduction', reduction, uuid);
      return undefined;
    }
    const values = [row.icms_base, row.icms_amount, row.ipi_base, row.ipi_amount];
    if (!values.some(isFilled))
      return add(
        'value_not_informed',
        text('Informe o valor do complemento do item %d.', line.position),
        uuid
      );
    if (values.some((value) => isFilled(value) && value < 0)) return add('reduction', reduction, uuid);
    if (TAX_PAIRS.some(([base, amount]) => positive(row[base]) !== positive(row[amount])))
      return add(
        'tax_pair',
        text('Item %d: informe a base e o imposto juntos (ICMS ou IPI).', line.position),
        uuid
      );
    if (positive(row.ipi_amount) && !positive(line.ipi.amount))
      return add(
        'origin_without_ipi',
        text('Item %d: a nota de origem não destaca IPI neste item.', line.position),
        uuid
      );
    return undefined;
  });
  return problems;
}

/** Linha gravada: preço sai com quantidade zero e o valor da diferença; imposto sai só com base e valor do tributo. */
export function complementaryLineValues(
  mode: ComplementaryMode,
  row: ComplementaryPayloadLine,
  line: ComplementarySourceLine
) {
  const icmsRate =
    line.icms.base && line.icms.amount ? line.icms.amount / line.icms.base : 0;
  const quantity = mode === 'quantity' ? Number(row.quantity) || 0 : 0;
  const value =
    mode === 'price'
      ? round2(Number(row.difference) || 0)
      : mode === 'quantity'
        ? round2(quantity * line.unit_price)
        : 0;
  const taxed = mode !== 'tax' && icmsRate > 0;
  return {
    quantity,
    unit_price: mode === 'quantity' ? line.unit_price : 0,
    value,
    icms_base: mode === 'tax' ? (row.icms_base ?? null) : taxed ? value : null,
    icms_amount: mode === 'tax' ? (row.icms_amount ?? null) : taxed ? round2(value * icmsRate) : null,
    ipi_base: row.ipi_base ?? null,
    ipi_amount: row.ipi_amount ?? null,
  };
}

export function complementaryTotals(
  lines: Array<ReturnType<typeof complementaryLineValues>>
): ComplementaryTotals & { total: number } {
  const sum = (pick: (line: (typeof lines)[number]) => number | null) =>
    round2(lines.reduce((acc, line) => acc + (pick(line) ?? 0), 0));
  const products = sum((line) => line.value);
  const ipi = sum((line) => line.ipi_amount);
  return {
    products,
    icms_base: sum((line) => line.icms_base),
    icms: sum((line) => line.icms_amount),
    ipi,
    total: round2(products + ipi),
  };
}

// ---- recusas da gravação ----

export type ComplementaryRefusalKey =
  | 'reduction'
  | 'ofComplementary'
  | 'notAuthorized'
  | 'cancelled'
  | 'cooperative'
  | 'nothing'
  | 'taxPair'
  | 'unknown';

export interface ComplementaryRefusal {
  key: ComplementaryRefusalKey;
  /** Frase do servidor (vale quando a chave é `unknown`). */
  message: string | null;
  sourceLineUuid: string | null;
}

const REFUSAL_CODES: Record<string, ComplementaryRefusalKey> = {
  'complement.reduction': 'reduction',
  'complement.source_is_complement': 'ofComplementary',
  'complement.source_not_authorized': 'notAuthorized',
  'complement.source_cancelled': 'cancelled',
  [COOPERATIVE_ACK_REQUIRED_CODE]: 'cooperative',
  'complement.no_lines': 'nothing',
  'complement.tax_pair': 'taxPair',
};

export function toRefusal(problem: {
  code?: string;
  message?: string | null;
  source_line_uuid?: string | null;
}): ComplementaryRefusal {
  return {
    key: REFUSAL_CODES[String(problem.code ?? '')] ?? 'unknown',
    message: problem.message ?? null,
    sourceLineUuid: problem.source_line_uuid ?? null,
  };
}

/** Lê as recusas da gravação (`meta.problems`), sem relançar; vazio quando não há. */
export function readComplementaryRefusals(error: unknown): ComplementaryRefusal[] {
  if (!isAxiosError(error)) return [];
  const data = error.response?.data as { meta?: { problems?: ComplementaryProblem[] } } | undefined;
  return (data?.meta?.problems ?? []).map(toRefusal);
}
