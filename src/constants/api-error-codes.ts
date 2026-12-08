// src/constants/api-error-codes.ts
// -----------------------------------------------------------------------------
// Códigos ESTÁVEIS que a API devolve no envelope de erro (`response.data.code`,
// aditivo ao shape `{success,message,data,errors,meta}` — ver
// `GB.Cerne.Api/app/Http/Responses/ApiResponse.php::error()`). O front decide a
// NATUREZA do erro pelo `code`, nunca parseando `message` (que vem só em PT e
// pode ser técnica).
//
// TASK-072-FE-10 (E1, gate G-FE-2): `FARM_CONTEXT_REQUIRED` — 403 dos
// middlewares `ResolveFarmContext`/`ResolveTenantContextOptional` quando não
// há fazenda ativa (header `X-Farm-Id` ausente). Constante espelhada de
// `ResolveFarmContext::MISSING_HEADER_CODE`.
//
// TASK-072-FE-05 (I5b): `CNPJ_LOOKUP_UNAVAILABLE` — 503 do proxy ReceitaWS
// (`GET /tenants/cnpj-lookup`) quando o provedor está fora; o form libera o
// preenchimento manual. Espelho de `CnpjLookupUnavailableException::CODE`.
//
// TASK-095-FE-R2-02 (P5 + D7): `RECORD_HAS_ACTIVE_LINKS` (422 de toda exclusão
// bloqueada por vínculos, `RecordHasActiveLinksException::CODE`) e
// `PURCHASE_CANCEL_HAS_WEIGHINGS` (422 do cancelar processamento de compra com
// pesagem). O front mostra a mensagem pela PRÓPRIA i18n, não pela `message`.
// -----------------------------------------------------------------------------

export const API_ERROR_CODES = {
  FARM_CONTEXT_REQUIRED: 'FARM_CONTEXT_REQUIRED',
  CNPJ_LOOKUP_UNAVAILABLE: 'CNPJ_LOOKUP_UNAVAILABLE',
  RECORD_HAS_ACTIVE_LINKS: 'RECORD_HAS_ACTIVE_LINKS',
  PURCHASE_CANCEL_HAS_WEIGHINGS: 'PURCHASE_CANCEL_HAS_WEIGHINGS',
  // UT-000869 — 409 de Protocolos/Estação já utilizado em acasalamento
  // (`ProtocolSeasonInUseException::CODE`/`CODE_UPDATE`).
  PROTOCOL_SEASON_IN_USE: 'PROTOCOL_SEASON_IN_USE',
  PROTOCOL_SEASON_IN_USE_UPDATE: 'PROTOCOL_SEASON_IN_USE_UPDATE',
  // UT-000889 — 403 de limite do plano (`code` na RAIZ do envelope, `meta = {limit, used,
  // requested}`): hectares de cultura (Área) e cabeças (Animais). O limite de animais
  // MUDOU de 422 para 403.
  PLAN_HECTARE_LIMIT: 'PLAN_HECTARE_LIMIT',
  PLAN_ANIMALS_LIMIT: 'PLAN_ANIMALS_LIMIT',
  // UT-000953 (DEC-468) — 422 do perfil automático por plano. ATENÇÃO: a API devolve o `code`
  // DENTRO de `errors.code` (`["PERMISSION_OUTSIDE_PLAN"]`), não na raiz — o leitor único é
  // `getApiErrorCode` (utils/extractApiErrorMessage.ts), que aceita os dois lugares.
  PERMISSION_OUTSIDE_PLAN: 'PERMISSION_OUTSIDE_PLAN',
  ROLE_MANAGED_BY_SYSTEM: 'ROLE_MANAGED_BY_SYSTEM',
  ROLE_NOT_ASSIGNABLE: 'ROLE_NOT_ASSIGNABLE',
  USERS_LIMIT_REACHED: 'USERS_LIMIT_REACHED',
} as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[keyof typeof API_ERROR_CODES];

// 095 — chaves de `errors` que NÃO são mensagens por campo: o 422 da exclusão em
// massa de animais devolve `errors.blocked_uuids` (lista de uuids) e
// `errors.blocked_uuids_truncated` (boolean). `extractApiFieldErrorMessage` as
// ignora para nunca exibir um uuid como texto de toast.
// UT-000953: `code` (código estável dentro de `errors`) também não é mensagem por campo.
export const NON_FIELD_ERROR_KEYS = ['blocked_uuids', 'blocked_uuids_truncated', 'code'] as const;
