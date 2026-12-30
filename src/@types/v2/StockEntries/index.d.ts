// src/@types/v2/StockEntries/index.d.ts
// -----------------------------------------------------------------------------
// Tipos da lista única de entradas de estoque (D-13, ESP-21 alt. A, entrega 2 da
// leva fiscal 1, esteira 116), alinhados à API (DEP-API-E2-04, T4):
//   GET /stock-entries?type=&date_from=&date_to=&search=&page=&per_page=
//   → linhas { type, type_label, uuid, code, number, series, date, provider,
//     total, open: { kind, uuid } }.
// `type` aceita um valor ou lista (`type[]=a&type[]=b`, conferido em
// `StockEntryIndexRequest`). A API NÃO manda situação: não há coluna de situação.
//
// Referência UX: UX-GAP — não existe em GB.Cerne.UX@51e08781; composição pelo
// Briefing v1.11 (ESP-21 alt. A, T-13).
//
// A rota pode ainda não existir: todo consumo trata a ausência (404) com o
// fallback do tipo (ver `EntradaEstoque/index.tsx`). Identificação sempre por
// `uuid`.
// -----------------------------------------------------------------------------

/** Os 3 tipos de entrada de estoque (valor da API). */
export type StockEntryType = 'with_invoice' | 'without_invoice' | 'internal_return';

/** Recurso de detalhe que a linha abre (`StockEntryType::detailKind()` da API). */
export type StockEntryOpenKind = 'invoice' | 'input_entry' | 'devolution';

/**
 * Como abrir a linha: `kind` decide a rota e `uuid` é a chave que ESSA rota
 * aceita hoje (na devolução interna agrupada por farm+code, difere do `uuid`
 * da linha).
 */
export interface StockEntryOpen {
  kind: StockEntryOpenKind;
  uuid: string;
}

/** Linha da lista única (`GET /stock-entries`). */
export interface StockEntryRow {
  type: StockEntryType;
  /** Rótulo do tipo vindo da API (pt-BR); a tela usa o do i18n e recua para este. */
  type_label?: string | null;
  uuid: string;
  code?: string | null;
  number?: string | null;
  series?: string | null;
  date: string | null;
  /** Fornecedor (nota/insumo) ou quem devolveu, como a API resolver. */
  provider: string | null;
  total: number | null;
  open?: StockEntryOpen | null;
}

export interface StockEntriesApiPaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface StockEntriesListEnvelope {
  success: boolean;
  message: string;
  data: StockEntryRow[];
  errors: Record<string, string[]> | null;
  meta: StockEntriesApiPaginationMeta | null;
}

/** Filtros aceitos pelo serviço. */
export interface ListStockEntriesParams {
  /** Tipos a listar (`type[]`); vazio/ausente = todos os que a pessoa pode ver. */
  types?: StockEntryType[];
  search?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  per_page?: number;
}
