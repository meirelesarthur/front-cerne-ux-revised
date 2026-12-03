// src/pages/BaseRegistrations/TaxRules/prototype/taxExceptionForm.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — conferência do formulário da
// EXCEÇÃO FISCAL (Regras Fiscais como camada de exceção; T-07 alternativa A, ESP-10). A tela usa o idioma da pessoa;
// o simulador (`mocks/dev-api/handlers/taxExceptionsDemo.ts`) usa o PT-BR, para recusar com a mesma frase
// (critério geral 11). Sem chamada à API (o simulador importa este arquivo).
//
//   - campos de tributação pelo escopo: CST do ICMS e alíquota quando alguma UF do escopo é do regime normal;
//     CSOSN quando alguma é do Simples; PIS, COFINS e IPI só quando todas as Operações do escopo têm a mesma
//     direção (o código depende dela; premissa PF5-32);
//   - nome obrigatório e único; ao menos um valor; fim opcional, nunca antes do início nem no passado (só quando
//     muda); código da lista e válido para o contexto (C-02; ESP-02, regra 4);
//   - conflito de escopo (ESP-10, regra 3): a frase cita a outra exceção e onde está o cruzamento.
// -----------------------------------------------------------------------------

import type { ModuleFiscalKit } from '@/@types/language/module-fiscal-kit';
import type { ModuleTaxExceptions } from '@/@types/language/module-tax-exceptions';

import {
  checkFiscalCode,
  describeFiscalCode,
  type FiscalCodeEntry,
  type FiscalCodeKind,
  type FiscalDirection,
  type TaxRegime,
} from '@/utils/fiscalCodeRules';
import type { ExceptionConflict } from '@/utils/taxExceptionScope';
import { TAX_FIELDS, type TaxField, type TaxValue, type TaxValues } from '@/utils/taxPrecedence';

export type TaxCodeField = Exclude<TaxField, 'icms_rate'>;

/** A lista oficial de cada campo de código (C-02). */
export const TAX_FIELD_KIND: Record<TaxCodeField, FiscalCodeKind> = {
  icms_cst: 'cst_icms',
  icms_csosn: 'csosn',
  pis_cst: 'cst_pis_cofins',
  cofins_cst: 'cst_pis_cofins',
  ipi_cst: 'cst_ipi',
};

export const isTaxCodeField = (field: TaxField): field is TaxCodeField => field !== 'icms_rate';

const filled = (value: TaxValue | undefined): boolean => value !== null && value !== undefined && String(value).trim() !== '';

/** Regimes alcançados: os das UFs escolhidas; sem UF escolhida, os de todas as UFs dos emissores. */
export function scopeRegimes(scopeUfs: readonly string[], ufRegimes: readonly { uf: string; regime: TaxRegime }[]): TaxRegime[] {
  const chosen = scopeUfs.length ? ufRegimes.filter((u) => scopeUfs.includes(u.uf)) : ufRegimes;
  const regimes = new Set(chosen.map((u) => u.regime));
  return (['normal', 'simples'] as TaxRegime[]).filter((r) => regimes.has(r));
}

/**
 * Direção comum das Operações do escopo; `null` quando há as duas (ou nenhuma). Sem Operação escolhida, olha
 * todas as Operações do cliente.
 */
export function scopeDirection(
  operationUuids: readonly string[],
  operations: readonly { uuid: string; direction: FiscalDirection | null }[]
): FiscalDirection | null {
  const chosen = operationUuids.length ? operations.filter((o) => operationUuids.includes(o.uuid)) : operations;
  const directions = new Set(chosen.map((o) => o.direction));
  if (directions.size !== 1) return null;
  const [only] = [...directions];
  return only ?? null;
}

/** Os campos de tributação que valem para o escopo, na ordem fixa. */
export function exceptionTaxFields(regimes: readonly TaxRegime[], direction: FiscalDirection | null): TaxField[] {
  const allowed = new Set<TaxField>();
  if (regimes.includes('normal')) {
    allowed.add('icms_cst');
    allowed.add('icms_rate');
  }
  if (regimes.includes('simples')) allowed.add('icms_csosn');
  if (direction) {
    allowed.add('pis_cst');
    allowed.add('cofins_cst');
    allowed.add('ipi_cst');
  }
  return TAX_FIELDS.filter((field) => allowed.has(field));
}

/** Só os valores preenchidos dos campos que valem (o resto some da gravação). */
export function sanitizeExceptionValues(values: TaxValues | null | undefined, fields: readonly TaxField[]): TaxValues {
  const current = values ?? {};
  const out: TaxValues = {};
  for (const field of fields) {
    const value = current[field];
    if (!filled(value)) continue;
    out[field] = field === 'icms_rate' ? Number(value) : String(value).trim();
  }
  return out;
}

/** Contexto do seletor de código (C-02) de cada campo. */
export function taxCodeContext(field: TaxCodeField, direction: FiscalDirection | null): { regime?: TaxRegime; direction?: FiscalDirection } {
  if (field === 'icms_cst') return { regime: 'normal' };
  if (field === 'icms_csosn') return { regime: 'simples' };
  return direction ? { direction } : {};
}

/** Nome para comparar (sem acento, sem caixa, espaços únicos). */
export const normalizeExceptionName = (name: string): string =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

export type TaxExceptionFormField = 'name' | 'values' | 'valid_until' | TaxField;

export type TaxExceptionFormErrors = Partial<Record<TaxExceptionFormField, string>>;

export interface TaxExceptionFormInput {
  name: string;
  values: TaxValues;
  /** Campos que valem para o escopo (`exceptionTaxFields`). */
  fields: readonly TaxField[];
  direction: FiscalDirection | null;
  /** Início da vigência (AAAA-MM-DD): o gravado, ou hoje/a data do diálogo na criação. */
  valid_from: string;
  valid_until: string | null;
  /** O fim mudou nesta edição? (fim passado só é recusado quando muda). */
  until_changed: boolean;
  /** Nomes das outras exceções. */
  other_names: readonly string[];
  entries: readonly FiscalCodeEntry[];
  today: string;
}

export interface TaxExceptionFormTexts {
  exc: ModuleTaxExceptions;
  kit: ModuleFiscalKit;
}

const ymdToBr = (ymd: string) => ymd.split('-').reverse().join('/');

/** Os erros do formulário, campo a campo (vazio = pode salvar). */
export function taxExceptionFormErrors(input: TaxExceptionFormInput, texts: TaxExceptionFormTexts): TaxExceptionFormErrors {
  const { exc, kit } = texts;
  const errors: TaxExceptionFormErrors = {};
  const name = normalizeExceptionName(input.name ?? '');
  if (!name) errors.name = exc.errors.name;
  else if (input.other_names.some((other) => normalizeExceptionName(other) === name)) errors.name = exc.errors.nameDuplicate;

  const values = sanitizeExceptionValues(input.values, input.fields);
  if (!Object.keys(values).length) errors.values = exc.errors.values;

  for (const field of input.fields) {
    if (!isTaxCodeField(field) || !filled(values[field])) continue;
    const kind = TAX_FIELD_KIND[field];
    const code = String(values[field]);
    const problem = checkFiscalCode([...input.entries], kind, code, taxCodeContext(field, input.direction));
    if (!problem) continue;
    const until = describeFiscalCode([...input.entries], kind, code)?.entry.valid_until;
    errors[field] = kit.codeSelect.problems[problem].replace('{date}', until ? ymdToBr(until) : '');
  }

  if (input.valid_until) {
    if (input.valid_until < input.valid_from) errors.valid_until = exc.errors.untilBeforeStart.replace('{date}', ymdToBr(input.valid_from));
    else if (input.until_changed && input.valid_until < input.today) errors.valid_until = exc.errors.untilPast;
  }
  return errors;
}

export const hasTaxExceptionFormErrors = (errors: TaxExceptionFormErrors): boolean => Object.keys(errors).length > 0;

const ORDER: TaxExceptionFormField[] = ['name', 'values', ...TAX_FIELDS, 'valid_until'];

/** A primeira recusa, na ordem da tela (o simulador devolve esta frase). */
export function firstTaxExceptionMessage(errors: TaxExceptionFormErrors): string | null {
  const field = ORDER.find((key) => errors[key]);
  return field ? (errors[field] as string) : null;
}

/** A frase do conflito (tela e simulador), com a outra exceção e onde está o cruzamento. */
export function conflictMessage(conflict: ExceptionConflict, template: string): string {
  return template
    .replace('{name}', conflict.exception_name)
    .replace('{product}', conflict.product.name)
    .replace('{operation}', conflict.operation.name)
    .replace('{uf}', conflict.uf);
}
