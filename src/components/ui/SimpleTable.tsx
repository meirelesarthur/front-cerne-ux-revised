// src/components/ui/SimpleTable.tsx
// Tabela de leitura (sem paginação/ordenação): cabeçalho em caixa-alta no padrão do DS, linhas com
// divisor, linhas de grupo e linha de total opcionais. Para quadros de referência (preços por
// faixa, limites de IA, módulos por plano). A tabela de listagens continua sendo o `Table`.
// Aditivo (08/12/2026): `stickyHeader` deixa o cabeçalho fixo ao rolar o contêiner de fora (ex.: painel lateral),
// para os nomes das colunas não sumirem numa tabela longa. Sem rolagem horizontal nesse modo.

import type { ReactNode } from 'react';

import { Box, Table as ChakraTable } from '@chakra-ui/react';

export interface SimpleTableColumn {
  key: string;
  header: ReactNode;
  align?: 'left' | 'right' | 'center';
  /** Coluna fixa à esquerda ao rolar a tabela na horizontal (use só na primeira coluna). */
  sticky?: boolean;
  /** Largura mínima (ex.: '160px'): com várias colunas, a tabela rola em vez de espremer. */
  minWidth?: string;
}

// Coluna fixa: fica por cima das outras ao rolar e ganha um divisor à direita.
const stickyCell = (bg: string) => ({
  position: 'sticky' as const,
  left: 0,
  zIndex: 1,
  bg,
  borderRightWidth: '1px',
  borderRightColor: 'semanticNeutral.200',
});

export type SimpleTableRow =
  | { key: string; kind?: 'row' | 'total'; cells: Record<string, ReactNode> }
  | { key: string; kind: 'group'; label: ReactNode }
  /**
   * Aditivo (22/12/2026): linha de DETALHE embaixo de uma linha de dados, ocupando todas as colunas, com o fundo
   * neutro do cabeçalho (ex.: "Ver tributos" do item do orçamento). Quem abre e fecha é a tela.
   */
  | { key: string; kind: 'detail'; content: ReactNode };

export interface SimpleTableProps {
  columns: SimpleTableColumn[];
  rows: SimpleTableRow[];
  ariaLabel: string;
  /**
   * Opcional: clique na linha de dados (não nas de grupo e total) abre o registro — recebe a `key`
   * da linha. Links dentro da célula devem parar a propagação. Sem ele, nada muda.
   */
  onRowClick?: (rowKey: string) => void;
  /** Cabeçalho fixo ao rolar o contêiner de fora (a tabela não rola na horizontal nesse modo). */
  stickyHeader?: boolean;
}

export function SimpleTable({ columns, rows, ariaLabel, onRowClick, stickyHeader = false }: SimpleTableProps) {
  return (
    <Box overflowX={stickyHeader ? 'visible' : 'auto'} borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="xl" bg="cardBG" boxShadow="cardShadow">
      <ChakraTable.Root size="sm" aria-label={ariaLabel} css={{ '& th, & td': { paddingInline: '12px', paddingBlock: '9px' } }}>
        <ChakraTable.Header>
          <ChakraTable.Row bg="semanticNeutral.100">
            {columns.map((col) => (
              <ChakraTable.ColumnHeader
                key={col.key}
                textAlign={col.align ?? 'left'}
                fontSize="xs"
                fontWeight="semibold"
                textTransform="uppercase"
                letterSpacing="0.06em"
                color="fg.muted"
                minW={col.minWidth}
                {...(col.sticky ? stickyCell('semanticNeutral.100') : {})}
                {...(stickyHeader ? { position: 'sticky' as const, top: 0, zIndex: 2, bg: 'semanticNeutral.100' } : {})}
              >
                {col.header}
              </ChakraTable.ColumnHeader>
            ))}
          </ChakraTable.Row>
        </ChakraTable.Header>
        <ChakraTable.Body>
          {rows.map((row) =>
            row.kind === 'group' ? (
              <ChakraTable.Row key={row.key} bg="semanticNeutral.100">
                <ChakraTable.Cell colSpan={columns.length} fontSize="xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="0.05em" color="fg.muted" py="6px">
                  {row.label}
                </ChakraTable.Cell>
              </ChakraTable.Row>
            ) : row.kind === 'detail' ? (
              <ChakraTable.Row key={row.key} bg="semanticNeutral.100">
                <ChakraTable.Cell colSpan={columns.length} borderColor="semanticNeutral.200" fontSize="base">
                  {row.content}
                </ChakraTable.Cell>
              </ChakraTable.Row>
            ) : (
              <ChakraTable.Row
                key={row.key}
                fontWeight={row.kind === 'total' ? 'semibold' : undefined}
                borderTopWidth={row.kind === 'total' ? '2px' : undefined}
                {...(onRowClick && row.kind !== 'total'
                  ? { cursor: 'pointer', _hover: { bg: 'semanticNeutral.100' }, onClick: () => onRowClick(row.key) }
                  : {})}
              >
                {columns.map((col) => (
                  <ChakraTable.Cell
                    key={col.key}
                    textAlign={col.align ?? 'left'}
                    fontSize="base"
                    verticalAlign="middle"
                    borderColor="semanticNeutral.200"
                    css={{ fontVariantNumeric: 'tabular-nums' }}
                    minW={col.minWidth}
                    {...(col.sticky ? stickyCell('cardBG') : {})}
                  >
                    {row.cells[col.key]}
                  </ChakraTable.Cell>
                ))}
              </ChakraTable.Row>
            )
          )}
        </ChakraTable.Body>
      </ChakraTable.Root>
    </Box>
  );
}

export default SimpleTable;
