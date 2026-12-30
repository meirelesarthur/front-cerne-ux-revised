// src/pages/Administrativo/EntradaEstoque/stockEntryTypes.ts
// -----------------------------------------------------------------------------
// Regra pura dos 3 tipos de entrada de estoque (D-13, ESP-21 alt. A, entrega 2
// da leva fiscal 1, esteira 116, FB-01).
//
// Referência UX: UX-GAP — não existe em GB.Cerne.UX@51e08781; composição pelo
// Briefing v1.11 (ESP-21 alt. A, T-13).
//
// Cada tipo carrega: valor na URL (`?tipo=`), permissões de ver e de criar, o
// caminho de criar e o de abrir um lançamento. Os caminhos das telas de
// lançamento NÃO mudam (ESP-21 a3: nada é perdido).
// -----------------------------------------------------------------------------

import type { StockEntryOpenKind, StockEntryRow, StockEntryType } from '@/@types/v2/StockEntries';

export interface StockEntryTypeDef {
  type: StockEntryType;
  /** `open.kind` que a API manda para o tipo (recurso de detalhe). */
  openKind: StockEntryOpenKind;
  /** Valor do parâmetro `?tipo=` da URL. */
  param: string;
  viewPermission: string;
  createPermission: string;
  createPath: string;
  /** Monta o caminho que abre um lançamento do tipo. */
  openPath: (uuid: string) => string;
}

export const STOCK_ENTRY_TYPES: readonly StockEntryTypeDef[] = [
  {
    type: 'with_invoice',
    openKind: 'invoice',
    param: 'com-nota',
    viewPermission: 'invoices_view',
    createPermission: 'invoices_create',
    createPath: '/administrativo/doc-fiscal/novo',
    openPath: (uuid) => `/administrativo/doc-fiscal/${uuid}/visualizar`,
  },
  {
    type: 'without_invoice',
    openKind: 'input_entry',
    param: 'sem-nota',
    viewPermission: 'input_entries_view',
    createPermission: 'input_entries_create',
    createPath: '/administrativo/entrada-insumos/novo',
    openPath: (uuid) => `/administrativo/entrada-insumos/${uuid}/detalhe`,
  },
  {
    type: 'internal_return',
    openKind: 'devolution',
    param: 'devolucao-interna',
    viewPermission: 'devolution_view',
    createPermission: 'devolution_create',
    createPath: '/administrativo/devolucao/novo',
    openPath: (uuid) => `/administrativo/devolucao/${uuid}`,
  },
] as const;

type CanFn = (permission: string) => boolean;

/**
 * Tipo a partir do valor da URL; parâmetro desconhecido ou vazio → `null`.
 * @param {string|null|undefined} param valor da URL
 * @return {StockEntryType|null} tipo
 */
export function typeFromParam(param: string | null | undefined): StockEntryType | null {
  if (!param) return null;
  return STOCK_ENTRY_TYPES.find((def) => def.param === param)?.type ?? null;
}

/**
 * Valor da URL a partir do tipo.
 * @param {StockEntryType} type tipo
 * @return {string} valor da URL
 */
export function paramFromType(type: StockEntryType): string {
  const def = STOCK_ENTRY_TYPES.find((item) => item.type === type);
  return def ? def.param : '';
}

/**
 * Definição do tipo (nunca `undefined` para um tipo válido).
 * @param {StockEntryType} type tipo
 * @return {StockEntryTypeDef} definição
 */
export function getTypeDef(type: StockEntryType): StockEntryTypeDef {
  return STOCK_ENTRY_TYPES.find((item) => item.type === type) ?? STOCK_ENTRY_TYPES[0];
}

/**
 * Caminho que abre a linha. A API manda `open: {kind, uuid}`: `kind` decide a
 * rota e `uuid` é a chave que essa rota aceita (na devolução interna agrupada
 * por farm+code difere do `uuid` da linha). Sem `open` (ou `kind` desconhecido),
 * recua para o tipo da linha e o `uuid` dela.
 * @param {StockEntryRow} row linha (`type`, `uuid`, `open`)
 * @return {string} caminho da tela
 */
export function openPathForRow(row: Pick<StockEntryRow, 'type' | 'uuid' | 'open'>): string {
  const byKind = row.open
    ? STOCK_ENTRY_TYPES.find((def) => def.openKind === row.open?.kind)
    : undefined;
  const def = byKind ?? getTypeDef(row.type);
  return def.openPath(byKind && row.open?.uuid ? row.open.uuid : row.uuid);
}

/**
 * Tipos que a pessoa pode VER (permissão `_view` de cada um), na ordem fixa.
 * @param {Function} can checagem de permissão
 * @return {StockEntryTypeDef[]} tipos visíveis
 */
export function visibleTypes(can: CanFn): StockEntryTypeDef[] {
  return STOCK_ENTRY_TYPES.filter((def) => can(def.viewPermission));
}

/**
 * Tipos que a pessoa pode CRIAR (permissão `_create` de cada um), na ordem fixa.
 * @param {Function} can checagem de permissão
 * @return {StockEntryTypeDef[]} tipos criáveis
 */
export function creatableTypes(can: CanFn): StockEntryTypeDef[] {
  return STOCK_ENTRY_TYPES.filter((def) => can(def.createPermission));
}
