// src/pages/BaseRegistrations/TaxReform/shared/taxReformFormat.ts
// -----------------------------------------------------------------------------
// Fatia 05-G — como cada valor aparece na lista, na confirmação e na comparação com o padrão. Funções puras.
// Percentual com 3 casas (como no ERP: `0,900`), data dd/MM/aaaa sem passar por fuso, Sim/Não por idioma.
// -----------------------------------------------------------------------------

import type { TaxReformHistoryChange, TaxReformRowState, TaxReformStatus } from '@/@types/v2/TaxReform';

import { type TaxReformField, yearOf } from './taxReformFields';

export interface TaxReformFormatContext {
  locale: string;
  yes: string;
  no: string;
  /** Texto de valor vazio (padrão "—"). */
  empty?: string;
}

// `BR` → `pt-BR`, `US` → `en-US`, `ES` → `es-ES`.
export function localeFromLanguage(language: string | null | undefined): string {
  if (language === 'US') return 'en-US';
  if (language === 'ES') return 'es-ES';
  return 'pt-BR';
}

// `2026-01-01` → `01/01/2026` (sem `Date`, para não deslocar o dia).
export function formatYmd(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}

export function formatPercent(value: unknown, locale: string): string {
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value);
  return number.toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}

// Referência devolvida como objeto (`{ code, description|name }`) mostra o código.
function referenceText(value: Record<string, unknown>): string {
  const code = value.code ?? value.uf ?? value.ibge_code;
  const label = value.description ?? value.name;
  if (code !== undefined && label) return `${String(code)} - ${String(label)}`;
  // Sem código (a Operação do ux-revised): vale o nome.
  return code !== undefined && code !== null ? String(code) : String(label ?? '');
}

const optionLabel = (field: TaxReformField, code: string): string =>
  field.options?.find((option) => option.value === code)?.label ?? code;

/**
 * Texto de um valor, conforme o tipo do campo.
 * @param {TaxReformField | null} field campo (null = valor solto: texto, Sim/Não, número)
 * @param {unknown} value valor bruto (resposta da API ou do formulário)
 * @param {TaxReformFormatContext} ctx idioma e textos de Sim/Não e vazio
 * @return {string} texto para a tela
 */
export function formatFieldValue(
  field: TaxReformField | null,
  value: unknown,
  ctx: TaxReformFormatContext
): string {
  const empty = ctx.empty ?? '—';
  if (value === null || value === undefined || value === '') return empty;
  if (typeof value === 'boolean') return value ? ctx.yes : ctx.no;
  if (typeof value === 'object') {
    if (Array.isArray(value) && field?.kind === 'multiselect') {
      return value.length
        ? value.map((code) => optionLabel(field, String(code))).join(', ')
        : empty;
    }
    if (Array.isArray(value)) return value.length ? value.join(', ') : empty;
    return referenceText(value as Record<string, unknown>) || empty;
  }
  if (field?.kind === 'percent') return formatPercent(value, ctx.locale);
  if (field?.kind === 'date') return formatYmd(String(value));
  if (field?.kind === 'year') return yearOf(value);
  if (field?.kind === 'select') {
    return field.options?.find((option) => option.value === String(value))?.label ?? String(value);
  }
  return String(value);
}

// Valor do formulário (já em texto, com vírgula) para a confirmação: percentual e data com a mesma aparência da lista.
export function formatFormValue(
  field: TaxReformField,
  value: string | boolean,
  ctx: TaxReformFormatContext
): string {
  if (typeof value === 'boolean') return value ? ctx.yes : ctx.no;
  const text = value.trim();
  if (!text) return ctx.empty ?? '—';
  if (field.kind === 'date') return formatYmd(text);
  if (field.kind === 'select') {
    return field.options?.find((option) => option.value === text)?.label ?? text;
  }
  if (field.kind === 'multiselect') {
    return text
      .split(',')
      .map((code) => optionLabel(field, code.trim()))
      .join(', ');
  }
  return text;
}

/**
 * Uma alteração do histórico pronta para a tela: rótulo do campo e valores de antes e depois. A situação da linha não é
 * campo da tabela, por isso tem rótulo e valores próprios.
 */
export function describeHistoryChange(
  fields: TaxReformField[],
  change: TaxReformHistoryChange,
  text: { statusLabel: string; status: Record<TaxReformStatus, string> },
  ctx: TaxReformFormatContext
): { label: string; before: string; after: string } {
  if (change.field === 'status') {
    const value = (status: unknown) => text.status[status as TaxReformStatus] ?? formatFieldValue(null, status, ctx);
    return { label: text.statusLabel, before: value(change.before), after: value(change.after) };
  }
  const field = fields.find((item) => item.name === change.field || item.inputName === change.field) ?? null;
  return {
    label: field?.label ?? change.field,
    before: formatFieldValue(field, change.before, ctx),
    after: formatFieldValue(field, change.after, ctx),
  };
}

export const ROW_STATES:TaxReformRowState[] = [
  'standard',
  'customized',
  'created',
  'default_changed',
];
export const STATUSES: TaxReformStatus[] = ['active', 'draft', 'inactive'];

// Versão do padrão aplicada (`"padrao-v1"` ou `{ code }`).
export function copyVersionText(version: unknown): string | null {
  if (typeof version === 'string') return version;
  if (
    version &&
    typeof version === 'object' &&
    typeof (version as { code?: string }).code === 'string'
  ) {
    return (version as { code: string }).code;
  }
  return null;
}
