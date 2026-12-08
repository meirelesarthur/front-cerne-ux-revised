// src/utils/taxExceptionScope.ts
// -----------------------------------------------------------------------------
// Regras PURAS da exceção fiscal (Regras Fiscais como camada de exceção; ESP-10, alternativa A, regras 3 a 5 e
// aceites 2 e 3; T-07; D-03). Onda F5 da fila fiscal (03/12/2026). Portável.
//   - a quem se aplica: produtos, grupos de produto e tipos de produto (vazio nos três = todos), Operações (vazio =
//     todas) e UFs de emissão (vazio = todas). O grupo de produto entrou em 07/12/2026 (decisão do dono): desde a
//     D-51 o grupo carrega tipo e tributação;
//   - antes de salvar, a pessoa vê os produtos, as Operações e as UFs afetados;
//   - conflito (07/12/2026, decisão do dono; substitui "ao pé da letra"): duas exceções ATIVAS para o mesmo
//     produto, a mesma Operação e a mesma UF, com vigências que se sobrepõem, só conflitam quando mexem no MESMO
//     campo de tributação (ex.: as duas no CST do ICMS). Uma de PIS/COFINS e outra de ICMS convivem no mesmo item;
//   - na nota, valem as exceções ativas na data que cobrem o item (`exceptionsFor`), e elas vencem a regra da
//     Operação por UF, que vence o produto e o grupo (`taxPrecedence.ts`).
// -----------------------------------------------------------------------------

import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';

import { overlappingTaxFields, type TaxField, type TaxValues } from './taxPrecedence';

export interface TaxExceptionScope {
  product_uuids: string[];
  product_types: FiscalProductType[];
  /** Grupos de produto (07/12/2026). Ausente = nenhum. */
  product_group_uuids?: string[];
  operation_uuids: string[];
  ufs: string[];
}

/** Os grupos de produto do escopo (ausente = nenhum). */
export const scopeGroups = (scope: Pick<TaxExceptionScope, 'product_group_uuids'>): string[] => scope.product_group_uuids ?? [];

export const EMPTY_EXCEPTION_SCOPE: TaxExceptionScope = {
  product_uuids: [],
  product_types: [],
  product_group_uuids: [],
  operation_uuids: [],
  ufs: [],
};

export interface TaxExceptionLike {
  uuid: string;
  name: string;
  is_enabled: boolean;
  scope: TaxExceptionScope;
  /** AAAA-MM-DD */
  valid_from: string;
  /** AAAA-MM-DD (inclusive); `null` = sem fim. */
  valid_until: string | null;
  values: TaxValues;
}

export interface ScopeProduct {
  uuid: string;
  name: string;
  product_type: FiscalProductType | null;
  /** Grupo do produto (para o escopo por grupo). */
  group_uuid?: string | null;
}

export interface ScopeOperation {
  uuid: string;
  name: string;
}

/** O universo em que o escopo é aberto: produtos, Operações e UFs dos emissores. */
export interface ScopeUniverse {
  products: readonly ScopeProduct[];
  operations: readonly ScopeOperation[];
  ufs: readonly string[];
}

/** Os períodos se sobrepõem? (fim `null` = sem fim; datas inclusivas). */
export function periodsOverlap(aFrom: string, aUntil: string | null, bFrom: string, bUntil: string | null): boolean {
  const aEnd = aUntil ?? '9999-12-31';
  const bEnd = bUntil ?? '9999-12-31';
  return aFrom <= bEnd && bFrom <= aEnd;
}

/** A exceção vale na data (ativa e dentro da vigência)? */
export function exceptionInForce(exception: Pick<TaxExceptionLike, 'is_enabled' | 'valid_from' | 'valid_until'>, on: string): boolean {
  return exception.is_enabled && exception.valid_from <= on && (!exception.valid_until || on <= exception.valid_until);
}

/** O produto entra no escopo? (sem produtos, sem grupos e sem tipos = todos). */
export function scopeCoversProduct(scope: TaxExceptionScope, product: Pick<ScopeProduct, 'uuid' | 'product_type' | 'group_uuid'>): boolean {
  const groups = scopeGroups(scope);
  if (!scope.product_uuids.length && !scope.product_types.length && !groups.length) return true;
  return (
    scope.product_uuids.includes(product.uuid) ||
    (!!product.group_uuid && groups.includes(product.group_uuid)) ||
    (!!product.product_type && scope.product_types.includes(product.product_type))
  );
}

export interface ScopeItem {
  product_uuid: string;
  product_type: FiscalProductType | null;
  /** Grupo do produto (para o escopo por grupo). */
  product_group_uuid?: string | null;
  operation_uuid: string;
  uf: string | null;
}

/** O item (produto + Operação + UF de emissão) entra no escopo? */
export function scopeCovers(scope: TaxExceptionScope, item: ScopeItem): boolean {
  if (!scopeCoversProduct(scope, { uuid: item.product_uuid, product_type: item.product_type, group_uuid: item.product_group_uuid })) return false;
  if (scope.operation_uuids.length && !scope.operation_uuids.includes(item.operation_uuid)) return false;
  if (scope.ufs.length && !scope.ufs.includes((item.uf ?? '').toUpperCase())) return false;
  return true;
}

export interface AffectedItems {
  products: ScopeProduct[];
  operations: ScopeOperation[];
  ufs: string[];
}

/** Os produtos, as Operações e as UFs que a exceção afeta (prévia antes de salvar; aceite 2). */
export function affectedItems(scope: TaxExceptionScope, universe: ScopeUniverse): AffectedItems {
  const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name, 'pt-BR');
  return {
    products: universe.products.filter((p) => scopeCoversProduct(scope, p)).sort(byName),
    operations: (scope.operation_uuids.length
      ? universe.operations.filter((o) => scope.operation_uuids.includes(o.uuid))
      : [...universe.operations]
    ).sort(byName),
    ufs: (scope.ufs.length ? universe.ufs.filter((uf) => scope.ufs.includes(uf)) : [...universe.ufs]).slice().sort(),
  };
}

export interface ExceptionConflict {
  exception_uuid: string;
  exception_name: string;
  product: ScopeProduct;
  operation: ScopeOperation;
  uf: string;
  /** Os campos de tributação em que as duas se sobrepõem (vazio quando a candidata veio sem valores). */
  fields?: TaxField[];
}

/**
 * Conflitos da candidata com as outras exceções ATIVAS (ESP-10, regra 3): o mesmo produto, a mesma Operação e a
 * mesma UF com vigências que se sobrepõem E pelo menos um campo de tributação em comum (07/12/2026). Uma linha por
 * exceção em conflito (o primeiro cruzamento achado, em ordem de nome), para a mensagem apontar onde está o
 * conflito. A candidata desativada não conflita. Sem `values` na candidata (prévia só do escopo), vale o cruzamento
 * do escopo, como antes.
 */
export function exceptionConflicts(
  candidate: Pick<TaxExceptionLike, 'uuid' | 'is_enabled' | 'scope' | 'valid_from' | 'valid_until'> & { values?: TaxValues },
  others: readonly TaxExceptionLike[],
  universe: ScopeUniverse
): ExceptionConflict[] {
  if (!candidate.is_enabled) return [];
  const mine = affectedItems(candidate.scope, universe);
  const conflicts: ExceptionConflict[] = [];
  for (const other of [...others].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))) {
    if (other.uuid === candidate.uuid || !other.is_enabled) continue;
    if (!periodsOverlap(candidate.valid_from, candidate.valid_until, other.valid_from, other.valid_until)) continue;
    const fields = candidate.values ? overlappingTaxFields(candidate.values, other.values) : [];
    if (candidate.values && !fields.length) continue;
    const theirs = affectedItems(other.scope, universe);
    const product = mine.products.find((p) => theirs.products.some((q) => q.uuid === p.uuid));
    const operation = mine.operations.find((o) => theirs.operations.some((q) => q.uuid === o.uuid));
    const uf = mine.ufs.find((u) => theirs.ufs.includes(u));
    if (product && operation && uf) {
      conflicts.push({ exception_uuid: other.uuid, exception_name: other.name, product, operation, uf, fields });
    }
  }
  return conflicts;
}

/**
 * As exceções que valem para o item na data, em ordem de nome. Pode ser mais de uma, cada qual com os seus campos
 * (a regra do conflito garante que duas não mexem no mesmo campo). É o que a nota passa a `resolveTaxation`.
 */
export function exceptionsFor<T extends TaxExceptionLike>(exceptions: readonly T[], item: ScopeItem, on: string): T[] {
  return [...exceptions]
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    .filter((exception) => exceptionInForce(exception, on) && scopeCovers(exception.scope, item));
}

/** A primeira exceção que vale para o item na data; `null` = nenhuma. */
export function exceptionFor<T extends TaxExceptionLike>(exceptions: readonly T[], item: ScopeItem, on: string): T | null {
  return exceptionsFor(exceptions, item, on)[0] ?? null;
}

/** Situação da exceção na data: ativa, agendada, encerrada ou desativada. */
export function exceptionStatus(
  exception: Pick<TaxExceptionLike, 'is_enabled' | 'valid_from' | 'valid_until'>,
  on: string
): 'active' | 'scheduled' | 'ended' | 'inactive' {
  if (!exception.is_enabled) return 'inactive';
  if (exception.valid_from > on) return 'scheduled';
  if (exception.valid_until && exception.valid_until < on) return 'ended';
  return 'active';
}
