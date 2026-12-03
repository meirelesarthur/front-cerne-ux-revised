// src/utils/financialCategoryRules.ts
// -----------------------------------------------------------------------------
// Regras PURAS das categorias financeiras como eixo da classificação (ESP-31, T-28; onda F2 da fila fiscal,
// 02/12/2026). Portável. Usada pelas telas de Categorias Financeiras e pelo simulador
// (`mocks/dev-api/handlers/managementStructureDemo.ts`), que recusa o mesmo que a tela, com a mesma mensagem.
//
// ESP-31:
//   - regra 1: no máximo uma conta contábil padrão por categoria analítica (D-19);
//   - regra 2: "Custeio / Investimento" definido na categoria e herdado (D-21);
//   - regra 3: toda categoria de lançamento tem linha da DRE ou a marca "Fora do resultado" (Q-20); a filha
//     herda a linha do pai e a tela mostra a linha em leitura (`dreOf`);
//   - regra 5: vínculo com centros editado só na categoria; só analítica recebe vínculo (`canReceiveLinks`);
//   - regra 6: categoria do catálogo ("Padrão Cerne") sem "Editar" para o contratante (`canEditDefinition`);
//   - regra 7: rateio padrão por fazenda numa aba da categoria, fechando 100% (`checkDefaultShares`);
//   - regra 10: a filha herda agrupadores, classificação e centros do pai (`inheritFromParent`);
//   - T-28: categoria em uso não é excluída, só desativada (`removalMode`); descrição única no contratante.
// -----------------------------------------------------------------------------

/** "Tipo": em quais formulários a categoria aparece (o efeito vai na ajuda; ESP-31, regra 8). */
export type CategoryKind = 'expense' | 'income' | 'both';

export type CategoryClassification = 'custeio' | 'investimento';

export interface LineRef {
  uuid: string;
  name: string;
}

/** O que as regras sabem de uma categoria. */
export interface CategoryFacts {
  uuid: string;
  name: string;
  parent_uuid: string | null;
  analytic: boolean;
  /** Veio do catálogo do Cerne ("Padrão Cerne"). */
  catalog: boolean;
  active: boolean;
  kind: CategoryKind;
  classification: CategoryClassification | null;
  /** Linha da DRE própria (sem ela, vale a do pai). */
  dre_line: LineRef | null;
  /** Marca "Fora do resultado" própria. */
  out_of_result: boolean;
  /** Linha do Custo de Produção própria (sem ela, vale a do pai). */
  cost_line: LineRef | null;
  cost_center_uuids: string[];
}

export type DreStatus = 'line' | 'out_of_result' | 'missing';

export interface DreView {
  status: DreStatus;
  line: LineRef | null;
  /** De qual categoria-mãe veio (quando não é própria). */
  inheritedFrom: LineRef | null;
}

const byUuid = <T extends { uuid: string }>(all: T[], uuid: string | null) => (uuid ? all.find((c) => c.uuid === uuid) : undefined);

/**
 * Linha da DRE que vale para a categoria (ESP-31, regra 3; Q-20): a própria; sem ela, a do pai mais próximo
 * que tiver; "Fora do resultado" também é herdado. `missing` = nem linha nem a marca (é destacada).
 */
export function dreOf(category: CategoryFacts, all: CategoryFacts[]): DreView {
  let current: CategoryFacts | undefined = category;
  let inherited = false;
  const guard = new Set<string>();
  while (current && !guard.has(current.uuid)) {
    guard.add(current.uuid);
    const from = inherited ? { uuid: current.uuid, name: current.name } : null;
    if (current.out_of_result) return { status: 'out_of_result', line: null, inheritedFrom: from };
    if (current.dre_line) return { status: 'line', line: current.dre_line, inheritedFrom: from };
    current = byUuid(all, current.parent_uuid);
    inherited = true;
  }
  return { status: 'missing', line: null, inheritedFrom: null };
}

/** Linha do Custo de Produção que vale (a própria ou a do pai mais próximo); `null` = nenhuma. */
export function costLineOf(category: CategoryFacts, all: CategoryFacts[]): { line: LineRef | null; inheritedFrom: LineRef | null } {
  let current: CategoryFacts | undefined = category;
  let inherited = false;
  const guard = new Set<string>();
  while (current && !guard.has(current.uuid)) {
    guard.add(current.uuid);
    if (current.cost_line) return { line: current.cost_line, inheritedFrom: inherited ? { uuid: current.uuid, name: current.name } : null };
    current = byUuid(all, current.parent_uuid);
    inherited = true;
  }
  return { line: null, inheritedFrom: null };
}

/** Categoria de lançamento (analítica) sem linha da DRE e sem a marca é destacada (T-28, estados). */
export function needsDreAttention(category: CategoryFacts, all: CategoryFacts[]): boolean {
  return category.analytic && dreOf(category, all).status === 'missing';
}

/** Só a categoria analítica recebe vínculo com centros, conta, rateio padrão e lançamento (T-28). */
export function canReceiveLinks(category: Pick<CategoryFacts, 'analytic'>): boolean {
  return category.analytic;
}

/** Categoria do catálogo não tem "Editar" para o contratante (ESP-31, regra 6; aceite 6). */
export function canEditDefinition(category: Pick<CategoryFacts, 'catalog'>): boolean {
  return !category.catalog;
}

/** Em uso = só desativa; sem uso = pode excluir (T-28, estados). */
export function removalMode(usageCount: number): 'delete' | 'deactivate' {
  return usageCount > 0 ? 'deactivate' : 'delete';
}

/** A filha nasce com a classificação, as linhas e os centros do pai (ESP-31, regra 10). */
export function inheritFromParent(parent: CategoryFacts | null | undefined): Pick<
  CategoryFacts,
  'kind' | 'classification' | 'cost_center_uuids'
> {
  return {
    kind: parent?.kind ?? 'expense',
    classification: parent?.classification ?? null,
    cost_center_uuids: [...(parent?.cost_center_uuids ?? [])],
  };
}

// ---- Rateio padrão por fazenda (ESP-31, regra 7) ---------------------------------------------------------

/** Uma parte do rateio padrão: centro, hectares (opcional) e percentual. */
export interface DefaultShare {
  cost_center_uuid: string;
  hectares: number | null;
  percent: number;
}

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100;

/**
 * Percentuais pelos hectares (a parte de cada atividade na área): a última parte leva a sobra do
 * arredondamento para fechar 100%. Sem hectares em todas as partes, os percentuais ficam como estão.
 */
export function percentsFromHectares(shares: DefaultShare[]): DefaultShare[] {
  const area = shares.reduce((sum, share) => sum + (Number(share.hectares) || 0), 0);
  if (shares.length === 0 || area <= 0 || shares.some((share) => !(Number(share.hectares) > 0))) return shares;
  const next = shares.map((share) => ({ ...share, percent: round2(((Number(share.hectares) || 0) * 100) / area) }));
  const others = round2(next.slice(0, -1).reduce((sum, share) => sum + share.percent, 0));
  next[next.length - 1] = { ...next[next.length - 1], percent: round2(100 - others) };
  return next;
}

export type DefaultSharesError = 'cost_center' | 'center_not_allowed' | 'percent' | 'duplicate' | 'sum';

export interface DefaultSharesCheck {
  total: number;
  diff: number;
  error: DefaultSharesError | null;
  rowIndex: number | null;
}

/**
 * Rateio padrão de uma fazenda: vazio vale (a categoria não tem); com partes, cada uma com centro permitido
 * (analítico, ativo, da fazenda), percentual maior que zero, sem centro repetido, e a soma fecha 100%.
 */
export function checkDefaultShares(shares: DefaultShare[], allowedCenterUuids: string[]): DefaultSharesCheck {
  const total = round2(shares.reduce((sum, share) => sum + (Number(share.percent) || 0), 0));
  const diff = round2(100 - total);
  const fail = (error: DefaultSharesError, rowIndex: number | null): DefaultSharesCheck => ({ total, diff, error, rowIndex });
  if (shares.length === 0) return { total, diff: 0, error: null, rowIndex: null };
  const noCenter = shares.findIndex((share) => !share.cost_center_uuid);
  if (noCenter >= 0) return fail('cost_center', noCenter);
  const notAllowed = shares.findIndex((share) => !allowedCenterUuids.includes(share.cost_center_uuid));
  if (notAllowed >= 0) return fail('center_not_allowed', notAllowed);
  const noPercent = shares.findIndex((share) => !(Number(share.percent) > 0));
  if (noPercent >= 0) return fail('percent', noPercent);
  const seen = new Set<string>();
  for (let index = 0; index < shares.length; index += 1) {
    if (seen.has(shares[index].cost_center_uuid)) return fail('duplicate', index);
    seen.add(shares[index].cost_center_uuid);
  }
  if (Math.abs(diff) > 0.01) return fail('sum', null);
  return { total, diff, error: null, rowIndex: null };
}

// ---- Conferência antes de gravar -------------------------------------------------------------------------

const fold = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();

export interface CategoryInput {
  uuid?: string | null;
  name: string;
  parent_uuid: string | null;
  analytic: boolean;
  kind: CategoryKind;
  classification: CategoryClassification | null;
  dre_line: LineRef | null;
  out_of_result: boolean;
  cost_line: LineRef | null;
}

export interface CategoryProblems {
  name?: 'required' | 'duplicate';
  classification?: 'required';
  dre?: 'required';
  parent?: 'not_synthetic';
}

/**
 * Conferência da categoria (tela e simulador): descrição obrigatória e única no contratante; despesa com
 * "Custeio / Investimento"; categoria de lançamento com linha da DRE (própria ou do pai) ou "Fora do
 * resultado"; descendente só debaixo de categoria sintética.
 */
export function categoryProblems(input: CategoryInput, all: CategoryFacts[]): CategoryProblems {
  const problems: CategoryProblems = {};
  const name = fold(input.name ?? '');
  if (!name) problems.name = 'required';
  else if (all.some((c) => c.uuid !== input.uuid && fold(c.name) === name)) problems.name = 'duplicate';
  if (input.analytic && input.kind !== 'income' && !input.classification) problems.classification = 'required';
  const parent = byUuid(all, input.parent_uuid);
  if (input.parent_uuid && parent?.analytic) problems.parent = 'not_synthetic';
  if (input.analytic) {
    const probe: CategoryFacts = {
      uuid: input.uuid ?? '__new__',
      name: input.name,
      parent_uuid: input.parent_uuid,
      analytic: true,
      catalog: false,
      active: true,
      kind: input.kind,
      classification: input.classification,
      dre_line: input.dre_line,
      out_of_result: input.out_of_result,
      cost_line: input.cost_line,
      cost_center_uuids: [],
    };
    if (dreOf(probe, all.filter((c) => c.uuid !== probe.uuid)).status === 'missing') problems.dre = 'required';
  }
  return problems;
}

export interface CategoryProblemTexts {
  nameRequired: string;
  nameDuplicate: string;
  classificationRequired: string;
  dreRequired: string;
  parentNotSynthetic: string;
}

/** A primeira recusa, em frase (a mesma na tela e no simulador). `null` = pode gravar. */
export function categoryProblemMessage(problems: CategoryProblems, texts: CategoryProblemTexts): string | null {
  if (problems.name === 'required') return texts.nameRequired;
  if (problems.name === 'duplicate') return texts.nameDuplicate;
  if (problems.parent) return texts.parentNotSynthetic;
  if (problems.classification) return texts.classificationRequired;
  if (problems.dre) return texts.dreRequired;
  return null;
}

export interface DefaultSharesTexts {
  cost_center: string;
  center_not_allowed: string;
  percent: string;
  duplicate: string;
  sum: string;
}

/** Recusa do rateio padrão (marcas {farm}, {row}, {total}, {diff}). `null` = fecha. */
export function defaultSharesMessage(check: DefaultSharesCheck, farmName: string, texts: DefaultSharesTexts): string | null {
  if (!check.error) return null;
  const br = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  return texts[check.error]
    .replace('{farm}', farmName)
    .replace('{row}', String((check.rowIndex ?? 0) + 1))
    .replace('{total}', br(check.total))
    .replace('{diff}', br(Math.abs(check.diff)));
}
