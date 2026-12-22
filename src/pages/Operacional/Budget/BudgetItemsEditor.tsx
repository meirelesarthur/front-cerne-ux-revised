// src/pages/Operacional/Budget/BudgetItemsEditor.tsx
// -----------------------------------------------------------------------------
// Editor de itens do formulário de CRIAÇÃO/EDIÇÃO de Orçamento (Budget — Operacional / Vendas, F-018). Consumido por
// `CreateOrUpdateBudget.tsx` (campo `items` de `BudgetForm`), na aba "Itens". O `useFieldArray` vive no formulário PAI
// (`control`/`fields`/`append`/`remove`/`errors` por prop).
//
// Ajustes fiscais de 18–21/12/2026 (decisão "A" do dono, 19/12), portados do front oficial com o kit deste front:
//   - os itens são uma TABELA no mesmo padrão da tabela de itens de Compras deste front (`RequestItemRow`):
//     `SimpleTable` com cabeçalho em caixa-alta, campos sem rótulo próprio (só `aria-label`), lixeira à direita e o
//     cabeçalho da aba "título + contador" (`RequestTabHeader`). Cada célula é um componente com o seu
//     `useController`/`useWatch` (a tabela recebe células prontas);
//   - colunas Produto, Unidade, Quantidade, Valor, Desconto (%), Desconto, Total, Operação e Tributos (o % ANTES do R$);
//     refino de 22/12: Operação e Tributos vão na LINHA COMPLEMENTAR do item (`BudgetItemSubLine`), embaixo dos números,
//     para a tabela caber sem rolagem lateral e Produto/Quantidade/Valor/Total ficarem em primeiro plano;
//   - coluna Operação: sem Operação própria mostra "Do cabeçalho: {Operação}" e pode ser trocada; com o produto
//     escolhido, o seletor oferece só Operações compatíveis (produto de tipo fiscal `servico` ↔ Tipo de serviço). A
//     recusa 422 (`items.N.operation_uuid`) aparece na célula;
//   - coluna Tributos: total do item (da última gravação) e "Ver tributos", que abre a linha de detalhe da tabela
//     (`SimpleTable`, linha `detail`) com o `BudgetItemTaxesDetail`. Item novo: "Calculado ao salvar".
//
// Regras herdadas do oficial (UT-000940/942, GAP-BG-FE-08, AJUSTE #4): unidade do cache das opções; valor unitário
// padrão pelo `las_price` do produto completo (`getProduct`) no change; total da linha calculado; desconto acima do
// total recusado; % no máximo 100; botão criar/editar Produto (`ProductFormModal`) por linha.
// -----------------------------------------------------------------------------

import { useCallback, useEffect, useRef, useState } from 'react';

import { Box, IconButton, Text, useDisclosure } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type Control,
  type FieldArrayWithId,
  type FieldErrors,
  type UseFieldArrayAppend,
  type UseFieldArrayRemove,
  useController,
  useFormState,
  useWatch,
} from 'react-hook-form';

import { ProductFormModal } from '@/pages/CadastrosBase/Produtos/Catalogo/ProductFormModal';
import { RequestTabEmpty, RequestTabHeader } from '@/pages/Administrativo/Solicitacao/RequestTabParts';

import { Button } from '@/components/Button';
import { MoneyInput } from '@/components/Form/MoneyInput';
import { NumberInput } from '@/components/Form/NumberInput';
import { PercentInput } from '@/components/Form/PercentInput';
import { SelectAsyncPaginate } from '@/components/Form/SelectAsyncPaginate';
import { IconButtonTable } from '@/components/IconButtonTable';
import { Icon } from '@/components/ui/Icon';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { usePermissions } from '@/hooks/usePermissions';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { categoryProductType } from '@/constants/CategoryProducts/category-product-type';
import { queryKey } from '@/constants/query-key';

import { getProduct, listProductOptions } from '@/services/v2/Products/product-service';
import type { ProductOptionItem } from '@/services/v2/Products/product-service';

import type { LanguageDate } from '@/@types/language';
import type { BudgetForm, BudgetItemForm } from '@/@types/v2/Budgets';

import { type BudgetOperationOption, operationFitsProduct } from './budget-operation';
import { computeBudgetItemDiscountFromPercent, computeBudgetItemDiscountPercent } from './budget-item-discount';
import { BudgetItemSubLine, BudgetItemTaxesInline } from './BudgetItemSubLine';
import { BudgetItemTaxesDetail } from './BudgetItemTaxesDetail';
import { BudgetOperationSelect } from './BudgetOperationSelect';

import type { ProductFormModalSavedPayload } from '@/pages/CadastrosBase/Produtos/Catalogo/ProductFormModal';

function roundTo2(value: number): number {
  return Math.round(value * 100) / 100;
}

const findParamsFromSearch = (search: string | { search: string }) => ({
  search: typeof search === 'string' ? search : search.search,
});

export interface BudgetItemsFieldValues {
  items: BudgetItemForm[];
}

export interface BudgetItemsEditorProps {
  /** `control` do `useForm` do formulário PAI (`BudgetForm`). */
  control: Control<BudgetForm>;
  /** `fields` do `useFieldArray({ control, name: 'items' })` do PAI. */
  fields: FieldArrayWithId<BudgetItemsFieldValues, 'items', 'id'>[];
  /** `append` do mesmo `useFieldArray` do PAI. */
  append: UseFieldArrayAppend<BudgetItemsFieldValues, 'items'>;
  /** `remove` do mesmo `useFieldArray` do PAI. */
  remove: UseFieldArrayRemove;
  /** `formState.errors` do formulário PAI. */
  errors: FieldErrors<BudgetForm>;
  languageGB: LanguageDate;
  /** Gate de permissão do formulário PAI — opcional, default habilitado. */
  disabled?: boolean;
}

type ItemControl = Control<BudgetItemsFieldValues>;

interface CellProps {
  control: ItemControl;
  index: number;
  languageGB: LanguageDate;
  disabled: boolean;
}

function mapProductOption(item: ProductOptionItem) {
  return { label: `${item.code} — ${item.description}`, value: item.uuid };
}

/** UT-000940 — "Unidade" do item = sigla da unidade do produto (`name`), senão a descrição. */
export function measurementUnit(measurement?: { name?: string | null; description?: string } | null) {
  return measurement?.name || measurement?.description || '';
}

/**
 * O produto é de tipo fiscal `servico`? `null` = sem tipo fiscal informado na resposta.
 * @param {object|null|undefined} product - produto do item, com `fiscal_product_type`.
 * @return {boolean|null} `true` para serviço, `false` para os demais, `null` sem tipo fiscal.
 */
export function isServiceProduct(
  product: { fiscal_product_type?: { code?: string | null } | null } | null | undefined
): boolean | null {
  if (!product || product.fiscal_product_type === undefined) return null;
  return product.fiscal_product_type?.code === 'servico';
}

/**
 * Shape default de uma linha de item NOVA (a mesma do botão "Adicionar Item"). A Operação nasce `null` (= a do
 * cabeçalho) e os tributos também ("Calculado ao salvar").
 * @return {BudgetItemForm} Objeto vazio, pronto para `append`/`defaultValues`.
 */
export function createEmptyBudgetItem(): BudgetItemForm {
  return {
    product: null,
    unit: '',
    quantity: '',
    amount: '',
    discount: 0,
    discount_percent: 0,
    total: 0,
    operation: null,
    product_is_service: null,
    taxes: null,
  };
}

/** Base da linha (`quantidade × valor`), para o desconto em % e em R$. */
function useLineBase(control: ItemControl, index: number) {
  const quantity = Number(useWatch({ control, name: `items.${index}.quantity` })) || 0;
  const amount = Number(useWatch({ control, name: `items.${index}.amount` })) || 0;
  return roundTo2(quantity * amount);
}

// ---- Células -------------------------------------------------------------------------------------------------------

/** Produto, com a cascata do oficial: unidade, valor unitário padrão, tipo fiscal e Operação compatível. */
function ProductCell({ control, index, languageGB, disabled }: CellProps) {
  const text = languageGB.budgets.budget;
  const itemText = text.form.fields.item;
  const { can } = usePermissions();
  const queryClient = useQueryClient();
  const productModalDisclosure = useDisclosure();
  const [productOptionsCacheKey, setProductOptionsCacheKey] = useState(0);
  // Cache local (`uuid` -> registro do `ProductOptionItem`): unidade sem 2º request.
  const productCacheRef = useRef(new Map<string, ProductOptionItem>());

  const { field: productField, fieldState: productFieldState } = useController({
    control,
    name: `items.${index}.product`,
  });
  const { field: unitField } = useController({ control, name: `items.${index}.unit` });
  const { field: amountField } = useController({ control, name: `items.${index}.amount` });
  const { field: operationField } = useController({ control, name: `items.${index}.operation` });
  const { field: productIsServiceField } = useController({
    control,
    name: `items.${index}.product_is_service`,
  });

  const listRowProducts = useCallback(async (params: Parameters<typeof listProductOptions>[0]) => {
    const response = await listProductOptions({ ...params, category_type: categoryProductType.production });
    response.data.items.forEach((item) => productCacheRef.current.set(item.uuid, item));
    return response;
  }, []);

  // Produto de serviço só com Operação de serviço (e vice-versa): a Operação própria que não servir sai (volta a ser
  // a do cabeçalho; a API confere ao salvar).
  function keepCompatibleOperation(productIsService: boolean | null) {
    const own = operationField.value as BudgetOperationOption | null | undefined;
    if (own && !operationFitsProduct(own.isService, productIsService)) operationField.onChange(null);
  }

  async function handleProductChange(option: { label: string; value: string } | null) {
    productField.onChange(option ?? null);
    if (!option) {
      unitField.onChange('');
      productIsServiceField.onChange(null);
      return;
    }
    const cached = productCacheRef.current.get(option.value);
    if (cached) unitField.onChange(measurementUnit(cached.measurement));
    // GAP-BG-FE-08 — `las_price` (e o tipo fiscal) só no produto completo; falha degrada honestamente.
    try {
      const product = await getProduct(option.value);
      amountField.onChange(product.data.las_price ?? 0);
      const productIsService = isServiceProduct(product.data);
      productIsServiceField.onChange(productIsService);
      keepCompatibleOperation(productIsService);
      if (!cached) unitField.onChange(measurementUnit(product.data.measurement));
    } catch {
      // Sem default automático: `amount` continua editável; sem filtro de Operação (a API confere).
    }
  }

  async function handleProductSaved(product: ProductFormModalSavedPayload) {
    const editingSelected = productField.value?.value === product.uuid;
    queryClient.invalidateQueries({ queryKey: [queryKey.budgets.budget] });
    queryClient.invalidateQueries({ queryKey: [queryKey.budgets.budgets] });
    setProductOptionsCacheKey((key) => key + 1);
    if (!editingSelected) {
      await handleProductChange({ label: product.label, value: product.uuid });
      return;
    }
    try {
      const { data } = await getProduct(product.uuid);
      productCacheRef.current.delete(product.uuid);
      productField.onChange({ label: `${data.code} — ${data.description}`, value: product.uuid });
      unitField.onChange(measurementUnit(data.measurement));
      productIsServiceField.onChange(isServiceProduct(data));
    } catch {
      productField.onChange({ label: product.label, value: product.uuid });
    }
  }

  const actionLabel = productField.value ? text.form.actions.editProductAria : text.form.actions.addProductAria;

  return (
    <>
      <SelectAsyncPaginate
        name={productField.name}
        aria-label={itemText.product}
        service={listRowProducts}
        mapOptions={mapProductOption}
        findParams={findParamsFromSearch}
        value={productField.value ?? null}
        onChange={handleProductChange as never}
        error={productFieldState.error?.message}
        menuPortalTarget={document.body}
        menuPosition="fixed"
        isDisabled={disabled}
        cacheUniqs={[productOptionsCacheKey]}
        wrapValue
        // Sem o "x" de limpar: na coluna estreita ele roubava espaço do nome; o item sai pela lixeira da linha.
        isClearable={false}
        labelActionTooltip={actionLabel}
        labelAction={
          <IconButton
            aria-label={actionLabel}
            variant="ghost"
            size="2xs"
            disabled={disabled || !(can('products_create') || can('products_edit'))}
            onClick={productModalDisclosure.onOpen}
          >
            <Icon name={productField.value ? 'edit' : 'add'} size="sm" />
          </IconButton>
        }
      />
      <ProductFormModal
        isOpen={productModalDisclosure.open}
        onClose={productModalDisclosure.onClose}
        productUuid={productField.value?.value}
        onSaved={handleProductSaved}
      />
    </>
  );
}

function UnitCell({ control, index }: Pick<CellProps, 'control' | 'index'>) {
  const unit = useWatch({ control, name: `items.${index}.unit` }) as string | undefined;
  return (
    <Text fontSize="inherit" title={unit || undefined}>
      {unit || '—'}
    </Text>
  );
}

function NumberCell({
  control,
  index,
  languageGB,
  disabled,
  name,
}: CellProps & { name: 'quantity' | 'amount' }) {
  const itemText = languageGB.budgets.budget.form.fields.item;
  const { field, fieldState } = useController({ control, name: `items.${index}.${name}` });
  return (
    <NumberInput
      name={field.name}
      aria-label={itemText[name]}
      allowDot
      textAlign="right"
      decimalPlaces={4}
      min={0}
      value={Number(field.value) || 0}
      onValueChange={(nextValue) => field.onChange(nextValue ?? '')}
      disabled={disabled}
      error={fieldState.error?.message}
    />
  );
}

/** UT-000942 — Desconto (%): máximo 100%, recalcula o Desconto em valor. */
function DiscountPercentCell({ control, index, languageGB, disabled }: CellProps) {
  const T = languageGB.budgets.budget.form;
  const base = useLineBase(control, index);
  const { field, fieldState } = useController({ control, name: `items.${index}.discount_percent` });
  const { field: discountField } = useController({ control, name: `items.${index}.discount` });

  function handleBlur() {
    let nextPercent = Number(field.value) || 0;
    if (nextPercent > 100) {
      toaster.error({ title: T.fields.item.discountPercent, description: T.validation.itemDiscountPercentMax });
      nextPercent = 100;
      field.onChange(nextPercent);
    }
    discountField.onChange(computeBudgetItemDiscountFromPercent(nextPercent, base));
  }

  return (
    <PercentInput
      name={field.name}
      aria-label={T.fields.item.discountPercent}
      textAlign="right"
      value={Number(field.value) || 0}
      onValueChange={(nextValue) => field.onChange(nextValue)}
      onBlur={handleBlur}
      disabled={disabled}
      error={fieldState.error?.message}
    />
  );
}

/** UT-000942 — Desconto em R$: acima do total da linha é recusado com aviso; senão recalcula o %. */
function DiscountCell({ control, index, languageGB, disabled }: CellProps) {
  const T = languageGB.budgets.budget.form;
  const base = useLineBase(control, index);
  const { field, fieldState } = useController({ control, name: `items.${index}.discount` });
  const { field: percentField } = useController({ control, name: `items.${index}.discount_percent` });

  function handleBlur() {
    let nextDiscount = Number(field.value) || 0;
    if (nextDiscount > base) {
      toaster.error({ title: T.fields.item.discount, description: T.validation.itemDiscountExceedsTotal });
      nextDiscount = base;
      field.onChange(nextDiscount);
    }
    percentField.onChange(computeBudgetItemDiscountPercent(nextDiscount, base));
  }

  return (
    <MoneyInput
      name={field.name}
      aria-label={T.fields.item.discount}
      textAlign="right"
      value={field.value ?? 0}
      onValueChange={(nextValue) => field.onChange(nextValue)}
      onBlur={handleBlur}
      disabled={disabled}
      error={fieldState.error?.message}
    />
  );
}

/** CV-01 — total da linha SEMPRE calculado, nunca editável. */
function TotalCell({ control, index }: Pick<CellProps, 'control' | 'index'>) {
  const base = useLineBase(control, index);
  const discount = Number(useWatch({ control, name: `items.${index}.discount` })) || 0;
  const lineTotal = roundTo2(base - discount);
  const { field: totalField } = useController({ control, name: `items.${index}.total` });

  useEffect(() => {
    if (Number(totalField.value) !== lineTotal) totalField.onChange(lineTotal);
  }, [lineTotal]);

  return (
    <Text fontSize="inherit" fontWeight="medium" data-testid={`budget-item-${index}-total`}>
      {formatCurrencyBRL(lineTotal)}
    </Text>
  );
}

/** Operação do item: a própria ou "Do cabeçalho: {Operação}"; só as compatíveis com o produto. */
function OperationCell({
  control,
  index,
  languageGB,
  disabled,
  headerOperation,
}: CellProps & { headerOperation: BudgetOperationOption | null }) {
  const itemText = languageGB.budgets.budget.form.fields.item;
  const { field, fieldState } = useController({ control, name: `items.${index}.operation` });
  const product = useWatch({ control, name: `items.${index}.product` }) as BudgetItemForm['product'];
  const knownIsService = useWatch({ control, name: `items.${index}.product_is_service` }) as
    | boolean
    | null
    | undefined;
  // Item de orçamento já gravado: a API não manda o tipo fiscal do produto no item, então ele é lido do produto
  // completo (`getProduct`, em cache por produto) só para filtrar as Operações compatíveis (como no oficial).
  const productUuid = product?.value;
  const fiscalTypeQuery = useQuery({
    queryKey: [queryKey.budgets.budget, 'product-fiscal-type', productUuid],
    queryFn: async () => isServiceProduct((await getProduct(productUuid as string)).data),
    enabled: !!productUuid && (knownIsService === null || knownIsService === undefined),
    staleTime: 5 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const productIsService = knownIsService ?? fiscalTypeQuery.data ?? null;

  return (
    <Box data-testid={`budget-item-${index}-operation`} w={{ base: '100%', md: '440px' }}>
      <BudgetOperationSelect
        name={field.name}
        ariaLabel={itemText.operation}
        placeholder={
          headerOperation ? `${itemText.operationFromHeader}: ${headerOperation.label}` : itemText.operationFromHeader
        }
        value={(field.value as BudgetOperationOption | null) ?? null}
        onChange={(option) => field.onChange(option)}
        error={fieldState.error?.message}
        disabled={disabled}
        isClearable
        productIsService={productIsService}
      />
    </Box>
  );
}

/** Total de tributos do item (última gravação) e o botão que abre o detalhe. */
function TaxesCell({
  control,
  index,
  languageGB,
  open,
  onToggle,
}: Pick<CellProps, 'control' | 'index' | 'languageGB'> & { open: boolean; onToggle: () => void }) {
  const itemText = languageGB.budgets.budget.form.fields.item;
  const taxes = useWatch({ control, name: `items.${index}.taxes` }) as BudgetItemForm['taxes'];
  return (
    <BudgetItemTaxesInline
      label={itemText.taxes}
      value={taxes ? formatCurrencyBRL(taxes.total) : itemText.taxesOnSave}
      muted={!taxes}
      canToggle={!!taxes}
      open={open}
      onToggle={onToggle}
      showLabel={itemText.showTaxes}
      hideLabel={itemText.hideTaxes}
      testIdPrefix={`budget-item-${index}`}
    />
  );
}

/** Linha de detalhe: o IBS/CBS estimado do item, com o aviso de valores antigos quando o item mudou. */
function TaxesDetail({ control, index }: Pick<CellProps, 'control' | 'index'>) {
  const taxes = useWatch({ control, name: `items.${index}.taxes` }) as BudgetItemForm['taxes'];
  const { dirtyFields } = useFormState({ control });
  const dirty = (dirtyFields.items?.[index] ?? {}) as Record<string, unknown>;
  const changed = ['product', 'quantity', 'amount', 'discount', 'operation'].some((key) => hasDirtyLeaf(dirty[key]));
  return <BudgetItemTaxesDetail taxes={taxes} stale={!!taxes && changed} testId={`budget-item-${index}-taxes`} />;
}

function hasDirtyLeaf(value: unknown): boolean {
  if (value === true) return true;
  if (Array.isArray(value)) return value.some(hasDirtyLeaf);
  if (value && typeof value === 'object') return Object.values(value).some(hasDirtyLeaf);
  return false;
}

// ---- Editor --------------------------------------------------------------------------------------------------------

export function BudgetItemsEditor({
  control,
  fields,
  append,
  remove,
  errors,
  languageGB,
  disabled = false,
}: BudgetItemsEditorProps) {
  const text = languageGB.budgets.budget;
  const itemText = text.form.fields.item;
  const [openTaxes, setOpenTaxes] = useState<Set<string>>(new Set());

  // Cast local (não vaza na API pública) — mesmo racional do irmão `RequisitionItemsEditor`.
  const itemControl = control as unknown as ItemControl;
  const arrayError = (errors as { items?: { message?: string } })?.items?.message;
  const headerOperation =
    (useWatch({ control, name: 'operation' }) as BudgetOperationOption | null | undefined) ?? null;

  function toggleTaxes(id: string) {
    setOpenTaxes((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const cell = { control: itemControl, languageGB, disabled };

  // Ordem das colunas (ajuste de 18/12: % antes de R$). Refino de 22/12: Operação e Tributos na linha complementar do
  // item (`sub`), para os números caberem sem rolagem lateral; Produto fica preso à esquerda se ainda faltar espaço.
  const columns: SimpleTableColumn[] = [
    { key: 'product', header: itemText.product, minWidth: '196px', sticky: true },
    { key: 'unit', header: itemText.unit },
    // Quantidade com 4 casas (como o oficial): "150.000,0000" precisa da largura toda.
    { key: 'quantity', header: itemText.quantity, align: 'right', minWidth: '142px' },
    { key: 'amount', header: itemText.amount, align: 'right', minWidth: '100px' },
    { key: 'discount_percent', header: itemText.discountPercent, align: 'right', minWidth: '82px' },
    { key: 'discount', header: itemText.discount, align: 'right', minWidth: '134px' },
    { key: 'total', header: itemText.total, align: 'right', minWidth: '96px' },
    // R3 (22/12/2026): em 1280px com o menu secundário aberto a linha ainda rola um pouco (os campos de número
    // precisam das larguras acima); a lixeira fica presa à direita (`stickyEnd`), como o Produto à esquerda.
    { key: 'actions', header: '', align: 'right', stickyEnd: true },
  ];

  const rows: SimpleTableRow[] = fields.flatMap((field, index): SimpleTableRow[] => {
    const open = openTaxes.has(field.id);
    const dataRow: SimpleTableRow = {
      key: field.id,
      sub: (
        <BudgetItemSubLine
          operationLabel={itemText.operation}
          operationHint={itemText.operationHint}
          operation={<OperationCell {...cell} index={index} headerOperation={headerOperation} />}
          taxes={
            <TaxesCell
              control={itemControl}
              index={index}
              languageGB={languageGB}
              open={open}
              onToggle={() => toggleTaxes(field.id)}
            />
          }
        />
      ),
      cells: {
        product: <ProductCell {...cell} index={index} />,
        unit: <UnitCell control={itemControl} index={index} />,
        quantity: <NumberCell {...cell} index={index} name="quantity" />,
        amount: <NumberCell {...cell} index={index} name="amount" />,
        discount_percent: <DiscountPercentCell {...cell} index={index} />,
        discount: <DiscountCell {...cell} index={index} />,
        total: <TotalCell control={itemControl} index={index} />,
        actions: (
          <IconButtonTable
            type="button"
            aria-label={itemText.removeItem}
            mensegerTooltip={itemText.removeItem}
            size="sm"
            color="fg.error"
            variant="ghost"
            disabled={disabled}
            onClick={() => remove(index)}
          >
            <Icon name="delete" size="sm" />
          </IconButtonTable>
        ),
      },
    };
    return open
      ? [dataRow, { key: `${field.id}-taxes`, kind: 'detail', content: <TaxesDetail control={itemControl} index={index} /> }]
      : [dataRow];
  });

  return (
    <Box data-testid="budget-items-table">
      <RequestTabHeader title={itemText.sectionTitle} count={fields.length}>
        <Button
          type="button"
          title={itemText.addItem}
          variant="outline"
          size="sm"
          onClick={() => append(createEmptyBudgetItem())}
          disabled={disabled}
        />
      </RequestTabHeader>

      {arrayError && (
        <Text fontSize="base" color="fg.error" role="alert" mb={4}>
          {arrayError}
        </Text>
      )}

      {fields.length === 0 ? (
        <RequestTabEmpty>{arrayError || text.detail.emptyItems}</RequestTabEmpty>
      ) : (
        <SimpleTable columns={columns} rows={rows} ariaLabel={itemText.sectionTitle} density="compact" />
      )}
    </Box>
  );
}

export default BudgetItemsEditor;
