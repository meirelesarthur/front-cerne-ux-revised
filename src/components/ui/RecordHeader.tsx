// src/components/ui/RecordHeader.tsx
// Cabeçalho fixo de ficha de cadastro (07/12/2026): fica no topo enquanto a ficha rola e mostra o resumo do registro
// (pares rótulo e valor, a situação, um indicador à direita, a última alteração) e, embaixo, as abas da ficha
// (`children`, ex.: `RecordTabList`). O mesmo cabeçalho serve ao detalhe, à edição e à criação. Portável.
// Sem ações (decisão do dono, 08/12/2026): os botões da ficha ficam no RODAPÉ (`ActionFooter` no `footer` do
// `FormContainer` ou no rodapé do diálogo), nunca no cabeçalho — docs/ux/funcionalidades/rodape-e-botoes-de-acao.md.

import type { ReactNode } from 'react';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';

export interface RecordHeaderItem {
  key: string;
  label: string;
  value: ReactNode;
}

export interface RecordHeaderProps {
  /** Linha pequena acima do título (ex.: o código). */
  eyebrow?: ReactNode;
  title: string;
  /** Ao lado do título (ex.: `StatusTag`). */
  status?: ReactNode;
  /** O resumo do registro, em pares rótulo e valor. */
  items: RecordHeaderItem[];
  /** À direita do resumo (ex.: `CompletenessIndicator` e `LastChange`). */
  aside?: ReactNode;
  /** Embaixo do resumo, fixo junto (ex.: a lista de abas). */
  children?: ReactNode;
  /** Fica no topo ao rolar (padrão: não; decisão do dono em 07/12/2026: o cabeçalho rola com a página). */
  sticky?: boolean;
}

export function RecordHeader({ eyebrow, title, status, items, aside, children, sticky = false }: RecordHeaderProps) {
  return (
    <Box
      position={sticky ? 'sticky' : 'relative'}
      top={0}
      zIndex={2}
      bg="cardBG"
      pt={4}
      // Com abas embaixo, a linha é a da própria lista de abas (senão ficam duas linhas).
      borderBottomWidth={children ? 0 : '1px'}
      borderColor="semanticNeutral.200"
      data-testid="record-header"
    >
      {/* Uma linha só (decisão do dono, 08/12/2026): código e nome, depois o resumo (grupo, tipo, unidade…)
          separado por divisórias, e à direita o `aside`. Em tela estreita, quebra em linhas. */}
      <Flex align="center" justify="space-between" gap={6} rowGap={3} wrap="wrap" mb={3}>
        <Flex align="center" gap={5} rowGap={3} wrap="wrap" minW={0}>
          <Stack gap={0} minW={0}>
            {eyebrow && (
              <Text fontSize="xs" color="fg.muted" fontVariantNumeric="tabular-nums">
                {eyebrow}
              </Text>
            )}
            <Flex align="center" gap={3} wrap="wrap">
              <Text as="h2" fontSize="xl" fontWeight="bold" color="strongText" lineClamp="1">
                {title}
              </Text>
              {status}
            </Flex>
          </Stack>
          {items.map((item) => (
            <Stack
              key={item.key}
              gap={0}
              minW={0}
              pl={5}
              borderLeftWidth="1px"
              borderColor="semanticNeutral.200"
            >
              <Text fontSize="xs" color="fg.muted">
                {item.label}
              </Text>
              <Box fontSize="md" color="fg.default">
                {item.value}
              </Box>
            </Stack>
          ))}
        </Flex>
        {aside && (
          <Flex align="center" gap={6} rowGap={3} wrap="wrap" flexShrink={0} ml="auto" justify="flex-end">
            {aside}
          </Flex>
        )}
      </Flex>

      {children}
    </Box>
  );
}

export default RecordHeader;
