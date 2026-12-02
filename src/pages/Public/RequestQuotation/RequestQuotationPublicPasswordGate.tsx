// src/pages/Public/RequestQuotation/RequestQuotationPublicPasswordGate.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (Onda 3, reunião de Suprimentos de 01/12/2026) — senha antes de
// mostrar a cotação pública: os 4 primeiros dígitos do CNPJ ou CPF do
// fornecedor, só números. Quem confere é o servidor (`POST .../unlock`; no
// protótipo, o simulador): a senha certa nunca chega ao navegador antes de ser
// digitada. Senha errada mostra o erro no campo com as tentativas que restam; a
// 5ª errada devolve 429 e o pai mostra a tela de "muitas tentativas".
//
// ⚠️ ISOLAMENTO (gate 6.1): sem sessão, contexto de autenticação ou cliente
// autenticado — só o cliente público (`request-quotation-public-service.ts`).
// -----------------------------------------------------------------------------

import { useState, type FormEvent } from 'react';

import { Flex, Text, VStack } from '@chakra-ui/react';
import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { Button } from '@/components/Button';
import { Input } from '@/components/Form/Input';
import { Icon } from '@/components/ui/Icon';

import { useLanguage } from '@/hooks/useLanguage';

import { isQuotationPasswordComplete, sanitizeQuotationPasswordInput } from '@/utils/requestQuotationPassword';

import { unlockPublicRequestQuotation } from '@/services/v2/RequestQuotations/request-quotation-public-service';

interface RequestQuotationPublicPasswordGateProps {
  hash: string;
  onUnlocked: (accessToken: string) => void;
  /** 5 senhas erradas (429): o pai troca para a tela de limite de tentativas. */
  onLocked: () => void;
}

export function RequestQuotationPublicPasswordGate({ hash, onUnlocked, onLocked }: RequestQuotationPublicPasswordGateProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestQuotations.requestQuotation.publicForm.passwordGate;

  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | undefined>();

  const unlock = useMutation({
    mutationFn: (value: string) => unlockPublicRequestQuotation(hash, value),
    // Limite de tentativas no servidor: nunca tentar de novo sozinho.
    retry: false,
    onSuccess: (body) => {
      const token = body.data?.access_token;
      if (token) onUnlocked(token);
      else setError(text.error);
    },
    onError: (err: unknown) => {
      const status = isAxiosError(err) ? err.response?.status : undefined;
      if (status === 429) {
        onLocked();
        return;
      }
      if (status === 422) {
        const remaining = Number(
          (err as { response?: { data?: { meta?: { remaining_attempts?: number } } } }).response?.data?.meta
            ?.remaining_attempts
        );
        setError(
          remaining === 1
            ? text.wrongLast
            : Number.isFinite(remaining)
              ? text.wrong.replace('{n}', String(remaining))
              : text.wrong.replace('{n}', '—')
        );
        setPassword('');
        return;
      }
      setError(text.error);
    },
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!isQuotationPasswordComplete(password)) {
      setError(text.incomplete);
      return;
    }
    setError(undefined);
    unlock.mutate(password);
  }

  return (
    <Flex justify="center" py={{ base: 4, md: 10 }}>
      <VStack as="form" onSubmit={handleSubmit} align="stretch" gap={4} w="full"
        maxW="420px"
        // A validação é nossa (mensagem no campo), não a do navegador.
        {...({ noValidate: true } as Record<string, unknown>)}
      >
        <Flex
          align="center"
          justify="center"
          boxSize="56px"
          borderRadius="full"
          bg="bg.muted"
          color="cardTextSecondary"
          alignSelf="center"
        >
          <Icon name="lock" size="xl" />
        </Flex>
        <VStack gap={1} textAlign="center">
          <Text as="h2" fontSize="xl" fontWeight="bold" color="cardTextPrimary">
            {text.title}
          </Text>
          <Text color="cardTextSecondary">{text.description}</Text>
        </VStack>
        <Input
          label={text.label}
          name="quotation-password"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          placeholder={text.placeholder}
          value={password}
          onChange={(event) => {
            setPassword(sanitizeQuotationPasswordInput(event.target.value));
            if (error) setError(undefined);
          }}
          error={error}
          isRequired
          disabled={unlock.isPending}
          autoFocus
        />
        <Button title={text.submit} type="submit" loading={unlock.isPending} />
      </VStack>
    </Flex>
  );
}
