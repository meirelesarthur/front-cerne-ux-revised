// src/utils/costCenterRules.ts
// -----------------------------------------------------------------------------
// Regras PURAS dos centros de custo (ESP-33, T-29; onda F2 da fila fiscal, 02/12/2026). Portável. Usada pelas
// telas de Centros de Custo e pelo simulador (`mocks/dev-api/handlers/managementStructureDemo.ts`), que recusa
// o mesmo que a tela, com a mesma mensagem.
//
// ESP-33:
//   - regra 1: cada campo tem efeito declarado na ajuda; "Condição" sai da tela (Q-21);
//   - regra 2: tipo "Rateado" distribui para destinos analíticos, ativos e diferentes da origem, somando 100%
//     (`checkDistribution`);
//   - regra 3: níveis do catálogo ("Padrão Cerne") sem "Editar"; o contratante cria descendentes;
//   - regra 4: contratante novo recebe os centros do modelo por atividade, já ligados à fazenda
//     (`activityModel`);
//   - regra 9: desativar um centro em uso avisa onde é usado; excluir com vínculo continua bloqueado
//     (`removalMode`).
// -----------------------------------------------------------------------------

/** Produtivo: recebe o custo direto. Rateado: distribui o que recebe para outros centros no Custo de Produção. */
export type CostCenterKind = 'productive' | 'apportioned';

export interface CenterFacts {
  uuid: string;
  name: string;
  parent_uuid: string | null;
  analytic: boolean;
  catalog: boolean;
  active: boolean;
  kind: CostCenterKind;
  farm_uuids: string[];
}

export interface DistributionShare {
  cost_center_uuid: string;
  percent: number;
}

export type DistributionError = 'empty' | 'target' | 'not_analytic' | 'inactive' | 'self' | 'duplicate' | 'percent' | 'sum';

export interface DistributionCheck {
  total: number;
  diff: number;
  error: DistributionError | null;
  rowIndex: number | null;
}

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100;

/**
 * Distribuição do centro rateado (ESP-33, regra 2): ao menos um destino; cada destino existe, é analítico,
 * ativo e diferente da origem, sem repetir, com percentual maior que zero; a soma fecha 100%.
 */
export function checkDistribution(originUuid: string | null, shares: DistributionShare[], all: CenterFacts[]): DistributionCheck {
  const total = round2(shares.reduce((sum, share) => sum + (Number(share.percent) || 0), 0));
  const diff = round2(100 - total);
  const fail = (error: DistributionError, rowIndex: number | null): DistributionCheck => ({ total, diff, error, rowIndex });
  if (shares.length === 0) return fail('empty', null);
  const seen = new Set<string>();
  for (let index = 0; index < shares.length; index += 1) {
    const share = shares[index];
    const target = all.find((c) => c.uuid === share.cost_center_uuid);
    if (!share.cost_center_uuid || !target) return fail('target', index);
    if (originUuid && target.uuid === originUuid) return fail('self', index);
    if (!target.analytic) return fail('not_analytic', index);
    if (!target.active) return fail('inactive', index);
    if (seen.has(target.uuid)) return fail('duplicate', index);
    seen.add(target.uuid);
    if (!(Number(share.percent) > 0)) return fail('percent', index);
  }
  if (Math.abs(diff) > 0.01) return fail('sum', null);
  return { total, diff, error: null, rowIndex: null };
}

/** Destinos que a distribuição pode oferecer: analíticos, ativos e diferentes da origem. */
export function distributionTargets<T extends CenterFacts>(originUuid: string | null, all: T[]): T[] {
  return all.filter((c) => c.analytic && c.active && c.uuid !== originUuid);
}

/** Nível do catálogo sem "Editar" para o contratante (ESP-33, regra 3; aceite 3). */
export function canEditCenter(center: Pick<CenterFacts, 'catalog'>): boolean {
  return !center.catalog;
}

/** Em uso = só desativa (com aviso de onde é usado); sem uso = pode excluir (ESP-33, regra 9). */
export function removalMode(usageCount: number): 'delete' | 'deactivate' {
  return usageCount > 0 ? 'deactivate' : 'delete';
}

export interface CenterInput {
  uuid?: string | null;
  name: string;
  parent_uuid: string | null;
  kind: CostCenterKind;
  farm_uuids: string[];
  distribution: DistributionShare[];
}

export interface CenterProblems {
  name?: 'required';
  parent?: 'required' | 'not_synthetic';
  farms?: 'required';
  distribution?: DistributionCheck;
}

/**
 * Conferência do centro analítico do contratante (tela e simulador): descrição obrigatória; descendente de um
 * nível sintético; ligado a ao menos uma fazenda; rateado com a distribuição válida.
 */
export function centerProblems(input: CenterInput, all: CenterFacts[]): CenterProblems {
  const problems: CenterProblems = {};
  if (!(input.name ?? '').trim()) problems.name = 'required';
  const parent = all.find((c) => c.uuid === input.parent_uuid);
  if (!input.parent_uuid || !parent) problems.parent = 'required';
  else if (parent.analytic) problems.parent = 'not_synthetic';
  if (input.farm_uuids.length === 0) problems.farms = 'required';
  if (input.kind === 'apportioned') {
    const check = checkDistribution(input.uuid ?? null, input.distribution, all);
    if (check.error) problems.distribution = check;
  }
  return problems;
}

export interface CenterProblemTexts {
  nameRequired: string;
  parentRequired: string;
  parentNotSynthetic: string;
  farmsRequired: string;
  distribution: Record<DistributionError, string>;
}

/** A primeira recusa, em frase (marcas {row}, {total}, {diff}); a mesma na tela e no simulador. */
export function centerProblemMessage(problems: CenterProblems, texts: CenterProblemTexts): string | null {
  if (problems.name) return texts.nameRequired;
  if (problems.parent === 'required') return texts.parentRequired;
  if (problems.parent === 'not_synthetic') return texts.parentNotSynthetic;
  if (problems.farms) return texts.farmsRequired;
  const check = problems.distribution;
  if (check?.error) {
    const br = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
    return texts.distribution[check.error]
      .replace('{row}', String((check.rowIndex ?? 0) + 1))
      .replace('{total}', br(check.total))
      .replace('{diff}', br(Math.abs(check.diff)));
  }
  return null;
}

// ---- Modelo por atividade (ESP-33, regra 4; aceite 2) ----------------------------------------------------

export type Activity = 'agriculture' | 'livestock' | 'administration';

export const MODEL_ACTIVITIES: readonly Activity[] = ['agriculture', 'livestock', 'administration'];

/** Um centro que o modelo cria: a atividade, o nível do catálogo onde entra e o nome. */
export interface ModelCenter {
  activity: Activity;
  parent_uuid: string;
  name: string;
  farm_uuid: string;
  receives_appointment: boolean;
}

/**
 * Centros do modelo por atividade para uma fazenda (pecuária, agricultura e administração), cada um debaixo do
 * nível do catálogo da atividade, já ligado à fazenda. Atividade que a fazenda já tem fica de fora. Pecuária
 * recebe apontamento (pastagem).
 */
export function activityModel(
  farm: { uuid: string; name: string },
  activities: readonly Activity[],
  catalogLevelOf: (activity: Activity) => string | null,
  activityLabel: (activity: Activity) => string,
  existing: { activity: Activity | null; farm_uuids: string[] }[]
): ModelCenter[] {
  return activities.flatMap((activity) => {
    const parent = catalogLevelOf(activity);
    const already = existing.some((c) => c.activity === activity && c.farm_uuids.includes(farm.uuid));
    if (!parent || already) return [];
    return [
      {
        activity,
        parent_uuid: parent,
        name: `${activityLabel(activity)} — ${farm.name.replace(/^Fazenda\s+/i, '')}`,
        farm_uuid: farm.uuid,
        receives_appointment: activity === 'livestock',
      },
    ];
  });
}
