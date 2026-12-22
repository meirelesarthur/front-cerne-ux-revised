// src/services/v2/GoodsOrigins/goods-origin-service.ts
// -----------------------------------------------------------------------------
// Decisão do dono de 21/12 ("B") — "Origem da mercadoria" (API v1, envelope ApiResponse; `X-Farm-Id` pelo client):
//   GET  /goods-origins                 (`tax-rules_view`) → GoodsOrigin[]
//   PUT  /goods-origins/{code}          (`tax-rules_edit`) {flag, reason} → GoodsOrigin
//   POST /goods-origins/{code}/restore  (`tax-rules_edit`) {reason} → GoodsOrigin
// Recusas: 422 `goods_origin.reason_required` (`errors.fields.reason`), 404 `goods_origin.not_found`, 422 de validação
// da marca (`errors.flag`). Sobem como erro do axios; a tela lê `code`/`errors` (`goodsOriginErrors.ts`).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type {
  GoodsOrigin,
  GoodsOriginFlagPayload,
  GoodsOriginRestorePayload,
} from '@/@types/v2/GoodsOrigins';

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors: Record<string, unknown> | null;
}

async function listGoodsOrigins(): Promise<GoodsOrigin[]> {
  const { data } = await api.V2.get<Envelope<GoodsOrigin[]>>('/goods-origins');
  return data.data ?? [];
}

async function updateGoodsOriginFlag(
  code: number,
  payload: GoodsOriginFlagPayload
): Promise<GoodsOrigin> {
  const { data } = await api.V2.put<Envelope<GoodsOrigin>>(`/goods-origins/${code}`, payload);
  return data.data;
}

async function restoreGoodsOrigin(
  code: number,
  payload: GoodsOriginRestorePayload
): Promise<GoodsOrigin> {
  const { data } = await api.V2.post<Envelope<GoodsOrigin>>(
    `/goods-origins/${code}/restore`,
    payload
  );
  return data.data;
}

export { listGoodsOrigins, restoreGoodsOrigin, updateGoodsOriginFlag };
