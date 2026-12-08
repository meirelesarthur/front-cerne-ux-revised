// src/components/ui/RecordTabList.tsx
// Abas de ficha de cadastro com contador de erros (07/12/2026): a lista de abas (`Tabs.List`, variante outline, a
// mesma do detalhe do Emissor) em que cada aba pode mostrar quantos erros tem. Usar dentro de `Tabs.Root` (o
// conteúdo de cada aba é `Tabs.Content` da tela). Portável.

import { Box, Flex, Tabs } from '@chakra-ui/react';

export interface RecordTab {
  value: string;
  label: string;
  /** Erros da aba (mostrados a partir de 1). */
  errorCount?: number;
}

export interface RecordTabListProps {
  tabs: RecordTab[];
  /** Texto de leitura do contador (ex.: "2 erros"). */
  errorLabel: (count: number) => string;
}

export function RecordTabList({ tabs, errorLabel }: RecordTabListProps) {
  return (
    <Tabs.List>
      {tabs.map((tab) => (
        // Aba ativa "vazada" (08/12/2026): fica acima da linha da lista (desenhada por um pseudo-elemento
        // posicionado, que passava por cima dela) e com o fundo da ficha (`cardBG`), não o de formulário.
        <Tabs.Trigger
          key={tab.value}
          value={tab.value}
          whiteSpace="nowrap"
          position="relative"
          zIndex={1}
          _selected={{ bg: 'cardBG' }}
        >
          <Flex align="center" gap={2}>
            {tab.label}
            {!!tab.errorCount && tab.errorCount > 0 && (
              <Box
                as="span"
                minW="20px"
                h="20px"
                px="6px"
                borderRadius="full"
                bg="feedBack.error"
                color="feedBack.errorMain"
                fontSize="xs"
                fontWeight="semibold"
                display="inline-flex"
                alignItems="center"
                justifyContent="center"
                aria-label={errorLabel(tab.errorCount)}
                title={errorLabel(tab.errorCount)}
                data-testid={`tab-errors-${tab.value}`}
              >
                {tab.errorCount}
              </Box>
            )}
          </Flex>
        </Tabs.Trigger>
      ))}
    </Tabs.List>
  );
}

export default RecordTabList;
