// src/pages/Onboarding/index.tsx
// -----------------------------------------------------------------------------
// Cadastro público `/criar-conta` (F5; UT-000898/899). Passos: Plano → Conta → Contratante →
// Pagamento (T955-F1: 4 passos; o "Confira seu e-mail" fica dentro do passo 4).
// T955-F2: o passo 4 é o Stripe Embedded Checkout; `onComplete` → `/complete` (polling)
// → login automático (`completeExternalLogin`) e a `PublicRoute` leva ao sistema. Porte do protótipo (front-cerne-ux-revised/src/pages/Onboarding)
// com as diferenças do contrato (109/CONTRATOS/FRONT-precificacao.md §F5):
//  - passo 1 reusa o configurador da contratação em modo `onboarding` (catálogo/cotação públicos);
//  - passo 3 sem e-mail de contato, celular obrigatório, CEP → cidade IBGE;
//  - passo 4 (pagamento): Embedded Checkout (sessão criada ao entrar no passo; "voltar e revisar"
//    reaproveita a sessão se nada mudou). A resposta do servidor decide: 201 → checkout; 202 (envio
//    por e-mail, `SIGNUP_CHECKOUT_ENABLED=false`) → "Confira seu e-mail" no próprio passo;
//  - aceite de termos/política com as versões de `GET /public/signup/legal`;
//  - honeypot `website` sempre `""`; envio por `signup-payload.ts`;
//  - 202 neutro → "Confira seu e-mail" no passo 4; 409 QUOTE_CHANGED → reconfirma; 422 → volta ao passo do campo;
//    422 CONSENT_VERSION_OUTDATED → recarrega `legal`; 429 → espera;
//  - rascunho em `sessionStorage` SEM senha (a senha fica só em memória); limpo após o 202;
//    M1: cópia em `localStorage` (24 h, só plano/nome/e-mail) para "Continuar de onde parou?" em outra aba
//    (`abandoned-draft.ts`); limpa ao concluir, ao "Começar de novo" e ao sair para o login;
//  - K-10: a etapa vive na URL (`?etapa=plano|conta|contratante|pagamento`). A URL é a fonte da
//    etapa exibida (limitada à última alcançável); avançar/voltar do navegador navega entre etapas
//    sem sair do cadastro e o componente continua montado (senha e sessão do checkout reaproveitadas);
//  - K-11: senha e aceite voltam preenchidos (só memória); 409 de identidade leva ao Contratante.
//  - K-27: `?retomar=<token>` (link do lembrete) troca o token pela seleção salva, recota pelo
//    catálogo atual e abre o configurador com o pedido; o token sai da URL (`replace`);
//  - K-04: depois de um 429 no envio, "Tentar de novo" aparece quando a espera termina.
// -----------------------------------------------------------------------------

import { Fragment, useEffect, useMemo, useRef, useState } from 'react';

import { Alert, Box, Flex, Link, Text } from '@chakra-ui/react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import ContratacaoPlano from '@/pages/Planos/Contratacao';
import { QUANTITY_CATALOG } from '@/pages/Planos/Contratacao/catalog';
import { summaryLines } from '@/pages/Planos/Contratacao/order';
import { formatBRL } from '@/pages/Planos/Contratacao/pricing';
import { fill } from '@/pages/Planos/Contratacao/text';
import { useSubscriptionCatalog } from '@/pages/Planos/Contratacao/useSubscriptionCatalog';

import { Button } from '@/components/Button';
import { PaymentSuccessOverlay } from '@/components/ui/PaymentSuccessOverlay';
import { StepIndicator } from '@/components/ui/StepIndicator';
import { SummaryGroup, SummaryPanel, SummaryRow, SummaryTotal } from '@/components/ui/SummaryPanel';

import { useAuth } from '@/hooks/useAuth';
import { useBrandLogo } from '@/hooks/useBrandLogo';
import { useLanguage } from '@/hooks/useLanguage';

import { resendSignupConfirmation } from '@/services/v2/Signup/signup-public-service';

import {
  clearAbandonedDraft,
  loadAbandonedDraft,
  saveAbandonedDraft,
  type AbandonedDraft,
} from './abandoned-draft';
import { RetryAfterButton } from './RetryAfterButton';
import { classifySignupError, formatWait, type SignupErrorKind } from './signup-errors';
import { buildSignupPayload, toDraft } from './signup-payload';
import { StepAccount } from './steps/StepAccount';
import { StepContractor } from './steps/StepContractor';
import { StepPayment, type PaymentCompletion } from './steps/StepPayment';
import { SupportLink } from './SupportLink';
import {
  DRAFT_KEY,
  EMPTY_DRAFT,
  ONBOARDING_STEPS,
  STEP_PARAM,
  STEP_SLUGS,
  stepFromSlug,
  type AccountData,
  type ContractorData,
  type OnboardingDraft,
  type OnboardingStep,
} from './types';
import { useBillingConfig } from './useBillingConfig';
import { useCheckoutLiveness, type SessionLoss } from './useCheckoutLiveness';
import { useCompleteSignup } from './useCompleteSignup';
import { RESUME_PARAM, useResumeOrder, type ResumeApplied } from './useResumeOrder';
import { useSignupLegal } from './useSignupLegal';
import { useStartCheckout } from './useStartCheckout';

import type { OnboardingOrder } from '@/pages/Planos/Contratacao/order';

const loadDraft = (): OnboardingDraft => {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return EMPTY_DRAFT;
    const parsed = JSON.parse(raw) as OnboardingDraft;
    // A senha não é persistida, então um rascunho além da conta volta ao passo da conta (a senha
    // precisa ser digitada de novo). Rascunhos antigos (`trial`/`email`, de antes dos 4 passos) e os
    // passos `contractor`/`payment` também voltam para `account`.
    const saved = parsed.step as string;
    const step: OnboardingStep = saved === 'plan' ? 'plan' : 'account';
    // LGPD: só plano, nome e e-mail são restaurados (mesmo que um rascunho antigo traga mais).
    return {
      ...EMPTY_DRAFT,
      step,
      // rascunho com GB Consult ou emissor adicional (não mais oferecidos) é descartado
      order:
        parsed.order && !parsed.order.consult && !parsed.order.modules?.some((m) => m.key === 'emi')
          ? parsed.order
          : null,
      account: parsed.account
        ? { name: parsed.account.name ?? '', email: parsed.account.email ?? '' }
        : null,
    };
  } catch {
    return EMPTY_DRAFT;
  }
};

// A aba já tem rascunho com plano (então a oferta de outra aba não faz sentido).
const tabHasDraftWithOrder = (): boolean => {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return !!raw && !!(JSON.parse(raw) as Partial<OnboardingDraft>).order;
  } catch {
    return false;
  }
};

interface QuoteChanged {
  previousTotal: number;
  newTotal: number | null;
}

const LOCALE_BY_LANGUAGE: Record<string, string> = { BR: 'pt-BR', US: 'en-US', ES: 'es-ES' };

// Botão sem `type` dentro de um <form> envia o formulário; `as="button"` não expõe `type` nos tipos.
const BUTTON_ATTRS = { type: 'button' } as Record<string, string>;

interface SubmittedState {
  emailHint: string;
  email: string;
  expiresInHours: number;
}

export default function Onboarding() {
  const logo = useBrandLogo();
  const { languageGB, languageInUse } = useLanguage();
  const text = languageGB.subscription.signup;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated, completeExternalLogin } = useAuth();

  const [draft, setDraft] = useState<OnboardingDraft>(loadDraft);
  const { order, account, contractor } = draft;
  /** Senha e confirmação: SÓ em memória (nunca no rascunho). */
  const [secret, setSecret] = useState<Pick<
    AccountData,
    'password' | 'passwordConfirmation'
  > | null>(null);

  const legal = useSignupLegal();
  // Aquece a chave pública do Stripe já no passo 1 (staleTime infinito).
  const billingConfig = useBillingConfig();
  const catalog = useSubscriptionCatalog();

  // M1: aba sem rascunho (nem link de retomada) + pedido abandonado em outra aba (<= 24 h) →
  // oferece "Continuar de onde parou?". Lido uma vez na abertura.
  const [abandoned, setAbandoned] = useState<AbandonedDraft | null>(() =>
    searchParams.get(RESUME_PARAM) || tabHasDraftWithOrder() ? null : loadAbandonedDraft()
  );
  /** Muda ao aplicar a oferta: o configurador (estado inicial) remonta com o pedido retomado. */
  const [planKey, setPlanKey] = useState(0);

  // K-27: token do link do lembrete, lido uma vez na abertura (sai da URL depois de usado).
  const [resumeToken] = useState(() => searchParams.get(RESUME_PARAM));
  const resume = useResumeOrder({
    token: resumeToken,
    catalog: catalog.data,
    catalogSettled: catalog.isSuccess || catalog.isError,
  });
  /** Pedido retomado já gravado no rascunho (o configurador só monta depois, com ele). */
  const [resumeSynced, setResumeSynced] = useState<ResumeApplied | null>(null);
  /** Aviso "os valores podem ter mudado" (some ao continuar). */
  const [resumeNotice, setResumeNotice] = useState(false);
  const resumeBlocking =
    resume.blocking || (resume.applied !== null && resume.applied !== resumeSynced);

  const [submitted, setSubmitted] = useState<SubmittedState | null>(null);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [quoteChanged, setQuoteChanged] = useState<QuoteChanged | null>(null);
  /** Token do Turnstile (só em memória; uso único, vence em ~5 min). */
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const lastContractor = useRef<ContractorData | null>(null);

  // T955-F2: sessão do checkout, falha ao criá-la e conclusão depois do pagamento.
  const checkout = useStartCheckout();
  const completeSignup = useCompleteSignup();
  const [checkoutError, setCheckoutError] = useState<SignupErrorKind['kind'] | null>(null);
  const [completion, setCompletion] = useState<PaymentCompletion | null>(null);
  /** K-12: a sessão desta janela foi substituída por outra janela (ou expirou). */
  const [sessionLoss, setSessionLoss] = useState<SessionLoss | null>(null);
  /** Login automático gravado: aguardando `isAuthenticated` para sair da tela. */
  const [provisioned, setProvisioned] = useState(false);
  /**
   * ON-1C (§8.1, D-ON-17): conta criada → celebração em tela cheia ANTES de gravar a sessão. A
   * sessão só é gravada no `onFinish` do overlay porque, com `isAuthenticated`, a `PublicRoute`
   * redireciona na hora e o overlay seria desmontado sem aparecer. O cookie de sessão já está ativo
   * no servidor; o dado de login fica só em memória (nunca em storage).
   */
  const [celebration, setCelebration] = useState<{ login: unknown } | null>(null);
  const celebrationFinished = useRef(false);
  /** 409 `SIGNUP_IDENTITY_UNAVAILABLE`: mostra o atalho "Esqueci minha senha" e a dica neutra. */
  const [identityConflict, setIdentityConflict] = useState(false);
  /** 429: o alerta traz o convite ao suporte (a mensagem já leva o tempo real de espera). */
  const [rateLimited, setRateLimited] = useState(false);
  /** 429 no envio: espera (s) e chave para reiniciar a contagem do "Tentar de novo". */
  const [rateRetry, setRateRetry] = useState<{ seconds: number | null; key: number } | null>(null);
  /** Versões de termos/política aceitas nesta sessão (só memória): a Conta volta com o aceite marcado. */
  const [acceptedLegal, setAcceptedLegal] = useState<{ terms: string; privacy: string } | null>(
    null
  );
  /** A sessão do checkout já foi pedida nesta entrada no passo 4. */
  const checkoutEntryStarted = useRef(false);

  // Rascunho em sessionStorage (LGPD: só plano, nome e e-mail); some após o 202.
  useEffect(() => {
    if (submitted || completion) {
      // 202 ou pagamento recebido: nada mais a retomar (a cópia de outra aba também some).
      clearAbandonedDraft();
      return;
    }
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(toDraft(draft)));
    } catch {
      /* rascunho é conveniência */
    }
    // M1: cópia com validade curta para retomar em outra aba (só plano, nome e e-mail).
    saveAbandonedDraft(toDraft(draft));
  }, [draft, submitted, completion]);

  function continueAbandoned() {
    if (!abandoned) return;
    const saved = abandoned;
    setAbandoned(null);
    setDraft((d) => ({ ...d, order: saved.order, account: saved.account }));
    setPlanKey((k) => k + 1);
    // Com nome/e-mail, vai direto à Conta (a senha precisa ser digitada de novo).
    if (saved.account) go('account');
  }

  function restartFromScratch() {
    clearAbandonedDraft();
    setAbandoned(null);
  }

  const patch = (p: Partial<OnboardingDraft>) => setDraft((d) => ({ ...d, ...p }));

  // K-27: pedido retomado (já recotado pelo catálogo atual) vira o pedido do rascunho.
  useEffect(() => {
    if (!resume.applied || resume.applied === resumeSynced) return;
    setDraft((d) => ({ ...d, order: resume.applied!.order }));
    setResumeNotice(resume.applied.changed);
    setResumeSynced(resume.applied);
  }, [resume.applied, resumeSynced]);

  // Só avança até onde os dados anteriores existem (fluxo linear).
  // Índice do último passo alcançável. O pagamento só abre com o contratante preenchido; a pessoa
  // pode voltar do 4 ao 3 (e aos anteriores) e revisar, e os dados em memória são mantidos.
  const contractorFilled = contractor.document.trim() !== '';
  const reached = useMemo(() => {
    if (order && account && secret && contractorFilled) return 3; // pagamento
    if (order && account && secret) return 2; // contratante
    if (order) return 1; // sem a senha (recarregou) → só até a conta
    return 0;
  }, [order, account, secret, contractorFilled]);
  // Cadastro enviado por e-mail (202): o passo 4 vira "Confira seu e-mail" e a navegação é encerrada.
  const done = draft.step === 'payment' && !!submitted;
  // Pagamento confirmado pelo Stripe: a navegação fica travada (a conta está sendo criada).
  const locked = done || completion !== null;

  // K-10: a etapa exibida é a da URL, limitada à última alcançável (recarregar ou colar um link
  // adiante cai na etapa permitida). Travado, fica onde está e o efeito abaixo desfaz o "voltar".
  const requestedStep = stepFromSlug(searchParams.get(STEP_PARAM)) ?? draft.step;
  const step: OnboardingStep = locked
    ? draft.step
    : ONBOARDING_STEPS[Math.min(ONBOARDING_STEPS.indexOf(requestedStep), reached)];
  const stepIndex = ONBOARDING_STEPS.indexOf(step);

  // Mantém a URL coerente com a etapa exibida (sem etapa, etapa inválida/adiante, travado).
  // K-27: o token já usado (ou recusado) sai da URL na mesma troca (`replace`, fora do histórico).
  useEffect(() => {
    const dropToken = resume.consumed && searchParams.has(RESUME_PARAM);
    if (searchParams.get(STEP_PARAM) === STEP_SLUGS[step] && !dropToken) return;
    const next = new URLSearchParams(searchParams);
    next.set(STEP_PARAM, STEP_SLUGS[step]);
    if (dropToken) next.delete(RESUME_PARAM);
    setSearchParams(next, { replace: true });
  }, [step, searchParams, setSearchParams, resume.consumed]);

  // Espelha a etapa no rascunho (persistência e etapa travada).
  useEffect(() => {
    if (!locked && draft.step !== step) setDraft((d) => ({ ...d, step }));
  }, [locked, step, draft.step]);

  // Navega para uma etapa: `push` (o voltar/avançar do navegador percorre as etapas). `replace` quando
  // travado ou quando a mudança vem de um erro do servidor (a entrada do pagamento que falhou não
  // deve ficar no histórico, senão o "voltar" refaz o envio).
  function go(key: OnboardingStep, mode: 'push' | 'replace' = 'push') {
    if (searchParams.get(STEP_PARAM) === STEP_SLUGS[key]) return;
    const next = new URLSearchParams(searchParams);
    next.set(STEP_PARAM, STEP_SLUGS[key]);
    setSearchParams(next, { replace: locked || mode === 'replace' });
  }

  const stepItems = ONBOARDING_STEPS.map((key) => ({ key, label: text.steps[key] }));
  const goTo = (key: OnboardingStep) => !locked && go(key);

  function clearFormError() {
    setFormError('');
    setIdentityConflict(false);
    setRateLimited(false);
    setRateRetry(null);
  }

  const supportUrl = legal.data?.supportUrl ?? null;

  function goToLogin(email?: string) {
    try {
      sessionStorage.removeItem(DRAFT_KEY);
      clearAbandonedDraft();
    } catch {
      /* ignore */
    }
    navigate(email ? `/login?email=${encodeURIComponent(email)}` : '/login');
  }

  // Cadastro enviado por e-mail ou pagamento recebido sem login automático: o login já vem com o e-mail.
  function leaveToLogin() {
    goToLogin(submitted?.email ?? (completion ? account?.email : undefined));
  }

  function clearSecrets() {
    try {
      sessionStorage.removeItem(DRAFT_KEY);
      clearAbandonedDraft();
    } catch {
      /* ignore */
    }
    setSecret(null);
    setAcceptedLegal(null);
    setCaptchaToken(null);
  }

  // Corpo do `POST /public/signup` (201 checkout ou 202 e-mail).
  function buildPayloadFor(data: ContractorData, expectedTotalMonth?: number) {
    if (!order || !account || !secret || !legal.data) return null;
    const captchaOn = !!legal.data.captcha?.enabled;
    return buildSignupPayload({
      order,
      catalogVersion: catalog.data?.version,
      expectedTotalMonth,
      account: { ...account, ...secret },
      contractor: data,
      captchaToken: captchaOn ? (captchaToken ?? undefined) : undefined,
      consents: {
        termsVersion: legal.data.terms.version,
        privacyVersion: legal.data.privacy.version,
        marketing: draft.marketing,
      },
    });
  }

  // Erros do `POST /public/signup`.
  function handleSubmitError(failure: SignupErrorKind, expectedTotalMonth?: number) {
    if (!order) return;
    switch (failure.kind) {
      case 'quote_changed':
        setQuoteChanged({
          previousTotal: expectedTotalMonth ?? order.totalMonth,
          newTotal: failure.newTotalMonth,
        });
        break;
      case 'modules_unavailable':
        setFormError(text.errors.modules);
        go('plan', 'replace');
        break;
      case 'captcha_failed':
        // Token recusado/vencido/usado: reinicia o widget e volta à conta.
        setCaptchaToken(null);
        setCaptchaResetKey((k) => k + 1);
        setServerErrors({ captchaToken: text.account.errors.captchaFailed });
        setFormError(text.account.errors.captchaFailed);
        go('account', 'replace');
        break;
      case 'consent_outdated':
        void legal.refetch();
        setServerErrors({ 'consents.termsVersion': text.errors.consentOutdated });
        setFormError(text.errors.consentOutdated);
        go('account', 'replace');
        break;
      case 'validation':
        setServerErrors(failure.fields);
        go(failure.step, 'replace');
        break;
      case 'identity_unavailable':
        // Mesma mensagem para e-mail e documento, sem dizer qual dos dois (P-SA-04). D-111-05: leva
        // ao Contratante (o caso mais comum é o documento); a dica cita as duas etapas. Senha e
        // aceite continuam em memória, então a Conta volta preenchida.
        setFormError(text.errors.identityUnavailable);
        setIdentityConflict(true);
        go('contractor', 'replace');
        break;
      case 'already_paid':
        // Já existe um pedido pago para este e-mail (outra aba): a conta nasce pelo servidor.
        goToLogin(account?.email);
        break;
      case 'billing_unavailable':
        // A tela do pagamento mostra "pagamento indisponível agora" com o suporte.
        break;
      case 'rate_limited':
        // K-04: o tempo real vem do servidor; sem ele, o texto genérico de antes.
        if (failure.retryAfterSeconds !== null) {
          const waitMessage =
            failure.limitScope === 'email'
              ? text.errors.rateLimitedWaitEmail
              : failure.limitScope === 'document'
                ? text.errors.rateLimitedWaitDocument
                : text.errors.rateLimitedWait;
          setFormError(
            fill(waitMessage, {
              time: formatWait(
                failure.retryAfterSeconds,
                LOCALE_BY_LANGUAGE[languageInUse ?? 'BR'] ?? 'pt-BR'
              ),
            })
          );
          setRateLimited(true);
        } else {
          setFormError(text.errors.rateLimited);
        }
        setRateRetry((prev) => ({ seconds: failure.retryAfterSeconds, key: (prev?.key ?? 0) + 1 }));
        break;
      case 'catalog_unavailable':
        setFormError(text.errors.catalogUnavailable);
        break;
      case 'unavailable':
        setFormError(text.errors.unavailable);
        break;
      default:
        setFormError(text.errors.generic);
    }
  }

  // Cria (ou reaproveita) a sessão do Embedded Checkout ao entrar no passo 4. O `captchaToken` é de
  // uso único: consumido por um POST novo, reinicia o widget da conta. Resposta 202 (envio por
  // e-mail): limpa rascunho e senha e mostra "Confira seu e-mail".
  async function startCheckout(expectedTotalMonth?: number) {
    if (!order || !account || !secret || !legal.data) return;
    const payload = buildPayloadFor(contractor, expectedTotalMonth);
    if (!payload) return;
    const captchaOn = !!legal.data.captcha?.enabled;

    clearFormError();
    setServerErrors({});
    setQuoteChanged(null);
    setCheckoutError(null);

    if (!checkout.findReusable(payload) && captchaOn && !captchaToken) {
      // CAPTCHA ligado e sem token válido (ex.: já usado numa sessão anterior): volta à conta.
      setServerErrors({ captchaToken: text.account.errors.captcha });
      go('account', 'replace');
      return;
    }
    lastContractor.current = contractor;

    try {
      const result = await checkout.start(payload);
      if (result.kind === 'email') {
        try {
          sessionStorage.removeItem(DRAFT_KEY);
          clearAbandonedDraft();
        } catch {
          /* ignore */
        }
        setSecret(null);
        setAcceptedLegal(null);
        setCaptchaToken(null);
        setSubmitted({
          emailHint: result.submitted.emailHint ?? '',
          email: account.email,
          expiresInHours: result.submitted.expiresInHours ?? 24,
        });
        return;
      }
      if (!result.reused && captchaOn) {
        setCaptchaToken(null);
        setCaptchaResetKey((k) => k + 1);
      }
    } catch (error) {
      const failure = classifySignupError(error);
      setCheckoutError(failure.kind);
      handleSubmitError(failure, expectedTotalMonth);
    }
  }

  // Entrou no passo 4 com tudo pronto: pede/reaproveita a sessão uma vez por entrada.
  // Saiu do passo: desmonta o checkout (a sessão fica em cache para "voltar e revisar").
  const checkoutReady =
    !!order &&
    !!account &&
    !!secret &&
    !!legal.data &&
    !!billingConfig.data?.publishableKey &&
    !submitted &&
    completion === null;
  useEffect(() => {
    if (step !== 'payment') {
      checkoutEntryStarted.current = false;
      checkout.release();
      setCheckoutError(null);
      return;
    }
    // Com a sessão perdida (K-12), recomeçar é escolha da pessoa ("Pagar com o pedido desta janela").
    if (checkoutEntryStarted.current || !checkoutReady || sessionLoss) return;
    checkoutEntryStarted.current = true;
    void startCheckout();
  }, [step, checkoutReady]);

  // K-12 / D-111-03: consulta o servidor ao voltar o foco, a cada 30 s, no aviso de outra aba e no
  // vencimento. Substituída/expirada: desmonta o checkout, esquece a sessão e mostra o aviso.
  useCheckoutLiveness({
    session: checkout.session,
    enabled: step === 'payment' && !submitted && completion === null && !celebration,
    onLost: (kind) => {
      checkout.discard();
      setSessionLoss(kind);
    },
  });

  // "Pagar com o pedido desta janela": sessão nova com o pedido desta aba (substitui a da outra).
  function resumeCheckout() {
    setSessionLoss(null);
    checkout.discard();
    checkoutEntryStarted.current = true;
    void startCheckout();
  }

  // Tentar de novo depois de uma falha ao criar a sessão.
  function retryCheckout() {
    void startCheckout();
  }

  // `onComplete` do Embedded Checkout: confirma no servidor e abre a sessão (login automático).
  async function handleCheckoutComplete() {
    const session = checkout.session;
    setCompletion('confirming');
    if (!session) {
      setCompletion('timeout');
      return;
    }
    const result = await completeSignup.complete(session.signupUuid, session.claimToken);
    switch (result.kind) {
      case 'provisioned':
        checkout.discard();
        clearSecrets();
        // celebração primeiro; a sessão é gravada em `enterAfterCelebration` (onFinish do overlay)
        celebrationFinished.current = false;
        setCelebration({ login: result.data.login });
        break;
      case 'refunded':
        checkout.discard();
        clearSecrets();
        setCompletion('refunded');
        break;
      case 'cancelled':
        break;
      default:
        // `timeout` ou `invalid` (410): o pagamento foi recebido; a conta chega por e-mail/login.
        checkout.discard();
        clearSecrets();
        setCompletion('timeout');
    }
  }

  // Fim da celebração: grava a sessão. A `PublicRoute` leva ao sistema assim que `isAuthenticated`
  // propaga; o aviso para confirmar o e-mail é o banner da T954/955-F3.
  async function enterAfterCelebration() {
    if (!celebration || celebrationFinished.current) return;
    celebrationFinished.current = true;
    try {
      await completeExternalLogin(celebration.login);
      setProvisioned(true);
    } catch {
      setCelebration(null);
      setCompletion('timeout');
    }
  }

  // Sessão gravada e propagada: sai do cadastro (a `PublicRoute` já redireciona; isto garante).
  useEffect(() => {
    if (provisioned && isAuthenticated) navigate('/', { replace: true });
  }, [provisioned, isAuthenticated, navigate]);

  function confirmNewQuote() {
    if (!quoteChanged || quoteChanged.newTotal === null || !lastContractor.current || !order)
      return;
    const newTotal = quoteChanged.newTotal;
    patch({ order: { ...order, totalMonth: newTotal } });
    void startCheckout(newTotal);
  }

  const sm = languageGB.subscription.summary;
  const sizeText = order
    ? order.unit === 'mix'
      ? `${order.size.toLocaleString('pt-BR')} cab · ${(order.sizeHa ?? 0).toLocaleString('pt-BR')} ha`
      : `${order.size.toLocaleString('pt-BR')} ${order.unit === 'cab' ? 'cab' : 'ha'}`
    : '';

  // K-05: as mesmas linhas do configurador (plano, base, adicionais, acessos, extras, módulos),
  // todas do pedido, fechando com o total. No anual, a soma mensal e o equivalente a 10 meses.
  const orderSummary = order ? summaryLines(order) : null;
  const extrasLine = orderSummary?.lines.find((l) => l.kind === 'extraSeats');
  const summary = order && orderSummary && (
    <SummaryPanel title={text.summary.title}>
      <SummaryGroup title={sm.plan}>
        <SummaryRow label={sm.size} value={sizeText} />
        <SummaryRow label={sm.plan} value={order.plan} />
        <SummaryRow label={sm.baseValue} value={formatBRL(order.base)} />
        {order.addons?.map((a) => {
          const word = a.measure === 'cab' ? 'cab' : 'ha';
          return (
            <Fragment key={a.measure}>
              <SummaryRow
                label={fill(sm.qtyIncluded, { word })}
                value={`${a.included.toLocaleString('pt-BR')} ${word}`}
                tone="included"
              />
              {a.blocks > 0 && (
                <SummaryRow
                  label={fill(sm.qtyAddon, {
                    word,
                    blocks: a.blocks.toLocaleString('pt-BR'),
                    block: a.blockSize.toLocaleString('pt-BR'),
                  })}
                  value={`+ ${formatBRL(a.total)}`}
                  tone="added"
                />
              )}
              <SummaryRow
                label={fill(sm.qtyContracted, { word })}
                value={`${a.contracted.toLocaleString('pt-BR')} ${word}`}
              />
            </Fragment>
          );
        })}
      </SummaryGroup>
      <SummaryGroup title={sm.accesses}>
        <SummaryRow label={sm.contracted} value={String(order.users)} />
        <SummaryRow
          label={sm.includedInPlan}
          value={
            Number.isFinite(order.seatsIncluded)
              ? String(order.seatsIncluded)
              : languageGB.subscription.overview.unlimitedShort
          }
          tone="included"
        />
        {extrasLine && extrasLine.kind === 'extraSeats' ? (
          <SummaryRow
            label={`${sm.extras}: ${extrasLine.count} × ${formatBRL(extrasLine.unitPrice)}`}
            value={`+ ${formatBRL(extrasLine.amount)}`}
            tone="added"
          />
        ) : (
          <SummaryRow label={sm.extras} value={sm.none} />
        )}
      </SummaryGroup>
      {order.modules.length > 0 && (
        <SummaryGroup title={sm.modules}>
          {order.modules.map((m) => (
            <SummaryRow key={m.key} label={m.name} value={`+ ${formatBRL(m.price)}`} tone="added" />
          ))}
        </SummaryGroup>
      )}
      {order.billing === 'annual' && (
        <>
          <SummaryRow
            label={text.summary.annualMonthlySum}
            value={formatBRL(orderSummary.monthSum)}
          />
          <SummaryRow
            label={fill(text.summary.annualEquivalent, { n: QUANTITY_CATALOG.annualBilledMonths })}
            value={formatBRL(order.chargeNow)}
          />
        </>
      )}
      <SummaryTotal
        label={text.summary.dueNow}
        value={formatBRL(order.chargeNow)}
        hint={order.billing === 'annual' ? text.summary.cycleAnnual : text.summary.cycleMonthly}
      />
    </SummaryPanel>
  );

  const heading: Record<Exclude<OnboardingStep, 'plan'>, { title: string; subtitle?: string }> = {
    account: { title: text.account.title, subtitle: text.account.subtitle },
    contractor: { title: text.contractor.title, subtitle: text.contractor.subtitle },
    payment: done
      ? { title: text.email.title }
      : { title: text.payment.title, subtitle: text.payment.subtitle },
  };

  function body() {
    if (step === 'account') {
      return (
        <StepAccount
          initial={account}
          initialMarketing={draft.marketing}
          initialSecret={secret}
          initialAccepted={
            !!acceptedLegal &&
            acceptedLegal.terms === legal.data?.terms.version &&
            acceptedLegal.privacy === legal.data?.privacy.version
          }
          legal={{
            data: legal.data,
            isLoading: legal.isLoading,
            isError: legal.isError,
            refetch: () => void legal.refetch(),
          }}
          serverErrors={serverErrors}
          captchaResetKey={captchaResetKey}
          onDraftChange={(accountDraft) => patch({ account: accountDraft })}
          onSubmit={(data, consents) => {
            clearFormError();
            setCaptchaToken(consents.captchaToken ?? null);
            setSecret({ password: data.password, passwordConfirmation: data.passwordConfirmation });
            setAcceptedLegal(
              legal.data
                ? { terms: legal.data.terms.version, privacy: legal.data.privacy.version }
                : null
            );
            setServerErrors({});
            patch({
              account: { name: data.name, email: data.email },
              marketing: consents.marketing,
            });
            go('contractor');
          }}
        />
      );
    }
    if (step === 'contractor') {
      return (
        <StepContractor
          initial={contractor}
          defaultContactName={account?.name ?? ''}
          serverErrors={serverErrors}
          submitting={false}
          onSubmit={(data) => {
            // Só guarda e avança: o envio acontece no passo 4 (checkout; 202 → e-mail).
            clearFormError();
            setServerErrors({});
            patch({ contractor: data });
            go('payment');
          }}
        />
      );
    }
    if (step === 'payment' && order) {
      return (
        <>
          {quoteChanged && !submitted && (
            <Alert.Root
              status="warning"
              borderRadius="md"
              mb={4}
              data-testid="signup-quote-changed"
            >
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>{text.errors.quoteChangedTitle}</Alert.Title>
                <Alert.Description>
                  {text.errors.quoteChangedBody
                    .replace('{prev}', formatBRL(quoteChanged.previousTotal))
                    .replace(
                      '{next}',
                      quoteChanged.newTotal === null ? '—' : formatBRL(quoteChanged.newTotal)
                    )}
                </Alert.Description>
                <Flex gap={3} mt={3} wrap="wrap">
                  <Button
                    type="button"
                    title={text.errors.quoteChangedConfirm}
                    disabled={quoteChanged.newTotal === null || checkout.isStarting}
                    onClick={confirmNewQuote}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    title={text.errors.quoteChangedReview}
                    onClick={() => {
                      setQuoteChanged(null);
                      go('plan');
                    }}
                  />
                </Flex>
              </Alert.Content>
            </Alert.Root>
          )}
          <StepPayment
            billingConfig={{
              isLoading: billingConfig.isLoading,
              isError: billingConfig.isError,
              refetch: () => void billingConfig.refetch(),
              publishableKey: billingConfig.data?.publishableKey ?? null,
            }}
            supportUrl={supportUrl}
            submitted={submitted}
            onResend={async (email) => {
              await resendSignupConfirmation(email);
            }}
            onEnter={leaveToLogin}
            checkout={{
              clientSecret: checkout.session?.clientSecret ?? null,
              isStarting: checkout.isStarting,
              error: checkoutError,
            }}
            completion={completion}
            onCheckoutComplete={() => void handleCheckoutComplete()}
            onCheckoutRetry={retryCheckout}
            sessionLoss={sessionLoss}
            onResume={resumeCheckout}
          />
        </>
      );
    }
    return null;
  }

  return (
    <Flex direction="column" minH="100vh" bg="bg.subtle">
      {celebration && (
        <PaymentSuccessOverlay
          title={text.success.title}
          subtitle={text.success.subtitle}
          createdLabel={text.success.created}
          enteringLabel={text.success.entering}
          onFinish={() => void enterAfterCelebration()}
        />
      )}
      <Flex
        as="header"
        align="center"
        justify="space-between"
        px={{ base: 4, md: 8 }}
        h="64px"
        bg="cardBG"
        borderBottomWidth="1px"
        borderColor="border.muted"
      >
        <img src={logo} alt="GB Cerne" style={{ height: 32, width: 'auto' }} />
        <Flex align="center" gap={2} fontSize="sm">
          <Text color="fg.muted">{text.haveAccount}</Text>
          <Text
            as="button"
            {...BUTTON_ATTRS}
            fontSize="inherit"
            fontWeight="semibold"
            color="linkAccent"
            onClick={leaveToLogin}
          >
            {text.enter}
          </Text>
        </Flex>
      </Flex>

      <Box w="full" maxW="1200px" mx="auto" px={{ base: 4, md: 8 }} py={6} flex={1}>
        <Box
          mb={6}
          bg="cardBG"
          borderWidth="1px"
          borderColor="border.muted"
          borderRadius="2xl"
          px={{ base: 4, md: 6 }}
          py={3}
        >
          <StepIndicator<OnboardingStep>
            idPrefix="signup"
            spread
            compactOnMobile
            ariaLabel={text.title}
            steps={stepItems}
            value={step}
            onChange={goTo}
            isStepDisabled={(k) => locked || ONBOARDING_STEPS.indexOf(k) > reached}
          />
        </Box>

        {formError && (
          <Alert.Root
            status="error"
            borderRadius="md"
            mb={4}
            role="alert"
            data-testid="signup-form-error"
          >
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>{formError}</Alert.Title>
              {identityConflict && (
                <Alert.Description data-testid="signup-identity-hint">
                  {text.errors.identityUnavailableHint}
                </Alert.Description>
              )}
              {rateLimited && (
                <Alert.Description data-testid="signup-rate-limited-support">
                  {supportUrl ? (
                    <Link
                      href={supportUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      color="linkAccent"
                      fontWeight="semibold"
                    >
                      {text.errors.rateLimitedSupport}
                    </Link>
                  ) : (
                    text.errors.rateLimitedSupport
                  )}
                </Alert.Description>
              )}
              {rateRetry && (
                <Box mt={3}>
                  <RetryAfterButton
                    key={rateRetry.key}
                    waitSeconds={rateRetry.seconds}
                    label={text.errors.retry}
                    onRetry={() => void startCheckout()}
                    testId="signup-rate-retry"
                  />
                </Box>
              )}
              {identityConflict && (
                <Text
                  as="button"
                  {...BUTTON_ATTRS}
                  mt={2}
                  fontSize="sm"
                  fontWeight="semibold"
                  color="linkAccent"
                  textAlign="left"
                  data-testid="signup-identity-forgot"
                  onClick={() => navigate('/forgot-password')}
                >
                  {text.errors.identityForgot}
                </Text>
              )}
            </Alert.Content>
          </Alert.Root>
        )}

        {step === 'plan' ? (
          <>
            <Box mb={4}>
              <Text as="h1" fontSize="2xl" fontWeight="bold">
                {text.plan.heading}
              </Text>
              <Text color="fg.muted">{text.plan.sub}</Text>
            </Box>
            {resumeNotice && (
              <Alert.Root status="warning" borderRadius="md" mb={4} data-testid="resume-changed">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>{text.resume.catalogChanged}</Alert.Title>
                </Alert.Content>
              </Alert.Root>
            )}
            {resume.outcome === 'invalid' && (
              <Alert.Root status="info" borderRadius="md" mb={4} data-testid="resume-invalid">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>{text.resume.invalid}</Alert.Title>
                </Alert.Content>
              </Alert.Root>
            )}
            {(resume.outcome === 'rate_limited' || resume.outcome === 'failed') && (
              <Alert.Root status="warning" borderRadius="md" mb={4} data-testid="resume-failed">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>
                    {resume.outcome === 'failed'
                      ? text.resume.failed
                      : resume.retryAfterSeconds !== null
                        ? fill(text.errors.rateLimitedWait, {
                            time: formatWait(
                              resume.retryAfterSeconds,
                              LOCALE_BY_LANGUAGE[languageInUse ?? 'BR'] ?? 'pt-BR'
                            ),
                          })
                        : text.errors.rateLimited}
                  </Alert.Title>
                  <Box mt={3}>
                    <RetryAfterButton
                      key={resume.failureKey}
                      waitSeconds={
                        resume.outcome === 'rate_limited' ? resume.retryAfterSeconds : null
                      }
                      label={text.errors.retry}
                      onRetry={resume.retry}
                      testId="resume-retry"
                    />
                  </Box>
                </Alert.Content>
              </Alert.Root>
            )}
            {abandoned && !resumeBlocking && (
              <Alert.Root status="info" borderRadius="md" mb={4} data-testid="signup-abandoned">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>{text.resume.abandonedTitle}</Alert.Title>
                  <Alert.Description>{text.resume.abandonedBody}</Alert.Description>
                  <Flex gap={3} mt={3} wrap="wrap" align="center">
                    <Button
                      type="button"
                      title={text.resume.abandonedContinue}
                      onClick={continueAbandoned}
                      data-testid="signup-abandoned-continue"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      title={text.resume.abandonedRestart}
                      onClick={restartFromScratch}
                      data-testid="signup-abandoned-restart"
                    />
                  </Flex>
                </Alert.Content>
              </Alert.Root>
            )}
            {resumeBlocking ? (
              <Text color="fg.muted" role="status" data-testid="resume-loading">
                {text.resume.loading}
              </Text>
            ) : (
              <ContratacaoPlano
                key={planKey}
                onboarding={{
                  initialOrder: draft.order ?? undefined,
                  continueLabel: text.plan.continue,
                  onContinue: (o: OnboardingOrder) => {
                    clearFormError();
                    setResumeNotice(false);
                    setAbandoned(null);
                    patch({ order: o });
                    go('account');
                  },
                }}
              />
            )}
          </>
        ) : (
          <Flex
            direction={{ base: 'column', lg: 'row' }}
            gap={6}
            align="stretch"
            maxW={done ? '640px' : undefined}
            mx={done ? 'auto' : undefined}
          >
            <Box
              flex={1}
              minW={0}
              bg="cardBG"
              borderWidth="1px"
              borderColor="border.muted"
              borderRadius="2xl"
              p={{ base: 5, md: 8 }}
            >
              <Text as="h1" fontSize="2xl" fontWeight="bold">
                {heading[step as Exclude<OnboardingStep, 'plan'>].title}
              </Text>
              {heading[step as Exclude<OnboardingStep, 'plan'>].subtitle ? (
                <Text color="fg.muted" mb={5}>
                  {heading[step as Exclude<OnboardingStep, 'plan'>].subtitle}
                </Text>
              ) : (
                <Box mb={5} />
              )}
              {body()}
              {stepIndex > 0 && !locked && (
                <Text
                  as="button"
                  {...BUTTON_ATTRS}
                  mt={4}
                  fontSize="sm"
                  color="fg.muted"
                  onClick={() => goTo(ONBOARDING_STEPS[stepIndex - 1])}
                >
                  ← {text.back}
                </Text>
              )}
            </Box>
            {!done && summary && (
              <Box
                w={{ base: 'full', lg: '360px' }}
                flexShrink={0}
                borderRadius="2xl"
                overflow="hidden"
              >
                {summary}
              </Box>
            )}
          </Flex>
        )}

        {!done && completion === null && (
          <Box mt={6}>
            <SupportLink url={supportUrl} />
          </Box>
        )}
      </Box>
    </Flex>
  );
}
