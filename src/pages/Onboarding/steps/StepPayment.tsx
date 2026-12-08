// src/pages/Onboarding/steps/StepPayment.tsx
// Passo 4 "Pagamento" (ARQUITETURA-stripe-fase-a §13).
//  - Resposta 202 do servidor (envio por e-mail, `SIGNUP_CHECKOUT_ENABLED=false`): no mesmo passo, o
//    conteúdo do `StepCheckEmail` (dica do e-mail, reenvio com espera).
//  - Resposta 201: Stripe Embedded Checkout (`EmbeddedCheckoutProvider key={clientSecret}` +
//    `EmbeddedCheckout`). A sessão nasce na tela (`useStartCheckout`); aqui só o estado da
//    configuração pública, o carregamento da sessão, o erro com "Tentar de novo" e as telas
//    posteriores ao pagamento (`PaymentConfirming`, `PaymentFallback`). `onComplete` avisa a tela,
//    que repete `POST /public/signup/{uuid}/complete` e abre a sessão.
// Nenhum dado de cartão passa pelo nosso código: o formulário é um iframe do Stripe (PCI SAQ A).
// -----------------------------------------------------------------------------

import { useMemo, useRef } from 'react';

import { Alert, Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js';

import { getStripePromise } from '@/lib/stripe';

import { Button } from '@/components/Button';

import { useLanguage } from '@/hooks/useLanguage';

import { StepCheckEmail } from './StepCheckEmail';

import { PaymentConfirming } from '../PaymentConfirming';
import { PaymentFallback, type PaymentFallbackKind } from '../PaymentFallback';

import type { SignupErrorKind } from '../signup-errors';
import type { SessionLoss } from '../useCheckoutLiveness';

export interface BillingConfigState {
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
  /** Chave publicável (`pk_*`) de `GET /public/billing/config`. */
  publishableKey?: string | null;
}

/** Sessão do Embedded Checkout, só em memória. */
export interface CheckoutViewState {
  clientSecret: string | null;
  isStarting: boolean;
  /** Falha ao criar a sessão (`null` = sem falha). `quote_changed` tem alerta próprio na tela. */
  error: SignupErrorKind['kind'] | null;
}

/** Depois do `onComplete`: confirmando, ou fim sem login automático. */
export type PaymentCompletion = 'confirming' | PaymentFallbackKind;

/** Cadastro enviado por e-mail (resposta 202). */
export interface EmailSubmitted {
  emailHint: string;
  email: string;
  expiresInHours: number;
}

interface Props {
  billingConfig: BillingConfigState;
  supportUrl: string | null | undefined;
  /** Cadastro já enviado (202) → "Confira seu e-mail". */
  submitted: EmailSubmitted | null;
  onResend: (email: string) => Promise<void>;
  onEnter: () => void;
  checkout: CheckoutViewState;
  completion: PaymentCompletion | null;
  /** `onComplete` do Embedded Checkout (pagamento confirmado pelo Stripe). */
  onCheckoutComplete: () => void;
  onCheckoutRetry: () => void;
  /** K-12: a sessão desta janela foi substituída por outra janela ou expirou. */
  sessionLoss?: SessionLoss | null;
  /** Descarta a sessão perdida e cria uma nova com o pedido desta janela. */
  onResume?: () => void;
}

export function StepPayment({
  billingConfig,
  supportUrl,
  submitted,
  onResend,
  onEnter,
  checkout,
  completion,
  onCheckoutComplete,
  onCheckoutRetry,
  sessionLoss = null,
  onResume,
}: Props) {
  const { languageGB } = useLanguage();
  const t = languageGB.subscription.signup.payment;

  const publishableKey = billingConfig.publishableKey ?? '';
  const stripePromise = useMemo(
    () => (publishableKey ? getStripePromise(publishableKey) : null),
    [publishableKey]
  );
  // `options` do Embedded Checkout não pode mudar depois de montado: o `onComplete` fica estável e
  // lê sempre a versão mais recente do callback.
  const onCompleteRef = useRef(onCheckoutComplete);
  onCompleteRef.current = onCheckoutComplete;
  const options = useMemo(
    () =>
      checkout.clientSecret
        ? { clientSecret: checkout.clientSecret, onComplete: () => onCompleteRef.current() }
        : null,
    [checkout.clientSecret]
  );

  if (submitted) {
    return (
      <StepCheckEmail
        emailHint={submitted.emailHint}
        email={submitted.email}
        expiresInHours={submitted.expiresInHours}
        supportUrl={supportUrl}
        onResend={onResend}
        onEnter={onEnter}
      />
    );
  }

  if (completion === 'confirming') return <PaymentConfirming />;
  if (completion) {
    return <PaymentFallback kind={completion} supportUrl={supportUrl} onLogin={onEnter} />;
  }

  if (sessionLoss) {
    const superseded = sessionLoss === 'superseded';
    return (
      <Flex direction="column" gap={4} data-testid="signup-payment-checkout">
        <Alert.Root
          status="warning"
          borderRadius="md"
          role="alert"
          data-testid="signup-session-lost"
          data-kind={sessionLoss}
        >
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{superseded ? t.sessionLostTitle : t.sessionExpiredTitle}</Alert.Title>
            <Alert.Description>
              {superseded ? t.sessionLostBody : t.sessionExpiredBody}
            </Alert.Description>
            <Flex gap={3} mt={3} wrap="wrap" align="center">
              <Button
                type="button"
                title={t.sessionResume}
                onClick={onResume}
                data-testid="signup-session-resume"
              />
              <Button
                type="button"
                variant="outline"
                title={t.sessionGoLogin}
                onClick={onEnter}
                data-testid="signup-session-login"
              />
            </Flex>
          </Alert.Content>
        </Alert.Root>
      </Flex>
    );
  }

  // Polimento K-04: no 429 a tela já mostra a espera (alerta do topo, com o suporte); o painel do
  // checkout não repete "Não foi possível preparar o pagamento".
  const showCheckoutError =
    !!checkout.error && checkout.error !== 'quote_changed' && checkout.error !== 'rate_limited';

  const configReady = !billingConfig.isLoading && !billingConfig.isError && !!publishableKey;
  const configBroken = !billingConfig.isLoading && (billingConfig.isError || !publishableKey);

  return (
    <Flex direction="column" gap={4} data-testid="signup-payment-checkout">
      <Text fontSize="sm" color="fg.muted">
        {t.secure}
      </Text>
      {billingConfig.isLoading && (
        <Flex align="center" gap={3} role="status" data-testid="signup-payment-loading">
          <Spinner size="sm" />
          <Text color="fg.muted">{t.configLoading}</Text>
        </Flex>
      )}
      {configBroken && (
        <Alert.Root
          status="error"
          borderRadius="md"
          role="alert"
          data-testid="signup-payment-error"
        >
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{t.configError}</Alert.Title>
            <Flex gap={3} mt={3} wrap="wrap" align="center">
              <Button
                type="button"
                variant="outline"
                title={t.configRetry}
                onClick={billingConfig.refetch}
              />
            </Flex>
          </Alert.Content>
        </Alert.Root>
      )}
      {configReady && showCheckoutError && (
        <Alert.Root
          status="error"
          borderRadius="md"
          role="alert"
          data-testid="signup-checkout-error"
        >
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>
              {checkout.error === 'billing_unavailable' ? t.checkoutUnavailable : t.checkoutError}
            </Alert.Title>
            <Flex gap={3} mt={3} wrap="wrap" align="center">
              <Button
                type="button"
                variant="outline"
                title={t.checkoutRetry}
                onClick={onCheckoutRetry}
              />
            </Flex>
          </Alert.Content>
        </Alert.Root>
      )}
      {configReady && !checkout.error && !options && (
        <Flex align="center" gap={3} role="status" data-testid="signup-checkout-starting">
          <Spinner size="sm" />
          <Text color="fg.muted">{t.checkoutStarting}</Text>
        </Flex>
      )}
      {configReady && !checkout.error && options && stripePromise && (
        <Box
          data-testid="signup-checkout"
          // B4/B1: o contêiner acompanha a altura do iframe do Stripe (sem `height`/`maxHeight` fixos
          // e SEM `overflow: hidden`, que cortariam o topo/base do formulário). O Embedded Checkout
          // não aceita `appearance` pelo cliente (só pelo Dashboard/branding): no tema escuro o
          // painel branco do Stripe ganha moldura (raio, borda, respiro) para se integrar ao cartão.
          minW={0}
          overflow="visible"
          bg="white"
          borderRadius="xl"
          borderWidth="1px"
          borderColor="transparent"
          _dark={{ p: 3, borderColor: 'border.muted' }}
        >
          <EmbeddedCheckoutProvider
            key={checkout.clientSecret ?? undefined}
            stripe={stripePromise}
            options={options}
          >
            <EmbeddedCheckout />
          </EmbeddedCheckoutProvider>
        </Box>
      )}
    </Flex>
  );
}

export default StepPayment;
