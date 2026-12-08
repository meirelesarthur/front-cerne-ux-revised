// src/services/v2/Signup/signup-public-service.ts
// -----------------------------------------------------------------------------
// Client HTTP DEDICADO e services das rotas PÚBLICAS do cadastro (F5) e do
// "esqueci a senha" público (UT-000899). Mesmo isolamento de
// `Subscription/subscription-public-service.ts`: NUNCA importa `@/services/api`
// (sem Sanctum, sem `withCredentials`, sem `X-Farm-Id`, sem interceptor que
// derrube a sessão por 401/403 de outra requisição). `API_URL` já inclui `/api/v1`.
// Segredos (senha, token) nunca são logados aqui.
// -----------------------------------------------------------------------------

import axios from 'axios';

import { installDevMocks } from '@/mocks/dev-api';

import { API_TIMEOUT, API_URL, IS_COOKIE_AUTH, IS_TOKEN_AUTH, WEB_CLIENT_TYPE } from '@/config/env';

import type {
  PasswordResetBody,
  SignupCheckoutSession,
  SignupCheckoutStatus,
  SignupCity,
  SignupCompleted,
  SignupConfirmed,
  SignupEnvelope,
  SignupLegal,
  SignupPayload,
  SignupProcessing,
  SignupResume,
  SignupSubmitted,
} from '@/@types/v2/Signup';

export const publicSignupApi = axios.create({
  baseURL: API_URL,
  timeout: API_TIMEOUT,
  headers: { Accept: 'application/json' },
});
// Só no front revisado (não portar): dados de demonstração quando não há backend. Fora desse modo não faz nada.
installDevMocks(publicSignupApi);

async function getSignupLegal(): Promise<SignupEnvelope<SignupLegal>> {
  const { data } = await publicSignupApi.get<SignupEnvelope<SignupLegal>>('/public/signup/legal');
  return data;
}

/** 202 neutro: a resposta é a mesma exista ou não o e-mail/documento. */
async function submitSignup(payload: SignupPayload): Promise<SignupEnvelope<SignupSubmitted>> {
  const { data } = await publicSignupApi.post<SignupEnvelope<SignupSubmitted>>(
    '/public/signup',
    payload
  );
  return data;
}

// O mesmo `POST /public/signup` devolve 201 com a sessão do Embedded Checkout (`clientSecret`,
// `claimToken`; o chamador guarda os dois SÓ em memória) ou 202 neutro (`SignupSubmitted`, sem
// sessão) quando o servidor está com `SIGNUP_CHECKOUT_ENABLED=false` e envia o link por e-mail.
async function startSignupCheckout(
  payload: SignupPayload
): Promise<SignupEnvelope<SignupCheckoutSession | SignupSubmitted>> {
  const { data } = await publicSignupApi.post<
    SignupEnvelope<SignupCheckoutSession | SignupSubmitted>
  >('/public/signup', payload);
  return data;
}

// `POST /public/signup/{uuid}/complete` — 200 `provisioned` + login; 202 `processing`; 410
// `SIGNUP_CLAIM_INVALID`; 409 `SIGNUP_PAYMENT_REFUNDED`. A resposta abre a sessão como o
// `/auth/login`: modo TOKEN manda `X-Client-Type: web` (Bearer no corpo); modo COOKIE usa
// `withCredentials` (o CSRF é obtido pelo chamador). O `claimToken` nunca é logado.
async function completeSignup(
  signupUuid: string,
  claimToken: string
): Promise<SignupEnvelope<SignupCompleted | SignupProcessing>> {
  const { data } = await publicSignupApi.post<SignupEnvelope<SignupCompleted | SignupProcessing>>(
    `/public/signup/${encodeURIComponent(signupUuid)}/complete`,
    { claimToken },
    {
      withCredentials: IS_COOKIE_AUTH,
      headers: IS_TOKEN_AUTH ? { 'X-Client-Type': WEB_CLIENT_TYPE } : undefined,
    }
  );
  return data;
}

// `POST /public/signup/{uuid}/status` (K-12): estado do pedido (`awaiting_payment`, `superseded`,
// `expired`, `paid`), sem efeito colateral. 410 `SIGNUP_CLAIM_INVALID`; 429 (limitador próprio).
// O `claimToken` nunca é logado.
async function getSignupCheckoutStatus(
  signupUuid: string,
  claimToken: string
): Promise<SignupEnvelope<SignupCheckoutStatus>> {
  const { data } = await publicSignupApi.post<SignupEnvelope<SignupCheckoutStatus>>(
    `/public/signup/${encodeURIComponent(signupUuid)}/status`,
    { claimToken }
  );
  return data;
}

// `POST /public/signup/resume` (K-27): troca o token do e-mail de lembrete pela seleção do plano (sem
// preço nem dado pessoal). Cada 200 consome um uso do token; 410 `SIGNUP_RESUME_INVALID` para qualquer
// falha do link; 429 no limitador. O token nunca é logado.
async function resumeSignupOrder(token: string): Promise<SignupEnvelope<SignupResume>> {
  const { data } = await publicSignupApi.post<SignupEnvelope<SignupResume>>(
    '/public/signup/resume',
    { token }
  );
  return data;
}

// `GET /public/signup/cities` (K-13): até 20 cidades da UF; `search` (2 a 60 caracteres) é opcional.
async function searchSignupCities(
  uf: string,
  search?: string
): Promise<SignupEnvelope<SignupCity[]>> {
  const { data } = await publicSignupApi.get<SignupEnvelope<SignupCity[]>>(
    '/public/signup/cities',
    { params: { uf, ...(search ? { search } : {}) } }
  );
  return data;
}

async function confirmSignup(token: string): Promise<SignupEnvelope<SignupConfirmed>> {
  const { data } = await publicSignupApi.post<SignupEnvelope<SignupConfirmed>>(
    '/public/signup/confirm',
    { token }
  );
  return data;
}

/** 202 neutro, sempre. */
async function resendSignupConfirmation(
  email: string
): Promise<SignupEnvelope<SignupSubmitted | null>> {
  const { data } = await publicSignupApi.post<SignupEnvelope<SignupSubmitted | null>>(
    '/public/signup/resend',
    { email }
  );
  return data;
}

/** `POST /public/password/forgot` — 202 neutro. Devolve a resposta axios (compatível com a tela atual). */
function forgotPasswordPublic(email: string) {
  return publicSignupApi.post<SignupEnvelope<unknown>>('/public/password/forgot', { email });
}

/** `POST /public/password/reset` — 200; 410 `PASSWORD_RESET_TOKEN_INVALID` (mensagem única). */
function resetPasswordPublic(body: PasswordResetBody) {
  return publicSignupApi.post<SignupEnvelope<unknown>>('/public/password/reset', body);
}

export {
  completeSignup,
  confirmSignup,
  forgotPasswordPublic,
  getSignupCheckoutStatus,
  getSignupLegal,
  resendSignupConfirmation,
  resetPasswordPublic,
  resumeSignupOrder,
  searchSignupCities,
  startSignupCheckout,
  submitSignup,
};
