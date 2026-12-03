// src/pages/CadastrosBase/Produtos/Catalogo/prototype/productFiscalView.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — leitura da classificação fiscal
// do produto: rótulo de cada campo, valor em texto (código sempre com descrição, ESP-02 regra 2) e a prévia
// "antes e depois" (ESP-11, regra 7) usada por aplicar modelo, copiar e o bloco do detalhe.
// -----------------------------------------------------------------------------

import { Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { SimpleTable } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import type { FieldChange } from '@/utils/changeLogRules';
import { describeFiscalCode, type FiscalCodeEntry, fiscalCodeLabel } from '@/utils/fiscalCodeRules';
import { PRODUCT_FISCAL_CODE_KINDS, type ProductFiscalField } from '@/utils/productFiscalCompleteness';

import { OPERATIONS_ROUTE } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import { listOperationsForProductType, productFiscalQueryKey } from '@/pages/Fiscal/prototype/productFiscalService';

/** Os textos de leitura (rótulos e valores), no idioma da pessoa. */
export function useProductFiscalLabels() {
  const { languageGB } = useLanguage();
  const text = languageGB.productFiscal;
  const types = languageGB.fiscalOperations.options.productType;

  const fieldLabel = (field: string) => (text.fields as unknown as Record<string, string>)[field] ?? field;

  /** Valor de um campo em texto: código com descrição, tipo pelo rótulo, Sim/Não. */
  const valueLabel = (field: string, value: unknown, entries: FiscalCodeEntry[]): string => {
    if (value === null || value === undefined || value === '') return '—';
    if (field === 'issues_invoice') return value ? text.values.yes : text.values.no;
    if (field === 'product_type') return types[value as FiscalProductType] ?? String(value);
    if (field === 'icms_rate') return `${String(value).replace('.', ',')}%`;
    const kind = PRODUCT_FISCAL_CODE_KINDS[field as ProductFiscalField];
    if (kind) {
      const described = describeFiscalCode(entries, kind, String(value));
      return described ? fiscalCodeLabel(described.entry) : String(value);
    }
    return String(value);
  };

  return { text, types, fieldLabel, valueLabel };
}

/**
 * "Operações em que pode ser usado" (ESP-11, aceite 4): Operações ativas cujo Tipo aceita o tipo de produto. A
 * linha abre a Operação em outra aba (quem está editando o produto não perde o que digitou).
 */
export function ProductOperations({ productType }: { productType: FiscalProductType | null }) {
  const { languageGB } = useLanguage();
  const text = languageGB.productFiscal.step;
  const directions = languageGB.fiscalOperations.options.direction;
  const operations = useQuery({
    queryKey: [productFiscalQueryKey.operations, productType],
    queryFn: () => listOperationsForProductType(productType as FiscalProductType),
    enabled: !!productType,
    refetchOnWindowFocus: false,
  });

  if (!productType || (!operations.isLoading && (operations.data ?? []).length === 0)) {
    return (
      <Text fontSize="md" color="fg.muted">
        {productType ? text.operations.none : text.operations.chooseType}
      </Text>
    );
  }
  return (
    <SimpleTable
      ariaLabel={text.sections.operations}
      columns={[
        { key: 'name', header: text.operations.columns.name, minWidth: '220px' },
        { key: 'type', header: text.operations.columns.type, minWidth: '200px' },
        { key: 'direction', header: text.operations.columns.direction, minWidth: '100px' },
      ]}
      rows={(operations.data ?? []).map((operation) => ({
        key: operation.uuid,
        cells: { name: operation.name, type: operation.type_name, direction: directions[operation.direction] },
      }))}
      onRowClick={(uuid) => window.open(`${OPERATIONS_ROUTE}/${uuid}`, '_blank', 'noopener')}
    />
  );
}

/** Prévia "antes e depois" (só o que muda). */
export function ClassificationPreview({ changes, entries }: { changes: FieldChange[]; entries: FiscalCodeEntry[] }) {
  const { text, fieldLabel, valueLabel } = useProductFiscalLabels();
  const empty = text.template.emptyValue;
  const show = (field: string, value: unknown) => {
    const label = valueLabel(field, value, entries);
    return label === '—' ? empty : label;
  };
  return (
    <SimpleTable
      ariaLabel={text.template.previewTitle}
      columns={[
        { key: 'field', header: text.template.field, minWidth: '160px' },
        { key: 'before', header: text.template.before, minWidth: '160px' },
        { key: 'after', header: text.template.after, minWidth: '160px' },
      ]}
      rows={changes.map((change) => ({
        key: change.field,
        cells: { field: fieldLabel(change.field), before: show(change.field, change.before), after: show(change.field, change.after) },
      }))}
    />
  );
}
