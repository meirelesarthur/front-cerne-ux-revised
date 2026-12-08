// src/components/ui/UpgradeHint.tsx
// Aviso de troca de plano que vale a pena (08/12/2026, contratação e Criar conta): compara, na hora, o que a pessoa
// já está pagando em avulsos com o plano de cima e oferece a troca num clique. Uma frase e um botão, nunca mais de
// um aviso por vez. Tons: `offer` (o plano de cima custa um pouco mais e traz mais) e `saving` (o plano de cima sai
// mais barato). Portável.
//
// Estados: oferta, economia, sem botão (só a frase). Sem foco próprio: o foco é o do botão.

import { Box, Flex, Text } from '@chakra-ui/react';

import { Icon } from './Icon';

// `as="button"` não altera os tipos de props do Chakra; o `type` entra por spread.
const BUTTON_ATTRS = { type: 'button' } as Record<string, string>;

export interface UpgradeHintProps {
  message: string;
  tone?: 'offer' | 'saving';
  actionLabel?: string;
  onAction?: () => void;
}

export function UpgradeHint({ message, tone = 'offer', actionLabel, onAction }: UpgradeHintProps) {
  const saving = tone === 'saving';
  return (
    <Flex
      role="status"
      aria-live="polite"
      data-testid="upgrade-hint"
      data-tone={tone}
      align={{ base: 'flex-start', md: 'center' }}
      direction={{ base: 'column', md: 'row' }}
      gap="10px 14px"
      px={4}
      py="12px"
      borderRadius="xl"
      borderWidth="1px"
      borderColor={saving ? 'green.600' : 'semanticNeutral.200'}
      bg={saving ? 'selectedBG' : 'addonSoftBG'}
    >
      <Flex align="flex-start" gap="10px" flex="1" minW={0}>
        <Box color={saving ? 'selectedText' : 'addonText'} mt="2px" flexShrink={0}>
          <Icon name={saving ? 'success' : 'sparkles'} size="md" />
        </Box>
        <Text fontSize="base" color="fg.default" lineHeight="1.45">
          {message}
        </Text>
      </Flex>
      {actionLabel && onAction && (
        <Box
          as="button"
          {...BUTTON_ATTRS}
          onClick={onAction}
          flexShrink={0}
          px="14px"
          py="7px"
          borderRadius="lg"
          fontSize="base"
          fontWeight="semibold"
          bg={saving ? 'green.600' : 'cardBG'}
          color={saving ? 'white' : 'addonText'}
          borderWidth="1px"
          borderColor={saving ? 'green.600' : 'addonText'}
          _hover={{ opacity: 0.9 }}
          _focusVisible={{ outline: '2px solid', outlineColor: 'green.600', outlineOffset: '2px' }}
        >
          {actionLabel}
        </Box>
      )}
    </Flex>
  );
}

export default UpgradeHint;
