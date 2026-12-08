// src/services/v2/Billing/billing-public-service.ts
// -----------------------------------------------------------------------------
// Rotas PÚBLICAS de cobrança do cadastro (sem Sanctum, sem `X-Farm-Id`). Reusa o client HTTP
// isolado do cadastro público (`publicSignupApi`): nunca importa `@/services/api`, para que um 401
// de outra requisição não derrube a sessão. `API_URL` já inclui `/api/v1`.
// -----------------------------------------------------------------------------

import type { PublicBillingConfig } from '@/@types/v2/Billing';
import type { SignupEnvelope } from '@/@types/v2/Signup';

import { publicSignupApi } from '../Signup/signup-public-service';

/** `GET /public/billing/config` → 200 `{publishableKey, currency, trialEnabled, graceDays}`; 503 `BILLING_UNAVAILABLE`. */
export async function getPublicBillingConfig(): Promise<SignupEnvelope<PublicBillingConfig>> {
  const { data } =
    await publicSignupApi.get<SignupEnvelope<PublicBillingConfig>>('/public/billing/config');
  return data;
}
