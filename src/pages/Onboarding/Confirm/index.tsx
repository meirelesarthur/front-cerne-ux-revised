// src/pages/Onboarding/Confirm/index.tsx
// -----------------------------------------------------------------------------
// `/criar-conta/confirmar?token=` (F5 §8). FORA de `PublicRoute` (quem está logado em outra conta
// também precisa confirmar), em layout público isolado. UM único POST ao montar (guarda contra o
// duplo disparo do StrictMode). 201 `trial_started`/`pending_review` → mensagem + "Entrar" para
// `/login?email=` (sem login automático, D-S6-11). 410 → mensagem única + "Cadastrar de novo" /
// "Pedir outro link". 409 → suporte. Token nunca em log/toast/storage; sai da URL depois de lido.
// -----------------------------------------------------------------------------

import { useEffect, useRef, useState } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';

import { useBrandLogo } from '@/hooks/useBrandLogo';
import { useLanguage } from '@/hooks/useLanguage';

import {
  confirmSignup,
  resendSignupConfirmation,
} from '@/services/v2/Signup/signup-public-service';

import {
  readTokenFromSearch,
  stripTokenFromUrl,
  viewFromError,
  viewFromSuccess,
  type ConfirmView,
} from './confirm-outcome';

import { ResendBox } from '../ResendBox';
import { SupportLink } from '../SupportLink';
import { useSignupLegal } from '../useSignupLegal';

export default function ConfirmSignup() {
  const logo = useBrandLogo();
  const { languageGB } = useLanguage();
  const t = languageGB.subscription.signup.confirm;
  const navigate = useNavigate();
  const legal = useSignupLegal();

  // Captura o token na PRIMEIRA renderização (a URL é limpa logo em seguida).
  const [token] = useState(() => readTokenFromSearch(window.location.search));
  const [view, setView] = useState<ConfirmView>(() =>
    token ? { status: 'loading' } : { status: 'error', reason: 'no_token' }
  );
  const fired = useRef(false);

  function run(tokenToUse: string) {
    setView({ status: 'loading' });
    confirmSignup(tokenToUse)
      .then((response) => setView(viewFromSuccess(response.data)))
      .catch((error) => setView(viewFromError(error)));
  }

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    stripTokenFromUrl();
    if (token) run(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goLogin = (email?: string) =>
    navigate(email ? `/login?email=${encodeURIComponent(email)}` : '/login');

  function render() {
    if (view.status === 'loading') {
      return (
        <Text color="fg.muted" role="status" data-testid="confirm-loading">
          {t.loading}
        </Text>
      );
    }

    if (view.status === 'success') {
      const trial = view.outcome === 'trial_started';
      return (
        <Flex direction="column" gap={4} data-testid="confirm-success">
          <Text as="h1" fontSize="2xl" fontWeight="bold">
            {trial ? t.trialTitle : t.pendingTitle}
          </Text>
          <Text color="fg.muted">
            {(trial ? t.trialBody : t.pendingBody).replace('{email}', view.email)}
          </Text>
          <Button title={t.enter} w="full" onClick={() => goLogin(view.email)} />
        </Flex>
      );
    }

    const reason = view.reason;
    if (reason === 'invalid' || reason === 'no_token') {
      return (
        <Flex direction="column" gap={4} data-testid="confirm-invalid">
          <Text as="h1" fontSize="2xl" fontWeight="bold">
            {t.invalidTitle}
          </Text>
          <Text color="fg.muted">{t.invalidBody}</Text>
          <Button title={t.signupAgain} w="full" onClick={() => navigate('/criar-conta')} />
          <Text fontWeight="semibold">{t.askNewLink}</Text>
          <ResendBox
            startCooling={false}
            onResend={async (email) => {
              await resendSignupConfirmation(email);
            }}
          />
        </Flex>
      );
    }

    const body =
      reason === 'conflict'
        ? t.conflictBody
        : reason === 'unavailable'
          ? t.unavailableBody
          : t.errorBody;
    return (
      <Flex direction="column" gap={4} data-testid={`confirm-${reason}`}>
        <Text as="h1" fontSize="2xl" fontWeight="bold">
          {reason === 'conflict'
            ? t.conflictTitle
            : reason === 'unavailable'
              ? t.unavailableTitle
              : reason === 'rate_limited'
                ? t.rateLimitedTitle
                : t.errorTitle}
        </Text>
        <Text color="fg.muted">
          {reason === 'rate_limited' ? languageGB.subscription.signup.errors.rateLimited : body}
        </Text>
        {reason !== 'conflict' && token && (
          <Button title={t.retry} variant="outline" w="full" onClick={() => run(token)} />
        )}
        <Button title={t.enter} variant="outline" w="full" onClick={() => goLogin()} />
      </Flex>
    );
  }

  return (
    <Flex direction="column" minH="100vh" bg="bg.subtle">
      <Flex
        as="header"
        align="center"
        px={{ base: 4, md: 8 }}
        h="64px"
        bg="cardBG"
        borderBottomWidth="1px"
        borderColor="border.muted"
      >
        <img src={logo} alt="GB Cerne" style={{ height: 32, width: 'auto' }} />
      </Flex>
      <Box w="full" maxW="560px" mx="auto" px={4} py={10} flex={1}>
        <Box
          bg="cardBG"
          borderWidth="1px"
          borderColor="border.muted"
          borderRadius="2xl"
          p={{ base: 5, md: 8 }}
        >
          {render()}
        </Box>
        <Box mt={6}>
          <SupportLink url={legal.data?.supportUrl} />
        </Box>
      </Box>
    </Flex>
  );
}
