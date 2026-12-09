// src/components/ui/ColorSwatchPicker.tsx
// Escolha única de cor por amostras redondas (ex.: cor de marca na Identidade visual, 08/12/2026).
// A amostra escolhida ganha um anel no tom do texto. `color` é a cor da opção (dado do catálogo
// de paletas, não estilo de tela). Acessível como `radiogroup`.

import { Flex } from '@chakra-ui/react';

import { Tooltip } from './tooltip';

// `as="button"` não altera os tipos de props do Chakra; o `type` entra por spread.
const BUTTON_ATTRS = { type: 'button' } as Record<string, string>;

export interface ColorSwatchOption {
  key: string;
  label: string;
  color: string;
}

export interface ColorSwatchPickerProps {
  options: ColorSwatchOption[];
  value: string;
  onChange: (key: string) => void;
  ariaLabel: string;
}

export function ColorSwatchPicker({ options, value, onChange, ariaLabel }: ColorSwatchPickerProps) {
  return (
    <Flex role="radiogroup" aria-label={ariaLabel} gap="10px" wrap="wrap" align="center">
      {options.map((opt) => {
        const selected = opt.key === value;
        return (
          <Tooltip key={opt.key} content={opt.label}>
            <Flex
              as="button"
              role="radio"
              {...BUTTON_ATTRS}
              aria-checked={selected}
              aria-label={opt.label}
              onClick={() => onChange(opt.key)}
              w="36px"
              h="36px"
              borderRadius="full"
              bg={opt.color}
              borderWidth="3px"
              borderColor="cardBG"
              boxShadow={selected ? '0 0 0 2px var(--chakra-colors-strong-text)' : '0 0 0 1px var(--chakra-colors-card-border)'}
              transition="box-shadow 0.15s ease"
              cursor="pointer"
              _focusVisible={{ outline: '2px solid', outlineColor: 'strongText', outlineOffset: '3px' }}
            />
          </Tooltip>
        );
      })}
    </Flex>
  );
}

export default ColorSwatchPicker;
