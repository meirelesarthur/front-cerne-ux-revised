// src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductFiscalSummary.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — bloco "Classificação fiscal" do
// detalhe do produto (`ProdutoDetalhe`, só com `FISCAL_PROTOTYPE`): completude (C-10), a classificação em leitura
// (código sempre com descrição; ESP-02, regra 2), as Operações em que o produto pode ser usado e o histórico da
// classificação (C-04; ESP-04, aceite 2). Quem só consulta (Contador) vê tudo e não muda nada.
// -----------------------------------------------------------------------------

import { Flex, Stack } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { DetailGrid, type DetailItem } from '@/components/Form/DetailGrid';
import { FormSection } from '@/components/FormSection';
import { QueryErrorState } from '@/components/QueryErrorState';
import { CompletenessIndicator } from '@/components/ui/CompletenessIndicator';
import { ValueOrigin } from '@/components/ui/ValueOrigin';

import {
  fieldApplies,
  isGroupTaxationField,
  PRODUCT_FISCAL_FIELDS,
  productFiscalCompleteness,
  valueFromGroup,
  withGroupDefaults,
} from '@/utils/productFiscalCompleteness';

import {
  getProductFiscal,
  PRODUCT_FISCAL_CATALOG_KINDS,
  productFiscalQueryKey,
  useFiscalCatalogs,
} from '@/pages/Fiscal/prototype/productFiscalService';
import { RecordHistory } from '@/pages/Fiscal/prototype/RecordHistory';

import { ProductOperations, useProductFiscalLabels } from './productFiscalView';

export interface ProductFiscalSummaryProps {
  productUuid: string;
  /** A ficha com abas (07/12/2026) mostra as Operações e o histórico em abas próprias. */
  showOperations?: boolean;
  showHistory?: boolean;
  /**
   * 08/12/2026 (dono): na ficha, a classificação em campos de leitura na altura do formulário (`DetailGrid` variante
   * `field`, 4 colunas no desktop), valor em uma linha com o texto inteiro no tooltip e a etiqueta de origem ao lado do
   * rótulo. ~~Um cartão alto por campo~~ (continua no detalhe antigo, sem esta prop).
   */
  compact?: boolean;
}

export function ProductFiscalSummary({
  productUuid,
  showOperations = true,
  showHistory = true,
  compact = false,
}: ProductFiscalSummaryProps) {
  const { text, fieldLabel, valueLabel } = useProductFiscalLabels();
  const { entries, loading: entriesLoading } = useFiscalCatalogs(PRODUCT_FISCAL_CATALOG_KINDS);
  const query = useQuery({
    queryKey: [productFiscalQueryKey.fiscal, productUuid],
    queryFn: () => getProductFiscal(productUuid),
    refetchOnWindowFocus: false,
  });

  if (query.isError) {
    return <QueryErrorState error={query.error} onRetry={() => query.refetch()} isRetrying={query.isFetching} />;
  }

  // O que vale: o do produto ou o do grupo (tipo desde 04/12/2026; tributação padrão desde 07/12/2026, D-51); a
  // etiqueta diz de onde veio.
  const group = query.data?.group ?? null;
  const defaults = { product_type: group?.product_type ?? null, taxation: group?.taxation ?? null };
  const saved = query.data?.fiscal;
  const fiscal = saved ? withGroupDefaults(saved, defaults) : undefined;
  const loading = query.isLoading || entriesLoading;
  const completeness = fiscal ? productFiscalCompleteness(fiscal, entries) : null;

  // Com "Não", só o tipo (ele vale também na compra); com "Sim", os campos que valem para o produto.
  const fields = !fiscal
    ? []
    : fiscal.issues_invoice
      ? PRODUCT_FISCAL_FIELDS.filter((field) => fieldApplies(field, fiscal))
      : (['product_type'] as const);
  const items: DetailItem[] = fields.map((field) => {
    const value = valueLabel(field, fiscal?.[field], entries);
    const groupDefines =
      field === 'product_type' ? !!group?.product_type : isGroupTaxationField(field) && !!group?.taxation && group.taxation[field] != null;
    if (!groupDefines || !saved) return { itemKey: field, label: fieldLabel(field), value };
    const origin = valueFromGroup(field, saved, defaults) ? (
      <ValueOrigin origin="group" name={group?.description} />
    ) : (
      <ValueOrigin origin="product" />
    );
    if (compact) return { itemKey: field, label: fieldLabel(field), value, aside: origin };
    return {
      itemKey: field,
      label: fieldLabel(field),
      value: (
        <Flex align="center" gap={2} wrap="wrap">
          {value}
          {origin}
        </Flex>
      ),
    };
  });

  return (
    <Stack gap={6} data-testid="product-fiscal-summary">
      <FormSection
        title={text.summary.title}
        // 08/12/2026 (dono): a completude fica no extremo direito do título, sem ocupar uma linha própria.
        titleAside={
          <CompletenessIndicator
            loading={loading}
            missing={(completeness?.missing ?? []).map(fieldLabel)}
            notApplicableLabel={completeness?.status === 'not_applicable' ? text.list.notIssuing : undefined}
          />
        }
      >
        <Stack gap={4}>
          {!loading &&
            (compact ? (
              <DetailGrid items={items} variant="field" gap={4} columns={{ base: 1, md: 2, lg: 4 }} />
            ) : (
              <DetailGrid items={items} />
            ))}
        </Stack>
      </FormSection>

      {showOperations && (
        <FormSection title={text.step.sections.operations} hint={text.hints.operations}>
          <ProductOperations productType={fiscal?.product_type ?? null} />
        </FormSection>
      )}

      {showHistory && (
        <FormSection title={text.summary.history}>
          <RecordHistory area="product_fiscal" recordUuid={productUuid} fieldLabels={text.fields as unknown as Record<string, string>} />
        </FormSection>
      )}
    </Stack>
  );
}

export default ProductFiscalSummary;
