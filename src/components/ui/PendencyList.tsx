// src/components/ui/PendencyList.tsx
// Lista de pendências de um cálculo (22/12/2026; ajustes fiscais de 18 a 21/12: pendências do motor de tributação no
// item da NF-e e do orçamento). Só aviso: nunca impede seguir (o que impede é a `BlockNotice`/`PreValidationPanel`).
// Título curto em cima e uma linha por pendência, com o ícone de aviso à esquerda. As frases do motor podem ser
// longas: a linha quebra livremente, sem truncar nem limitar a largura do texto. Portável.
//
// Estados: com pendências; sem pendências (não aparece).

import { Box, Flex, Stack, Text } from '@chakra-ui/react';

import { Icon } from './Icon';

export interface PendencyListProps {
  /** Título (ex.: "Pendências do cálculo"). */
  title: string;
  /** As frases já no idioma da pessoa. */
  items: string[];
  testId?: string;
}

export function PendencyList({ title, items, testId }: PendencyListProps) {
  if (items.length === 0) return null;
  return (
    <Box
      borderWidth="1px"
      borderColor="semanticNeutral.200"
      borderRadius="lg"
      bg="feedBack.warn"
      px={4}
      py={3}
      data-testid={testId}
    >
      <Text fontSize="md" fontWeight="semibold" color="strongText" mb={2}>
        {title}
      </Text>
      <Stack as="ul" gap={2} listStyleType="none" m={0} p={0}>
        {items.map((item, index) => (
          <Flex as="li" key={`${index}-${item.slice(0, 24)}`} gap={2} align="flex-start">
            <Box as="span" color="feedBack.warnMain" pt="0.5" flexShrink={0} aria-hidden>
              <Icon name="warning" size="sm" />
            </Box>
            <Text fontSize="md" color="strongText" lineHeight="1.5" whiteSpace="normal" overflowWrap="anywhere">
              {item}
            </Text>
          </Flex>
        ))}
      </Stack>
    </Box>
  );
}

export default PendencyList;
