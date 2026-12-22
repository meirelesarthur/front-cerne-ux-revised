// src/pages/BaseRegistrations/TaxReform/credits/creditsConfig.ts
// Fatia 05-I — tela 5130 (OBFI5130), "Crédito presumido" (imagem 14 do ERP). Recurso `credits` (FORMATO-05, 6.4).
// Ordem do print: Id | Descrição | Dt. início IBS | Dt. final IBS | Dt. início CBS | Dt. final CBS; depois a Lei
// complementar; depois as Configurações: Classe tributária, cinco percentuais e cinco Sim/Não. A LISTA mostra só o
// primeiro bloco (como o print); o formulário e o painel de detalhe trazem todos os campos.
// Nenhum campo entra no cálculo (6.6): tudo é "Ainda não usado pelo Cerne" e a tela diz isso uma vez só. Percentuais,
// datas e indicadores são dado da lei (aviso ao salvar).
import type { ModuleTaxReformCredits } from '@/@types/language/module-tax-reform';
import type { TaxReformRow } from '@/@types/v2/TaxReform';

import type { TaxReformField, TaxReformResourceConfig } from '../shared/taxReformFields';

export const CREDIT_DATE_FIELDS = [
  'ibs_valid_from',
  'ibs_valid_until',
  'cbs_valid_from',
  'cbs_valid_until',
] as const;

export const CREDIT_PERCENT_FIELDS = [
  'cbs_presumed_rate',
  'ibs_presumed_rate',
  'ibs_transition_reduction',
  'ibs_rate',
  'cbs_rate',
] as const;

export const CREDIT_FLAG_FIELDS = [
  'appropriates_via_nfe',
  'appropriates_via_event',
  'deducts_presumed_credit',
  'has_cbs_group',
  'has_ibs_group',
] as const;

/** Todos os campos da tabela, para as marcas de reserva (`meta.unused_fields` manda quando vier). */
const ALL_FIELDS = [
  'code',
  'description',
  ...CREDIT_DATE_FIELDS,
  'lc_reference',
  'referenced_classification',
  'referenced_classification_code',
  ...CREDIT_PERCENT_FIELDS,
  ...CREDIT_FLAG_FIELDS,
];

/** Dado da lei: percentuais, datas e indicadores (FORMATO-05, 6.6). */
const LAW_FIELDS = [...CREDIT_DATE_FIELDS, ...CREDIT_PERCENT_FIELDS, ...CREDIT_FLAG_FIELDS];

// A referência chega como objeto `{ code, name }` (ou como texto): no formulário vale o código.
export function referencedClassificationCode(row: TaxReformRow): string {
  const value = row.referenced_classification;
  if (value && typeof value === 'object') {
    const code = (value as { code?: unknown }).code;
    return code === undefined || code === null ? '' : String(code);
  }
  return value === undefined || value === null ? '' : String(value);
}

export function buildCreditsConfig(t: ModuleTaxReformCredits): TaxReformResourceConfig {
  const dates: TaxReformField[] = CREDIT_DATE_FIELDS.map((name) => ({
    name,
    label: t.fields[name],
    kind: 'date',
    align: 'left',
    minWidth: '104px',
  }));

  const percents: TaxReformField[] = CREDIT_PERCENT_FIELDS.map((name) => ({
    name,
    label: t.fields[name],
    kind: 'percent',
    inColumn: false,
    defaultValue: '0,000',
  }));

  const flags: TaxReformField[] = CREDIT_FLAG_FIELDS.map((name) => ({
    name,
    label: t.fields[name],
    kind: 'bool',
    inColumn: false,
  }));

  return {
    resource: 'credits',
    tableName: t.tableName,
    defaultOrder: 'code',
    fallbackUnused: ALL_FIELDS,
    fallbackLaw: LAW_FIELDS,
    rowLabel: (row) => `${String(row.code ?? '')} - ${String(row.description ?? '')}`.trim(),
    fields: [
      {
        name: 'code',
        label: t.fields.code,
        kind: 'integer',
        // O Id é o cCredPres da SEFAZ: digitado na inclusão (não é sequencial) e travado na alteração.
        key: true,
        required: true,
        maxLength: 5,
        align: 'right',
        minWidth: '56px',
      },
      {
        name: 'description',
        label: t.fields.description,
        kind: 'text',
        required: true,
        maxLength: 500,
        minWidth: '320px',
        wide: true,
      },
      ...dates,
      {
        name: 'lc_reference',
        label: t.fields.lc_reference,
        kind: 'textarea',
        inColumn: false,
        wide: true,
      },
      {
        name: 'referenced_classification',
        inputName: 'referenced_classification_code',
        label: t.fields.referenced_classification,
        kind: 'text',
        maxLength: 20,
        inColumn: false,
        read: referencedClassificationCode,
        hint: t.classHint,
      },
      ...percents,
      ...flags,
    ],
  };
}
