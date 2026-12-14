// src/components/ui/ModuleLinkGrid.tsx
// -----------------------------------------------------------------------------
// Grade balanceada de `ModuleLinkCard` (centrais de agrupador). Em vez de colunas
// fixas alinhadas à esquerda (que deixavam vazio à direita), as colunas seguem a
// quantidade de cards (pedido do dono, 14/12/2026):
//   1 → 1 card centralizado (largura de uma coluna de 3);
//   2 → 2 por linha; 3 → 3 por linha; 4 → 2×2 ocupando a largura toda;
//   5+ → 3 por linha, e a última linha incompleta fica centralizada.
// Em telas menores o teto cai para 2 colunas (sm) e 1 (base), sempre centralizando
// a sobra. Feito com flex-wrap + `justify="center"`: a largura de cada card é a
// fração da linha descontados os espaços entre eles.
// -----------------------------------------------------------------------------

import { Children, type ReactNode } from 'react';

import { Box, Flex } from '@chakra-ui/react';

const GAP_PX = 16;

/** Colunas no tamanho largo (xl), conforme a quantidade de cards. */
export function balancedColumns(count: number): number {
  if (count <= 1) return 1;
  if (count === 2 || count === 4) return 2;
  return 3;
}

function basis(columns: number): string {
  return `calc((100% - ${(columns - 1) * GAP_PX}px) / ${columns})`;
}

export interface ModuleLinkGridProps {
  children: ReactNode;
}

export function ModuleLinkGrid({ children }: ModuleLinkGridProps) {
  const items = Children.toArray(children);
  const xl = balancedColumns(items.length);
  // Um card sozinho não estica: fica com a largura de uma coluna de 3, no centro.
  const xlBasis = items.length === 1 ? basis(3) : basis(xl);
  const smBasis = items.length === 1 ? basis(2) : basis(Math.min(xl, 2));

  return (
    <Flex wrap="wrap" justify="center" gap={`${GAP_PX}px`}>
      {items.map((child, index) => (
        <Box
          key={index}
          display="flex"
          minW={0}
          flexGrow={0}
          flexShrink={0}
          flexBasis={{ base: '100%', sm: smBasis, xl: xlBasis }}
        >
          {child}
        </Box>
      ))}
    </Flex>
  );
}
