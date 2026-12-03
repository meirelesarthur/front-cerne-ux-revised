// src/pages/Administrativo/Solicitacao/RequestTabParts.tsx
// Peças comuns das abas da Ordem de compra (Itens, Anexos, Histórico e
// Cotações): cabeçalho "título + contador + ajuda (hint) + ações" e estado vazio tracejado.
// Uma fonte só para as quatro abas terem o mesmo visual.

import type { ReactNode } from 'react';

import { Box, Flex, HStack, Text } from '@chakra-ui/react';

import { HintIcon } from '@/components/ui/HintIcon';

export interface RequestTabHeaderProps {
  title: string;
  /** Contador ao lado do título; some quando zero ou ausente. */
  count?: number;
  /**
   * Explicação curta da seção, no ícone de ajuda ao lado do título (alta fidelidade, decisão do dono de
   * 02/12/2026: explicação nunca vira parágrafo na tela).
   */
  hint?: string;
  /** Botões à direita. */
  children?: ReactNode;
}

export function RequestTabHeader({ title, count, hint, children }: RequestTabHeaderProps) {
  return (
    <Flex justify="space-between" align="center" mb={4} gap={3} wrap="wrap">
      <HStack gap={2}>
        <Text fontSize="xl" fontWeight="semibold" color="strongText">
          {title}
        </Text>
        {hint && <HintIcon label={hint} size={14} />}
        {!!count && (
          <Box
            as="span"
            px="7px"
            borderRadius="md"
            bg="semanticNeutral.100"
            color="fg.muted"
            fontSize="sm"
            fontWeight="medium"
          >
            {count}
          </Box>
        )}
      </HStack>
      {children && (
        <HStack gap={2} wrap="wrap">
          {children}
        </HStack>
      )}
    </Flex>
  );
}

export function RequestTabEmpty({ children }: { children: ReactNode }) {
  return (
    <Box
      px={4}
      py={6}
      borderWidth="1px"
      borderStyle="dashed"
      borderColor="semanticNeutral.200"
      borderRadius="xl"
      textAlign="center"
    >
      <Text fontSize="sm" color="fg.muted">
        {children}
      </Text>
    </Box>
  );
}
