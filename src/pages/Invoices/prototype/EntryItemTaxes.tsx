// src/pages/Invoices/prototype/EntryItemTaxes.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026, front oficial; não portar) — "Impostos do item" na conferência da nota de entrada:
// seção recolhida (C-14, lembra a escolha), com o total no selo. Com XML, os impostos do documento ("Do documento"); na
// nota digitada, o cálculo pela Operação ("Calculado"). Embaixo, "Previsto na Ordem × nota", só informativo. A conta é
// a regra pura `entryInvoiceTaxes.ts`.
// -----------------------------------------------------------------------------

import { Flex, Stack, Text } from '@chakra-ui/react';

import { AdvancedSection } from '@/components/ui/AdvancedSection';
import { Badge } from '@/components/ui/Badge';
import { HintIcon } from '@/components/ui/HintIcon';
import { SimpleTable } from '@/components/ui/SimpleTable';

import type { ModuleReceivedDocuments } from '@/@types/language/module-received-documents';

import type { EntryItemTaxes as ItemTaxes, EntryOrderTaxes, EntryOrderTaxRow } from '@/pages/Fiscal/prototype/entryInvoiceTaxes';

import { fill, money } from '../../Fiscal/NfeEmitidas/prototype/nfeView';

/** Lembra no navegador se a seção fica aberta. */
export const ITEM_TAXES_STORAGE_KEY = 'nota-entrada.impostos-do-item';

const rateText = (rate: number | null) =>
  rate === null ? '—' : `${rate.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}%`;

/** Diferença com o sinal ("+ R$ 340,00", "− R$ 5,00"); sem sinal quando é zero. */
export const signedMoney = (value: number): string =>
  value === 0 ? money(0) : `${value > 0 ? '+' : '−'} ${money(Math.abs(value))}`;

export function EntryItemTaxes({
  itemKey,
  itemName,
  taxes,
  orderTaxes,
  text,
}: {
  itemKey: string;
  itemName: string;
  taxes: ItemTaxes;
  orderTaxes: EntryOrderTaxes;
  text: ModuleReceivedDocuments;
}) {
  const T = text.entry.itemTaxes;
  const O = text.entry.orderTaxes;
  const calculated = taxes.source === 'calculated';
  const difference = (row: EntryOrderTaxRow) => {
    if (row.difference === null) return '—';
    if (!row.different) return signedMoney(row.difference);
    return (
      <Text as="span" color={{ base: 'orange.700', _dark: 'orange.300' }} fontWeight="semibold">
        {signedMoney(row.difference)}
      </Text>
    );
  };

  return (
    <AdvancedSection
      title={T.title}
      hint={T.hint}
      storageKey={ITEM_TAXES_STORAGE_KEY}
      badge={taxes.rows.length > 0 ? money(taxes.total) : undefined}
    >
      {taxes.rows.length === 0 ? (
        <Text color="fg.muted" fontSize="sm">
          {taxes.without_calculation ? T.noCalculation : T.empty}
        </Text>
      ) : (
        <Stack gap={3}>
          <Flex>
            <Badge label={calculated ? T.calculated : T.fromDocument} variant={calculated ? 'info' : 'neutral'} />
          </Flex>
          <SimpleTable
            ariaLabel={fill(T.ariaLabel, { item: itemName })}
            columns={[
              { key: 'tax', header: T.columns.tax },
              { key: 'cst', header: T.columns.cst },
              { key: 'base', header: T.columns.base, align: 'right' },
              { key: 'rate', header: T.columns.rate, align: 'right' },
              { key: 'amount', header: T.columns.amount, align: 'right' },
            ]}
            rows={taxes.rows.map((row) => ({
              key: `${itemKey}-${row.tax}`,
              cells: {
                tax: T.names[row.tax],
                cst: row.cst ?? '—',
                base: row.base === null ? '—' : money(row.base),
                rate: rateText(row.rate),
                amount: money(row.amount),
              },
            }))}
          />
          <Text fontSize="sm" color="fg.muted" textAlign="right">
            {fill(T.total, { value: money(taxes.total) })}
          </Text>
        </Stack>
      )}

      <Stack gap={2} mt={4}>
        <Flex align="center" gap={1}>
          <Text fontSize="sm" fontWeight="semibold">
            {O.title}
          </Text>
          <HintIcon label={O.hint} />
        </Flex>
        {orderTaxes.status !== 'compared' ? (
          <Text color="fg.muted" fontSize="sm">
            {O.noForecast[orderTaxes.status]}
          </Text>
        ) : (
          <SimpleTable
            ariaLabel={fill(O.ariaLabel, { item: itemName })}
            columns={[
              { key: 'tax', header: O.columns.tax, sticky: true },
              { key: 'expected', header: O.columns.expected, align: 'right' },
              { key: 'invoice', header: O.columns.invoice, align: 'right' },
              { key: 'difference', header: O.columns.difference, align: 'right' },
            ]}
            rows={orderTaxes.rows.map((row) => ({
              key: `${itemKey}-${row.tax}`,
              cells: {
                tax: O.names[row.tax],
                expected: row.expected === null ? O.notEstimated : money(row.expected),
                invoice: row.invoice === null ? '—' : money(row.invoice),
                difference: difference(row),
              },
            }))}
          />
        )}
      </Stack>
    </AdvancedSection>
  );
}
