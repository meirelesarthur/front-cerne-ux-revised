// src/pages/Onboarding/PaymentConfirming.tsx
// Depois do `onComplete` do Embedded Checkout: "Confirmando pagamento…" enquanto o
// `POST /public/signup/{uuid}/complete` é repetido (a conta está sendo criada).
import { Flex, Spinner, Text } from '@chakra-ui/react';

import { useLanguage } from '@/hooks/useLanguage';

export function PaymentConfirming() {
  const { languageGB } = useLanguage();
  const t = languageGB.subscription.signup.payment;

  return (
    <Flex
      direction="column"
      align="center"
      gap={3}
      py={8}
      role="status"
      aria-live="polite"
      data-testid="signup-payment-confirming"
    >
      <Spinner size="lg" />
      <Text fontWeight="semibold">{t.confirming}</Text>
      <Text fontSize="sm" color="fg.muted" textAlign="center">
        {t.confirmingHint}
      </Text>
    </Flex>
  );
}

export default PaymentConfirming;
