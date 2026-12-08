// src/pages/Onboarding/steps/StepCheckEmail.tsx
// Passo 5: "Confira seu e-mail" — resposta neutra do 202 (`emailHint`, `expiresInHours`), reenvio
// com espera de 60 s e canal de suporte.

import { Flex, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';

import { useLanguage } from '@/hooks/useLanguage';

import { ResendBox } from '../ResendBox';
import { SupportLink } from '../SupportLink';

interface Props {
  /** Dica mascarada devolvida pela API; senão o e-mail digitado. */
  emailHint: string;
  email: string;
  expiresInHours: number;
  supportUrl: string | null | undefined;
  onResend: (email: string) => Promise<void>;
  onEnter: () => void;
}

export function StepCheckEmail({
  emailHint,
  email,
  expiresInHours,
  supportUrl,
  onResend,
  onEnter,
}: Props) {
  const { languageGB } = useLanguage();
  const t = languageGB.subscription.signup.email;

  return (
    <Flex direction="column" gap={5} data-testid="signup-check-email">
      <Text color="fg.muted">
        {t.body.replace('{email}', emailHint || email).replace('{hours}', String(expiresInHours))}
      </Text>
      <Text fontSize="sm" color="fg.muted">
        {t.hint}
      </Text>
      <ResendBox email={email} onResend={onResend} />
      <Button title={t.enter} w="full" onClick={onEnter} />
      <SupportLink url={supportUrl} />
    </Flex>
  );
}

export default StepCheckEmail;
