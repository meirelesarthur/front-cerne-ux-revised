// src/components/Form/ViewField.tsx
// -----------------------------------------------------------------------------
// Variante de VISUALIZAÇÃO (tela de detalhe) — adaptação do design system
// `cerne` para Chakra UI v3 + tokens desta SPA. Referência:
// `GB.Cerne.UX/src/components/ui/FormField.tsx:311-485` (variante `ViewField`)
// + `GB.Cerne.UX/src/components/ui/DetailGrid.tsx`. Contrato visual
// reproduzido: caixa com fundo sutil + borda sutil, rótulo em UPPERCASE `xs`
// dentro da caixa, valor abaixo, `—` para valor vazio.
//
// Divergência deliberada da Referência UX (adaptação, não cópia — esteira
// 061, decisão do dono): SEM o botão "copiar" no hover. As duas telas que
// consomem este componente (Centro de Custo, Saldo Inicial) foram reprovadas
// em DESIGN sem esse pedido; escopo da correção não inclui esse recurso.
//
// Tokens: `bg.muted` + `border.subtle` — não `bg.subtle` + `border.subtle`
// (par literal da Referência UX). No tema Chakra default desta SPA
// (`src/theme.ts`), `bg.subtle` e `border.subtle` resolvem para o MESMO
// valor (`gray.50` claro / `gray.950` escuro), o que tornaria a borda
// invisível. O par `bg.muted` + `border.subtle` já é usado neste mesmo
// repositório (`DetalheCentroCusto.tsx`, painel `DetailPanel`, anterior a
// esta tarefa) e preserva o efeito pretendido — caixa sutil com contorno
// perceptível — nos dois temas.
//
// Diferente de `InputReadOnly` (campo DERIVADO dentro de um formulário
// editável, aparência "desabilitado", usa `Field`/`Skeleton`/`register`):
// este componente é para telas de DETALHE somente-leitura, sem `useForm`.
// -----------------------------------------------------------------------------
import type { ReactNode } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';

import { Tooltip } from '@/components/TooLtip';
import { HintIcon } from '@/components/ui/HintIcon';

export interface ViewFieldProps {
  /** Rótulo do campo — renderizado em uppercase, `xs`, dentro da caixa. */
  label?: string;
  /** Ajuda do campo (C-07), ao lado do rótulo. Opcional, aditivo (onda F2 fiscal, 02/12/2026). */
  hint?: string;
  /** Valor a exibir. `undefined`/`null`/`''` viram `—` automaticamente. */
  value?: ReactNode;
  /**
   * Aditivo (08/12/2026): `field` desenha o campo de leitura do formulário — rótulo normal acima, caixa de 38px igual à
   * do campo desabilitado, valor em uma linha com reticências e o texto inteiro no tooltip. Padrão `card` (o de sempre).
   */
  variant?: 'card' | 'field';
  /** Só no `field`: peça curta à direita do rótulo (ex.: etiqueta de origem), sem aumentar a altura. */
  aside?: ReactNode;
}

function hasValue(value: ReactNode): boolean {
  return value !== undefined && value !== null && value !== '';
}

/** Campo de leitura na altura do campo do formulário (variante `field`). */
function ViewFieldLine({ label, hint, value, aside }: Omit<ViewFieldProps, 'variant'>) {
  const shown = hasValue(value) ? value : '—';
  const full = typeof shown === 'string' || typeof shown === 'number' ? String(shown) : undefined;
  return (
    <Flex direction="column" gap="6px" minW={0}>
      <Flex align="center" gap="6px" h="20px" minW={0}>
        {label && (
          <Text fontSize="base" fontWeight="medium" color="strongText" lineHeight="20px" truncate>
            {label}
          </Text>
        )}
        {hint && <HintIcon label={hint} size={12} />}
        {aside && (
          <Box ml="auto" flexShrink={0}>
            {aside}
          </Box>
        )}
      </Flex>
      <Tooltip label={full}>
        <Flex
          align="center"
          h="38px"
          px={3}
          minW={0}
          borderWidth="1.5px"
          borderColor="border1"
          borderRadius="8px"
          bg="semanticNeutral.200"
          color="semanticNeutral.700"
          {...(full ? { tabIndex: 0, 'aria-label': label ? `${label}: ${full}` : full } : {})}
          _focusVisible={{ outline: '2px solid', outlineColor: 'focusGlow' }}
        >
          <Text as={full ? 'p' : 'div'} fontSize="xl" truncate minW={0}>
            {shown}
          </Text>
        </Flex>
      </Tooltip>
    </Flex>
  );
}

export function ViewField({ label, hint, value, variant = 'card', aside }: ViewFieldProps) {
  if (variant === 'field') return <ViewFieldLine label={label} hint={hint} value={value} aside={aside} />;
  return (
    <Box
      bg="bg.muted"
      border="1px solid"
      borderColor="border.subtle"
      borderRadius="md"
      px={4}
      py={3}
    >
      {label && (
        <Flex align="center" gap="6px" mb={1}>
          <Text
            fontSize="xs"
            fontWeight="semibold"
            color="fg.subtle"
            textTransform="uppercase"
            letterSpacing="wide"
          >
            {label}
          </Text>
          {hint && <HintIcon label={hint} size={12} />}
        </Flex>
      )}
      {/* Valor que não é texto (selo, lista) vai num `div`: `<p>` não aceita bloco dentro (onda F4 fiscal). */}
      <Text as={typeof value === 'object' && value !== null ? 'div' : 'p'} fontSize="sm" color="fg.default">
        {hasValue(value) ? value : '—'}
      </Text>
    </Box>
  );
}
