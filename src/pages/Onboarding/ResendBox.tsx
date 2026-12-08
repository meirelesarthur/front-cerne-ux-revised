// src/pages/Onboarding/ResendBox.tsx
// Botão "Reenviar e-mail" com espera de 60 s (resposta neutra 202: nunca revela se há pedido).
// Sem `email` conhecido (tela de link inválido), pede o e-mail antes.

import { useState } from 'react';

import { Flex, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { Input } from '@/components/Form/Input';

import { useLanguage } from '@/hooks/useLanguage';

import { isEmail } from './types';
import { useResendCooldown } from './useResendCooldown';

interface Props {
  email?: string;
  /** Começa já em espera (logo após o envio do cadastro). */
  startCooling?: boolean;
  onResend: (email: string) => Promise<void>;
}

export function ResendBox({ email, startCooling = true, onResend }: Props) {
  const { languageGB } = useLanguage();
  const t = languageGB.subscription.signup.email;
  const cooldown = useResendCooldown(startCooling ? undefined : 0);
  const [typed, setTyped] = useState('');
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');

  const target = email ?? typed;
  const canSend = cooldown.ready && !sending && isEmail(target);

  async function handleClick() {
    if (!canSend) return;
    setSending(true);
    try {
      await onResend(target.trim().toLowerCase());
      setMessage(t.resent);
    } catch {
      setMessage(languageGB.subscription.signup.errors.generic);
    } finally {
      setSending(false);
      cooldown.restart();
    }
  }

  return (
    <Flex direction="column" gap={3}>
      {!email && (
        <Input
          label={t.emailLabel}
          type="email"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          autoComplete="email"
        />
      )}
      <Button
        type="button"
        variant="outline"
        title={cooldown.ready ? t.resend : t.resendWait.replace('{s}', String(cooldown.remaining))}
        disabled={!canSend}
        onClick={handleClick}
      />
      {message && (
        <Text fontSize="sm" color="fg.muted" role="status" data-testid="signup-resend-message">
          {message}
        </Text>
      )}
    </Flex>
  );
}

export default ResendBox;
