// src/utils/activityToOperations.ts
// -----------------------------------------------------------------------------
// Regras PURAS do "O que a fazenda faz?" e do pacote sugerido do assistente de implantação fiscal (ESP-14, regras 5
// e 6; ESP-13, regras 4 e 6 e aceite 2; T-02). Onda F9 da fila fiscal (03/12/2026). Portável: não depende de tela
// nem de mock. Usada pelo passo 4 do assistente e pelo simulador (`mocks/dev-api/handlers/fiscalSetupDemo.ts`), que
// recusa o mesmo que a tela, com a mesma frase (critério geral 11).
//
//   - as atividades da fazenda (T-02) e o mapa atividade → Operações-modelo e mensagens-modelo do pacote padrão
//     (o mapa é CONTEÚDO do pacote: vem de quem chama; hoje, os dados de demonstração, premissa PF9-2);
//   - atividade que o Cerne não emite (ex.: venda com substituição tributária) gera aviso e não cria Operação
//     (ESP-14, regra 6 e aceite 4);
//   - a sugestão junta, sem repetir, as Operações e as mensagens ligadas às atividades marcadas; a Operação que já
//     existe ("Já criada") não é criada de novo (ESP-13, regra 6); a indisponível não pode ser marcada; vem marcada
//     de saída só a que está pronta no regime do emissor (ESP-13, regra 4);
//   - ao menos uma Operação é aceita (ESP-14, regra 5; T-02).
// -----------------------------------------------------------------------------

import type { TaxRegime } from './fiscalCodeRules';

/** O que a fazenda faz (T-02), na ordem da tela. As duas últimas o Cerne não emite (ESP-14, regra 6). */
export const FARM_ACTIVITIES = [
  'sells_production',
  'buys_inputs',
  'uses_warehouse',
  'rural_partnership',
  'exports',
  'transfers_between_farms',
  'sells_assets',
  'sells_with_tax_substitution',
  'imports_inputs',
] as const;

export type FarmActivity = (typeof FARM_ACTIVITIES)[number];

export const isFarmActivity = (value: unknown): value is FarmActivity =>
  (FARM_ACTIVITIES as readonly unknown[]).includes(value);

/** Cenário que o Cerne não emite (o mesmo da Operação, ESP-08, regra 12). */
export type ActivityUnsupportedReason = 'substitution' | 'import' | 'difal' | 'suframa';

export interface ActivityPackageEntry {
  /** Operações-modelo do pacote ligadas à atividade. */
  operation_templates: readonly string[];
  /** Mensagens-modelo do pacote ligadas à atividade. */
  message_templates: readonly string[];
  /** A atividade que o Cerne não emite: só avisa, não cria nada (ESP-14, regra 6). */
  unsupported?: ActivityUnsupportedReason | null;
}

/** O mapa atividade → pacote (conteúdo do pacote, ESP-13: "a relação entre as atividades e as Operações sugeridas"). */
export type ActivityPackageMap = Readonly<Record<FarmActivity, ActivityPackageEntry>>;

export type TemplateReadinessStatus = 'ready' | 'incomplete' | 'unavailable';

/** O modelo como o pacote o oferece (só o que a regra precisa). */
export interface PackageTemplateFacts {
  uuid: string;
  /** Já existe Operação deste modelo no cliente ("Já criada"). */
  in_use: boolean;
  /** Cenário que o Cerne não emite. */
  unsupported: ActivityUnsupportedReason | null;
  /** Prontidão por regime (ESP-13, regra 4). */
  readiness: readonly { regime: TaxRegime; status: TemplateReadinessStatus }[];
}

export type SuggestionState = 'selectable' | 'in_use' | 'unavailable';

export interface OperationSuggestion {
  template_uuid: string;
  /** As atividades marcadas que trouxeram a Operação (na ordem da tela). */
  activities: FarmActivity[];
  state: SuggestionState;
  /** Pronta no regime do emissor (tributação validada e completa). */
  ready: boolean;
  /** Vem marcada de saída: pode ser escolhida e está pronta no regime. */
  checked_by_default: boolean;
}

export interface PackageSuggestion {
  operations: OperationSuggestion[];
  /** Mensagens-modelo ligadas às atividades marcadas, sem repetir. */
  message_templates: string[];
  /** Atividades marcadas que o Cerne não emite: aviso, nenhuma Operação. */
  unsupported: { activity: FarmActivity; reason: ActivityUnsupportedReason }[];
}

/** As atividades marcadas, sem repetir e na ordem da tela (o que não é atividade sai). */
export function normalizeActivities(activities: readonly unknown[]): FarmActivity[] {
  const marked = new Set(activities.filter(isFarmActivity));
  return FARM_ACTIVITIES.filter((activity) => marked.has(activity));
}

/** O motivo pelo qual o Cerne não emite a atividade; `null` = atendida pelo pacote. */
export function unsupportedActivity(
  activity: FarmActivity,
  map: ActivityPackageMap
): ActivityUnsupportedReason | null {
  return map[activity]?.unsupported ?? null;
}

/**
 * A sugestão do passo 4: as Operações e as mensagens do pacote ligadas às atividades marcadas (ESP-14, regra 5).
 * Atividade não suportada não traz nada (regra 6). Modelo que o pacote não oferece (sem dados) é ignorado.
 */
export function suggestFromActivities(input: {
  activities: readonly unknown[];
  map: ActivityPackageMap;
  templates: readonly PackageTemplateFacts[];
  /** Regime do emissor; `null` = ainda não escolhido (nada vem pronto). */
  regime: TaxRegime | null;
}): PackageSuggestion {
  const activities = normalizeActivities(input.activities);
  const byUuid = new Map(input.templates.map((t) => [t.uuid, t]));
  const operations = new Map<string, OperationSuggestion>();
  const messages: string[] = [];
  const unsupported: PackageSuggestion['unsupported'] = [];

  for (const activity of activities) {
    const reason = unsupportedActivity(activity, input.map);
    if (reason) {
      unsupported.push({ activity, reason });
      continue;
    }
    const entry = input.map[activity];
    for (const uuid of entry?.operation_templates ?? []) {
      const template = byUuid.get(uuid);
      if (!template) continue;
      const current = operations.get(uuid);
      if (current) {
        if (!current.activities.includes(activity)) current.activities.push(activity);
        continue;
      }
      const status = input.regime
        ? (template.readiness.find((r) => r.regime === input.regime)?.status ?? 'incomplete')
        : 'incomplete';
      const state: SuggestionState =
        template.unsupported || status === 'unavailable'
          ? 'unavailable'
          : template.in_use
            ? 'in_use'
            : 'selectable';
      const ready = state !== 'unavailable' && status === 'ready';
      operations.set(uuid, {
        template_uuid: uuid,
        activities: [activity],
        state,
        ready,
        checked_by_default: state === 'selectable' && ready,
      });
    }
    for (const uuid of entry?.message_templates ?? [])
      if (!messages.includes(uuid)) messages.push(uuid);
  }

  return { operations: [...operations.values()], message_templates: messages, unsupported };
}

/** As Operações marcadas de saída (as prontas no regime que ainda não existem). */
export const defaultPackageSelection = (suggestion: PackageSuggestion): string[] =>
  suggestion.operations.filter((o) => o.checked_by_default).map((o) => o.template_uuid);

export type ActivitiesProblem = 'none' | 'only_unsupported';

/** O passo 3 pede ao menos uma atividade que o pacote atende. */
export function activitiesProblem(
  activities: readonly unknown[],
  map: ActivityPackageMap
): ActivitiesProblem | null {
  const marked = normalizeActivities(activities);
  if (!marked.length) return 'none';
  return marked.every((activity) => unsupportedActivity(activity, map)) ? 'only_unsupported' : null;
}

export type PackageSelectionProblem = 'empty' | 'not_offered';

/**
 * O passo 4 aceita ao menos uma Operação (ESP-14, regra 5): uma marcada agora ou uma do pacote que já existe. Marcar o
 * que a sugestão não oferece para escolha (fora das atividades, já criada ou indisponível) é recusado.
 */
export function packageSelectionProblem(
  selection: readonly string[],
  suggestion: PackageSuggestion
): PackageSelectionProblem | null {
  const selectable = new Set(
    suggestion.operations.filter((o) => o.state === 'selectable').map((o) => o.template_uuid)
  );
  if (selection.some((uuid) => !selectable.has(uuid))) return 'not_offered';
  const existing = suggestion.operations.some((o) => o.state === 'in_use');
  return selection.length === 0 && !existing ? 'empty' : null;
}

/** Textos das recusas (do i18n da tela; o simulador usa os de PT-BR). */
export interface ActivityPackageTexts {
  activities: Record<ActivitiesProblem, string>;
  selection: Record<PackageSelectionProblem, string>;
}

export function firstActivitiesMessage(
  activities: readonly unknown[],
  map: ActivityPackageMap,
  texts: ActivityPackageTexts
): string | null {
  const problem = activitiesProblem(activities, map);
  return problem ? texts.activities[problem] : null;
}

export function firstPackageSelectionMessage(
  selection: readonly string[],
  suggestion: PackageSuggestion,
  texts: ActivityPackageTexts
): string | null {
  const problem = packageSelectionProblem(selection, suggestion);
  return problem ? texts.selection[problem] : null;
}
