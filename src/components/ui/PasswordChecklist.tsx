// src/components/ui/PasswordChecklist.tsx
// Regras da senha conferidas enquanto a pessoa digita (08/12/2026, Criar conta): cada regra vira verde com o ícone
// de "feito" quando atendida. Substitui o texto fixo "Mínimo de 8 caracteres, com letra e número" e a confirmação da
// senha (o campo já tem mostrar/ocultar). Lista com nome acessível; o estado de cada regra vai no texto escondido.
// Portável.

import { Box, Flex, Text } from '@chakra-ui/react';

import { Icon } from './Icon';

export interface PasswordRule {
  key: string;
  label: string;
  met: boolean;
}

export interface PasswordChecklistProps {
  rules: PasswordRule[];
  ariaLabel: string;
  /** Texto escondido dito pelo leitor de tela depois da regra atendida (ex.: "atendida"). */
  metLabel: string;
}

const VISUALLY_HIDDEN = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
} as const;

export function PasswordChecklist({ rules, ariaLabel, metLabel }: PasswordChecklistProps) {
  return (
    <Flex
      as="ul"
      aria-label={ariaLabel}
      data-testid="password-checklist"
      wrap="wrap"
      gap="4px 14px"
      mt="6px"
      listStyleType="none"
    >
      {rules.map((r) => (
        <Flex
          as="li"
          key={r.key}
          align="center"
          gap="5px"
          fontSize="sm"
          data-met={r.met || undefined}
          color={r.met ? 'feedBack.successMain' : 'fg.muted'}
          transition="color 0.15s ease"
        >
          <Box as="span" aria-hidden="true" display="inline-flex">
            <Icon name={r.met ? 'success' : 'circle'} size="sm" />
          </Box>
          <Text as="span" fontSize="inherit">
            {r.label}
          </Text>
          {r.met && <Box as="span" {...VISUALLY_HIDDEN}>{`, ${metLabel}`}</Box>}
        </Flex>
      ))}
    </Flex>
  );
}

export default PasswordChecklist;
