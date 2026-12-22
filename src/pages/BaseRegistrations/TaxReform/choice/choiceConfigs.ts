// src/pages/BaseRegistrations/TaxReform/choice/choiceConfigs.ts
// Fatia 05-H — as quatro listas editáveis da tela 5110 (OBFI5110, imagem 12 do ERP), todas do par CST x classe escolhido:
//   CFOP (`cfop-rules`) · Grupos fiscais (`group-rules`) · Classificação do destinatário (`recipient-rules`) · NCM (`ncm-rules`).
// O par não é digitado: vai no corpo ao criar (`fixedPayload`) e na lista como filtro fixo (`choiceParams`). Grupo e
// destinatário são escolhidos entre os da PRÓPRIA empresa (o servidor recusa os de outra: `owner_mismatch`).
import type { ModuleTaxReformChoice } from '@/@types/language/module-tax-reform';
import type { TaxReformRow } from '@/@types/v2/TaxReform';

import type { TaxReformExclusiveResourceConfig } from '../shared/TaxReformRowDialog';
import type { TaxReformFieldOption, TaxReformResourceConfig } from '../shared/taxReformFields';

type ChoiceText = ModuleTaxReformChoice;

export interface ChoicePair {
  cst: string;
  classification: string;
}

export interface ChoiceOptions {
  groups: TaxReformFieldOption[];
  recipients: TaxReformFieldOption[];
  /** Decisão "A" (19/12/2026): Operações ativas da empresa (entrada e saída) para a 5110 por CFOP / Operação. */
  operations?: TaxReformFieldOption[];
}

/**
 * `{uuid, code, description}` da Operação da linha → "código - descrição".
 * @param {TaxReformRow} row linha da 5110 por CFOP / Operação.
 * @return {string | null} rótulo da Operação, ou nulo se a linha não tem Operação.
 */
export function cfopRuleOperationLabel(row: TaxReformRow): string | null {
  const operation = row.operation as
    { uuid?: string; code?: unknown; description?: unknown } | null | undefined;
  if (!operation?.uuid) return null;
  const code =
    operation.code === null || operation.code === undefined ? '' : String(operation.code);
  const description = operation.description ? String(operation.description) : '';
  return [code, description].filter(Boolean).join(' - ') || operation.uuid;
}

/**
 * "CFOP 5101 · Operação 510201 - VENDA" (só o que a linha tem).
 * @param {TaxReformRow} row linha da 5110 por CFOP / Operação.
 * @param {string} operationLabel rótulo traduzido de "Operação".
 * @return {string} descrição da linha.
 */
export function cfopRuleRowLabel(row: TaxReformRow, operationLabel: string): string {
  const parts: string[] = [];
  if (row.cfop) parts.push(`CFOP ${String(row.cfop)}`);
  const operation = cfopRuleOperationLabel(row);
  if (operation) parts.push(`${operationLabel} ${operation}`);
  return parts.join(' · ');
}

export const pairPayload = (pair: ChoicePair | null): Record<string, unknown> =>
  pair ? { cst_code: pair.cst, classification_code: pair.classification } : {};

// Filtro fixo das listas do par.
export const choiceParams = (pair: ChoicePair): Record<string, string> => ({
  cst_code: pair.cst,
  classification_code: pair.classification,
});

const nested = (row: TaxReformRow, key: string, prop: string): unknown => {
  const value = row[key];
  return value && typeof value === 'object' ? (value as Record<string, unknown>)[prop] : undefined;
};

const suffix = (pair: ChoicePair | null) => (pair ? ` ${pair.cst}/${pair.classification}` : '');

// Decisão "A" do dono (20/12/2026, Silvio 19/12: "ou eu informo o CFOP ou eu informo a operação. Nunca os dois na mesma
// linha"): parâmetros CST × classe por CFOP OU por Operação, como no ERP. Cada linha tem EXATAMENTE UM dos dois: ao
// criar, a escolha "Por CFOP / Por Operação" (`exclusiveChoice`) mostra só o campo escolhido, limpa o outro e só ele vai
// no corpo (a API recusa os dois e nenhum com 422 nos campos). Os dois são chave da linha (alterar não os muda,
// `tax_reform.key_immutable`). A Operação é escolhida entre as ativas da empresa (entrada e saída) e vai em
// `operation_uuid`; na lista aparece "código - descrição" (coluna só de leitura, porque a Operação pode estar fora das
// opções ativas). O padrão da GB nunca tem Operação.
export function buildCfopConfig(
  t: ChoiceText,
  pair: ChoicePair | null,
  operations: TaxReformFieldOption[] = []
): TaxReformExclusiveResourceConfig {
  const f = t.blocks.cfop.fields;
  return {
    resource: 'cfop-rules',
    tableName: `${t.blocks.cfop.tableName}${suffix(pair)}`,
    fixedPayload: pairPayload(pair),
    exclusiveChoice: {
      label: t.blocks.cfop.mode.label,
      hint: t.blocks.cfop.note,
      options: [
        { value: 'cfop', label: t.blocks.cfop.mode.cfop, field: 'cfop' },
        { value: 'operation', label: t.blocks.cfop.mode.operation, field: 'operation' },
      ],
    },
    fallbackUnused: [],
    fallbackLaw: [],
    rowLabel: (row) => cfopRuleRowLabel(row, f.operation),
    fields: [
      {
        name: 'cfop',
        label: f.cfop,
        kind: 'text',
        key: true,
        required: false,
        maxLength: 4,
        minWidth: '72px',
        hint: t.blocks.cfop.hint,
      },
      {
        // Formulário: seletor das Operações ativas; o valor é o `uuid` (`operation_uuid` na API).
        name: 'operation',
        inputName: 'operation_uuid',
        label: f.operation,
        kind: 'select',
        key: true,
        required: false,
        options: operations,
        inColumn: false,
        hint: t.blocks.cfop.operationHint,
        read: (row) => (row.operation as { uuid?: string } | null | undefined)?.uuid ?? null,
      },
      {
        // Lista: "código - descrição" da Operação da linha (inclusive a que saiu das ativas).
        name: 'operation_label',
        label: f.operation,
        kind: 'text',
        inForm: false,
        minWidth: '200px',
        read: (row) => cfopRuleOperationLabel(row),
      },
    ],
  };
}

export function buildGroupRulesConfig(
  t: ChoiceText,
  pair: ChoicePair | null,
  options: TaxReformFieldOption[]
): TaxReformResourceConfig {
  return {
    resource: 'group-rules',
    tableName: `${t.blocks.groups.tableName}${suffix(pair)}`,
    fixedPayload: pairPayload(pair),
    fallbackUnused: [],
    fallbackLaw: [],
    rowLabel: (row) =>
      `${String(nested(row, 'group', 'code') ?? '')} - ${String(nested(row, 'group', 'description') ?? '')}`.trim(),
    fields: [
      {
        name: 'group',
        inputName: 'group_code',
        label: t.blocks.groups.fields.group,
        kind: 'select',
        key: true,
        required: true,
        options,
        minWidth: '56px',
        align: 'right',
        read: (row) => nested(row, 'group', 'code'),
      },
      {
        name: 'group_description',
        label: t.blocks.groups.fields.description,
        kind: 'text',
        inForm: false,
        minWidth: '240px',
        read: (row) => nested(row, 'group', 'description'),
      },
    ],
  };
}

export function buildRecipientRulesConfig(
  t: ChoiceText,
  pair: ChoicePair | null,
  options: TaxReformFieldOption[]
): TaxReformResourceConfig {
  // Decisão do dono (21/12, "A"): sem "Papel" (comprador/fornecedor), como no ERP. A chave é a classificação dentro do
  // par: a mesma classificação não se repete no mesmo par (o servidor devolve 422 de chave duplicada).
  return {
    resource: 'recipient-rules',
    tableName: `${t.blocks.recipients.tableName}${suffix(pair)}`,
    fixedPayload: pairPayload(pair),
    fallbackUnused: [],
    fallbackLaw: [],
    rowLabel: (row) =>
      `${String(nested(row, 'recipient', 'code') ?? '')} - ${String(nested(row, 'recipient', 'description') ?? '')}`.trim(),
    fields: [
      {
        name: 'recipient',
        inputName: 'recipient_code',
        label: t.blocks.recipients.fields.recipient,
        kind: 'select',
        key: true,
        required: true,
        options,
        minWidth: '56px',
        align: 'right',
        read: (row) => nested(row, 'recipient', 'code'),
      },
      {
        name: 'recipient_description',
        label: t.blocks.recipients.fields.description,
        kind: 'text',
        inForm: false,
        minWidth: '200px',
        read: (row) => nested(row, 'recipient', 'description'),
      },
    ],
  };
}

export function buildNcmRulesConfig(
  t: ChoiceText,
  pair: ChoicePair | null
): TaxReformResourceConfig {
  const f = t.blocks.ncm.fields;
  return {
    resource: 'ncm-rules',
    tableName: `${t.blocks.ncm.tableName}${suffix(pair)}`,
    fixedPayload: pairPayload(pair),
    fallbackUnused: [],
    fallbackLaw: [],
    rowLabel: (row) => `NCM ${String(nested(row, 'ncm', 'code') ?? '')}`,
    fields: [
      {
        name: 'ncm',
        inputName: 'ncm',
        label: f.ncm,
        kind: 'text',
        key: true,
        required: true,
        maxLength: 8,
        minWidth: '80px',
        hint: t.blocks.ncm.hints.ncm,
        read: (row) => nested(row, 'ncm', 'code'),
      },
      {
        name: 'ncm_description',
        label: f.description,
        kind: 'textarea',
        inForm: false,
        minWidth: '200px',
        read: (row) => nested(row, 'ncm', 'description'),
      },
      {
        name: 'requires_group',
        label: f.requires_group,
        kind: 'bool',
        align: 'center',
        minWidth: '88px',
        defaultValue: true,
      },
      {
        name: 'condition_text',
        label: f.condition_text,
        kind: 'textarea',
        wide: true,
        minWidth: '260px',
        hint: t.blocks.ncm.hints.condition,
      },
      {
        name: 'source_reference',
        label: f.source_reference,
        kind: 'text',
        inForm: false,
        minWidth: '140px',
      },
      {
        // O motivo só interessa enquanto a linha está em rascunho (Editando); nas ativas a coluna fica vazia.
        name: 'review_note',
        label: f.review_note,
        kind: 'textarea',
        inForm: false,
        minWidth: '200px',
        read: (row) => (row.status === 'draft' ? row.review_note : null),
      },
    ],
  };
}

// As quatro configurações; sem par (histórico) servem só pelos recursos e rótulos.
export function buildChoiceConfigs(t: ChoiceText, pair: ChoicePair | null, options: ChoiceOptions) {
  return {
    cfop: buildCfopConfig(t, pair, options.operations ?? []),
    groups: buildGroupRulesConfig(t, pair, options.groups),
    recipients: buildRecipientRulesConfig(t, pair, options.recipients),
    ncm: buildNcmRulesConfig(t, pair),
  };
}

// Operações do lookup (`/fiscal-operations/options`) → opção do seletor ("código - nome", valor = uuid).
export function toOperationOptions(
  operations: { uuid: string; code: number | string; name: string }[]
): TaxReformFieldOption[] {
  return operations.map((operation) => ({
    value: operation.uuid,
    label: `${String(operation.code)} - ${operation.name}`,
  }));
}

// `{ code, description }` das listas de grupo e de destinatário → opção do seletor.
export function toOptions(rows: TaxReformRow[]): TaxReformFieldOption[] {
  return rows.map((row) => ({
    value: String(row.code ?? ''),
    label: `${String(row.code ?? '')} - ${String(row.description ?? '')}`.trim(),
  }));
}
