// src/services/v2/Subscription/subscription-public-service.ts
// -----------------------------------------------------------------------------
// Client HTTP DEDICADO + service das rotas PÚBLICAS do catálogo comercial
// (UT-000893/894, 109/CONTRATOS/ARQUITETURA-catalogo-assinatura.md §4.1–§4.3,
// F3 de FRONT-precificacao.md §4.1). Mesmo padrão de isolamento de
// `Budgets/budget-public-service.ts`:
//
// ⚠️ ISOLAMENTO — este arquivo NUNCA importa `@/services/api`,
// `@/services/api-instances`, `AuthContext`, `useAuth` nem store de fazenda.
// As rotas são públicas (sem Sanctum, sem `X-Farm-Id`, sem permissão): o
// `publicApi` abaixo é criado do zero, SEM `withCredentials` e SEM interceptor,
// para que um 401/403 de outra requisição da sessão nunca afete a simulação.
// Também é a base do cadastro público (`/criar-conta`, F5), onde não há sessão.
//
//   GET  /public/subscription/catalog → ApiCatalog (404 `CATALOG_NOT_PUBLISHED`
//                                       quando não há versão publicada)
//   POST /public/subscription/quote   → ApiQuote (sem efeito colateral)
//
// `API_URL` já inclui `/api/v1` — os paths abaixo NÃO repetem o prefixo.
// 429 (limitador `subscription-public`) é tratado pelo chamador; sem retry aqui.
// -----------------------------------------------------------------------------

import axios from 'axios';

import { installDevMocks } from '@/mocks/dev-api';

import { API_TIMEOUT, API_URL } from '@/config/env';

import type {
  ApiCatalog,
  ApiCatalogMeta,
  ApiEnvelope,
  ApiQuote,
  QuoteRequestBody,
} from '@/@types/v2/Subscription';

const publicApi = axios.create({
  baseURL: API_URL,
  timeout: API_TIMEOUT,
  headers: {
    Accept: 'application/json',
  },
});
// Só no front revisado (não portar): dados de demonstração quando não há backend. Fora desse modo não faz nada.
installDevMocks(publicApi);

async function getPublicCatalog(): Promise<ApiEnvelope<ApiCatalog, ApiCatalogMeta | null>> {
  const { data } = await publicApi.get<ApiEnvelope<ApiCatalog, ApiCatalogMeta | null>>(
    '/public/subscription/catalog'
  );
  return data;
}

async function postPublicQuote(body: QuoteRequestBody): Promise<ApiEnvelope<ApiQuote>> {
  const { data } = await publicApi.post<ApiEnvelope<ApiQuote>>('/public/subscription/quote', body);
  return data;
}

export { getPublicCatalog, postPublicQuote };
