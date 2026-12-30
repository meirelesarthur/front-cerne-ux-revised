// src/pages/BaseRegistrations/TaxReform/rates/ratesConfig.ts
// Fatia 05-G — tela 5060 (OBFI5060), "Alíquotas e transição" (imagem 7 do ERP): quatro tabelas da mesma tela.
//   Parâmetros gerais:  Ano | Início da vigência | (%) CBS | (%) IS | (%) IBS UF | (%) IBS Mun. | Soma no total da NF?      → `rates`
//   Transição:          Ano | (%) ICMS | (%) ISS | (%) IBS                                              → `transitions`
//   IBS estadual:       UF | Ano (vigência só pelo ano) | (%) IBS                                      → `state-rates`
//   IBS municipal:      Código IBGE | Município | Ano (vigência só pelo ano) | (%) IBS                 → `city-rates`
// Percentuais com 3 casas, padrão 0. No cálculo entram só CBS, IBS UF e IBS Mun. do ano; o resto fica "Ainda não usado
// pelo Cerne" (FORMATO-05, 6.6). A linha do ano não se inativa: ninguém fica sem cálculo por causa da cópia.
import type { ModuleTaxReformBase } from '@/@types/language/module-tax-reform';
import type { TaxReformRow } from '@/@types/v2/TaxReform';

import {
  type TaxReformField,
  type TaxReformResourceConfig,
  yearOf,
} from '../shared/taxReformFields';

type RatesText = ModuleTaxReformBase['rates'];

const ZERO = '0,000';

const percent = (name: string, label: string, required = false): TaxReformField => ({
  name,
  label,
  kind: 'percent',
  required,
  align: 'right',
  minWidth: '84px',
  defaultValue: ZERO,
});

const yearField = (t: RatesText): TaxReformField => ({
  name: 'year',
  label: t.fields.year,
  kind: 'integer',
  key: true,
  required: true,
  maxLength: 4,
  align: 'right',
  minWidth: '64px',
});

// Vigência do IBS estadual e do municipal: só o ANO (reunião de 17/12). A resposta e o corpo da API seguem em data
// (`valid_from`, `AAAA-01-01`); a tela pede e mostra só o ano (`kind: 'year'`).
const validYearField = (t: RatesText): TaxReformField => ({
  name: 'valid_from',
  label: t.fields.year,
  kind: 'year',
  key: true,
  required: true,
  maxLength: 4,
  align: 'right',
  minWidth: '64px',
});

const objectField = (row: TaxReformRow, key: string, prop: string): unknown => {
  const value = row[key];
  return value && typeof value === 'object' ? (value as Record<string, unknown>)[prop] : undefined;
};

const fillYear = (template: string, year: string) => template.replace('{year}', year);

// "Início da vigência" opcional da linha do ano (front oficial, 29/12/2026). Vazio = 01/01 do ano (a lista mostra esse
// início apagado). Data fora do ano da linha só AVISA. O cálculo usa, para a data do documento, a linha de maior início
// efetivo; início repetido na empresa volta 422 `tax_reform.duplicate_key` com a frase em `errors.fields.starts_on`.
export const startsOnField = (t: RatesText): TaxReformField => ({
  name: 'starts_on',
  label: t.fields.starts_on,
  kind: 'date',
  align: 'right',
  minWidth: '110px',
  hint: t.startsOnHint,
  emptyText: (row) => {
    const year = yearOf(row.year);
    return /^\d{4}$/.test(year) ? fillYear(t.startsOnDefault, year) : null;
  },
  warning: (values) => {
    const start = typeof values.starts_on === 'string' ? values.starts_on.trim() : '';
    const year = typeof values.year === 'string' ? values.year.trim() : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}$/.test(year)) return null;
    return yearOf(start) === year ? null : fillYear(t.startsOnOtherYear, year);
  },
});

export function buildRatesConfig(t: RatesText): TaxReformResourceConfig {
  return {
    resource: 'rates',
    tableName: t.tableNames.general,
    defaultOrder: '-year',
    fallbackUnused: ['is_rate', 'sums_into_invoice_total'],
    fallbackLaw: ['cbs_rate', 'ibs_state_rate', 'ibs_municipal_rate'],
    rowLabel: (row) => String(row.year ?? ''),
    fields: [
      yearField(t),
      startsOnField(t),
      percent('cbs_rate', t.fields.cbs_rate),
      percent('is_rate', t.fields.is_rate),
      percent('ibs_state_rate', t.fields.ibs_state_rate),
      percent('ibs_municipal_rate', t.fields.ibs_municipal_rate),
      {
        name: 'sums_into_invoice_total',
        label: t.fields.sums_into_invoice_total,
        kind: 'bool',
        align: 'center',
        minWidth: '110px',
      },
    ],
  };
}

export function buildTransitionsConfig(t: RatesText): TaxReformResourceConfig {
  return {
    resource: 'transitions',
    tableName: t.tableNames.transitions,
    defaultOrder: '-year',
    fallbackUnused: ['icms_percent', 'iss_percent', 'ibs_percent'],
    fallbackLaw: ['icms_percent', 'iss_percent', 'ibs_percent'],
    rowLabel: (row) => String(row.year ?? ''),
    fields: [
      yearField(t),
      percent('icms_percent', t.fields.icms_percent),
      percent('iss_percent', t.fields.iss_percent),
      percent('ibs_percent', t.fields.ibs_percent),
    ],
  };
}

export function buildStateRatesConfig(t: RatesText): TaxReformResourceConfig {
  return {
    resource: 'state-rates',
    tableName: t.tableNames.states,
    fallbackUnused: ['valid_from', 'rate'],
    fallbackLaw: ['valid_from', 'rate'],
    rowLabel: (row) =>
      `${String(objectField(row, 'state', 'uf') ?? '')} ${yearOf(row.valid_from)}`.trim(),
    fields: [
      {
        name: 'uf',
        inputName: 'uf',
        label: t.fields.uf,
        kind: 'text',
        key: true,
        required: true,
        maxLength: 2,
        minWidth: '56px',
        read: (row) => objectField(row, 'state', 'uf'),
      },
      {
        name: 'state_name',
        label: t.fields.state,
        kind: 'text',
        inForm: false,
        minWidth: '140px',
        read: (row) => objectField(row, 'state', 'name'),
      },
      validYearField(t),
      percent('rate', t.fields.rate, true),
    ],
  };
}

export function buildCityRatesConfig(t: RatesText): TaxReformResourceConfig {
  return {
    resource: 'city-rates',
    tableName: t.tableNames.cities,
    fallbackUnused: ['valid_from', 'rate'],
    fallbackLaw: ['valid_from', 'rate'],
    rowLabel: (row) =>
      `${String(objectField(row, 'city', 'ibge_code') ?? '')} ${yearOf(row.valid_from)}`.trim(),
    fields: [
      {
        name: 'ibge_code',
        inputName: 'ibge_code',
        label: t.fields.ibge_code,
        kind: 'municipality',
        key: true,
        required: true,
        maxLength: 7,
        align: 'right',
        minWidth: '84px',
        read: (row) => objectField(row, 'city', 'ibge_code'),
      },
      {
        name: 'city_name',
        label: t.fields.city,
        kind: 'text',
        inForm: false,
        minWidth: '180px',
        read: (row) => objectField(row, 'city', 'name'),
      },
      validYearField(t),
      percent('rate', t.fields.rate, true),
    ],
  };
}
