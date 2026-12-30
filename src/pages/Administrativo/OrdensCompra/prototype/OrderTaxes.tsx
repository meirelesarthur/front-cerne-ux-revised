// src/pages/Administrativo/OrdensCompra/prototype/OrderTaxes.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, novidade do front oficial) — IMPOSTOS ESTIMADOS da Ordem:
//   - `OrderTaxesSection`: no detalhe (aba Itens), com "Calcular estimativa" /
//     "Recalcular";
//   - `OrderTaxesPreview`: na avulsa, antes de a Ordem existir; o selo traz o
//     total mesmo recolhido.
// Linha sem estimativa diz por quê (nunca zero); o "Total estimado" só aparece com
// alguma linha calculada. O cálculo de demonstração só tem IBS e CBS: as demais
// colunas ficam "—". O IBS e a CBS somam no total a pagar e nas parcelas.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';
import { format } from 'date-fns';

import { Button } from '@/components/Button';
import { AdvancedSection } from '@/components/ui/AdvancedSection';
import { HintIcon } from '@/components/ui/HintIcon';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { fillTemplate } from '@/pages/CadastrosBase/OperacoesFiscais/productFilterText';

import { RequestTabEmpty } from '../../Solicitacao/RequestTabParts';

import {
  type OrderTaxes,
  type OrderTaxLine,
  type PurchaseOrderEntity,
  recalculatePurchaseOrderTaxes,
} from './purchaseOrderEntity';
import { cancelledQuantity, lineIsFinancial, payableLineTax } from './purchaseOrderLines';

/** Tributos que o cálculo de demonstração não traz: a coluna existe e fica "—". */
const WITHOUT_ESTIMATE = ['cfop', 'icms', 'ipi', 'pis', 'cofins', 'st'] as const;

function useTaxTexts() {
  const { languageGB } = useLanguage();
  return languageGB.requestPurchases.requestPurchase.form.prototype.orderFlow.taxes;
}

const calculated = (lines: OrderTaxLine[]) => lines.filter((line) => line.status === 'calculated');
const sumOf = (lines: OrderTaxLine[], key: 'ibs' | 'cbs' | 'total') =>
  Math.round(calculated(lines).reduce((sum, line) => sum + (line[key] ?? 0), 0) * 100) / 100;

function OrderTaxesTable({
  lines,
  canceledTax,
}: {
  lines: OrderTaxLine[];
  /** IBS e CBS das quantidades canceladas; `null` = nada foi cancelado. */
  canceledTax?: number | null;
}) {
  const text = useTaxTexts();
  const columns: SimpleTableColumn[] = [
    { key: 'item', header: text.columns.item, minWidth: '160px' },
    ...WITHOUT_ESTIMATE.map((key) => ({ key, header: text.columns[key], align: (key === 'cfop' ? 'left' : 'right') as 'left' | 'right' })),
    { key: 'ibs', header: text.columns.ibs, align: 'right' },
    { key: 'cbs', header: text.columns.cbs, align: 'right' },
    { key: 'total', header: text.columns.total, align: 'right' },
  ];
  const blanks = Object.fromEntries(WITHOUT_ESTIMATE.map((key) => [key, '—']));
  const money = (value: number | null) => (value === null ? '—' : formatCurrencyBRL(value));

  const rows: SimpleTableRow[] = lines.map((line, index) => {
    const pendencies = line.pendencies.length > 0 && (
      <HintIcon label={fillTemplate(text.pendenciesHint, { list: line.pendencies.join(' ') })} />
    );
    return {
      key: line.item_uuid || String(index),
      cells: {
        item: (
          <Box>
            <Text>{line.name}</Text>
            {line.bonus && (
              <Text fontSize="sm" color="fg.muted">
                {text.bonus}
              </Text>
            )}
          </Box>
        ),
        ...blanks,
        ibs: line.status === 'calculated' ? money(line.ibs) : '—',
        cbs: line.status === 'calculated' ? money(line.cbs) : '—',
        total: (
          <Flex as="span" align="center" justify="flex-end" gap={1}>
            {line.status === 'calculated' ? money(line.total) : line.status === 'no_product' ? text.noProduct : text.noEstimate}
            {pendencies}
          </Flex>
        ),
      },
    };
  });
  if (calculated(lines).length > 0) {
    rows.push({
      key: 'tax-totals',
      kind: 'total',
      cells: {
        item: text.totals,
        ...blanks,
        ibs: formatCurrencyBRL(sumOf(lines, 'ibs')),
        cbs: formatCurrencyBRL(sumOf(lines, 'cbs')),
        total: formatCurrencyBRL(sumOf(lines, 'total')),
      },
    });
  }
  const missing = lines.filter((line) => !line.bonus && line.status !== 'calculated').length;

  return (
    <Stack gap={2}>
      <SimpleTable columns={columns} rows={rows} ariaLabel={text.title} />
      {canceledTax != null && (
        <Text fontSize="sm" color="fg.muted">
          {canceledTax > 0 ? fillTemplate(text.canceledDeducted, { value: formatCurrencyBRL(canceledTax) }) : text.canceledIncluded}
        </Text>
      )}
      {missing > 0 && (
        <Text fontSize="sm" color="feedBack.warnText">
          {fillTemplate(text.payableIncomplete, { n: missing })}
        </Text>
      )}
    </Stack>
  );
}

/** "Impostos estimados" no detalhe da Ordem. */
export function OrderTaxesSection({
  order,
  canRecalculate,
  onDone,
}: {
  order: PurchaseOrderEntity;
  /** Pode editar e a Ordem está em aprovação ou aguardando a compra. */
  canRecalculate: boolean;
  onDone: () => Promise<unknown> | void;
}) {
  const text = useTaxTexts();
  const [busy, setBusy] = useState(false);
  const taxes = order.taxes ?? null;
  const anyEstimate = !!taxes && calculated(taxes.lines).length > 0;

  async function recalculate() {
    setBusy(true);
    try {
      const result = await recalculatePurchaseOrderTaxes(order.uuid);
      await onDone();
      const changed = result.order_total !== undefined && result.order_total !== order.order_total;
      toaster.success({
        title: text.title,
        description: changed
          ? fillTemplate(text.recalculatedTotal, { total: formatCurrencyBRL(result.order_total as number) })
          : text.recalculated,
      });
    } catch (error) {
      toaster.error({ title: text.title, description: extractApiErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  // Com saldo cancelado, a tabela segue na quantidade pedida; a frase diz quanto já saiu do total a pagar.
  const taxOf = (uuid: string) => taxes?.lines.find((line) => line.item_uuid === uuid)?.total ?? null;
  const cancelledItems = order.items.filter((item) => cancelledQuantity(item) > 0 && taxOf(item.uuid) !== null);
  const canceledTax = cancelledItems
    .filter(lineIsFinancial)
    .reduce((sum, item) => sum + (taxOf(item.uuid) as number) - payableLineTax({ ...item, tax_value: taxOf(item.uuid) }), 0);

  const rule = text.payableRule.added;
  return (
    <AdvancedSection
      title={text.title}
      hint={
        taxes ? fillTemplate(text.hint, { at: format(new Date(taxes.at), 'dd/MM/yyyy HH:mm'), rule }) : fillTemplate(text.hintNoDate, { rule })
      }
      badge={text.badge}
      storageKey="purchase-order.estimated-taxes"
      defaultOpen
    >
      <Stack gap={3} data-testid="order-taxes">
        {canRecalculate && (
          <Flex justify="flex-end">
            <Button
              title={anyEstimate ? text.recalculate : text.calculate}
              variant="outline"
              size="sm"
              type="button"
              onClick={recalculate}
              loading={busy}
              disabled={busy}
            />
          </Flex>
        )}
        {taxes ? (
          <OrderTaxesTable lines={taxes.lines} canceledTax={cancelledItems.length > 0 ? Math.round(canceledTax * 100) / 100 : null} />
        ) : (
          <RequestTabEmpty>{text.empty}</RequestTabEmpty>
        )}
      </Stack>
    </AdvancedSection>
  );
}

/** "Impostos estimados" na avulsa; enquanto recalcula, o último valor fica esmaecido. */
export function OrderTaxesPreview({ taxes, isPending = false }: { taxes: OrderTaxes | null | undefined; isPending?: boolean }) {
  const text = useTaxTexts();
  if (!taxes || taxes.lines.length === 0) return null;
  return (
    <AdvancedSection
      title={text.title}
      hint={fillTemplate(text.hintNoDate, { rule: text.payableRule.added })}
      badge={
        calculated(taxes.lines).length > 0
          ? fillTemplate(text.badgeTotal, { total: formatCurrencyBRL(sumOf(taxes.lines, 'total')) })
          : text.badge
      }
      storageKey="purchase-order.standalone-taxes"
    >
      {/* Largura 0 + mínimo de 100%: a tabela rola dentro do grupo e não alarga o formulário. */}
      <Box w={0} minW="full" aria-busy={isPending} opacity={isPending ? 0.6 : 1}>
        <OrderTaxesTable lines={taxes.lines} />
      </Box>
    </AdvancedSection>
  );
}
