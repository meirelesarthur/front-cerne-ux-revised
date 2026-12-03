// src/components/ui/ItemBalance.tsx
// C-17 — Saldo por item (ESP-01; onda F7a da fila fiscal, 03/12/2026). Mostra quanto ainda pode ser recebido,
// devolvido ou complementado em cada item: original, já movimentado e saldo (o saldo é calculado aqui, nunca
// digitado). Saldo zero aparece com o selo; quando NENHUM item tem saldo, o aviso de bloqueio (C-16) vem logo
// abaixo, com o motivo, o próximo passo e o caminho certo — nada passa do saldo (critério da peça). Usos: a ordem
// vinculada na nota de entrada (F7a); devolução e entrega futura nas ondas seguintes. Portável.
//
// Estados: com saldo, saldo parcial, saldo zero (selo), tudo zerado (C-16 abaixo), sem itens (só o cabeçalho).
// Onda F8 (03/12/2026): coluna opcional de entrada (`entry`) à direita do saldo — a tela põe ali o que vai movimentar
// (ex.: a quantidade a devolver) e recebe o saldo calculado aqui, para limitar o campo. A conferência continua da tela.

import type { ReactNode } from 'react';

import { Flex, Stack, Text } from '@chakra-ui/react';

import { useLanguage } from '@/hooks/useLanguage';

import { Badge } from './Badge';
import { BlockNotice, type BlockNoticeProps } from './BlockNotice';
import { SimpleTable, type SimpleTableColumn } from './SimpleTable';

export interface ItemBalanceRow {
  key: string;
  label: ReactNode;
  /** Linha de apoio (ex.: a Operação da linha). */
  sublabel?: ReactNode;
  /** Quantidade original (pedida, comprada, emitida). */
  original: number;
  /** Já movimentada (recebida, devolvida, complementada). */
  moved: number;
  unit?: string;
}

export interface ItemBalanceProps {
  rows: ItemBalanceRow[];
  ariaLabel: string;
  /** Rótulos das colunas; o padrão é o do kit (Item, Pedido, Recebido, Saldo). */
  labels?: Partial<{ item: string; original: string; moved: string; balance: string }>;
  /** O aviso C-16 quando nenhum item tem saldo (motivo, próximo passo, ação). */
  blockedNotice?: Omit<BlockNoticeProps, 'tone' | 'children'>;
  /** Formato da quantidade (padrão: até 3 casas, pt-BR). */
  formatQuantity?: (value: number) => string;
  /** Coluna de entrada à direita do saldo (ex.: "Devolver"); recebe a linha e o saldo calculado pela peça. */
  entry?: { header: string; render: (row: ItemBalanceRow, balance: number) => ReactNode; minWidth?: string };
}

const round3 = (value: number) => Math.round((Number(value) || 0) * 1000) / 1000;

/** Saldo do item: original menos o movimentado, nunca negativo. */
export function itemBalance(original: number, moved: number): number {
  return Math.max(0, round3(original - moved));
}

/** Nenhum item com saldo (e ao menos um item): o uso fica bloqueado (C-16). */
export function itemBalanceExhausted(rows: Pick<ItemBalanceRow, 'original' | 'moved'>[]): boolean {
  return rows.length > 0 && rows.every((row) => itemBalance(row.original, row.moved) <= 0);
}

const defaultQuantity = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

export function ItemBalance({ rows, ariaLabel, labels, blockedNotice, formatQuantity = defaultQuantity, entry }: ItemBalanceProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.itemBalance;
  const columnLabels = { ...text.columns, ...labels };
  const columns: SimpleTableColumn[] = [
    { key: 'item', header: columnLabels.item, minWidth: '180px' },
    { key: 'original', header: columnLabels.original, align: 'right' },
    { key: 'moved', header: columnLabels.moved, align: 'right' },
    { key: 'balance', header: columnLabels.balance, align: 'right' },
    ...(entry ? [{ key: 'entry', header: entry.header, align: 'right' as const, minWidth: entry.minWidth ?? '160px' }] : []),
  ];
  const withUnit = (value: number, unit?: string) => (unit ? `${formatQuantity(value)} ${unit}` : formatQuantity(value));
  const exhausted = itemBalanceExhausted(rows);

  return (
    <Stack gap={0}>
      <SimpleTable
        ariaLabel={ariaLabel}
        columns={columns}
        rows={rows.map((row) => {
          const balance = itemBalance(row.original, row.moved);
          return {
            key: row.key,
            cells: {
              item: (
                <Stack gap={0} minW={0}>
                  <Text fontWeight="medium">{row.label}</Text>
                  {row.sublabel && (
                    <Text fontSize="sm" color="fg.muted">
                      {row.sublabel}
                    </Text>
                  )}
                </Stack>
              ),
              original: <Text css={{ fontVariantNumeric: 'tabular-nums' }}>{withUnit(row.original, row.unit)}</Text>,
              moved: <Text css={{ fontVariantNumeric: 'tabular-nums' }}>{withUnit(row.moved, row.unit)}</Text>,
              balance:
                balance > 0 ? (
                  <Text fontWeight="semibold" css={{ fontVariantNumeric: 'tabular-nums' }}>
                    {withUnit(balance, row.unit)}
                  </Text>
                ) : (
                  <Flex justify="flex-end">
                    <Badge label={text.zero} variant="neutral" />
                  </Flex>
                ),
              ...(entry ? { entry: entry.render(row, balance) } : {}),
            },
          };
        })}
      />
      {exhausted && blockedNotice && <BlockNotice {...blockedNotice} />}
    </Stack>
  );
}

export default ItemBalance;
