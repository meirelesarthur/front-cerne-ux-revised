// src/utils/voidNumberingRange.ts
// -----------------------------------------------------------------------------
// Regra PURA da INUTILIZAÇÃO DE NUMERAÇÃO (ESP-17, regra 4 e aceites 1 e 2; onda F6 da fila fiscal, 03/12/2026).
// Portável. A tela (diálogo "Inutilizar numeração", aberto do emissor e da lista de notas) e o simulador
// (`mocks/dev-api/handlers/nfeDemo.ts`) usam a mesma conferência e a mesma frase:
//   - cinco campos: emissor, série, número inicial, número final e justificativa;
//   - a série existe no emissor e está ativa;
//   - o número inicial é pelo menos 1 e não passa do final; os números têm no máximo 9 dígitos;
//   - a faixa NÃO inclui número já usado (nota autorizada, cancelada, à espera de correção ou número já
//     inutilizado): a recusa lista os números e a situação de cada um, antes do envio;
//   - justificativa de 15 a 255 caracteres, os mesmos limites do cancelamento (`nfe-event-limits.ts`).
// -----------------------------------------------------------------------------

import {
  NFE_CANCEL_MOTIVO_MAX,
  NFE_EVENT_MOTIVO_MIN,
} from '@/pages/Fiscal/NfeEmitidas/nfe-event-limits';

export const VOID_NUMBER_MAX = 999_999_999;
export const VOID_JUSTIFICATION_MIN = NFE_EVENT_MOTIVO_MIN;
export const VOID_JUSTIFICATION_MAX = NFE_CANCEL_MOTIVO_MAX;

export interface VoidSeriesInfo {
  number: number;
  is_active: boolean;
}

/** Situação de um número já usado na série. */
export type UsedNumberStatus = 'authorized' | 'cancelled' | 'rejected' | 'voided';

export interface UsedNumber {
  number: number;
  status: UsedNumberStatus;
}

export interface VoidRangeInput {
  issuer_uuid: string | null;
  series: number | null;
  start: number | null;
  end: number | null;
  justification: string | null;
}

export type VoidRangeField = 'issuer' | 'series' | 'start' | 'end' | 'justification';

export type VoidRangeProblemCode =
  | 'required'
  | 'series_unknown'
  | 'series_inactive'
  | 'number_invalid'
  | 'end_before_start'
  | 'used'
  | 'justification_min'
  | 'justification_max';

export interface VoidRangeProblem {
  field: VoidRangeField;
  code: VoidRangeProblemCode;
  /** Números já usados dentro da faixa (código `used`). */
  used?: UsedNumber[];
}

const isWholeNumber = (value: number | null | undefined): value is number =>
  value !== null &&
  value !== undefined &&
  Number.isInteger(value) &&
  value >= 1 &&
  value <= VOID_NUMBER_MAX;

/** Os números já usados que caem na faixa, em ordem. */
export function usedNumbersInRange(
  used: readonly UsedNumber[],
  start: number,
  end: number
): UsedNumber[] {
  return used
    .filter((u) => u.number >= start && u.number <= end)
    .sort((a, b) => a.number - b.number);
}

/**
 * Problemas da faixa, campo a campo, na ordem da tela. Vazia = pode enviar. `series` são as séries do emissor;
 * `used`, os números já usados na série escolhida.
 */
export function voidRangeProblems(
  input: VoidRangeInput,
  context: { series: readonly VoidSeriesInfo[]; used: readonly UsedNumber[] }
): VoidRangeProblem[] {
  const problems: VoidRangeProblem[] = [];
  if (!input.issuer_uuid) problems.push({ field: 'issuer', code: 'required' });

  if (input.series === null || input.series === undefined) {
    problems.push({ field: 'series', code: 'required' });
  } else {
    const series = context.series.find((s) => s.number === input.series);
    if (!series) problems.push({ field: 'series', code: 'series_unknown' });
    else if (!series.is_active) problems.push({ field: 'series', code: 'series_inactive' });
  }

  const startOk = isWholeNumber(input.start);
  const endOk = isWholeNumber(input.end);
  if (input.start === null || input.start === undefined)
    problems.push({ field: 'start', code: 'required' });
  else if (!startOk) problems.push({ field: 'start', code: 'number_invalid' });
  if (input.end === null || input.end === undefined)
    problems.push({ field: 'end', code: 'required' });
  else if (!endOk) problems.push({ field: 'end', code: 'number_invalid' });

  if (startOk && endOk) {
    if ((input.start as number) > (input.end as number)) {
      problems.push({ field: 'end', code: 'end_before_start' });
    } else {
      const inRange = usedNumbersInRange(context.used, input.start as number, input.end as number);
      if (inRange.length > 0) problems.push({ field: 'start', code: 'used', used: inRange });
    }
  }

  const justification = (input.justification ?? '').trim();
  if (!justification) problems.push({ field: 'justification', code: 'required' });
  else if (justification.length < VOID_JUSTIFICATION_MIN)
    problems.push({ field: 'justification', code: 'justification_min' });
  else if (justification.length > VOID_JUSTIFICATION_MAX)
    problems.push({ field: 'justification', code: 'justification_max' });

  return problems;
}

/** Textos das recusas (do i18n da tela; o simulador usa os de PT-BR). Marcas: {min}, {max}, {numbers}. */
export interface VoidRangeTexts {
  required: Record<VoidRangeField, string>;
  series_unknown: string;
  series_inactive: string;
  number_invalid: string;
  end_before_start: string;
  /** "{numbers}" = lista "1245 (cancelada), 1246 (autorizada)". */
  used: string;
  justification_min: string;
  justification_max: string;
  usedStatus: Record<UsedNumberStatus, string>;
}

/** A frase do problema (a mesma na tela e no simulador). */
export function voidRangeMessage(problem: VoidRangeProblem, texts: VoidRangeTexts): string {
  switch (problem.code) {
    case 'required':
      return texts.required[problem.field];
    case 'used':
      return texts.used.replace(
        '{numbers}',
        (problem.used ?? []).map((u) => `${u.number} (${texts.usedStatus[u.status]})`).join(', ')
      );
    case 'justification_min':
      return texts.justification_min.replace('{min}', String(VOID_JUSTIFICATION_MIN));
    case 'justification_max':
      return texts.justification_max.replace('{max}', String(VOID_JUSTIFICATION_MAX));
    case 'number_invalid':
      return texts.number_invalid.replace('{max}', String(VOID_NUMBER_MAX));
    default:
      return texts[problem.code];
  }
}

/** Erros por campo (o primeiro de cada campo). */
export function voidRangeErrors(
  problems: readonly VoidRangeProblem[],
  texts: VoidRangeTexts
): Partial<Record<VoidRangeField, string>> {
  const errors: Partial<Record<VoidRangeField, string>> = {};
  for (const problem of problems) {
    if (!errors[problem.field]) errors[problem.field] = voidRangeMessage(problem, texts);
  }
  return errors;
}
