// src/pages/Onboarding/PaymentFallback.tsx
// Fim do fluxo sem login automático, com o pagamento JÁ feito:
//  - `timeout`: o `/complete` não ficou pronto em 60 s, ou o claim token venceu/foi usado (410):
//    "Pagamento recebido. Estamos preparando sua conta…" + botão para o login (e-mail preenchido);
//  - `refunded`: 409 `SIGNUP_PAYMENT_REFUNDED` (conflito permanente, pagamento estornado) + suporte.
import { Flex, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';

import { useLanguage } from '@/hooks/useLanguage';

import { SupportLink } from './SupportLink';

export type PaymentFallbackKind = 'timeout' | 'refunded';

interface Props {
  kind: PaymentFallbackKind;
  supportUrl: string | null | undefined;
  onLogin: () => void;
}

export function PaymentFallback({ kind, supportUrl, onLogin }: Props) {
  const { languageGB } = useLanguage();
  const t = languageGB.subscription.signup.payment;
  const refunded = kind === 'refunded';

  return (
    <Flex
      direction="column"
      gap={5}
      role="status"
      data-testid={refunded ? 'signup-payment-refunded' : 'signup-payment-fallback'}
    >
      <Flex direction="column" gap={2}>
        <Text fontWeight="semibold">{refunded ? t.refundedTitle : t.fallbackTitle}</Text>
        <Text color="fg.muted">{refunded ? t.refundedBody : t.fallbackBody}</Text>
      </Flex>
      {!refunded && <Button type="button" title={t.fallbackLogin} w="full" onClick={onLogin} />}
      <SupportLink url={supportUrl} />
    </Flex>
  );
}

export default PaymentFallback;
