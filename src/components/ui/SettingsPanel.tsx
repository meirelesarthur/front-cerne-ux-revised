// src/components/ui/SettingsPanel.tsx
// Caixa cinza de ÁREA numa tela de parametrização (decisão do dono, 08/12/2026): separa os blocos
// da tela (ex.: o fluxo e a aprovação no "Fluxo de compra") com fundo cinza claro, cantos
// arredondados e respiro interno; os cartões brancos ficam por dentro (`SettingsPanelCard` ou
// `RadioCardGroup`). Título com hint opcional (alta fidelidade) e subtítulo curto.
// Fundo pelo token `settingsPanelBG` (claro e escuro).

import type { ReactNode } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';

import { HintIcon } from './HintIcon';

export interface SettingsPanelProps {
  title?: string;
  /** Frase curta abaixo do título. */
  subtitle?: ReactNode;
  /** Explicação no ícone de ajuda ao lado do título. */
  hint?: string;
  children: ReactNode;
}

export function SettingsPanel({ title, subtitle, hint, children }: SettingsPanelProps) {
  return (
    <Box as="section" bg="settingsPanelBG" borderRadius="xl" p={{ base: 4, md: 5 }} minW={0}>
      {(title || subtitle) && (
        <Box mb={4}>
          {title && (
            <Flex align="center" gap={2}>
              <Text fontSize="xl" fontWeight="semibold" color="strongText">
                {title}
              </Text>
              {hint && <HintIcon label={hint} size={14} />}
            </Flex>
          )}
          {subtitle && (
            <Text fontSize="md" color="fg.muted" mt={1}>
              {subtitle}
            </Text>
          )}
        </Box>
      )}
      {children}
    </Box>
  );
}

/** Cartão branco dentro da caixa cinza (campos lado a lado, listas curtas). */
export function SettingsPanelCard({ children }: { children: ReactNode }) {
  return (
    <Box bg="cardBG" borderRadius="lg" borderWidth="1px" borderColor="cardBorder" p={4} minW={0}>
      {children}
    </Box>
  );
}

export default SettingsPanel;
