// src/utils/chartOfAccountsSync.ts
// -----------------------------------------------------------------------------
// Regras PURAS do plano de contas copiado do catálogo padrão (ESP-32, T-30, T-31; onda F3 da fila fiscal,
// 02/12/2026). Portável: não depende de tela nem de mock. Usada pelas telas do Plano de Contas e do Catálogo do
// plano de contas e pelo simulador (`mocks/dev-api/handlers/chartOfAccountsDemo.ts`), que recusa o mesmo que a
// tela, com a mesma mensagem (critério geral 11).
//
// ESP-32:
//   - regra 2: o contratante novo recebe a cópia do catálogo inteiro (`copyCatalogForTenant`);
//   - regra 3: cada conta copiada guarda de qual conta do catálogo veio (`origin_id`);
//   - regra 4: a conta em uso é desativada, e não excluída (`accountRemovalMode`);
//   - regra 5: a primeira edição de qualquer campo marca a conta como mexida, inteira ("Personalizada")
//     (`editedAccount`, `isCatalogDefault`);
//   - regra 6: conta excluída pelo contratante não volta (`deleted_origin_ids`, `reachOf`);
//   - regra 7: conta nova do catálogo só entra com o grupo existente e o código livre; senão vira aviso
//     (`applyCatalogChanges`, `notices`); código ocupado não é sobrescrito;
//   - regra 8: conta retirada do catálogo não some de quem já copiou (`reachOf` → `kept`);
//   - regra 9: "Voltar ao padrão" (`revertToCatalog`);
//   - regra 10: a atualização alcança código, nome, classe, natureza e situação e fica no histórico da conta
//     (`applyCatalogChanges`, `history`);
//   - regra 13 (T-31): a prévia diz quantos contratantes e quantas contas serão alcançados (`previewReach`);
//   - regra 15 (Q-24): plano próprio continua sem ligação com o catálogo (`own_plan` → `not_linked`);
//   - regra 19 e aceite 10: código de cinco níveis (larguras 1, 1, 1, 2 e 3), sem repetição; só o quinto nível
//     recebe lançamento (`codeFormatOk`, `accountClassOf`, `catalogCodeProblems`, `nextChildCode`).
// -----------------------------------------------------------------------------

/** Natureza: o lado em que a conta aumenta. */
export type AccountNature = 'debit' | 'credit' | 'both';

/** Classe: sintética (grupo) ou analítica (recebe lançamento e vínculo). */
export type AccountClass = 'synthetic' | 'analytic';

export const ACCOUNT_NATURES: readonly AccountNature[] = ['debit', 'credit', 'both'];

/** Largura de cada nível do código (o sistema exige cinco níveis para contas novas). */
export const CODE_WIDTHS = [1, 1, 1, 2, 3] as const;
export const MAX_CODE_LEVEL = CODE_WIDTHS.length;

// ---- Código e classe -----------------------------------------------------------------------------------

export function codeLevel(code: string): number {
  return code.split('.').length;
}

/** Código no formato de cinco níveis: só dígitos, com a largura de cada nível. */
export function codeFormatOk(code: string): boolean {
  const parts = code.trim().split('.');
  if (parts.length === 0 || parts.length > MAX_CODE_LEVEL) return false;
  return parts.every((part, index) => part.length === CODE_WIDTHS[index] && /^\d+$/.test(part));
}

/** Só o quinto nível recebe lançamento (analítica); os demais são grupos. */
export function accountClassOf(code: string): AccountClass {
  return codeLevel(code) === MAX_CODE_LEVEL ? 'analytic' : 'synthetic';
}

export function parentCodeOf(code: string): string | null {
  const parts = code.split('.');
  return parts.length > 1 ? parts.slice(0, -1).join('.') : null;
}

/** Código de um ancestral ou do próprio? (`4.1` é ancestral de `4.1.3.02.001`). */
export function isWithin(code: string, ancestor: string): boolean {
  return code === ancestor || code.startsWith(`${ancestor}.`);
}

/**
 * Próximo código livre debaixo do grupo (o código é do sistema, ESP-32, regra 19): o maior número usado no nível
 * dos filhos mais um, com a largura do nível. `null` quando o grupo é analítico ou já não tem número livre.
 * `usedCodes` deve incluir tudo o que já ocupa código (no catálogo, também as contas retiradas).
 */
export function nextChildCode(parentCode: string, usedCodes: readonly string[]): string | null {
  const level = codeLevel(parentCode) + 1;
  if (level > MAX_CODE_LEVEL) return null;
  const width = CODE_WIDTHS[level - 1];
  const used = usedCodes
    .filter((code) => parentCodeOf(code) === parentCode)
    .map((code) => Number(code.split('.').pop()) || 0);
  const next = (used.length ? Math.max(...used) : 0) + 1;
  if (String(next).length > width) return null;
  return `${parentCode}.${String(next).padStart(width, '0')}`;
}

export type CodeProblem = 'format' | 'duplicate' | 'parent_missing';

/** Conferência do catálogo inteiro (aceite 10): formato, repetição e grupo existente. Vazio = tudo certo. */
export function catalogCodeProblems(codes: readonly string[]): { code: string; problem: CodeProblem }[] {
  const seen = new Set<string>();
  const all = new Set(codes);
  const problems: { code: string; problem: CodeProblem }[] = [];
  for (const code of codes) {
    if (!codeFormatOk(code)) problems.push({ code, problem: 'format' });
    else if (seen.has(code)) problems.push({ code, problem: 'duplicate' });
    else {
      const parent = parentCodeOf(code);
      if (parent && !all.has(parent)) problems.push({ code, problem: 'parent_missing' });
    }
    seen.add(code);
  }
  return problems;
}

// ---- Catálogo e cópia do contratante -----------------------------------------------------------------

/** Conta do catálogo padrão (do Cerne, sem contratante; ESP-32, regra 1). */
export interface CatalogAccount {
  id: string;
  code: string;
  name: string;
  nature: AccountNature;
  active: boolean;
  /** Retirada do catálogo: continua em quem já copiou e não vai para contratantes novos (regra 8). */
  retired?: boolean;
}

/** Conta do plano do contratante. */
export interface TenantAccount {
  uuid: string;
  code: string;
  name: string;
  nature: AccountNature;
  active: boolean;
  /** Conta do catálogo de que veio (regra 3); `null` = criada pelo contratante. */
  origin_id: string | null;
  /** Mexida pelo contratante: deixou de receber as atualizações do catálogo (regra 5). */
  customized: boolean;
}

export interface TenantPlan {
  /** Plano próprio, sem ligação com o catálogo (Q-24). */
  own_plan: boolean;
  accounts: TenantAccount[];
  /** Contas do catálogo que o contratante excluiu (não voltam; regra 6). */
  deleted_origin_ids: string[];
}

/** Etiqueta da conta: "Padrão Cerne" (veio do catálogo e não foi mexida) ou "Personalizada" (T-30). */
export function isCatalogDefault(account: Pick<TenantAccount, 'origin_id' | 'customized'>): boolean {
  return !!account.origin_id && !account.customized;
}

/** Cópia do catálogo para um contratante novo (regra 2): tudo o que não foi retirado, sem mexida. */
export function copyCatalogForTenant(catalog: readonly CatalogAccount[], newUuid: (account: CatalogAccount) => string): TenantPlan {
  return {
    own_plan: false,
    deleted_origin_ids: [],
    accounts: catalog
      .filter((account) => !account.retired)
      .map((account) => ({
        uuid: newUuid(account),
        code: account.code,
        name: account.name,
        nature: account.nature,
        active: account.active,
        origin_id: account.id,
        customized: false,
      })),
  };
}

export interface AccountEdit {
  name?: string;
  nature?: AccountNature;
  active?: boolean;
}

/** Campos que mudam de fato na edição (nome sem espaços nas pontas). */
export function changedFields(account: TenantAccount, edit: AccountEdit): (keyof AccountEdit)[] {
  const fields: (keyof AccountEdit)[] = [];
  if (edit.name !== undefined && edit.name.trim() !== account.name) fields.push('name');
  if (edit.nature !== undefined && edit.nature !== account.nature) fields.push('nature');
  if (edit.active !== undefined && edit.active !== account.active) fields.push('active');
  return fields;
}

/**
 * Edição do contratante (regra 5): qualquer campo que mude marca a conta que veio do catálogo como mexida,
 * inteira. A conta criada pelo contratante já é "Personalizada".
 */
export function editedAccount(account: TenantAccount, edit: AccountEdit): TenantAccount {
  const fields = changedFields(account, edit);
  if (fields.length === 0) return account;
  return {
    ...account,
    name: edit.name !== undefined ? edit.name.trim() : account.name,
    nature: edit.nature ?? account.nature,
    active: edit.active ?? account.active,
    customized: account.origin_id ? true : account.customized,
  };
}

/** A edição vai tirar a conta das atualizações do catálogo? (a tela avisa antes de salvar; regra 5). */
export function editLeavesCatalog(account: TenantAccount, edit: AccountEdit): boolean {
  return isCatalogDefault(account) && changedFields(account, edit).length > 0;
}

export type RevertProblem = 'not_from_catalog' | 'not_customized' | 'catalog_missing' | 'code_taken';

/** "Voltar ao padrão" (regra 9): os dados do catálogo de volta, e a conta volta a receber as atualizações. */
export function revertToCatalog(
  account: TenantAccount,
  catalogAccount: CatalogAccount | null | undefined,
  plan: Pick<TenantPlan, 'accounts'>
): { account: TenantAccount } | { problem: RevertProblem } {
  if (!account.origin_id) return { problem: 'not_from_catalog' };
  if (!account.customized) return { problem: 'not_customized' };
  if (!catalogAccount || catalogAccount.id !== account.origin_id) return { problem: 'catalog_missing' };
  const occupant = plan.accounts.find((a) => a.code === catalogAccount.code && a.uuid !== account.uuid);
  if (occupant) return { problem: 'code_taken' };
  return {
    account: {
      ...account,
      code: catalogAccount.code,
      name: catalogAccount.name,
      nature: catalogAccount.nature,
      active: catalogAccount.active,
      customized: false,
    },
  };
}

export type RemovalMode = 'delete' | 'deactivate' | 'has_children';

/** Conta em uso só desativa (regra 4); grupo com contas debaixo não sai. */
export function accountRemovalMode(input: { usage_count: number; children_count: number }): RemovalMode {
  if (input.children_count > 0) return 'has_children';
  return input.usage_count > 0 ? 'deactivate' : 'delete';
}

// ---- Alterações do catálogo e alcance ------------------------------------------------------------------

export type CatalogChange =
  | { kind: 'new'; account: CatalogAccount }
  | { kind: 'change'; before: CatalogAccount; after: CatalogAccount }
  | { kind: 'retire'; account: CatalogAccount };

/**
 * Como uma alteração do catálogo chega a um contratante:
 *   reached — muda a conta (ou cria a nova);
 *   customized — a conta foi mexida e não recebe (regra 5);
 *   deleted — o contratante excluiu a conta (regra 6);
 *   code_taken — o código está ocupado por outra conta (regra 7);
 *   missing_group — o grupo da conta nova não existe mais no plano (regra 7);
 *   absent — a conta não está no plano (não coube antes);
 *   same — a cópia já está igual ao catálogo novo;
 *   kept — retirada do catálogo: continua como está em quem já copiou (regra 8);
 *   not_linked — plano próprio, sem ligação com o catálogo (Q-24).
 */
export type ReachStatus =
  | 'reached'
  | 'customized'
  | 'deleted'
  | 'code_taken'
  | 'missing_group'
  | 'absent'
  | 'same'
  | 'kept'
  | 'not_linked';

export const changeAccountId = (change: CatalogChange) => (change.kind === 'change' ? change.after.id : change.account.id);
export const changeTarget = (change: CatalogChange) => (change.kind === 'change' ? change.after : change.account);

const sameValues = (a: Pick<TenantAccount, 'code' | 'name' | 'nature' | 'active'>, b: Pick<CatalogAccount, 'code' | 'name' | 'nature' | 'active'>) =>
  a.code === b.code && a.name === b.name && a.nature === b.nature && a.active === b.active;

export function reachOf(change: CatalogChange, plan: TenantPlan): { status: ReachStatus; account: TenantAccount | null } {
  if (plan.own_plan) return { status: 'not_linked', account: null };
  if (change.kind === 'retire') {
    return { status: 'kept', account: plan.accounts.find((a) => a.origin_id === change.account.id) ?? null };
  }
  const target = changeTarget(change);
  if (plan.deleted_origin_ids.includes(target.id)) return { status: 'deleted', account: null };
  const copy = plan.accounts.find((a) => a.origin_id === target.id) ?? null;
  if (change.kind === 'new' && !copy) {
    const occupant = plan.accounts.find((a) => a.code === target.code);
    if (occupant) return { status: 'code_taken', account: occupant };
    const parent = parentCodeOf(target.code);
    if (parent && !plan.accounts.some((a) => a.code === parent)) return { status: 'missing_group', account: null };
    return { status: 'reached', account: null };
  }
  if (!copy) return { status: 'absent', account: null };
  if (copy.customized) return { status: 'customized', account: copy };
  if (sameValues(copy, target)) return { status: 'same', account: copy };
  const occupant = plan.accounts.find((a) => a.code === target.code && a.uuid !== copy.uuid);
  if (occupant) return { status: 'code_taken', account: occupant };
  return { status: 'reached', account: copy };
}

/** Situação da conta do catálogo num contratante (T-31: igual, personalizada ou excluída). */
export type AccountStanding = 'same' | 'customized' | 'deleted' | 'absent' | 'not_linked';

export function accountStanding(catalogAccountId: string, plan: TenantPlan): AccountStanding {
  if (plan.own_plan) return 'not_linked';
  if (plan.deleted_origin_ids.includes(catalogAccountId)) return 'deleted';
  const copy = plan.accounts.find((a) => a.origin_id === catalogAccountId);
  if (!copy) return 'absent';
  return copy.customized ? 'customized' : 'same';
}

export interface ReachTenant {
  uuid: string;
  name: string;
  plan: TenantPlan;
}

export interface ReachPreview {
  /** Contratantes com pelo menos uma conta alcançada. */
  tenants_reached: number;
  /** Contas alcançadas, somando todos os contratantes. */
  accounts_reached: number;
  /** Contratantes ligados ao catálogo (sem os de plano próprio). */
  tenants_linked: number;
  by_tenant: {
    tenant: { uuid: string; name: string };
    own_plan: boolean;
    reached: number;
    not_reached: { account_id: string; code: string; name: string; status: ReachStatus }[];
  }[];
  by_change: { account_id: string; counts: Partial<Record<ReachStatus, number>> }[];
}

/** Prévia do alcance (T-31; ESP-32, regra 13 e aceite 6): quantos contratantes e quantas contas. */
export function previewReach(changes: readonly CatalogChange[], tenants: readonly ReachTenant[]): ReachPreview {
  const byChange = changes.map((change) => ({ account_id: changeAccountId(change), counts: {} as Partial<Record<ReachStatus, number>> }));
  const byTenant = tenants.map((tenant) => {
    let reached = 0;
    const notReached: ReachPreview['by_tenant'][number]['not_reached'] = [];
    changes.forEach((change, index) => {
      const { status } = reachOf(change, tenant.plan);
      const counts = byChange[index].counts;
      counts[status] = (counts[status] ?? 0) + 1;
      if (status === 'reached') reached += 1;
      else if (status !== 'not_linked' && status !== 'same' && status !== 'kept') {
        const target = changeTarget(change);
        notReached.push({ account_id: target.id, code: target.code, name: target.name, status });
      }
    });
    return { tenant: { uuid: tenant.uuid, name: tenant.name }, own_plan: tenant.plan.own_plan, reached, not_reached: notReached };
  });
  return {
    tenants_reached: byTenant.filter((t) => t.reached > 0).length,
    accounts_reached: byTenant.reduce((sum, t) => sum + t.reached, 0),
    tenants_linked: tenants.filter((t) => !t.plan.own_plan).length,
    by_tenant: byTenant,
    by_change: byChange,
  };
}

export interface CatalogNotice {
  catalog_id: string;
  code: string;
  name: string;
  nature: AccountNature;
  reason: 'code_taken' | 'missing_group';
  /** A conta do contratante que ocupa o código. */
  occupant: { code: string; name: string } | null;
}

export interface AppliedHistory {
  account_uuid: string;
  label: string;
  before: Pick<TenantAccount, 'code' | 'name' | 'nature' | 'active'> | null;
  after: Pick<TenantAccount, 'code' | 'name' | 'nature' | 'active'>;
}

/**
 * Aplica uma publicação ao plano de um contratante (regras 5 a 8 e 10): muda só a conta que ele não mexeu, cria
 * a conta nova que cabe, vira aviso a que não cabe e não mexe em conta retirada. Devolve o plano novo, o que vai
 * para o histórico de cada conta e os avisos.
 */
export function applyCatalogChanges(
  plan: TenantPlan,
  changes: readonly CatalogChange[],
  newUuid: (account: CatalogAccount) => string
): { plan: TenantPlan; history: AppliedHistory[]; notices: CatalogNotice[] } {
  let accounts = [...plan.accounts];
  const history: AppliedHistory[] = [];
  const notices: CatalogNotice[] = [];
  for (const change of changes) {
    const current = { ...plan, accounts };
    const { status, account } = reachOf(change, current);
    const target = changeTarget(change);
    if (change.kind === 'new') {
      if (status === 'reached') {
        const created: TenantAccount = {
          uuid: newUuid(target),
          code: target.code,
          name: target.name,
          nature: target.nature,
          active: target.active,
          origin_id: target.id,
          customized: false,
        };
        accounts = [...accounts, created];
        history.push({ account_uuid: created.uuid, label: created.name, before: null, after: pick(created) });
      } else if (status === 'code_taken' || status === 'missing_group') {
        notices.push({
          catalog_id: target.id,
          code: target.code,
          name: target.name,
          nature: target.nature,
          reason: status,
          occupant: status === 'code_taken' && account ? { code: account.code, name: account.name } : null,
        });
      }
      continue;
    }
    if (change.kind === 'change' && status === 'reached' && account) {
      const updated: TenantAccount = { ...account, code: target.code, name: target.name, nature: target.nature, active: target.active };
      accounts = accounts.map((a) => (a.uuid === account.uuid ? updated : a));
      history.push({ account_uuid: updated.uuid, label: updated.name, before: pick(account), after: pick(updated) });
    }
  }
  return { plan: { ...plan, accounts }, history, notices };
}

const pick = (a: TenantAccount) => ({ code: a.code, name: a.name, nature: a.nature, active: a.active });

/**
 * O catálogo depois de aplicar as alterações (o que fica publicado): contas mudadas, novas e retiradas.
 */
export function catalogAfter(catalog: readonly CatalogAccount[], changes: readonly CatalogChange[]): CatalogAccount[] {
  let next = [...catalog];
  for (const change of changes) {
    if (change.kind === 'new') next = [...next, { ...change.account }];
    else if (change.kind === 'change') next = next.map((a) => (a.id === change.after.id ? { ...change.after } : a));
    else next = next.map((a) => (a.id === change.account.id ? { ...a, retired: true } : a));
  }
  return next;
}

/** Impressão digital do rascunho: a publicação só conclui com a prévia do mesmo rascunho (T-31). */
export function draftFingerprint(changes: readonly CatalogChange[]): string {
  return changes
    .map((change) => {
      const t = changeTarget(change);
      return `${change.kind}:${t.id}:${t.code}:${t.name}:${t.nature}:${t.active ? 1 : 0}`;
    })
    .join('|');
}
