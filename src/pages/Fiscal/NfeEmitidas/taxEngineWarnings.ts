// src/pages/Fiscal/NfeEmitidas/taxEngineWarnings.ts
// -----------------------------------------------------------------------------
// Esteira 116, 05-J — frase, no idioma da pessoa, dos avisos que o motor de tributação (05-D) devolve no item da nota
// (`pendencies[]`, severidade `info`; não impedem emitir):
//   `ibs_cbs.rule_tie`                 duas regras de escolha empataram no mesmo nível (`context.rules[]`)
//   `ibs_cbs.product_group_missing`    NCM com regra que exige o grupo e produto sem grupo (`context.ncm`)
//   `ibs_cbs.recipient_not_classified` pessoa sem classificação do destinatário (`context.role`: buyer | supplier)
//   `ibs_cbs.recipient_classification_missing` falta a classificação de destinatário correspondente à condição da
//                                      empresa (decisão 21/12: a lista do par deixou de ter papel)
//   `ibs_cbs.rates_year_fallback`      empresa sem a alíquota do ano na cópia: valeu a do padrão (`context.year`)
//   `ibs_cbs.rates_missing`            sem a alíquota do ano: IBS/CBS não calculados (`context.year`)
//   `ibs_cbs.not_calculated`           grupos que o motor ainda não calcula (`context.groups[]`)
//   `ibs_cbs.regular_default_invalid`  venda suspensa: o par padrão da empresa é de suspensão ou sem IBS/CBS e não
//                                      serve para o imposto regular (`context.shortcut`: atalho para os parâmetros)
// Fora do prefixo `ibs_cbs.`, só um código conhecido:
//   `taxation.issuer_pis_cofins_rate_missing` emissor sem a alíquota padrão de PIS/COFINS (decisão do dono 21/12: a
//                                      alíquota vem do emissor, não do produto/grupo)
// Código desconhecido devolve `null`: a tela mostra a frase que a API mandou (`message`), sem quebrar.
// Função pura, sem React: testada em `taxEngineWarnings.test.ts`. Portada do front oficial em 22/12/2026 (tela 16 dos
// ajustes fiscais de 18 a 21/12); o tipo da pendência fica aqui porque este front ainda não tem `@types/v2/Taxation`.
// -----------------------------------------------------------------------------

import type { ModuleNfeEmission } from '@/@types/language/module-nfe-emission';

/** Pendência do motor no item (`code`, `context`): mesmo formato do `TaxCalculationPendency` do front oficial. */
export interface TaxEnginePendency {
  code: string;
  context?: Record<string, unknown> | null;
}

export const TAX_ENGINE_WARNING_PREFIX = 'ibs_cbs.';

/** Decisão do dono 21/12: pendência do motor quando o emissor não tem a alíquota padrão de PIS/COFINS. */
export const ISSUER_PIS_COFINS_RATE_MISSING = 'taxation.issuer_pis_cofins_rate_missing';

const KNOWN = [
  'rule_tie',
  'product_group_missing',
  'recipient_not_classified',
  'recipient_classification_missing',
  'rates_year_fallback',
  'rates_missing',
  'not_calculated',
  'regular_default_invalid',
];

const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_match, key: string) => values[key] ?? '');

const asText = (value: unknown): string =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : '';

/**
 * @param {TaxEnginePendency} pendency - aviso do item (`code`, `context`).
 * @param {ModuleNfeEmission} text - módulo de textos `nfeEmission`.
 * @return {string|null} a frase do idioma, ou nulo quando o código não é um dos avisos do motor da reforma.
 */
export function taxEngineWarningText(
  pendency: TaxEnginePendency,
  text: ModuleNfeEmission
): string | null {
  if (pendency.code === ISSUER_PIS_COFINS_RATE_MISSING) {
    return text.taxWarnings.issuer_pis_cofins_rate_missing;
  }
  if (!pendency.code.startsWith(TAX_ENGINE_WARNING_PREFIX)) return null;
  const key = pendency.code.slice(TAX_ENGINE_WARNING_PREFIX.length);
  if (!KNOWN.includes(key)) return null;
  const context = pendency.context ?? {};
  const warnings = text.taxWarnings;

  switch (key) {
    case 'rule_tie': {
      const rules = Array.isArray(context.rules) ? context.rules : [];
      const pairs = rules
        .map((rule) => {
          const item = rule as { cst?: unknown; classification?: unknown };
          return `${asText(item.cst)}/${asText(item.classification)}`;
        })
        .join(warnings.rulesJoiner);
      return fill(warnings.rule_tie, { rules: pairs });
    }
    case 'product_group_missing':
      return fill(warnings.product_group_missing, { ncm: asText(context.ncm) });
    case 'recipient_not_classified':
      return context.role === 'supplier'
        ? warnings.recipient_not_classified_supplier
        : warnings.recipient_not_classified;
    case 'recipient_classification_missing':
      return warnings.recipient_classification_missing;
    case 'rates_missing':
      return fill(warnings.rates_missing, { year: asText(context.year) });
    case 'not_calculated': {
      const groups = Array.isArray(context.groups) ? context.groups : [];
      const names = warnings.notCalculatedGroups as Record<string, string>;
      const list = groups
        .map((group) => names[asText(group)] ?? asText(group))
        .filter((name) => name !== '')
        .join(warnings.groupsJoiner);
      return fill(warnings.not_calculated, { groups: list });
    }
    case 'regular_default_invalid':
      return warnings.regular_default_invalid;
    default:
      return fill(warnings.rates_year_fallback, { year: asText(context.year) });
  }
}
