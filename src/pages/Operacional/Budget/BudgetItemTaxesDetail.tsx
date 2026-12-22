// src/pages/Operacional/Budget/BudgetItemTaxesDetail.tsx
// -----------------------------------------------------------------------------
// Decisão "A" do dono (19/12/2026), portada do front oficial (`BudgetItemTaxesDetail.tsx`) — detalhe do IBS/CBS
// ESTIMADO de um item do orçamento (só leitura; o servidor calcula a cada gravação). Mesmo conteúdo do oficial, com o
// kit deste front:
//   - em cima, `ViewField`: Situação, CST, Classificação e, quando vierem, Diferimento e Tributação regular;
//   - `SimpleTable` com uma linha por imposto (CBS, IBS UF, IBS município e Imposto Seletivo "Não calculado") e as
//     colunas Base, Alíquota (efetiva) e Valor;
//   - pendências do motor em `PendencyList` (frase do idioma por `taxEngineWarningText`; código desconhecido mostra a
//     frase da API). Pendência nunca bloqueia nada.
// Usado no formulário (linha "Ver tributos" da tabela de itens) e na visualização do orçamento.
// -----------------------------------------------------------------------------

import { SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { ViewField } from '@/components/Form/ViewField';
import { PendencyList } from '@/components/ui/PendencyList';
import { SimpleTable } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { taxEngineWarningText } from '@/pages/Fiscal/NfeEmitidas/taxEngineWarnings';

import type { ModuleNfeEmission } from '@/@types/language/module-nfe-emission';
import type { BudgetItemTaxGroup, BudgetItemTaxPendency, BudgetItemTaxes } from '@/@types/v2/Budgets';

/**
 * Frase da pendência no idioma (avisos conhecidos do motor) ou a frase da API.
 * @param {BudgetItemTaxPendency} pendency - pendência do item.
 * @param {ModuleNfeEmission} text - textos `nfeEmission` (frases do motor).
 * @return {string} texto a mostrar.
 */
export function budgetPendencyText(pendency: BudgetItemTaxPendency, text: ModuleNfeEmission): string {
  return (
    taxEngineWarningText({ code: pendency.code ?? '', context: pendency.context ?? {} }, text) ??
    pendency.message
  );
}

/** Percentual com até 4 casas (`0,9%`); vazio = "—". */
export function budgetTaxPercent(value: number | null | undefined): string {
  return value === null || value === undefined
    ? '—'
    : `${Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}%`;
}

interface Props {
  taxes: BudgetItemTaxes | null | undefined;
  /** O item mudou depois da última gravação: avisa que os valores serão recalculados. */
  stale?: boolean;
  testId?: string;
}

export function BudgetItemTaxesDetail({ taxes, stale = false, testId }: Props) {
  const { languageGB } = useLanguage();
  const text = languageGB.budgets.budget.form.fields;
  const T = text.taxes;

  if (!taxes) {
    return (
      <Text fontSize="md" color="fg.muted" data-testid={testId}>
        {text.item.taxesOnSave}
      </Text>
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
        rate: group ? budgetTaxPercent(group.effective_rate) : '—',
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

  const pendencies = taxes.pendencies.map((pendency) => budgetPendencyText(pendency, languageGB.nfeEmission));

  return (
    <Stack gap={3} py={1} data-testid={testId}>
      <SimpleGrid columns={{ base: 1, sm: 3, lg: 5 }} gap={3}>
        <ViewField label={T.status} value={taxes.status_label ?? taxes.status ?? '—'} />
        <ViewField label={T.cst} value={taxes.cst} />
        <ViewField label={T.classification} value={taxes.classification} />
        {!!taxes.deferral_percent && (
          <ViewField label={T.deferral} value={budgetTaxPercent(taxes.deferral_percent)} />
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

export default BudgetItemTaxesDetail;
