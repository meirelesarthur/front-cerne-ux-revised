// src/components/ui/GuidedEmptyState.tsx
// C-08 — Estado vazio guiado (ESP-01; onda F1 da fila fiscal, 02/12/2026). Lista de configuração vazia nunca
// começa do zero: diz em uma linha o que a lista guarda e oferece "Usar modelo" ou "Criar a partir de modelo"
// (critério geral 8 do Doc. 2, §6.4). Quem não pode criar vê a ação desabilitada com o motivo na dica (ESP-05,
// regra 7). Portável; os textos são da tela.
//
// Estados: normal, ação desabilitada (sem permissão), carregando.

import type { ReactNode } from 'react';

import { Box, Flex, Skeleton, Stack, Text, VStack } from '@chakra-ui/react';

import { Button } from '@/components/Button';

import { HintIcon } from './HintIcon';
import { Icon, type IconName } from './Icon';

export interface GuidedEmptyStateProps {
  title: string;
  /** Uma linha: o que a lista guarda. */
  description: string;
  /** Ação principal ("Usar modelo" / "Criar a partir de modelo"). */
  action: { label: string; onClick: () => void };
  /** Ação secundária opcional (ex.: "Criar do zero", quando a tela permitir). */
  secondaryAction?: { label: string; onClick: () => void };
  /** Sem permissão: a ação fica desabilitada e o motivo vai na dica. */
  disabledReason?: string;
  icon?: IconName;
  loading?: boolean;
  children?: ReactNode;
}

export function GuidedEmptyState({
  title,
  description,
  action,
  secondaryAction,
  disabledReason,
  icon = 'layers',
  loading,
  children,
}: GuidedEmptyStateProps) {
  if (loading) {
    return (
      <Stack align="center" gap={3} py={10}>
        <Skeleton height="40px" width="40px" borderRadius="lg" />
        <Skeleton height="16px" width="220px" />
        <Skeleton height="14px" width="300px" />
      </Stack>
    );
  }
  const disabled = !!disabledReason;
  return (
    <VStack gap={3} py={10} px={4} w="full" textAlign="center">
      <Flex align="center" justify="center" boxSize="44px" borderRadius="lg" bg="semanticNeutral.100" color="fg.muted">
        <Icon name={icon} size="lg" />
      </Flex>
      <Text fontSize="md" fontWeight="semibold" color="strongText">
        {title}
      </Text>
      <Text fontSize="sm" color="fg.muted" maxW="420px">
        {description}
      </Text>
      <Flex gap={2} mt={1} align="center" wrap="wrap" justify="center">
        <Button title={action.label} type="button" onClick={action.onClick} disabled={disabled} />
        {secondaryAction && (
          <Button title={secondaryAction.label} variant="secondary" type="button" onClick={secondaryAction.onClick} disabled={disabled} />
        )}
        {disabledReason && (
          <Box>
            <HintIcon label={disabledReason} size={14} />
          </Box>
        )}
      </Flex>
      {children}
    </VStack>
  );
}

export default GuidedEmptyState;
