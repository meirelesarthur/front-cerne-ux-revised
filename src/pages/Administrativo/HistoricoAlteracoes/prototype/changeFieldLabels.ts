// src/pages/Administrativo/HistoricoAlteracoes/prototype/changeFieldLabels.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F10, 03/12/2026; não portar enquanto a API não existir) — rótulo de cada campo do histórico
// geral (T-21), por área, com os mesmos textos que a aba "Histórico" de cada cadastro usa: Operação (inclusive
// tributação por UF), emissor, mensagem, exceção fiscal, produto, categoria, centro de custo, plano de contas, faixas
// de cotação, alçadas (uma por tipo de operação) e perfis (uma por tarefa).
// -----------------------------------------------------------------------------

import { useCallback } from 'react';

import { useLanguage } from '@/hooks/useLanguage';

import type { ChangeArea, ChangeValue } from '@/utils/changeLogRules';

const TAX_FIELD = /^tax\.([A-Z]{2})\.(.+)$/;

/** Rótulo do campo (`typeName`: o nome do tipo de operação das alçadas) e valor legível (Sim/Não, vazio). */
export function useChangeFieldLabels(typeName: (uuid: string) => string | null) {
  const { languageGB } = useLanguage();
  const G = languageGB.governance;

  const fieldLabel = useCallback(
    (area: ChangeArea, field: string): string => {
      const pick = (labels: unknown) =>
        (labels as Record<string, string> | undefined)?.[field] ?? field;
      switch (area) {
        case 'operation': {
          const { taxField, ufRule, ...base } = languageGB.operationFiscal.historyFields;
          if (field.startsWith('uf_rule.'))
            return ufRule.replace('{uf}', field.slice('uf_rule.'.length));
          const tax = TAX_FIELD.exec(field);
          if (tax) {
            const name =
              (languageGB.operationFiscal.taxFields as Record<string, string>)[tax[2]] ?? tax[2];
            return taxField.replace('{uf}', tax[1]).replace('{field}', name);
          }
          return pick(base);
        }
        case 'operation_type':
          return pick(languageGB.fiscalOperations.operationType.historyFields);
        case 'issuer':
          return pick(languageGB.fiscalIssuers.historyFields);
        case 'note_message':
          return pick(languageGB.noteMessages.historyFields);
        case 'tax_rule':
          return pick(languageGB.taxExceptions.historyFields);
        case 'product_fiscal':
          return pick(languageGB.productFiscal.fields);
        case 'financial_category':
          return pick(languageGB.managementStructure.categories.historyFields);
        case 'cost_center':
          return pick(languageGB.managementStructure.costCenters.historyFields);
        case 'chart_of_accounts':
          return pick(languageGB.chartOfAccounts.plan.historyFields);
        case 'purchase_parameters':
          return field === 'bands' ? G.history.fields.quoteBands : field;
        case 'approval_tier': {
          if (!field.startsWith('rule.')) return field;
          const uuid = field.slice('rule.'.length);
          return G.history.fields.approvalRule.replace('{type}', typeName(uuid) ?? uuid);
        }
        case 'profile':
          if (field === 'name') return G.history.fields.profileName;
          if (field === 'permissions') return G.history.fields.profilePermissions;
          if (field.startsWith('task.'))
            return (
              (G.profiles.tasks as Record<string, string>)[field.slice('task.'.length)] ?? field
            );
          return field;
        default:
          return field;
      }
    },
    [languageGB, G, typeName]
  );

  const formatValue = useCallback(
    (value: ChangeValue): string => {
      if (value === null) return G.history.emptyValue;
      if (typeof value === 'boolean') return value ? G.history.values.yes : G.history.values.no;
      return String(value);
    },
    [G]
  );

  return { fieldLabel, formatValue };
}
