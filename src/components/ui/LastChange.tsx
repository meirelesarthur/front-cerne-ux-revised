// src/components/ui/LastChange.tsx
// Última alteração (07/12/2026): a data (dd/mm/aaaa) e, embaixo, quem alterou, para a coluna "Última alteração" das
// listas (Tipos de operação e Operações). Sem data, um traço; sem autor, só a data. Portável.

import { Stack, Text } from '@chakra-ui/react';

import formatDate from '@/utils/formatDate';

export interface LastChangeProps {
  /** Data e hora da alteração (ISO). */
  at?: string | null;
  /** Nome de quem alterou. */
  by?: string | null;
}

export function LastChange({ at, by }: LastChangeProps) {
  if (!at) return <Text color="fg.muted">—</Text>;
  return (
    <Stack gap={0} data-testid="last-change">
      <Text whiteSpace="nowrap" fontVariantNumeric="tabular-nums">
        {formatDate(at)}
      </Text>
      {by && (
        <Text fontSize="sm" color="fg.muted" lineClamp="1" title={by}>
          {by}
        </Text>
      )}
    </Stack>
  );
}
