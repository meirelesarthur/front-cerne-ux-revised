// src/pages/CadastrosBase/OperacoesFiscais/prototype/operationFiscalForm.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; as regras são portáveis, os textos vêm do i18n) — conferência PURA da
// gravação da Operação completa (T-06; ESP-08, regras 2, 5, 12 e 13, aceites 1 e 2; ESP-02, aceites 2 e 3). A tela
// confere antes de abrir o diálogo de gravação; o simulador (`operationFiscalDemo.ts`) recusa o mesmo, com as mesmas
// frases (critério geral 11):
//   - nome obrigatório e único no cliente (sem acento, sem caixa, sem pontuação);
//   - CFOP preenchido: da lista, em vigência, da direção da Operação e do destino do campo (frases da C-02);
//     CFOP e finalidade VAZIOS não bloqueiam — a completude é indicativa (premissa PF5-3);
//   - regra de UF ligada: os campos obrigatórios do regime da UF (ESP-08, regra 5; `errors.taxRequired`), códigos da
//     lista e do regime/direção; situação de cenário não suportado bloqueia (regra 12; `errors.unsupported`);
//   - alíquota entre 0 e 100.
// Cada erro tem a chave do campo VISÍVEL que o mostra (nenhum obrigatório escondido; aceite 1):
// `name`, `finality`, `cfop.inside|outside|export`, `tax.{UF}.{campo}`.
// -----------------------------------------------------------------------------

import { CFOP_FIELD_SCOPE, cfopScenarioFields, type CfopScenarioField } from '@/utils/cfopScenario';
import {
  checkFiscalCode,
  describeFiscalCode,
  type FiscalCodeContext,
  type FiscalCodeEntry,
  type FiscalCodeKind,
  type FiscalCodeProblem,
  type FiscalDirection,
  type TaxRegime,
} from '@/utils/fiscalCodeRules';
import { requiredTaxFields, type TaxField, taxFieldsFor, type TaxValues } from '@/utils/taxPrecedence';

import { UNSUPPORTED_CSOSN, UNSUPPORTED_ICMS_CST } from '../operationFiscalRules';
import { normalizeOperationName } from '../operationRules';

/** Os campos de código da tributação e a lista oficial de cada um. */
export type TaxCodeField = Exclude<TaxField, 'icms_rate'>;

export const TAX_CODE_KIND: Record<TaxCodeField, FiscalCodeKind> = {
  icms_cst: 'cst_icms',
  icms_csosn: 'csosn',
  pis_cst: 'cst_pis_cofins',
  cofins_cst: 'cst_pis_cofins',
  ipi_cst: 'cst_ipi',
};

export const isTaxCodeField = (field: TaxField): field is TaxCodeField => field !== 'icms_rate';

/** Contexto do seletor (C-02) de cada campo: o regime decide CST × CSOSN; PIS, COFINS e IPI seguem a direção. */
export function taxCodeContext(field: TaxCodeField, regime: TaxRegime, direction: FiscalDirection | null): FiscalCodeContext {
  if (field === 'icms_cst' || field === 'icms_csosn') return { regime };
  return direction ? { direction } : {};
}

/** Códigos de situação tributária de cenário que o Cerne não emite, por campo (substituição tributária). */
export function unsupportedCodesFor(field: TaxField): readonly string[] {
  if (field === 'icms_cst') return UNSUPPORTED_ICMS_CST;
  if (field === 'icms_csosn') return UNSUPPORTED_CSOSN;
  return [];
}

/** A situação escolhida é de cenário não suportado? */
export function isUnsupportedTaxValue(field: TaxField, value: unknown): boolean {
  return value !== null && value !== undefined && unsupportedCodesFor(field).includes(String(value));
}

export const taxErrorKey = (uf: string, field: TaxField) => `tax.${uf.toUpperCase()}.${field}`;
export const cfopErrorKey = (field: CfopScenarioField) => `cfop.${field}`;

export type OperationFormErrors = Record<string, string>;

export interface OperationFormTexts {
  nameRequired: string;
  nameTaken: string;
  /** "{uf}". */
  taxRequired: string;
  unsupported: string;
  /** Frases da C-02 (`fiscalKit.codeSelect.problems`), com "{date}". */
  codeProblems: Record<FiscalCodeProblem, string>;
  /** Alíquota fora de 0 a 100. */
  rate: string;
}

export interface OperationFormInput {
  name: string;
  direction: FiscalDirection | null;
  cfop: { inside: string | null; outside: string | null; export: string | null; export_enabled: boolean };
  finality: string | null;
  /** Só as UFs com a regra da Operação ligada. */
  uf_rules: { uf: string; values: TaxValues }[];
  /** Regime de cada UF de emissão. */
  uf_regimes: { uf: string; regime: TaxRegime }[];
  /** Nomes das OUTRAS Operações do cliente. */
  other_names: string[];
  /** Listas oficiais (fonte única); vazias = a conferência dos códigos espera a lista carregar. */
  entries: FiscalCodeEntry[];
}

const filled = (value: unknown) => value !== null && value !== undefined && String(value).trim() !== '';
const ymdToBr = (ymd: string | null | undefined) => (ymd ? ymd.split('-').reverse().join('/') : '');

function codeProblemText(
  entries: FiscalCodeEntry[],
  kind: FiscalCodeKind,
  code: string,
  context: FiscalCodeContext,
  texts: OperationFormTexts
): string | null {
  if (!entries.length) return null;
  const problem = checkFiscalCode(entries, kind, code, context);
  if (!problem) return null;
  const until = describeFiscalCode(entries, kind, code)?.entry.valid_until;
  return texts.codeProblems[problem].replace('{date}', ymdToBr(until));
}

/** O nome já existe no cliente? (sem acento, sem caixa, sem pontuação). */
export function isOperationNameTaken(name: string, otherNames: readonly string[]): boolean {
  const wanted = normalizeOperationName(name);
  return !!wanted && otherNames.some((other) => normalizeOperationName(other) === wanted);
}

/** Erros por campo visível; vazio = pode abrir o diálogo de gravação. */
export function operationFormErrors(input: OperationFormInput, texts: OperationFormTexts): OperationFormErrors {
  const errors: OperationFormErrors = {};

  if (!input.name.trim()) errors.name = texts.nameRequired;
  else if (isOperationNameTaken(input.name, input.other_names)) errors.name = texts.nameTaken;

  if (input.direction) {
    for (const field of cfopScenarioFields(input.direction, input.cfop.export_enabled)) {
      const code = input.cfop[field];
      if (!filled(code)) continue;
      const problem = codeProblemText(
        input.entries,
        'cfop',
        String(code),
        { direction: input.direction, scope: CFOP_FIELD_SCOPE[field] },
        texts
      );
      if (problem) errors[cfopErrorKey(field)] = problem;
    }
  }

  if (filled(input.finality)) {
    const problem = codeProblemText(input.entries, 'finalidade_nfe', String(input.finality), {}, texts);
    if (problem) errors.finality = problem;
  }

  for (const rule of input.uf_rules) {
    const uf = rule.uf.toUpperCase();
    const regime = input.uf_regimes.find((r) => r.uf.toUpperCase() === uf)?.regime ?? 'normal';
    const values = rule.values ?? {};
    for (const field of requiredTaxFields(regime, values)) {
      if (!filled(values[field])) errors[taxErrorKey(uf, field)] = texts.taxRequired.replace('{uf}', uf);
    }
    for (const field of taxFieldsFor(regime)) {
      const value = values[field];
      if (!filled(value) || errors[taxErrorKey(uf, field)]) continue;
      if (field === 'icms_rate') {
        const rate = Number(value);
        if (!Number.isFinite(rate) || rate < 0 || rate > 100) errors[taxErrorKey(uf, field)] = texts.rate;
        continue;
      }
      if (isUnsupportedTaxValue(field, value)) {
        errors[taxErrorKey(uf, field)] = texts.unsupported;
        continue;
      }
      const problem = codeProblemText(input.entries, TAX_CODE_KIND[field], String(value), taxCodeContext(field, regime, input.direction), texts);
      if (problem) errors[taxErrorKey(uf, field)] = problem;
    }
  }

  return errors;
}

export const hasOperationFormErrors = (errors: OperationFormErrors) => Object.keys(errors).length > 0;

/** Só os campos do regime vão para a gravação (o resto fica de fora, nunca escondido e obrigatório). */
export function sanitizeRuleValues(regime: TaxRegime, values: TaxValues): TaxValues {
  const out: TaxValues = {};
  for (const field of taxFieldsFor(regime)) {
    const value = values[field];
    if (filled(value)) out[field] = field === 'icms_rate' ? Number(value) : String(value);
  }
  // A alíquota só vale quando o CST tributa.
  if (regime === 'normal' && !requiredTaxFields(regime, out).includes('icms_rate')) delete out.icms_rate;
  return out;
}
