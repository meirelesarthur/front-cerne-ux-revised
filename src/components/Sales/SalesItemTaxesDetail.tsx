// src/components/Sales/SalesItemTaxesDetail.tsx
// -----------------------------------------------------------------------------
// Detalhe dos tributos ESTIMADOS de um item de venda (orçamento e Pedido), só leitura: o servidor calcula a cada
// gravação. Nasceu como `BudgetItemTaxesDetail` (decisão "A" do dono, 19/12/2026) e passou para cá em 29/12/2026, com a
// FOTO FISCAL do item (DEC-534), como no front oficial. Mesmo conteúdo do oficial, com o kit deste front:
//   - em cima, `ViewField`: Situação, CST, Classificação e, quando vierem, Diferimento e Tributação regular;
//   - `SimpleTable` com uma linha por imposto (CBS, IBS UF, IBS município e Imposto Seletivo "Não calculado") e as
//     colunas Base, Alíquota (efetiva) e Valor;
//   - "Foto fiscal": versão e data do cálculo, Operação, CFOP, NCM, grupo, tipo fiscal e motivo; o selo "Copiado do
//     orçamento" aparece no item do Pedido que veio da conversão (`origin.type = budget`);
//   - pendências do motor em `PendencyList`. Pendência nunca bloqueia nada.
// -----------------------------------------------------------------------------

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { taxEngineWarningText } from '@/pages/Fiscal/NfeEmitidas/taxEngineWarnings';

import { ViewField } from '@/components/Form/ViewField';
import { Badge } from '@/components/ui/Badge';
import { PendencyList } from '@/components/ui/PendencyList';
import { SimpleTable } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';

import type { ModuleNfeEmission } from '@/@types/language/module-nfe-emission';
import type {
  BudgetItemTaxGroup,
  BudgetItemTaxPendency,
  BudgetItemTaxes,
  SalesTaxSheet,
} from '@/@types/v2/Budgets';

/**
 * Frase da pendência no idioma (avisos conhecidos do motor) ou a frase da API.
 * @param {BudgetItemTaxPendency} pendency - pendência do item.
 * @param {ModuleNfeEmission} text - textos `nfeEmission` (frases do motor).
 * @return {string} texto a mostrar.
 */
export function salesPendencyText(pendency: BudgetItemTaxPendency, text: ModuleNfeEmission): string {
  return (
    taxEngineWarningText({ code: pendency.code ?? '', context: pendency.context ?? {} }, text) ??
    pendency.message
  );
}

/** Percentual com até 4 casas (`0,9%`); vazio = "—". */
export function salesTaxPercent(value: number | null | undefined): string {
  return value === null || value === undefined
    ? '—'
    : `${Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}%`;
}

function show(value: string | number | null | undefined): string {
  return value === null || value === undefined || value === '' ? '—' : String(value);
}

/** Foto fiscal do item: o que valia no cálculo gravado. */
function TaxSheetBlock({ taxSheet, testId }: { taxSheet: SalesTaxSheet; testId?: string }) {
  const { languageGB } = useLanguage();
  const S = languageGB.budgets.budget.form.fields.sheet;
  const { operation, product } = taxSheet;
  const operationLabel =
    operation.code === null || operation.code === undefined
      ? show(operation.description)
      : `${operation.code} - ${show(operation.description)}`;

  return (
    <Box data-testid={testId}>
      <Flex gap={2} align="center" wrap="wrap" mb={2}>
        <Text fontSize="base" fontWeight="semibold">
          {S.title}
        </Text>
        <Text fontSize="base" color="fg.muted" data-testid={testId ? `${testId}-version` : undefined}>
          {S.version
            .replace('{version}', String(taxSheet.version))
            .replace('{date}', formatDate(taxSheet.calculated_at, 'dd/MM/yyyy HH:mm'))}
        </Text>
        {taxSheet.origin?.type === 'budget' && <Badge label={S.copiedFromBudget} variant="info" />}
      </Flex>
      <SimpleGrid columns={{ base: 1, sm: 2, lg: 5 }} gap={3}>
        <ViewField label={S.operation} value={operationLabel} />
        <ViewField label={S.cfop} value={show(operation.cfop)} />
        <ViewField label={S.ncm} value={show(product.ncm)} />
        <ViewField label={S.group} value={show(product.group)} />
        <ViewField label={S.fiscalType} value={show(product.fiscal_type)} />
      </SimpleGrid>
      {taxSheet.reason && (
        <Text fontSize="base" mt={2} data-testid={testId ? `${testId}-reason` : undefined}>
          {S.reason}: {taxSheet.reason}
        </Text>
      )}
    </Box>
  );
}

export interface SalesItemTaxesDetailProps {
  taxes: BudgetItemTaxes | null | undefined;
  /** DEC-534: foto fiscal do item; nula/ausente = não mostra o bloco. */
  taxSheet?: SalesTaxSheet | null;
  /** O item mudou depois da última gravação: avisa que os valores serão recalculados. */
  stale?: boolean;
  testId?: string;
}

export function SalesItemTaxesDetail({ taxes, taxSheet, stale = false, testId }: SalesItemTaxesDetailProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.budgets.budget.form.fields;
  const T = text.taxes;

  const sheetBlock = taxSheet ? (
    <TaxSheetBlock taxSheet={taxSheet} testId={testId ? `${testId}-sheet` : undefined} />
  ) : null;

  if (!taxes) {
    return (
      <Stack gap={3} py={1} data-testid={testId}>
        <Text fontSize="md" color="fg.muted">
          {text.item.taxesOnSave}
        </Text>
        {sheetBlock}
      </Stack>
    );
  }

  const groups: { key: string; label: string; group: BudgetItemTaxGroup | null }[] = [
    { key: 'cbs', label: T.cbs, group: taxes.cbs },
    { key: 'ibs_state', label: T.ibsState, group: taxes.ibs_state },
    { key: 'ibs_municipal', label: T.ibsMunicipal, group: taxes.ibs_municipal },
  ];

  const rows = [
    ...groups.map(({ key, label, group }) => ({
      key,
      cells: {
        tax: label,
        base: group ? formatCurrencyBRL(group.base) : '—',
        rate: group ? salesTaxPercent(group.effective_rate) : '—',
        value: group ? formatCurrencyBRL(group.value) : '—',
      },
    })),
    {
      key: 'selective',
      cells: {
        tax: T.selectiveTax,
        base: '—',
        rate: '—',
        value: (
          <Text as="span" fontSize="inherit" color="fg.muted">
            {T.notCalculated}
          </Text>
        ),
      },
    },
  ];

  const pendencies = taxes.pendencies.map((pendency) => salesPendencyText(pendency, languageGB.nfeEmission));

  return (
    <Stack gap={3} py={1} data-testid={testId}>
      <SimpleGrid columns={{ base: 1, sm: 3, lg: 5 }} gap={3}>
        <ViewField label={T.status} value={taxes.status_label ?? taxes.status ?? '—'} />
        <ViewField label={T.cst} value={taxes.cst} />
        <ViewField label={T.classification} value={taxes.classification} />
        {!!taxes.deferral_percent && (
          <ViewField label={T.deferral} value={salesTaxPercent(taxes.deferral_percent)} />
        )}
        {taxes.regular && (
          <ViewField
            label={T.regular}
            value={`${taxes.regular.cst ?? '—'} / ${taxes.regular.classification ?? '—'}`}
          />
        )}
      </SimpleGrid>

      {stale && (
        <Text fontSize="base" color="fg.muted">
          {text.item.taxesStale}
        </Text>
      )}

      {sheetBlock}

      <SimpleTable
        ariaLabel={T.title}
        columns={[
          { key: 'tax', header: T.title, minWidth: '160px' },
          { key: 'base', header: T.base, align: 'right', minWidth: '120px' },
          { key: 'rate', header: T.rate, align: 'right', minWidth: '96px' },
          { key: 'value', header: T.value, align: 'right', minWidth: '120px' },
        ]}
        rows={rows}
      />

      <PendencyList title={T.pendencies} items={pendencies} testId={testId ? `${testId}-pendencies` : undefined} />
    </Stack>
  );
}

export default SalesItemTaxesDetail;
