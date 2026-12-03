// src/utils/taxExceptionScope.ts
// -----------------------------------------------------------------------------
// Regras PURAS da exceção fiscal (Regras Fiscais como camada de exceção; ESP-10, alternativa A, regras 3 a 5 e
// aceites 2 e 3; T-07; D-03). Onda F5 da fila fiscal (03/12/2026). Portável.
//   - a quem se aplica: produtos e tipos de produto (vazio nos dois = todos), Operações (vazio = todas) e UFs de
//     emissão (vazio = todas);
//   - antes de salvar, a pessoa vê os produtos, as Operações e as UFs afetados;
//   - não existem duas exceções ATIVAS para o mesmo produto, a mesma Operação e a mesma UF com vigências que se
//     sobrepõem: o conflito é apontado e a gravação, bloqueada;
//   - na nota, vale a exceção ativa na data que cobre o item (`exceptionFor`).
// -----------------------------------------------------------------------------

import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';

import type { TaxValues } from './taxPrecedence';

export interface TaxExceptionScope {
  product_uuids: string[];
  product_types: FiscalProductType[];
  operation_uuids: string[];
  ufs: string[];
}

export const EMPTY_EXCEPTION_SCOPE: TaxExceptionScope = { product_uuids: [], product_types: [], operation_uuids: [], ufs: [] };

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

/** O produto entra no escopo? (sem produtos e sem tipos = todos). */
export function scopeCoversProduct(scope: TaxExceptionScope, product: Pick<ScopeProduct, 'uuid' | 'product_type'>): boolean {
  if (!scope.product_uuids.length && !scope.product_types.length) return true;
  return scope.product_uuids.includes(product.uuid) || (!!product.product_type && scope.product_types.includes(product.product_type));
}

export interface ScopeItem {
  product_uuid: string;
  product_type: FiscalProductType | null;
  operation_uuid: string;
  uf: string | null;
}

/** O item (produto + Operação + UF de emissão) entra no escopo? */
export function scopeCovers(scope: TaxExceptionScope, item: ScopeItem): boolean {
  if (!scopeCoversProduct(scope, { uuid: item.product_uuid, product_type: item.product_type })) return false;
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
}

/**
 * Conflitos da candidata com as outras exceções ATIVAS (ESP-10, regra 3): o mesmo produto, a mesma Operação e a
 * mesma UF com vigências que se sobrepõem. Uma linha por exceção em conflito (o primeiro cruzamento achado, em
 * ordem de nome), para a mensagem apontar onde está o conflito. A candidata desativada não conflita.
 */
export function exceptionConflicts(
  candidate: Pick<TaxExceptionLike, 'uuid' | 'is_enabled' | 'scope' | 'valid_from' | 'valid_until'>,
  others: readonly TaxExceptionLike[],
  universe: ScopeUniverse
): ExceptionConflict[] {
  if (!candidate.is_enabled) return [];
  const mine = affectedItems(candidate.scope, universe);
  const conflicts: ExceptionConflict[] = [];
  for (const other of [...others].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))) {
    if (other.uuid === candidate.uuid || !other.is_enabled) continue;
    if (!periodsOverlap(candidate.valid_from, candidate.valid_until, other.valid_from, other.valid_until)) continue;
    const theirs = affectedItems(other.scope, universe);
    const product = mine.products.find((p) => theirs.products.some((q) => q.uuid === p.uuid));
    const operation = mine.operations.find((o) => theirs.operations.some((q) => q.uuid === o.uuid));
    const uf = mine.ufs.find((u) => theirs.ufs.includes(u));
    if (product && operation && uf) {
      conflicts.push({ exception_uuid: other.uuid, exception_name: other.name, product, operation, uf });
    }
  }
  return conflicts;
}

/** A exceção que vale para o item na data (no máximo uma, pela regra do conflito); `null` = nenhuma. */
export function exceptionFor<T extends TaxExceptionLike>(exceptions: readonly T[], item: ScopeItem, on: string): T | null {
  return (
    [...exceptions]
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
      .find((exception) => exceptionInForce(exception, on) && scopeCovers(exception.scope, item)) ?? null
  );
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
