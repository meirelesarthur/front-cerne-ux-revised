// src/components/ui/PlannedValueField.tsx
// Valor PREVISTO ao lado do realizado (07/12/2026; nasceu na validação do Apontamento, decisão D4 do dono: o previsto
// é a cópia do que foi planejado no despacho). Campo só de leitura com o previsto e, embaixo (como a `FieldNote`), a
// etiqueta da diferença do realizado sobre o previsto: acima em vermelho, abaixo em verde, igual em neutro (tokens do
// `Badge`). A explicação vai na dica do rótulo. Portável (a tela que usa ainda é protótipo).
//
// Estados: com diferença (acima/abaixo), igual ao previsto, sem comparação (só o campo), carregando.

import { Box, Flex } from '@chakra-ui/react';

import { InputReadOnly } from '@/components/Form/InputReadOnly';

import { Badge } from './Badge';

export interface PlannedValueFieldProps {
  /** Rótulo do campo (ex.: "Previsto"). */
  label: string;
  /** Previsto, já formatado. */
  value: string;
  /** Diferença do realizado sobre o previsto, em % (null = sem comparação). */
  diffPct?: number | null;
  /** Texto da etiqueta, já formatado (ex.: "+20% do previsto"; "Igual ao previsto" quando 0). */
  diffLabel?: string;
  /** Explicação curta, na dica do rótulo. */
  hint?: string;
  loading?: boolean;
}

export function PlannedValueField({ label, value, diffPct, diffLabel, hint, loading }: PlannedValueFieldProps) {
  const hasDiff = diffPct !== null && diffPct !== undefined && !!diffLabel;
  const variant = !hasDiff ? 'neutral' : diffPct > 0 ? 'danger' : diffPct < 0 ? 'success' : 'neutral';
  return (
    <Box>
      <InputReadOnly fontSize="md" label={label} value={value} tooltip={hint} loading={loading} />
      {hasDiff && (
        <Flex mt={1}>
          <Badge label={diffLabel} variant={variant} />
        </Flex>
      )}
    </Box>
  );
}

export default PlannedValueField;
