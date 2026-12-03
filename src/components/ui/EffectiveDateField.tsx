// src/components/ui/EffectiveDateField.tsx
// C-15 — Vigência (ESP-01 e ESP-04; onda F1 da fila fiscal, 02/12/2026). Campo "Vale a partir de" com padrão
// "Agora" (hoje); data passada não é aceita e nota já emitida nunca muda (ESP-04, regra 3). A dica diz isso à
// pessoa (aceite da C-15: o usuário entende que notas emitidas não mudam). Portável; a conferência é a mesma
// do simulador (`effectiveFromProblem`).
//
// Composição: `SegmentedControl` + `Input` do formulário. Estados: agora, data futura, erro (data passada ou
// vazia), desabilitado, carregando.

import { Box, Flex, Skeleton, Stack, Text } from '@chakra-ui/react';

import { Input } from '@/components/Form/Input';

import { useLanguage } from '@/hooks/useLanguage';

import { effectiveFromProblem } from '@/utils/changeLogRules';
import { todayYmd } from '@/utils/fiscalCodeRules';

import { HintIcon } from './HintIcon';
import { SegmentedControl } from './SegmentedControl';

export interface EffectiveDateFieldProps {
  name: string;
  /** AAAA-MM-DD. Hoje = "Agora". */
  value: string;
  onChange: (value: string) => void;
  /** Data de referência (AAAA-MM-DD); padrão: hoje. */
  today?: string;
  /** Erro do formulário; sem ele, a própria peça acusa data passada ou vazia. */
  error?: string;
  disabled?: boolean;
  loading?: boolean;
  /** Dica do rótulo (padrão: a das notas fiscais). Onda F10: faixas e alçadas de compra falam de compras. */
  hint?: string;
}

export function EffectiveDateField({ name, value, onChange, today = todayYmd(), error, disabled, loading, hint }: EffectiveDateFieldProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.effectiveDate;
  const mode: 'now' | 'date' = value === today ? 'now' : 'date';
  const problem = effectiveFromProblem(value, today);
  const errorText = error ?? (problem ? text.errors[problem] : undefined);

  if (loading) {
    return (
      <Stack gap={2}>
        <Skeleton height="16px" width="120px" />
        <Skeleton height="38px" width="260px" borderRadius="md" />
      </Stack>
    );
  }

  return (
    <Stack gap={2} role="group" aria-label={text.label}>
      <Flex align="center" gap="6px">
        <Text as="span" fontSize="13px" fontWeight="medium" color="strongText">
          {text.label}
        </Text>
        <HintIcon label={hint ?? text.hint} />
      </Flex>
      <Flex gap={3} align="flex-start" wrap="wrap">
        <Box opacity={disabled ? 0.5 : 1} pointerEvents={disabled ? 'none' : undefined} aria-disabled={disabled}>
          <SegmentedControl<'now' | 'date'>
            ariaLabel={text.label}
            options={[
              { key: 'now', label: text.now },
              { key: 'date', label: text.fromDate },
            ]}
            value={mode}
            onChange={(next) => {
              if (next === 'now') onChange(today);
              // Sai do "Agora" com o dia seguinte já sugerido (a pessoa troca se quiser).
              else if (value === today) {
                const tomorrow = new Date(`${today}T12:00:00`);
                tomorrow.setDate(tomorrow.getDate() + 1);
                onChange(todayYmd(tomorrow));
              }
            }}
          />
        </Box>
        {mode === 'date' && (
          <Box minW="180px">
            <Input
              name={name}
              type="date"
              aria-label={text.date}
              value={value}
              min={today}
              onChange={(event) => onChange(event.target.value)}
              error={errorText}
              disabled={disabled}
            />
          </Box>
        )}
      </Flex>
      {mode === 'now' && errorText && (
        <Text fontSize="sm" color="fg.error">
          {errorText}
        </Text>
      )}
    </Stack>
  );
}

export default EffectiveDateField;
