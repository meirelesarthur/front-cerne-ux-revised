// src/components/Sales/SalesItemsTaxesSection.tsx
// -----------------------------------------------------------------------------
// Seção recolhível "Detalhar impostos" do orçamento e do Pedido (front oficial, UT-001228/UT-001229; 29/12/2026): a
// linha do item fica só com os números e a Operação e os tributos de cada item vêm aqui, numa `SimpleTable` do kit
// (Produto, Operação, Tributos) com o detalhe e a foto fiscal ao abrir (`SalesItemTaxesDetail`). Recolhida por padrão,
// lembra a escolha (`storageKey`) e abre sozinha quando a API recusa a Operação de um item.
//   - `SalesItemsTaxesSection`: a casca, com as células prontas (usada direto nas telas de visualização);
//   - `SalesItemsTaxesFormSection`: a versão de formulário (react-hook-form), com o seletor de Operação do item: sem
//     Operação própria mostra "Do cabeçalho: {Operação}"; só oferece as compatíveis com o produto (serviço ↔ serviço).
// -----------------------------------------------------------------------------

import { type ReactNode, useEffect, useState } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { type Control, useController, useFormState, useWatch } from 'react-hook-form';

import {
  type BudgetOperationOption,
  budgetOperationLabel,
  operationFitsProduct,
} from '@/pages/Operacional/Budget/budget-operation';

import { Button } from '@/components/Button';
import { AdvancedSection } from '@/components/ui/AdvancedSection';
import { SimpleTable, type SimpleTableRow } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { getProduct } from '@/services/v2/Products/product-service';

import type { BudgetItemTaxes, BudgetOperationRef, SalesTaxSheet } from '@/@types/v2/Budgets';

import { hasDirtyLeaf, isServiceProduct, SALES_FISCAL_ITEM_KEYS } from './sales-fiscal';
import { SalesItemTaxesDetail } from './SalesItemTaxesDetail';
import { SalesOperationSelect } from './SalesOperationSelect';

export interface SalesItemsTaxesRow {
  key: string;
  /** Prefixo dos `data-testid` da linha (ex.: `budget-item-0`). */
  testId: string;
  product: ReactNode;
  operation: ReactNode;
  /** Total dos tributos do item (ou "Calculado ao salvar"). */
  taxes: ReactNode;
  /** Conteúdo aberto por "Ver tributos"; ausente = sem botão. */
  detail?: ReactNode;
}

export interface SalesItemsTaxesSectionProps {
  rows: SalesItemsTaxesRow[];
  storageKey: string;
  hasErrors?: boolean;
  testId?: string;
}

export function SalesItemsTaxesSection({ rows, storageKey, hasErrors = false, testId }: SalesItemsTaxesSectionProps) {
  const { languageGB } = useLanguage();
  const itemText = languageGB.budgets.budget.form.fields.item;
  const [open, setOpen] = useState<Set<string>>(new Set());

  if (rows.length === 0) return null;

  function toggle(key: string) {
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const tableRows: SimpleTableRow[] = rows.flatMap((row): SimpleTableRow[] => {
    const isOpen = open.has(row.key);
    const dataRow: SimpleTableRow = {
      key: row.key,
      cells: {
        product: row.product,
        operation: <Box data-testid={`${row.testId}-operation`}>{row.operation}</Box>,
        taxes: (
          <Flex align="center" justify="flex-end" gap={2} wrap="wrap">
            <Box
              as="span"
              whiteSpace="nowrap"
              css={{ fontVariantNumeric: 'tabular-nums' }}
              data-testid={`${row.testId}-taxes-total`}
            >
              {row.taxes}
            </Box>
            {row.detail && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                action="none"
                iconName={isOpen ? 'chevron-up' : 'chevron-down'}
                iconPosition="end"
                title={isOpen ? itemText.hideTaxes : itemText.showTaxes}
                onClick={() => toggle(row.key)}
                aria-expanded={isOpen}
                data-testid={`${row.testId}-taxes-toggle`}
              />
            )}
          </Flex>
        ),
      },
    };
    return isOpen && row.detail
      ? [dataRow, { key: `${row.key}-taxes`, kind: 'detail', content: row.detail }]
      : [dataRow];
  });

  return (
    <Box mt={4} data-testid={testId}>
      <AdvancedSection
        title={itemText.detailTaxes}
        hint={itemText.detailTaxesHint}
        storageKey={storageKey}
        hasErrors={hasErrors}
        forceOpen={hasErrors}
      >
        <SimpleTable
          ariaLabel={itemText.detailTaxes}
          columns={[
            { key: 'product', header: itemText.product, minWidth: '200px' },
            { key: 'operation', header: itemText.operation, minWidth: '260px' },
            { key: 'taxes', header: itemText.taxes, align: 'right', minWidth: '200px' },
          ]}
          rows={tableRows}
          density="compact"
        />
      </AdvancedSection>
    </Box>
  );
}

/** Item gravado (orçamento ou Pedido) que alimenta a seção nas telas de visualização. */
interface SavedItem {
  uuid: string;
  product?: { description?: string | null } | null;
  operation?: BudgetOperationRef | null;
  taxes?: BudgetItemTaxes | null;
  tax_sheet?: SalesTaxSheet | null;
}

/**
 * Linhas da seção na visualização: Operação efetiva, total e o detalhe com a foto fiscal.
 * @param {SavedItem[]} items - itens gravados.
 * @param {string} prefix - prefixo dos `data-testid` (ex.: `order-detail-item`).
 * @return {SalesItemsTaxesRow[]} linhas prontas.
 */
export function savedItemsTaxesRows(items: SavedItem[], prefix: string): SalesItemsTaxesRow[] {
  return items.map((item, index) => {
    const testId = `${prefix}-${index}`;
    return {
      key: item.uuid,
      testId,
      product: item.product?.description ?? '—',
      operation: item.operation ? budgetOperationLabel(item.operation) : '—',
      taxes: item.taxes ? formatCurrencyBRL(item.taxes.total) : '—',
      detail:
        item.taxes || item.tax_sheet ? (
          <SalesItemTaxesDetail taxes={item.taxes} taxSheet={item.tax_sheet ?? null} testId={`${testId}-taxes`} />
        ) : undefined,
    };
  });
}

// ---- Versão de formulário ------------------------------------------------------------------------------------------

interface FieldValues {
  operation?: BudgetOperationOption | null;
  items: {
    product: { label: string; value: string } | null;
    operation?: BudgetOperationOption | null;
    product_is_service?: boolean | null;
    taxes?: BudgetItemTaxes | null;
    tax_sheet?: SalesTaxSheet | null;
  }[];
}

type FormControl = Control<FieldValues>;

function ProductCell({ control, index }: { control: FormControl; index: number }) {
  const product = useWatch({ control, name: `items.${index}.product` });
  return (
    <Text fontSize="inherit" lineClamp="2" title={product?.label}>
      {product?.label ?? '—'}
    </Text>
  );
}

function OperationCell({
  control,
  index,
  disabled,
  productQueryKey,
}: {
  control: FormControl;
  index: number;
  disabled: boolean;
  productQueryKey: string;
}) {
  const { languageGB } = useLanguage();
  const itemText = languageGB.budgets.budget.form.fields.item;
  const { field, fieldState } = useController({ control, name: `items.${index}.operation` });
  const headerOperation = useWatch({ control, name: 'operation' }) ?? null;
  const product = useWatch({ control, name: `items.${index}.product` });
  const known = useWatch({ control, name: `items.${index}.product_is_service` });

  // O item gravado não traz o tipo fiscal do produto: lido do produto completo (em cache por produto) só para filtrar
  // as Operações compatíveis (como no oficial). A API confere ao salvar.
  const productUuid = product?.value;
  const fiscalTypeQuery = useQuery({
    queryKey: [productQueryKey, 'product-fiscal-type', productUuid],
    queryFn: async () => isServiceProduct((await getProduct(productUuid as string)).data),
    enabled: !!productUuid && (known === null || known === undefined),
    staleTime: 5 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const productIsService = known ?? fiscalTypeQuery.data ?? null;

  // Produto trocado por um que não aceita a Operação própria do item: volta para a do cabeçalho.
  useEffect(() => {
    const own = field.value;
    if (own && !operationFitsProduct(own.isService, productIsService)) field.onChange(null);
  }, [productIsService]);

  return (
    <SalesOperationSelect
      name={field.name}
      ariaLabel={itemText.operation}
      placeholder={
        headerOperation ? `${itemText.operationFromHeader}: ${headerOperation.label}` : itemText.operationFromHeader
      }
      value={field.value ?? null}
      onChange={(option) => field.onChange(option)}
      error={fieldState.error?.message}
      disabled={disabled}
      isClearable
      productIsService={productIsService}
    />
  );
}

function TaxesTotalCell({ control, index }: { control: FormControl; index: number }) {
  const { languageGB } = useLanguage();
  const taxes = useWatch({ control, name: `items.${index}.taxes` });
  return (
    <Text as="span" fontSize="inherit" color={taxes ? undefined : 'fg.muted'}>
      {taxes ? formatCurrencyBRL(taxes.total) : languageGB.budgets.budget.form.fields.item.taxesOnSave}
    </Text>
  );
}

function DetailCell({ control, index, testId }: { control: FormControl; index: number; testId: string }) {
  const taxes = useWatch({ control, name: `items.${index}.taxes` });
  const taxSheet = useWatch({ control, name: `items.${index}.tax_sheet` });
  const { dirtyFields } = useFormState({ control });
  const dirty = (dirtyFields.items?.[index] ?? {}) as Record<string, unknown>;
  const stale = !!taxes && SALES_FISCAL_ITEM_KEYS.some((key) => hasDirtyLeaf(dirty[key]));
  return <SalesItemTaxesDetail taxes={taxes} taxSheet={taxSheet ?? null} stale={stale} testId={testId} />;
}

export interface SalesItemsTaxesFormSectionProps {
  /** `control` do formulário PAI (orçamento ou Pedido): os nomes dos campos do item são os mesmos nos dois. */
  control: unknown;
  /** `fields` do `useFieldArray` dos itens. */
  fields: { id: string }[];
  /** `formState.errors` do PAI (só a Operação do item interessa aqui). */
  errors: unknown;
  disabled?: boolean;
  storageKey: string;
  /** `budget-item` ou `order-item`. */
  testIdPrefix: string;
  /** Chave de consulta do documento, para o cache do tipo fiscal do produto. */
  productQueryKey: string;
  testId?: string;
}

export function SalesItemsTaxesFormSection({
  control,
  fields,
  errors,
  disabled = false,
  storageKey,
  testIdPrefix,
  productQueryKey,
  testId,
}: SalesItemsTaxesFormSectionProps) {
  const formControl = control as FormControl;
  const itemErrors = (errors as { items?: ({ operation?: unknown } | undefined)[] } | undefined)?.items;
  const hasErrors = Array.isArray(itemErrors) && itemErrors.some((row) => !!row?.operation);

  return (
    <SalesItemsTaxesSection
      storageKey={storageKey}
      hasErrors={hasErrors}
      testId={testId}
      rows={fields.map((field, index) => ({
        key: field.id,
        testId: `${testIdPrefix}-${index}`,
        product: <ProductCell control={formControl} index={index} />,
        operation: (
          <OperationCell
            control={formControl}
            index={index}
            disabled={disabled}
            productQueryKey={productQueryKey}
          />
        ),
        taxes: <TaxesTotalCell control={formControl} index={index} />,
        detail: (
          <DetailCell control={formControl} index={index} testId={`${testIdPrefix}-${index}-taxes`} />
        ),
      }))}
    />
  );
}

export default SalesItemsTaxesSection;
