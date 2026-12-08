// src/components/Form/DetailGrid.tsx
// -----------------------------------------------------------------------------
// Grade de `ViewField`s para telas de DETALHE — adaptação de
// `GB.Cerne.UX/src/components/ui/DetailGrid.tsx` para Chakra UI v3
// (`SimpleGrid` + tokens desta SPA, ver `ViewField.tsx`).
//
// Rodada final fiscal (03/12/2026): o número de colunas pedido para a janela (`columns`) passa a ser o máximo, e cada
// coluna tem uma largura mínima (`fitColumns`, do kit). Quando o espaço da própria peça não comporta essa largura
// (janela de 768 px com os dois menus abertos, cartão estreito), a grade passa a ter menos colunas, em vez de espremer
// o valor letra a letra. Com espaço sobrando (o desktop de sempre), nada muda.
// -----------------------------------------------------------------------------
import type { ReactNode } from 'react';

import { SimpleGrid, SimpleGridProps } from '@chakra-ui/react';

import { fitColumns } from '@/components/ui/fitColumns';
import { columnsForm } from '@/constants/coluns-form';

import { ViewField } from './ViewField';

export interface DetailItem {
  /** Chave estável do item na lista — cai para `label` (depois índice) quando ausente. */
  itemKey?: string;
  label?: string;
  /** Ajuda do campo (C-07), opcional (onda F2 fiscal, 02/12/2026). */
  hint?: string;
  value?: ReactNode;
  /** Só na variante `field` (08/12/2026): peça curta à direita do rótulo (ex.: etiqueta de origem). */
  aside?: ReactNode;
}

interface DetailGridProps {
  items: DetailItem[];
  /** Default: `columnsForm.default` (base 1 / sm 2 / md 3 / lg 4), mesmo
   *  degrau responsivo já usado nas telas de detalhe do projeto. É o número MÁXIMO
   *  de colunas em cada degrau; com pouco espaço na peça, a grade usa menos. */
  columns?: SimpleGridProps['columns'];
  gap?: SimpleGridProps['gap'];
  /** Aditivo (08/12/2026): `field` = campos de leitura na altura do formulário (ver `ViewField`). Padrão `card`. */
  variant?: 'card' | 'field';
}

/** O espaço entre colunas, para a conta da largura (token de espaçamento inteiro; fora disso, o padrão 6). */
function gapToken(gap: DetailGridProps['gap']): number {
  if (typeof gap === 'number' && Number.isInteger(gap)) return gap;
  if (typeof gap === 'string' && /^\d+$/.test(gap)) return Number(gap);
  return 6;
}

/** `columns` (número ou degraus por janela) vira a mesma grade em `templateColumns`; outro formato fica como estava. */
function templateColumnsFor(
  columns: DetailGridProps['columns'],
  gap: DetailGridProps['gap']
): SimpleGridProps['templateColumns'] | undefined {
  const options = { gap: gapToken(gap) };
  if (typeof columns === 'number') return fitColumns(columns, options);
  if (columns && typeof columns === 'object' && !Array.isArray(columns)) {
    return Object.fromEntries(
      Object.entries(columns as Record<string, number>).map(([breakpoint, count]) => [
        breakpoint,
        fitColumns(Number(count), options),
      ])
    ) as SimpleGridProps['templateColumns'];
  }
  return undefined;
}

export function DetailGrid({ items, columns = columnsForm.default, gap = 6, variant = 'card' }: DetailGridProps) {
  const templateColumns = templateColumnsFor(columns, gap);
  return (
    <SimpleGrid {...(templateColumns ? { templateColumns } : { columns })} gap={gap}>
      {items.map((item, index) => (
        <ViewField
          key={item.itemKey ?? item.label ?? index}
          label={item.label}
          hint={item.hint}
          value={item.value}
          variant={variant}
          aside={item.aside}
        />
      ))}
    </SimpleGrid>
  );
}
