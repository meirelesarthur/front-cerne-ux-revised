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
  ownProductType,
  PRODUCT_FISCAL_FIELDS,
  productFiscalCompleteness,
  withGroupType,
} from '@/utils/productFiscalCompleteness';

import {
  getProductFiscal,
  PRODUCT_FISCAL_CATALOG_KINDS,
  productFiscalQueryKey,
  useFiscalCatalogs,
} from '@/pages/Fiscal/prototype/productFiscalService';
import { RecordHistory } from '@/pages/Fiscal/prototype/RecordHistory';

import { ProductOperations, useProductFiscalLabels } from './productFiscalView';

export function ProductFiscalSummary({ productUuid }: { productUuid: string }) {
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

  // O tipo que vale: o do produto ou o do grupo (decisão do dono de 04/12/2026); a etiqueta diz de onde veio.
  const group = query.data?.group ?? null;
  const saved = query.data?.fiscal;
  const fiscal = saved ? withGroupType(saved, group?.product_type) : undefined;
  const ownType = saved ? ownProductType(saved.product_type, group?.product_type) : null;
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
    if (field !== 'product_type' || !group?.product_type) return { itemKey: field, label: fieldLabel(field), value };
    return {
      itemKey: field,
      label: fieldLabel(field),
      value: (
        <Flex align="center" gap={2} wrap="wrap">
          {value}
          {ownType ? <ValueOrigin origin="product" /> : <ValueOrigin origin="group" name={group.description} />}
        </Flex>
      ),
    };
  });

  return (
    <Stack gap={6} data-testid="product-fiscal-summary">
      <FormSection title={text.summary.title}>
        <Stack gap={4}>
          <Flex>
            <CompletenessIndicator
              loading={loading}
              missing={(completeness?.missing ?? []).map(fieldLabel)}
              notApplicableLabel={completeness?.status === 'not_applicable' ? text.list.notIssuing : undefined}
            />
          </Flex>
          {!loading && <DetailGrid items={items} />}
        </Stack>
      </FormSection>

      <FormSection title={text.step.sections.operations} hint={text.hints.operations}>
        <ProductOperations productType={fiscal?.product_type ?? null} />
      </FormSection>

      <FormSection title={text.summary.history}>
        <RecordHistory area="product_fiscal" recordUuid={productUuid} fieldLabels={text.fields as unknown as Record<string, string>} />
      </FormSection>
    </Stack>
  );
}

export default ProductFiscalSummary;
