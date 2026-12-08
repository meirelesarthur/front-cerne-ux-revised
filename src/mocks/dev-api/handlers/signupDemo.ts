// -----------------------------------------------------------------------------
// DEV MOCKS — CRIAR CONTA (cadastro público + checkout) de demonstração. 08/12/2026; NÃO PORTAR.
//
// As telas de `/criar-conta` vieram do front oficial como estão (ver
// docs/ux/funcionalidades/onboarding-criar-conta.md). Sem backend, estas rotas respondem o mínimo
// para o fluxo abrir e andar:
//   GET  /public/subscription/catalog      404 CATALOG_NOT_PUBLISHED → a tela usa o catálogo local
//                                          (o mesmo "seed" que o oficial usa nesse caso)
//   POST /public/subscription/quote        sem handler: a tela calcula o preço localmente
//   GET  /public/signup/legal              versões dos termos, sem captcha
//   GET  /public/billing/config            chave publicável FICTÍCIA (o Stripe não carrega com ela)
//   GET  /public/signup/cities             cidades por UF (lista curta)
//   POST /public/signup                    201 com sessão fictícia de checkout
//   POST /public/signup/{uuid}/status      awaiting_payment
//   POST /public/signup/{uuid}/complete    202 processing
//   POST /public/signup/resume             410 (link de retomada inválido)
//   POST /public/signup/confirm            201 trial_started
//   POST /public/signup/resend             202 neutro
//
// Limite conhecido: o formulário de pagamento é um iframe do Stripe (Embedded Checkout) e só
// aparece com chave e sessão reais. Nada aqui é dado real: chave, sessão e e-mails são inventados.
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import type {
  SignupCheckoutSession,
  SignupCity,
  SignupConfirmed,
  SignupLegal,
  SignupSubmitted,
} from '@/@types/v2/Signup';
import type { PublicBillingConfig } from '@/@types/v2/Billing';

const DEMO_SIGNUP_UUID = '00000000-0000-4000-8000-00000000c0de';

const LEGAL: SignupLegal = {
  terms: { version: 'demo-1', url: null },
  privacy: { version: 'demo-1', url: null },
  supportUrl: null,
  captcha: { enabled: false, siteKey: null },
};

const BILLING: PublicBillingConfig = {
  publishableKey: 'pk_test_demonstracao_sem_backend',
  currency: 'brl',
  trialEnabled: false,
  graceDays: 5,
};

// Códigos IBGE públicos; lista curta só para o seletor funcionar na demonstração.
const CITIES: SignupCity[] = [
  { ibge: '5103403', name: 'Cuiabá', uf: 'MT' },
  { ibge: '5107909', name: 'Sinop', uf: 'MT' },
  { ibge: '5107602', name: 'Rondonópolis', uf: 'MT' },
  { ibge: '5002704', name: 'Campo Grande', uf: 'MS' },
  { ibge: '5003702', name: 'Dourados', uf: 'MS' },
  { ibge: '5208707', name: 'Goiânia', uf: 'GO' },
  { ibge: '5218805', name: 'Rio Verde', uf: 'GO' },
  { ibge: '3550308', name: 'São Paulo', uf: 'SP' },
  { ibge: '3543402', name: 'Ribeirão Preto', uf: 'SP' },
  { ibge: '3170206', name: 'Uberlândia', uf: 'MG' },
  { ibge: '3106200', name: 'Belo Horizonte', uf: 'MG' },
  { ibge: '4106902', name: 'Curitiba', uf: 'PR' },
  { ibge: '4113700', name: 'Londrina', uf: 'PR' },
  { ibge: '4314902', name: 'Porto Alegre', uf: 'RS' },
  { ibge: '1721000', name: 'Palmas', uf: 'TO' },
  { ibge: '1100205', name: 'Porto Velho', uf: 'RO' },
  { ibge: '1501402', name: 'Belém', uf: 'PA' },
  { ibge: '2927408', name: 'Salvador', uf: 'BA' },
];

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

function parseBody(body: unknown): Record<string, any> {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, any>;
    } catch {
      return {};
    }
  }
  return (body as Record<string, any>) ?? {};
}

export const signupDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/public\/subscription\/catalog$/,
    handler: () => ({
      status: 404,
      asError: true,
      message: 'Catálogo não publicado (demonstração)',
      errors: { code: ['CATALOG_NOT_PUBLISHED'] },
    }),
  },
  { method: 'get', pattern: /^\/public\/signup\/legal$/, handler: () => ({ body: LEGAL }) },
  { method: 'get', pattern: /^\/public\/billing\/config$/, handler: () => ({ body: BILLING }) },
  {
    method: 'get',
    pattern: /^\/public\/signup\/cities$/,
    handler: ({ params }) => {
      const uf = String(params.uf ?? '').toUpperCase();
      const search = plain(String(params.search ?? ''));
      const body = CITIES.filter((c) => c.uf === uf && (!search || plain(c.name).includes(search)));
      return { body };
    },
  },
  {
    method: 'post',
    pattern: /^\/public\/signup$/,
    handler: ({ body }) => {
      const payload = parseBody(body);
      const cycle = payload?.selection?.billingCycle === 'annual' ? 'annual' : 'monthly';
      const month = Number(payload?.selection?.expectedTotalMonth) || 0;
      const session: SignupCheckoutSession = {
        signupUuid: DEMO_SIGNUP_UUID,
        claimToken: 'demo-claim-token',
        clientSecret: 'cs_test_demonstracao_sem_backend',
        expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        billingCycle: cycle,
        amountDueCents: Math.round(month * 100 * (cycle === 'annual' ? 12 : 1)),
        currency: 'brl',
      };
      return { status: 201, body: session };
    },
  },
  {
    method: 'post',
    pattern: /^\/public\/signup\/[^/]+\/status$/,
    handler: () => ({ body: { status: 'awaiting_payment' } }),
  },
  {
    method: 'post',
    pattern: /^\/public\/signup\/[^/]+\/complete$/,
    handler: () => ({ status: 202, body: { status: 'processing' } }),
  },
  {
    method: 'post',
    pattern: /^\/public\/signup\/resume$/,
    handler: () => ({ status: 410, asError: true, message: 'Link de retomada inválido (demonstração)' }),
  },
  {
    method: 'post',
    pattern: /^\/public\/signup\/confirm$/,
    handler: () => {
      const body: SignupConfirmed = {
        outcome: 'trial_started',
        email: 'conta@demonstracao.test',
        tenant: { uuid: DEMO_SIGNUP_UUID, name: 'Fazenda Demonstração', personType: 'pf' },
        trialSubscription: null,
        accessUntil: null,
        nextStep: null,
      };
      return { status: 201, body };
    },
  },
  {
    method: 'post',
    pattern: /^\/public\/signup\/resend$/,
    handler: () => {
      const body: SignupSubmitted = { emailHint: 'c***@demonstracao.test', expiresInHours: 24 };
      return { status: 202, body };
    },
  },
];
