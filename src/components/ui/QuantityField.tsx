// src/components/ui/QuantityField.tsx
// Quantidade de uma medida do plano (cabeças ou hectares): o mesmo `QuantityStepper` dos acessos
// (régua, − / + e campo editável, com o mínimo = incluído do plano) e, logo abaixo, o adicional em
// blocos, o preço do bloco, o total contratado e o aviso de arredondamento. Controlado; textos já
// formatados e traduzidos vêm por props (i18n e preço ficam fora do componente).
// F2 da UT-000982: sem teto de negócio (decisão do dono de 2026-11-12); só um limite técnico no campo.

import { Flex, Text } from '@chakra-ui/react';

import { QuantityStepper, type QuantityStepperProps } from './QuantityStepper';

export interface QuantityFieldProps extends Pick<
  QuantityStepperProps,
  | 'value'
  | 'onChange'
  | 'min'
  | 'max'
  | 'step'
  | 'sliderMax'
  | 'minLabel'
  | 'labels'
  | 'onBlur'
  | 'onAdjustedToMin'
  | 'onAdjustedToMax'
> {
  /** Rótulo da medida (ex.: "Cabeças"). */
  title: string;
  /** "Adicional: 7 × bloco de 100 (700 cab) · R$ 140/mês". */
  addonText: string;
  /** Preço do bloco, com a graduação (opcional). */
  hintText?: string;
  /** "Total contratado: 1.200 cab". */
  contractedText: string;
  /** Aviso curto de arredondamento (só quando o número digitado saiu do passo). */
  roundedText?: string;
  /** "Ajustado ao mínimo do plano: 800 ha." (K-07); o dono do estado some com ele na próxima edição. */
  minNoteText?: string;
  /** "Máximo do campo: 1.000.000." (K-08). */
  maxNoteText?: string;
}

export function QuantityField({
  title,
  addonText,
  hintText,
  contractedText,
  roundedText,
  minNoteText,
  maxNoteText,
  ...stepper
}: QuantityFieldProps) {
  return (
    <Flex direction="column" gap="8px">
      <Text fontSize="base" fontWeight="semibold">
        {title}
      </Text>
      <QuantityStepper {...stepper} />
      <Flex direction="column" gap="2px" aria-live="polite">
        <Text fontSize="sm" color="fg.muted">
          {addonText}
        </Text>
        {hintText && (
          <Text fontSize="xs" color="fg.muted">
            {hintText}
          </Text>
        )}
        <Text fontSize="sm" fontWeight="semibold">
          {contractedText}
        </Text>
        {roundedText && (
          <Text fontSize="sm" color="feedBack.warnMain" data-testid="quantity-rounded-note">
            {roundedText}
          </Text>
        )}
        {minNoteText && (
          <Text fontSize="sm" color="feedBack.warnMain" data-testid="quantity-min-note">
            {minNoteText}
          </Text>
        )}
        {maxNoteText && (
          <Text fontSize="sm" color="feedBack.warnMain" data-testid="quantity-max-note">
            {maxNoteText}
          </Text>
        )}
      </Flex>
    </Flex>
  );
}

export default QuantityField;
