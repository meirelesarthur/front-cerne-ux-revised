// src/utils/issuerProductionNumber.ts
// -----------------------------------------------------------------------------
// Regras PURAS do "Próximo número em produção" (29/12/2026, iguais às do sistema oficial). Ao ativar a produção pela
// primeira vez numa série, a pessoa diz com que número a primeira nota sai: inteiro de 1 a 999.999.999 e maior que o
// último já usado em produção. A tela e o simulador (`mocks/dev-api/handlers/issuersDemo.ts`) recusam o mesmo.
// -----------------------------------------------------------------------------

export const PRODUCTION_NUMBER_MAX = 999_999_999;

export type ProductionNumberProblem = 'required' | 'invalid' | 'tooLow' | 'tooHigh';

/** A série cuja numeração de produção pode não ter começado (`production_last` vazio). */
export interface ProductionNumberSeries {
  number: number;
  last_number: number;
  production_last?: number | null;
}

/** O campo só aparece enquanto a numeração de produção da série não começou. */
export function asksProductionNumber(series: ProductionNumberSeries | null | undefined): boolean {
  return !!series && (series.production_last === null || series.production_last === undefined);
}

/** O último número usado em produção na série (0 = nenhum). */
export const productionFloor = (series: ProductionNumberSeries | null | undefined): number => series?.production_last ?? 0;

/** O número que já vem no campo: o da nota de teste; sem ela, o seguinte ao último da série. */
export function initialProductionNumber(series: ProductionNumberSeries, testInvoiceNumber: number | null | undefined): string {
  const suggested = testInvoiceNumber ?? series.last_number + 1;
  return String(Math.max(suggested, productionFloor(series) + 1));
}

/** Confere o número digitado; `null` = pode ativar. */
export function productionNumberProblem(raw: string | number | null | undefined, floor: number): ProductionNumberProblem | null {
  const text = String(raw ?? '').trim();
  if (!text) return 'required';
  if (!/^\d+$/.test(text) || Number(text) < 1) return 'invalid';
  if (Number(text) > PRODUCTION_NUMBER_MAX) return 'tooHigh';
  if (Number(text) <= floor) return 'tooLow';
  return null;
}
