// src/utils/issuerActivation.ts
// -----------------------------------------------------------------------------
// Regras PURAS do ambiente do emissor (ESP-12; onda F4 da fila fiscal, 03/12/2026). Portável: não depende de tela
// nem de mock. Usada pela tela do emissor e pelo simulador (`mocks/dev-api/handlers/issuersDemo.ts`), que recusa
// o mesmo que a tela, com a mesma frase (critério geral 11).
//
// ESP-12:
//   - regra 2 (Q-12): a produção é ativada por emissor, com confirmação reforçada (C-05);
//   - regra 3: sem certificado válido ou sem nota de teste em homologação, a ativação fica bloqueada (C-16),
//     com o motivo e o próximo passo (`productionBlockers`);
//   - regra 4: certificado perto de vencer avisa com antecedência (`certificateStatus`; 30 dias, premissa PF4-8);
//   - séries: exatamente uma série padrão entre as ativas, número da série sem repetir e último número que nunca
//     volta (`seriesProblems`; Doc. 2, T-24).
// -----------------------------------------------------------------------------

import { todayYmd } from './fiscalCodeRules';

export type IssuerEnvironment = 'producao' | 'homologacao';

/** Dias antes do vencimento em que o certificado passa a avisar (premissa PF4-8). */
export const CERTIFICATE_WARNING_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

const ymdToUtc = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return Date.UTC(y, (m ?? 1) - 1, d ?? 1);
};

/** Dias corridos de `from` até `to` (AAAA-MM-DD); negativo se `to` já passou. */
export function daysBetween(from: string, to: string): number {
  return Math.round((ymdToUtc(to) - ymdToUtc(from)) / DAY_MS);
}

/** A data AAAA-MM-DD somada de `days` dias. */
export function addDaysYmd(ymd: string, days: number): string {
  const date = new Date(ymdToUtc(ymd) + days * DAY_MS);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export type CertificateStatus = 'missing' | 'expired' | 'expiring' | 'valid';

/**
 * Situação do certificado: sem certificado, vencido (depois do último dia de validade), vencendo (até
 * `CERTIFICATE_WARNING_DAYS` dias) ou válido. `days` = dias até vencer (0 = vence hoje).
 */
export function certificateStatus(
  validUntil: string | null | undefined,
  today: string = todayYmd()
): { status: CertificateStatus; days: number | null } {
  if (!validUntil) return { status: 'missing', days: null };
  const days = daysBetween(today, validUntil);
  if (days < 0) return { status: 'expired', days };
  if (days <= CERTIFICATE_WARNING_DAYS) return { status: 'expiring', days };
  return { status: 'valid', days };
}

/** O certificado permite emitir? (vencendo ainda permite). */
export const certificateUsable = (status: CertificateStatus) => status === 'valid' || status === 'expiring';

export interface IssuerSeries {
  /** Número da série (1 a 999). */
  number: number;
  last_number: number;
  is_default: boolean;
  is_active: boolean;
}

export interface IssuerActivationInput {
  issues_invoice: boolean;
  environment: IssuerEnvironment;
  certificate_valid_until: string | null;
  /** Já emitiu e teve autorizada ao menos uma nota em homologação. */
  has_test_invoice: boolean;
  series: readonly IssuerSeries[];
}

/** O que impede ativar a produção (na ordem em que a tela mostra). */
export type ProductionBlocker =
  | 'not_issuing'
  | 'already_production'
  | 'certificate_missing'
  | 'certificate_expired'
  | 'no_default_series'
  | 'no_test_invoice';

export function productionBlockers(input: IssuerActivationInput, today: string = todayYmd()): ProductionBlocker[] {
  if (!input.issues_invoice) return ['not_issuing'];
  if (input.environment === 'producao') return ['already_production'];
  const blockers: ProductionBlocker[] = [];
  const certificate = certificateStatus(input.certificate_valid_until, today).status;
  if (certificate === 'missing') blockers.push('certificate_missing');
  if (certificate === 'expired') blockers.push('certificate_expired');
  if (!input.series.some((s) => s.is_active && s.is_default)) blockers.push('no_default_series');
  if (!input.has_test_invoice) blockers.push('no_test_invoice');
  return blockers;
}

export const canActivateProduction = (input: IssuerActivationInput, today: string = todayYmd()) =>
  productionBlockers(input, today).length === 0;

export type SeriesProblem = 'default_count' | 'number' | 'duplicate' | 'last_number' | 'last_number_decreased';

export interface SeriesCheck {
  /** Nenhuma ou mais de uma série padrão entre as ativas. */
  list?: 'default_count';
  items: Record<number, Exclude<SeriesProblem, 'default_count'>>;
}

/**
 * Conferência das séries (Doc. 2, T-24). `previous` = séries gravadas, para o último número nunca voltar (a
 * numeração da nota não pode repetir).
 */
export function seriesProblems(series: readonly IssuerSeries[], issuesInvoice: boolean, previous: readonly IssuerSeries[] = []): SeriesCheck {
  const check: SeriesCheck = { items: {} };
  const defaults = series.filter((s) => s.is_active && s.is_default).length;
  if (issuesInvoice && defaults !== 1) check.list = 'default_count';
  const seen = new Set<number>();
  series.forEach((s, index) => {
    if (!Number.isInteger(s.number) || s.number < 1 || s.number > 999) {
      check.items[index] = 'number';
      return;
    }
    if (seen.has(s.number)) {
      check.items[index] = 'duplicate';
      return;
    }
    seen.add(s.number);
    if (!Number.isInteger(s.last_number) || s.last_number < 0) {
      check.items[index] = 'last_number';
      return;
    }
    const before = previous.find((p) => p.number === s.number);
    if (before && s.last_number < before.last_number) check.items[index] = 'last_number_decreased';
  });
  return check;
}

export const seriesOk = (check: SeriesCheck) => !check.list && Object.keys(check.items).length === 0;

/** Textos (do i18n da tela; o simulador usa os de PT-BR). */
export interface IssuerActivationTexts {
  /** Motivo do bloqueio (C-16). */
  blockers: Record<ProductionBlocker, string>;
  series: Record<SeriesProblem, string>;
}

/** A frase do primeiro bloqueio da ativação; `null` = pode ativar. */
export function firstProductionBlockerMessage(
  input: IssuerActivationInput,
  texts: IssuerActivationTexts,
  today: string = todayYmd()
): string | null {
  const [first] = productionBlockers(input, today);
  return first ? texts.blockers[first] : null;
}

/** A frase do primeiro problema das séries; `null` = pode gravar. */
export function firstSeriesMessage(check: SeriesCheck, texts: IssuerActivationTexts): string | null {
  if (check.list) return texts.series.default_count;
  const first = Object.keys(check.items)
    .map(Number)
    .sort((a, b) => a - b)[0];
  return first === undefined ? null : texts.series[check.items[first]];
}
