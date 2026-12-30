// src/pages/BaseRegistrations/TaxReform/shared/taxReformWarnings.ts
// -----------------------------------------------------------------------------
// Fatia 05-G — texto dos avisos do servidor (`meta.warnings`, FORMATO-05 6.5). Aviso NÃO impede salvar: a tela mostra
// antes da confirmação. O texto sai do idioma da tela pelo `code`; código desconhecido usa a `message` do servidor.
// -----------------------------------------------------------------------------

import type { TaxReformWarning } from '@/@types/v2/TaxReform';

export const TAX_REFORM_WARNING_CODES = {
  LAW_VALUE: 'tax_reform.law_value',
  TIE: 'tax_reform.tie',
  COMMON_SALE_CFOP: 'tax_reform.common_sale_cfop',
  PAIR_HAS_LISTS: 'tax_reform.pair_has_lists',
  YEAR_FALLBACK: 'tax_reform.year_fallback',
} as const;

export interface TaxReformWarningTexts {
  law: string;
  lawNoSource: string;
  lawFields: string;
  tie: string;
  commonSaleCfop: string;
  pairHasLists: string;
  yearFallback: string;
}

/**
 * Texto de um aviso no idioma da tela.
 * @param {TaxReformWarning} warning aviso do servidor
 * @param {TaxReformWarningTexts} texts textos do idioma
 * @param {Function} [fieldLabel] rótulo de um campo (aviso de dado da lei)
 * @param {Object} [listLabels] nome de cada lista do par (`ncm`, `group`, `recipient`; aviso de par com listas)
 * @return {string} texto para a pessoa
 */
export function warningText(
  warning: TaxReformWarning,
  texts: TaxReformWarningTexts,
  fieldLabel?: (field: string) => string,
  listLabels?: Record<string, string>
): string {
  switch (warning.code) {
    case TAX_REFORM_WARNING_CODES.LAW_VALUE: {
      const base = warning.source
        ? texts.law.replace('{source}', warning.source)
        : texts.lawNoSource;
      const fields = (warning.fields ?? []).map((field) => fieldLabel?.(field) ?? field);
      return fields.length
        ? `${base} ${texts.lawFields.replace('{fields}', fields.join(', '))}`
        : base;
    }
    case TAX_REFORM_WARNING_CODES.TIE:
      return texts.tie;
    case TAX_REFORM_WARNING_CODES.COMMON_SALE_CFOP:
      return texts.commonSaleCfop.replace('{cfop}', warning.cfop ?? '');
    case TAX_REFORM_WARNING_CODES.PAIR_HAS_LISTS:
      return texts.pairHasLists.replace('{lists}', (warning.lists ?? []).map((name) => listLabels?.[name] ?? name).join(', '));
    case TAX_REFORM_WARNING_CODES.YEAR_FALLBACK:
      return texts.yearFallback.replace('{year}', String(warning.year ?? ''));
    default:
      return warning.message;
  }
}

// Chave estável de um aviso (código + campos/regras), para listas do React.
export function warningKey(warning: TaxReformWarning, index: number): string {
  const extra = [
    ...(warning.fields ?? []),
    ...(warning.rules ?? []).map((rule) => rule.uuid),
    warning.cfop ?? '',
  ].join('|');
  return `${warning.code}:${extra}:${index}`;
}
