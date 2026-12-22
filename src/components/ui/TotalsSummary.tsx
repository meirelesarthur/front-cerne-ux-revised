// src/components/ui/TotalsSummary.tsx
// Resumo de totais de um documento (22/12/2026, refino do orçamento): rótulo à esquerda e valor à direita, uma linha
// por parcela (ex.: Subtotal, Desconto, Frete), o TOTAL em destaque embaixo de um divisor e, opcionalmente, um bloco
// INFORMATIVO em fundo neutro com valores que não entram no total (ex.: tributos estimados) e uma nota curta.
// Usado no formulário, na visualização e no link público do orçamento. Valores já vêm formatados de quem usa.

import type { ReactNode } from 'react';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';

export interface TotalsSummaryLine {
  key: string;
  label: ReactNode;
  value: ReactNode;
  testId?: string;
}

export interface TotalsSummaryProps {
  /** Parcelas do total, na ordem em que aparecem. */
  lines: TotalsSummaryLine[];
  /** O total do documento (em destaque). */
  total: TotalsSummaryLine;
  /** Valores só informativos, que não entram no total, e a nota que explica isso. */
  info?: { lines: TotalsSummaryLine[]; note?: ReactNode; testId?: string };
  testId?: string;
}

function Line({ line, strong = false }: { line: TotalsSummaryLine; strong?: boolean }) {
  return (
    <Flex justify="space-between" align="baseline" gap={4} data-testid={line.testId}>
      <Text fontSize={strong ? 'md' : 'base'} fontWeight={strong ? 'semibold' : 'normal'} color={strong ? 'strongText' : 'fg.muted'}>
        {line.label}
      </Text>
      <Text
        fontSize={strong ? 'xl' : 'md'}
        fontWeight={strong ? 'bold' : 'medium'}
        color={strong ? 'strongText' : 'fg.default'}
        whiteSpace="nowrap"
        css={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {line.value}
      </Text>
    </Flex>
  );
}

export function TotalsSummary({ lines, total, info, testId }: TotalsSummaryProps) {
  return (
    <Box
      w={{ base: '100%', md: '380px' }}
      borderWidth="1px"
      borderColor="semanticNeutral.200"
      borderRadius="xl"
      bg="cardBG"
      p={4}
      data-testid={testId}
    >
      <Stack gap={2}>
        {lines.map((line) => (
          <Line key={line.key} line={line} />
        ))}
      </Stack>
      <Box borderTopWidth="1px" borderColor="semanticNeutral.200" mt={3} pt={3}>
        <Line line={total} strong />
      </Box>
      {info && info.lines.length > 0 && (
        <Box bg="semanticNeutral.100" borderRadius="lg" px={3} py={2.5} mt={3} data-testid={info.testId}>
          <Stack gap={1.5}>
            {info.lines.map((line) => (
              <Line key={line.key} line={line} />
            ))}
          </Stack>
          {info.note && (
            <Text fontSize="xs" color="fg.muted" mt={2}>
              {info.note}
            </Text>
          )}
        </Box>
      )}
    </Box>
  );
}

export default TotalsSummary;
