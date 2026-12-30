// src/pages/BaseRegistrations/TaxReform/shared/taxReformFields.ts
// -----------------------------------------------------------------------------
// Fatia 05-G — base compartilhada das tabelas da reforma. A tela de cada recurso (5050 a 5130) é só uma
// `TaxReformResourceConfig`: a lista de campos na ordem do ERP. A lista, o formulário, a confirmação com motivo, a
// comparação com o padrão e o histórico saem desta descrição (as partes 05-H e 05-I montam as suas telas igual).
//   - `name`: nome do campo na RESPOSTA; `inputName`: nome na ENTRADA quando difere (referência por código:
//     `cst_code`, `uf`, `ibge_code`...); `read`: valor a mostrar quando a resposta traz objeto (`{ code, name }`).
//   - `key`: chave natural. Só se digita ao criar; ao alterar fica travada (FORMATO-05, 6.4: PUT não muda a chave).
// Funções puras: sem React, sem rede (testadas em `taxReformFields.test.ts`).
// -----------------------------------------------------------------------------

import type { TaxReformResource, TaxReformRow } from '@/@types/v2/TaxReform';

// `multiselect` (05-H): escolha múltipla (documentos permitidos da 5090). Na lista a resposta traz um array de códigos; no
// formulário o valor é o texto dos códigos marcados separados por vírgula (o tipo dos valores do formulário não muda) e
// no corpo da gravação volta a ser o array (`options` dá o rótulo de cada código).
// `year`: vigência só pelo ANO (IBS estadual e municipal). A tela mostra e pede `2027`; a API recebe a data
// `2027-01-01` (o campo dela é data) e devolve `2027-01-01`, de onde a tela lê só o ano.
export type TaxReformFieldKind =
  | 'text'
  | 'textarea'
  | 'integer'
  | 'percent'
  | 'bool'
  | 'date'
  | 'year'
  | 'select'
  | 'code'
  | 'multiselect'
  | 'municipality';

/**
 * Texto do município no seletor: "Nome — UF" (o código IBGE é o valor enviado e não aparece na opção).
 * @param {object} city município (`ibge_code`, `name` e `uf`)
 * @return {string} o texto; sem nome, só o código
 */
export function municipalityLabel(city: {
  ibge_code: number | string;
  name?: string | null;
  uf?: string | null;
}): string {
  const code = String(city.ibge_code);
  const name = (city.name ?? '').trim();
  if (!name) return code;
  const uf = (city.uf ?? '').trim();
  return `${name}${uf ? ` — ${uf}` : ''}`;
}

// Mês e dia que a API recebe quando a tela pede só o ano.
export const YEAR_ONLY_SUFFIX = '-01-01';

/**
 * `2027-01-01` (ou `2027`) → `2027`; valor sem ano no começo volta como veio.
 * @param {unknown} value valor de data ou ano vindo da API ou do formulário
 * @return {string} o ano com 4 dígitos, ou o texto original
 */
export function yearOf(value: unknown): string {
  const text = String(value ?? '').trim();
  const match = /^(\d{4})/.exec(text);
  return match ? match[1] : text;
}

export interface TaxReformFieldOption {
  value: string;
  label: string;
}

export interface TaxReformField {
  name: string;
  inputName?: string;
  /** Texto já traduzido. */
  label: string;
  kind: TaxReformFieldKind;
  key?: boolean;
  required?: boolean;
  maxLength?: number;
  options?: TaxReformFieldOption[];
  /** Valor a mostrar na lista e na comparação (padrão: `row[name]`). */
  read?: (row: TaxReformRow) => unknown;
  /** `false` = não vira coluna da lista. */
  inColumn?: boolean;
  /** `false` = não entra no formulário (campo só de leitura). */
  inForm?: boolean;
  align?: 'left' | 'right' | 'center';
  minWidth?: string;
  /** Texto de apoio sob o campo do formulário. */
  hint?: string;
  /** Campo que o servidor preenche quando vem vazio (código gerado = maior + 1). */
  generated?: boolean;
  /** Campo de formulário que ocupa a linha inteira (texto longo). */
  wide?: boolean;
  /** Valor inicial ao CRIAR (o padrão do banco: percentual `0,000`, "% red. dif." `100,000`). */
  defaultValue?: string | boolean;
  /** Texto da lista quando o valor está vazio (o efetivo, mostrado apagado); `null` = o traço de sempre. */
  emptyText?: (row: TaxReformRow) => string | null;
  /** Aviso sob o campo do formulário; só avisa, não impede seguir. */
  warning?: (values: TaxReformFormValues) => string | null;
}

export interface TaxReformResourceConfig {
  resource: TaxReformResource;
  fields: TaxReformField[];
  /** Rótulo curto da linha para os diálogos ("Grupo 2 - CESTA BASICA"). */
  rowLabel: (row: TaxReformRow) => string;
  /** Nome da tabela nos títulos ("Grupo fiscal de produto"). */
  tableName: string;
  /** Marcas de reserva enquanto a lista não trouxe `meta.unused_fields` e `meta.law_fields` (FORMATO-05, 6.6). */
  fallbackUnused?: string[];
  fallbackLaw?: string[];
  /** Ordem inicial da lista (`-campo` desce). */
  defaultOrder?: string;
  /**
   * Mostra a coluna, o filtro e o botão de "Situação" (Inativo | Ativo | Editando). Padrão: sim. Com `false` a tela não
   * oferece inativar (CST 5070 e Classe 5080, decisão do dono 17/12; a API recusa com `tax_reform.status_not_allowed`).
   */
  showStatus?: boolean;
  /**
   * Campos que a tela já sabe e que o formulário não pede (05-H: o par CST x classe das listas da 5110). Entram no corpo
   * ao CRIAR (e só aí: o PUT não muda a chave).
   */
  fixedPayload?: Record<string, unknown>;
}

export type TaxReformFormValues = Record<string, string | boolean>;

export type TaxReformFieldErrorCode = 'required' | 'integer' | 'number' | 'range' | 'date' | 'year';

const fieldKey = (field: TaxReformField) => field.inputName ?? field.name;

export function readFieldValue(field: TaxReformField, row: TaxReformRow): unknown {
  return field.read ? field.read(row) : row[field.name];
}

// `0.9` → `0,900`: o formulário trabalha com vírgula, a API recebe número.
export function percentToInput(value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value);
  return number.toFixed(3).replace('.', ',');
}

// Aceita `10,4`, `10.4` e `1.234,5`; devolve `null` quando não é número.
export function parseDecimal(input: string): number | null {
  const text = input.trim();
  if (!text) return null;
  const normalized = /,/.test(text) ? text.replace(/\./g, '').replace(',', '.') : text;
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

// Códigos marcados de um campo de escolha múltipla (`'nfe,nfse'` → `['nfe', 'nfse']`).
export function multiselectCodes(value: string | boolean | undefined): string[] {
  if (typeof value !== 'string') return [];
  return value
    .split(',')
    .map((code) => code.trim())
    .filter(Boolean);
}

// Inverso de `multiselectCodes`, na ordem das opções (não na ordem do clique).
export function joinMultiselect(codes: string[], options: TaxReformFieldOption[] = []): string {
  const order = options.map((option) => option.value);
  const position = (code: string) => {
    const index = order.indexOf(code);
    return index === -1 ? order.length : index;
  };
  return [...codes].sort((a, b) => position(a) - position(b)).join(',');
}

function initialValue(field: TaxReformField, row: TaxReformRow | null): string | boolean {
  if (field.kind === 'multiselect') {
    if (!row) return typeof field.defaultValue === 'string' ? field.defaultValue : '';
    const raw = readFieldValue(field, row);
    return Array.isArray(raw) ? raw.map(String).join(',') : '';
  }
  if (field.kind === 'bool') {
    if (!row) return field.defaultValue === true;
    return readFieldValue(field, row) === true;
  }
  if (!row) return typeof field.defaultValue === 'string' ? field.defaultValue : '';
  const value = readFieldValue(field, row);
  if (value === null || value === undefined) return '';
  if (field.kind === 'percent') return percentToInput(value);
  if (field.kind === 'year') return yearOf(value);
  return String(value);
}

// Valores iniciais do formulário: linha existente (alterar) ou vazio (nova).
export function buildFormValues(
  fields: TaxReformField[],
  row: TaxReformRow | null
): TaxReformFormValues {
  const values: TaxReformFormValues = {};
  fields
    .filter((field) => field.inForm !== false)
    .forEach((field) => {
      values[field.name] = initialValue(field, row);
    });
  return values;
}

const isBlank = (value: string | boolean | undefined) =>
  typeof value === 'string' ? value.trim() === '' : false;

const validDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime());

// Ano com 4 dígitos, na mesma faixa que a API aceita para o ano da tabela (2000 a 2100).
const validYear = (value: string) =>
  /^\d{4}$/.test(value) && Number(value) >= 2000 && Number(value) <= 2100;

// Conferência local mínima; a regra de verdade é do servidor (422 por campo). Devolve o código do erro por campo.
export function validateForm(
  fields: TaxReformField[],
  values: TaxReformFormValues,
  mode: 'create' | 'edit'
): Record<string, TaxReformFieldErrorCode> {
  const errors: Record<string, TaxReformFieldErrorCode> = {};
  fields
    .filter((field) => field.inForm !== false)
    .filter((field) => !(mode === 'edit' && field.key))
    .forEach((field) => {
      const value = values[field.name];
      if (field.kind === 'bool') return;
      const text = typeof value === 'string' ? value : '';
      if (isBlank(value)) {
        if (field.required && !(field.generated && mode === 'create')) {
          errors[field.name] = 'required';
        }
        return;
      }
      if (
        (field.kind === 'integer' || field.kind === 'municipality') &&
        !/^\d+$/.test(text.trim())
      ) {
        errors[field.name] = 'integer';
      }
      if (field.kind === 'percent') {
        const number = parseDecimal(text);
        if (number === null) errors[field.name] = 'number';
        else if (number < 0 || number > 100) errors[field.name] = 'range';
      }
      if (field.kind === 'date' && !validDate(text.trim())) errors[field.name] = 'date';
      if (field.kind === 'year' && !validYear(text.trim())) errors[field.name] = 'year';
    });
  return errors;
}

function payloadValue(field: TaxReformField, value: string | boolean | undefined): unknown {
  if (field.kind === 'bool') return value === true;
  if (field.kind === 'multiselect') return multiselectCodes(value);
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return null;
  if (field.kind === 'percent') return parseDecimal(text);
  if (field.kind === 'integer' || field.kind === 'municipality') return Number(text);
  // Só o ano na tela; a API espera a data do primeiro dia do ano.
  if (field.kind === 'year') return `${text}${YEAR_ONLY_SUFFIX}`;
  return text;
}

// Corpo do POST (todos os campos; código gerado vazio sai omitido) ou do PUT (sem a chave natural).
export function buildPayload(
  fields: TaxReformField[],
  values: TaxReformFormValues,
  mode: 'create' | 'edit',
  fixed?: Record<string, unknown>
): Record<string, unknown> {
  const payload: Record<string, unknown> = mode === 'create' && fixed ? { ...fixed } : {};
  fields
    .filter((field) => field.inForm !== false)
    .filter((field) => !(mode === 'edit' && field.key))
    .forEach((field) => {
      const value = payloadValue(field, values[field.name]);
      if (value === null && field.generated) return;
      payload[fieldKey(field)] = value;
    });
  return payload;
}

export interface TaxReformValueChange {
  field: TaxReformField;
  before: string | boolean;
  after: string | boolean;
}

// Campos alterados (alterar) ou preenchidos (nova), para o "antes → depois" da confirmação.
export function changedFields(
  fields: TaxReformField[],
  initial: TaxReformFormValues,
  current: TaxReformFormValues,
  mode: 'create' | 'edit'
): TaxReformValueChange[] {
  return fields
    .filter((field) => field.inForm !== false)
    .filter((field) => !(mode === 'edit' && field.key))
    .map((field) => ({
      field,
      before: initial[field.name] ?? '',
      after: current[field.name] ?? '',
    }))
    .filter((change) =>
      mode === 'create'
        ? change.after !== '' && change.after !== false
        : change.before !== change.after
    );
}

// Há campo da lei entre os alterados (marca o aviso antes de o servidor responder).
export function touchesLawField(changes: TaxReformValueChange[], lawFields: string[]): boolean {
  return changes.some((change) => lawFields.includes(change.field.name));
}

export function isFieldUnused(field: TaxReformField, unused: string[]): boolean {
  return unused.includes(field.name) || (!!field.inputName && unused.includes(field.inputName));
}

export function isFieldLaw(field: TaxReformField, law: string[]): boolean {
  return law.includes(field.name) || (!!field.inputName && law.includes(field.inputName));
}

// Nome de campo da API (entrada) → nome do campo da tela.
export function formFieldFromApi(fields: TaxReformField[], apiField: string): string | null {
  const exact = fields.find((field) => fieldKey(field) === apiField || field.name === apiField);
  return exact ? exact.name : null;
}
