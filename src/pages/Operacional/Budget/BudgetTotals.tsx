// src/pages/Operacional/Budget/BudgetTotals.tsx
// -----------------------------------------------------------------------------
// Totais do orçamento no formulário e na visualização (`TotalsSummary` do kit). Regra do front oficial (UT-001215/
// UT-001230, 29/12/2026), pela chave do ano "Soma no total da NF?":
//   - Sim: o valor em destaque é o "Total a pagar" (total sem tributos + tributos), que as formas de pagamento cobrem;
//   - Não: o Total fica em destaque e os tributos vão no bloco informativo ("não compõe o total em {ano}").
// Com item sem cálculo de tributos e a chave Sim, avisa que o total a pagar é parcial.
// -----------------------------------------------------------------------------

import { Box, Stack, Text } from '@chakra-ui/react';

import { FieldNote } from '@/components/ui/FieldNote';
import { TotalsSummary } from '@/components/ui/TotalsSummary';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

export interface BudgetTotalsProps {
  subtotal: number;
  discount: number;
  freight: number;
  /** Total SEM tributos. */
  total: number;
  /** Total dos tributos; `null` = ainda não calculado. */
  taxes: number | null;
  totalWithTaxes: number | null;
  /** Total a pagar (chave do ano Sim); `null` = ainda não calculado. */
  payable: number | null;
  /** Chave do ano "Soma no total". */
  taxesInTotal: boolean;
  /** Ano da data do orçamento, para a nota informativa. */
  year: string;
  /** Itens sem cálculo de tributos (só avisa com a chave Sim). */
  pendingItems?: number;
  /** Aviso "valores da última gravação" (mudança fiscal ainda não salva). */
  staleText?: string;
  /** O que mostrar no lugar do valor não calculado. */
  emptyText: string;
  testId: string;
}

export function BudgetTotals({
  subtotal,
  discount,
  freight,
  total,
  taxes,
  totalWithTaxes,
  payable,
  taxesInTotal,
  year,
  pendingItems = 0,
  staleText,
  emptyText,
  testId,
}: BudgetTotalsProps) {
  const { languageGB } = useLanguage();
  const T = languageGB.budgets.budget.form.fields.footer;
  const money = (value: number | null) => (value === null ? emptyText : formatCurrencyBRL(value));

  const base = [
    { key: 'subtotal', label: T.subtotal, value: money(subtotal) },
    { key: 'discount', label: T.discount, value: money(discount) },
    { key: 'freight', label: T.freight, value: money(freight) },
  ];

  if (!taxesInTotal) {
    return (
      <TotalsSummary
        testId={testId}
        lines={base}
        total={{ key: 'total', label: T.total, value: money(total) }}
        info={{
          lines: [
            { key: 'taxes', label: T.taxesTotal, value: money(taxes) },
            { key: 'total-with-taxes', label: T.totalWithTaxes, value: money(totalWithTaxes) },
          ],
          note: year ? T.taxesInformative.replace('{year}', year) : T.taxesHint,
        }}
      />
    );
  }

  return (
    <Stack gap={2} w={{ base: '100%', md: '380px' }}>
      <TotalsSummary
        testId={testId}
        lines={[
          ...base,
          { key: 'total', label: T.totalWithoutTaxes, value: money(total) },
          { key: 'taxes', label: T.taxesTotal, value: money(taxes) },
        ]}
        total={{ key: 'payable', label: T.totalPayable, value: money(payable), testId: `${testId}-payable` }}
      />
      <Text fontSize="xs" color="fg.muted">
        {T.payableHint}
      </Text>
      {staleText && (
        <Text fontSize="xs" color="fg.muted" data-testid={`${testId}-stale`}>
          {staleText}
        </Text>
      )}
      {pendingItems > 0 && (
        <Box data-testid={`${testId}-partial`}>
          <FieldNote text={T.taxesPartial.replace('{count}', String(pendingItems))} />
        </Box>
      )}
    </Stack>
  );
}

export default BudgetTotals;
