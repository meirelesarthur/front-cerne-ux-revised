// src/@types/v2/GoodsOrigins/index.d.ts
// -----------------------------------------------------------------------------
// Decisão do dono de 21/12 ("B") — "Origem da mercadoria" (porte da tabela `ORIGEM_MERCADORIA` do ERP), com a marca
// Nacional/Importado por empresa. Formas da API v1 (envelope ApiResponse; empresa pelo `X-Farm-Id`):
//   GET  /goods-origins                 (`tax-rules_view`) → GoodsOrigin[]
//   PUT  /goods-origins/{code}          (`tax-rules_edit`) → GoodsOrigin  (payload GoodsOriginFlagPayload)
//   POST /goods-origins/{code}/restore  (`tax-rules_edit`) → GoodsOrigin  (payload GoodsOriginRestorePayload)
// A tabela é fixa (códigos 0 a 8 da NF-e): a chave é o `code`, não há `uuid` (contrato da API).
// -----------------------------------------------------------------------------

/** Marca da origem: `N` = mercadoria nacional, `I` = importada. */
export type GoodsOriginFlag = 'N' | 'I';

export interface GoodsOrigin {
  /** Código da origem na NF-e (0 a 8). */
  code: number;
  description: string;
  /** Marca que vale hoje para a empresa (a da empresa, se ela alterou; senão a padrão). */
  flag: GoodsOriginFlag;
  /** Rótulo pt-BR da marca vindo da API ("Nacional" | "Importado"); a tela usa o texto do idioma. */
  flag_label: string;
  /** Marca padrão (a do ERP). */
  default_flag: GoodsOriginFlag;
  /** `true` quando a empresa alterou a marca padrão. */
  is_override: boolean;
  updated_at: string | null;
}

export interface GoodsOriginFlagPayload {
  flag: GoodsOriginFlag;
  reason: string;
}

export interface GoodsOriginRestorePayload {
  reason: string;
}
