// src/pages/BaseRegistrations/GoodsOrigins/goodsOriginErrors.ts
// -----------------------------------------------------------------------------
// Decisão do dono de 21/12 ("B") — leitura das recusas do `PUT /goods-origins/{code}` e do
// `POST /goods-origins/{code}/restore`. Formatos que chegam:
//   - regra (422): `code` = `goods_origin.reason_required` + `errors.fields.reason`;
//   - código fora da tabela (404): `code` = `goods_origin.not_found`;
//   - validação do FormRequest (422): `errors` plano por campo (`{flag: ['…'], reason: ['…']}`).
// O motivo vai para o campo do motivo; a marca, para o campo da marca; o resto, para o rodapé do diálogo.
// -----------------------------------------------------------------------------

import { firstFieldMessage, parseFiscalApiError } from '@/utils/fiscalApiError';

import type { ModuleGoodsOrigins } from '@/@types/language/module-goods-origins';

export const GOODS_ORIGIN_ERROR_CODES = {
  REASON_REQUIRED: 'goods_origin.reason_required',
  NOT_FOUND: 'goods_origin.not_found',
} as const;

export interface GoodsOriginProblem {
  /** Onde a mensagem aparece no diálogo. */
  target: 'reason' | 'flag' | 'general';
  message: string;
}

export function readGoodsOriginError(error: unknown, text: ModuleGoodsOrigins): GoodsOriginProblem {
  const parsed = parseFiscalApiError(error);

  if (parsed.code === GOODS_ORIGIN_ERROR_CODES.REASON_REQUIRED) {
    return { target: 'reason', message: text.errors.reasonRequired };
  }
  const reasonMessage = firstFieldMessage(parsed, 'reason');
  if (reasonMessage) return { target: 'reason', message: reasonMessage };

  const flagMessage = firstFieldMessage(parsed, 'flag');
  if (flagMessage) return { target: 'flag', message: flagMessage };

  if (parsed.code === GOODS_ORIGIN_ERROR_CODES.NOT_FOUND || parsed.status === 404) {
    return { target: 'general', message: text.errors.notFound };
  }
  if (parsed.status === 403) return { target: 'general', message: text.errors.forbidden };
  if (parsed.status === 422)
    return { target: 'general', message: parsed.message ?? text.errors.generic };
  return { target: 'general', message: text.errors.generic };
}
