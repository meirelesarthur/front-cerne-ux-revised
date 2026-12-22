// src/pages/BaseRegistrations/TaxReform/rules/rulesConfig.ts
// Fatia 05-H — tela 5090 (OBFI5090), "CST x classe e documentos permitidos" (imagem 11 do ERP). Recurso `rules`
// (FORMATO-05, 6.4). Ordem do ERP: CST, classe, Dt. início, Dt. final, % red. IBS, % red. CBS, % red. dif.; depois os
// sete indicadores, os 17 documentos permitidos (escolha múltipla), RBSN e Doação. A lista mostra só as colunas dos
// parâmetros (CST, classe, vigência e percentuais); indicadores, documentos, RBSN e Doação aparecem no detalhe da linha
// escolhida e no formulário. Código, classe e início da vigência são a chave: só se digitam ao criar.
import type { ModuleTaxReformRules } from '@/@types/language/module-tax-reform';
import type { TaxReformRow } from '@/@types/v2/TaxReform';

import { formatYmd } from '../shared/taxReformFormat';
import { taxReformPath } from '../shared/taxReformRoutes';

import type {
  TaxReformField,
  TaxReformFieldOption,
  TaxReformResourceConfig,
} from '../shared/taxReformFields';

type RulesText = ModuleTaxReformRules;

export const RULE_DOCUMENT_CODES = [
  'nfe',
  'nfce',
  'nfe_abi',
  'nfag',
  'nf3e',
  'nfcom',
  'nfgas',
  'nfse',
  'nfse_via',
  'cte',
  'cte_os',
  'bpe',
  'bpe_ta',
  'bpe_tm',
  'dere',
  'dir',
  'duimp',
] as const;

export const RULE_GROUP_FLAGS = [
  'has_g_trib_regular',
  'has_cred_pres_oper',
  'has_mono_padrao',
  'has_mono_reten',
  'has_mono_retorn',
  'has_estorno_credito',
  'has_gp_bio_diferenca',
] as const;

/** Não entram no cálculo (FORMATO-05, 6.6): mostram "Ainda não usado pelo Cerne". */
export const RULE_UNUSED_FIELDS = [
  'has_cred_pres_oper',
  'has_mono_padrao',
  'has_mono_reten',
  'has_mono_retorn',
  'has_estorno_credito',
  'has_gp_bio_diferenca',
  'rbsn_type',
  'is_donation',
];

/** Dado da lei (6.6): alterar avisa e pede motivo. */
export const RULE_LAW_FIELDS = [
  'ibs_reduction_percent',
  'cbs_reduction_percent',
  'deferred_reduction_percent',
  ...RULE_GROUP_FLAGS,
  'applicable_documents',
  'valid_from',
  'valid_until',
];

/** Par do padrão preso ao motor (CST 410 x classe 410014): não se inativa; a API já recusa (`tax_reform.protected_row`). */
export const PROTECTED_RULE_PAIR = { cst: '410', classification: '410014' } as const;

/**
 * Esconde só a INATIVAÇÃO do par 410/410014 do padrão (como as classificações 1, 3 e 6 do destinatário): par protegido
 * ativo não tem o botão; inativo ou em edição pode ser ativado; linha criada pela empresa nunca é protegida.
 * @param {TaxReformRow} row linha devolvida pela API
 * @return {boolean} verdadeiro quando o botão de situação não deve aparecer
 */
export function hideRulePairStatusToggle(row: TaxReformRow): boolean {
  if (row.row_state === 'created' || row.status !== 'active') return false;
  return (
    objectCode(row, 'cst') === PROTECTED_RULE_PAIR.cst &&
    objectCode(row, 'classification') === PROTECTED_RULE_PAIR.classification
  );
}

export const objectCode = (row: TaxReformRow, key: string): string => {
  const value = row[key];
  if (value && typeof value === 'object') {
    const code = (value as Record<string, unknown>).code;
    return code === undefined || code === null ? '' : String(code);
  }
  return '';
};

/**
 * Caminho das Regras de escolha já no par CST x classe (a tela lê `?cst=…&classe=…` e traz o par com código e descrição,
 * sem o usuário escolher de novo). Usado pelo botão da linha e pelo botão do detalhe.
 * @param {string} cst código do CST
 * @param {string} classification código da classe tributária
 * @return {string} rota com o par na query
 */
export function choicePairPath(cst: string, classification: string): string {
  return `${taxReformPath('choice')}?cst=${encodeURIComponent(cst)}&classe=${encodeURIComponent(classification)}`;
}

export function documentOptions(t: RulesText): TaxReformFieldOption[] {
  return RULE_DOCUMENT_CODES.map((code) => ({ value: code, label: t.documents[code] }));
}

export function rbsnOptions(t: RulesText): TaxReformFieldOption[] {
  return Array.from({ length: 10 }, (_, n) => ({
    value: String(n),
    label: n === 1 ? t.rbsnOne : String(n),
  }));
}

export function buildRulesConfig(t: RulesText): TaxReformResourceConfig {
  const percent = (name: string, label: string, initial: string): TaxReformField => ({
    name,
    label,
    kind: 'percent',
    align: 'right',
    minWidth: '88px',
    defaultValue: initial,
  });
  const flag = (name: (typeof RULE_GROUP_FLAGS)[number]): TaxReformField => ({
    name,
    label: t.fields[name],
    kind: 'bool',
    inColumn: false,
  });

  return {
    resource: 'rules',
    tableName: t.tableName,
    fallbackUnused: RULE_UNUSED_FIELDS,
    fallbackLaw: RULE_LAW_FIELDS,
    rowLabel: (row) =>
      `${objectCode(row, 'cst')} / ${objectCode(row, 'classification')} · ${formatYmd(String(row.valid_from ?? ''))}`,
    fields: [
      {
        name: 'cst',
        inputName: 'cst_code',
        label: t.fields.cst,
        kind: 'text',
        key: true,
        required: true,
        maxLength: 5,
        minWidth: '56px',
        hint: t.hints.cst,
        read: (row) => objectCode(row, 'cst'),
      },
      {
        name: 'classification',
        inputName: 'classification_code',
        label: t.fields.classification,
        kind: 'text',
        key: true,
        required: true,
        maxLength: 20,
        minWidth: '80px',
        hint: t.hints.classification,
        read: (row) => objectCode(row, 'classification'),
      },
      {
        name: 'valid_from',
        label: t.fields.valid_from,
        kind: 'date',
        key: true,
        required: true,
        minWidth: '104px',
        hint: t.hints.validFrom,
      },
      { name: 'valid_until', label: t.fields.valid_until, kind: 'date', minWidth: '104px' },
      percent('ibs_reduction_percent', t.fields.ibs_reduction_percent, '0,000'),
      percent('cbs_reduction_percent', t.fields.cbs_reduction_percent, '0,000'),
      percent('deferred_reduction_percent', t.fields.deferred_reduction_percent, '100,000'),
      ...RULE_GROUP_FLAGS.map(flag),
      {
        name: 'applicable_documents',
        label: t.fields.applicable_documents,
        kind: 'multiselect',
        options: documentOptions(t),
        inColumn: false,
        wide: true,
        hint: t.hints.documents,
      },
      {
        name: 'rbsn_type',
        label: t.fields.rbsn_type,
        kind: 'select',
        options: rbsnOptions(t),
        inColumn: false,
        defaultValue: '0',
        hint: t.hints.rbsn,
      },
      { name: 'is_donation', label: t.fields.is_donation, kind: 'bool', inColumn: false },
    ],
  };
}

export interface RuleChoiceCounts {
  ncm: number;
  group: number;
  recipient: number;
  cfop: number;
}

// `choice_counts` da linha (botão "Regras de escolha"); ausente ou torto vira zeros.
export function readChoiceCounts(row: TaxReformRow | null | undefined): RuleChoiceCounts {
  const source = (row?.choice_counts ?? {}) as Record<string, unknown>;
  const count = (key: string) => (typeof source[key] === 'number' ? (source[key] as number) : 0);
  return {
    ncm: count('ncm'),
    group: count('group'),
    recipient: count('recipient'),
    cfop: count('cfop'),
  };
}

export function totalChoiceCounts(counts: RuleChoiceCounts): number {
  return counts.ncm + counts.group + counts.recipient + counts.cfop;
}
