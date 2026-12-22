// src/pages/BaseRegistrations/TaxReform/csts/cstsConfig.ts
// Fatia 05-G — tela 5070 (OBFI5070), "CST do CBS/IBS": Id | Descrição | Redutor BC? | Ind. CBS/IBS? | Ind. IBS/CBS mono? |
// Ind. redução? | Ind. diferido? | Ind. transf. créd.? | Ind. créd. pres. IBS ZFM? | Ind. ajuste compet.? (imagens 8 e 9).
// Recurso `csts` (FORMATO-05, 6.4). Todos os indicadores são Sim/Não, padrão Não. Os oito são dado da lei; quatro ainda
// não entram no cálculo (6.6) e mostram "Ainda não usado pelo Cerne".
import type { ModuleTaxReformBase } from '@/@types/language/module-tax-reform';

import type { TaxReformField, TaxReformResourceConfig } from '../shared/taxReformFields';

export const CST_INDICATORS = [
  'has_redutor_bc',
  'has_g_ibs_cbs',
  'has_g_ibs_cbs_mono',
  'has_g_red',
  'has_g_dif',
  'has_g_transf_cred',
  'has_g_cred_pres_ibs_zfm',
  'has_g_ajuste_compet',
] as const;

export function buildCstsConfig(t: ModuleTaxReformBase['csts']): TaxReformResourceConfig {
  const indicators: TaxReformField[] = CST_INDICATORS.map((name) => ({
    name,
    label: t.fields[name],
    kind: 'bool',
    align: 'center',
    minWidth: '96px',
  }));

  return {
    resource: 'csts',
    tableName: t.tableName,
    defaultOrder: 'code',
    showStatus: false,
    fallbackUnused: [
      'has_g_ibs_cbs_mono',
      'has_g_transf_cred',
      'has_g_cred_pres_ibs_zfm',
      'has_g_ajuste_compet',
    ],
    fallbackLaw: [...CST_INDICATORS],
    rowLabel: (row) => `${String(row.code ?? '')} - ${String(row.description ?? '')}`.trim(),
    fields: [
      {
        name: 'code',
        label: t.fields.code,
        kind: 'text',
        key: true,
        required: true,
        maxLength: 5,
        minWidth: '56px',
        hint: t.codeHint,
      },
      {
        name: 'description',
        label: t.fields.description,
        kind: 'text',
        required: true,
        maxLength: 200,
        minWidth: '260px',
        wide: true,
      },
      ...indicators,
    ],
  };
}
