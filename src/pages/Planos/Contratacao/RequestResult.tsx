// src/pages/Planos/Contratacao/RequestResult.tsx
// Desfecho do envio da solicitação (201 do `POST /subscription/requests`, §10.7):
// `trial_started` → teste de 14 dias ativado (data de fim); `pending_review` → enviado ao
// comercial (texto específico quando `reason = TRIAL_ALREADY_USED`). Confirmação na própria
// tela enquanto "Minha assinatura" (F4) não existe. Composto com o kit (UX não desenhou
// este estado: provisório até UX).

import { Box, Flex, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { Icon } from '@/components/ui/Icon';
import { StepBody } from '@/components/ui/StepBody';

import { useLanguage } from '@/hooks/useLanguage';

import type { SubscriptionRequestCreated } from '@/@types/v2/Subscription';

import { fill, formatDate } from './text';

export const TRIAL_ALREADY_USED = 'TRIAL_ALREADY_USED';

interface RequestResultProps {
  request: SubscriptionRequestCreated;
  onNewSimulation: () => void;
}

export function RequestResult({ request, onNewSimulation }: RequestResultProps) {
  const { languageGB, languageInUse } = useLanguage();
  const text = languageGB.subscription.result;
  const trial = request.outcome === 'trial_started';

  const title = trial ? text.trialStartedTitle : text.pendingTitle;
  const body = trial
    ? fill(text.trialStartedBody, {
        plan: request.trialSubscription?.tier ?? request.quote.tier,
        date: formatDate(request.trialSubscription?.trialEndsAt, languageInUse),
      })
    : request.reason === TRIAL_ALREADY_USED
      ? text.pendingTrialUsedBody
      : text.pendingBody;

  return (
    <StepBody>
      <Flex
        role="status"
        aria-live="polite"
        direction="column"
        align="center"
        textAlign="center"
        gap={3}
        py={10}
        px={6}
        borderWidth="1px"
        borderColor="semanticNeutral.200"
        borderRadius="xl"
        bg={trial ? 'selectedBG' : 'cardBG'}
        data-testid={`request-result-${request.outcome}`}
      >
        <Flex
          align="center"
          justify="center"
          boxSize="52px"
          borderRadius="full"
          bg="semanticNeutral.100"
          color="green.600"
        >
          <Icon name={trial ? 'check-circle' : 'clock'} size="xl" />
        </Flex>
        <Text fontSize="title" fontWeight="bold" color="strongText" lineHeight="1.2">
          {title}
        </Text>
        <Text fontSize="md" color="fg.muted" maxW="56ch">
          {body}
        </Text>
        {trial && (
          <Text fontSize="base" color="fg.muted" maxW="56ch">
            {request.trialSubscription?.origin &&
            request.trialSubscription.origin !== 'self_service'
              ? text.trialNote
              : text.trialNoteSelfService}
          </Text>
        )}
        <Box pt={2}>
          <Button
            title={text.newSimulation}
            variant="secondary"
            type="button"
            onClick={onNewSimulation}
          />
        </Box>
      </Flex>
    </StepBody>
  );
}

export default RequestResult;
