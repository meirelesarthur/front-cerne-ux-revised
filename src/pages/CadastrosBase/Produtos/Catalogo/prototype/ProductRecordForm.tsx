// src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductRecordForm.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (07/12/2026; não portar enquanto a API não existir) — o miolo da ficha do produto com abas, usado pela
// página (`ProdutoFicha.tsx`) e pelo modal de criar produto sem sair da tela (`ProductRecordModal.tsx`, nota de
// entrada e `ProductFormModal` com `FISCAL_PROTOTYPE`):
//   - `useProductRecordForm`: o que vale (grupo, tipo, categoria), as abas conforme o tipo (`productRecordLayout`,
//     PR-12) e a conferência da ficha inteira (as mesmas regras do simulador; erro de aba escondida não impede
//     gravar);
//   - `ProductRecordPanels`: o conteúdo de cada aba (só compõe as seções do kit e a etapa Fiscal do protótipo).
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Tabs, Text } from '@chakra-ui/react';

import { FormSection } from '@/components/FormSection';

import { useLanguage } from '@/hooks/useLanguage';

import type { FiscalCodeEntry } from '@/utils/fiscalCodeRules';
import {
  EMPTY_PRODUCT_FISCAL,
  type ProductFiscalField,
  productFiscalCompleteness,
  productFiscalProblemMessages,
  productFiscalProblems,
  withGroupDefaults,
} from '@/utils/productFiscalCompleteness';
import {
  EMPTY_AGRONOMIC,
  EMPTY_STOCK,
  type ProductRecordData,
  productRecordLayout,
  productRecordProblems,
  type ProductRecordTab,
  tabProblemCounts,
  visibleRecordProblems,
} from '@/utils/productRecordRules';

import { productFiscalProblemTexts } from '@/pages/Fiscal/prototype/fiscalTexts';
import { RecordHistory } from '@/pages/Fiscal/prototype/RecordHistory';

import { ProductFiscalStep } from './ProductFiscalStep';
import { ProductFiscalSummary } from './ProductFiscalSummary';
import { ProductOperations } from './productFiscalView';
import {
  AgronomicSection,
  GeneralSection,
  type RecordErrors,
  StockSection,
  UnitsSection,
} from './ProductRecordSections';
import type { ProductRecordOptions } from './productRecordService';
import { ProductSupplierCodesSection } from './ProductSupplierCodesSection';

export const EMPTY_RECORD: ProductRecordData = {
  code: null,
  description: '',
  group_uuid: null,
  category_uuid: null,
  brand: null,
  reference: null,
  is_enabled: true,
  stock_unit: null,
  packagings: [],
  stock: { ...EMPTY_STOCK },
  suppliers: [],
  agronomic: { ...EMPTY_AGRONOMIC },
  fiscal: { ...EMPTY_PRODUCT_FISCAL },
};

export interface ProductRecordFormInput {
  data: ProductRecordData;
  options: ProductRecordOptions | undefined;
  entries: FiscalCodeEntry[];
  /** Os erros aparecem só na edição e depois da primeira tentativa de salvar (PR-2). */
  showErrors: boolean;
}

/** O que vale, as abas conforme o tipo e a conferência da ficha (as mesmas regras do simulador). */
export function useProductRecordForm({ data, options, entries, showErrors }: ProductRecordFormInput) {
  const { languageGB } = useLanguage();
  const text = languageGB.productRecord;
  const fiscalText = languageGB.productFiscal;

  const group = options?.groups.find((g) => g.uuid === data.group_uuid) ?? null;
  const defaults = { product_type: group?.product_type ?? null, taxation: group?.taxation ?? null };
  const category =
    options?.categories.find((c) => c.uuid === data.category_uuid && c.group_uuid === data.group_uuid) ?? null;
  const agroKind = category?.agro_kind ?? null;
  const effective = withGroupDefaults(data.fiscal, defaults);
  const completeness = productFiscalCompleteness(effective, entries);
  // Abas conforme o tipo que vale (do grupo ou do produto) e a categoria (PR-12): trocar o grupo ou o tipo recalcula.
  const layout = productRecordLayout(effective.product_type, agroKind);

  // Conferência da ficha inteira. Erro de aba escondida não impede gravar (os dados dela ficam como estão).
  const errors: RecordErrors = useMemo(() => {
    const context = {
      agroKind,
      warehouseFarm: (uuid: string) => options?.warehouses.find((w) => w.uuid === uuid)?.farm_uuid ?? null,
      costCenterFarm: (uuid: string) => options?.cost_centers.find((c) => c.uuid === uuid)?.farm_uuid ?? null,
    };
    const record = productRecordProblems(data, context);
    const messages: RecordErrors = Object.fromEntries(
      Object.entries(record).map(([key, problem]) => [key, text.problems[problem]])
    );
    const fiscal = productFiscalProblemMessages(
      effective,
      productFiscalProblems(effective, entries),
      productFiscalProblemTexts(fiscalText, languageGB.fiscalKit),
      entries
    );
    for (const [field, message] of Object.entries(fiscal)) if (message) messages[`fiscal.${field}`] = message as string;
    return visibleRecordProblems(messages, productRecordLayout(effective.product_type, agroKind));
  }, [data, agroKind, options, entries, effective, text, fiscalText, languageGB.fiscalKit]);

  const shownErrors: RecordErrors = showErrors ? errors : {};
  const counts = tabProblemCounts(Object.keys(shownErrors), layout);
  const tabs = layout.tabs.map((value) => ({
    value,
    label: value === 'stock' && !layout.tracking ? text.tabs.stockOnly : text.tabs[value],
    errorCount: counts[value],
  }));

  return { group, defaults, agroKind, effective, completeness, layout, errors, shownErrors, tabs };
}

export type ProductRecordForm = ReturnType<typeof useProductRecordForm>;

/** A aba aberta; se ela sumir (troca de grupo, tipo ou categoria), volta para a Geral. */
export function useRecordTab(form: Pick<ProductRecordForm, 'layout'>) {
  const [tab, setTab] = useState<ProductRecordTab>('general');
  const shown = form.layout.tabs.includes(tab);
  useEffect(() => {
    if (!shown) setTab('general');
  }, [shown]);
  return [tab, setTab] as const;
}

export interface ProductRecordPanelsProps {
  form: ProductRecordForm;
  data: ProductRecordData;
  onChange: (next: ProductRecordData) => void;
  options: ProductRecordOptions | undefined;
  entries: FiscalCodeEntry[];
  entriesLoading: boolean;
  editing: boolean;
  /** Produto já gravado (detalhe e edição): resumo fiscal em leitura e histórico. */
  productUuid?: string;
}

/** O conteúdo das abas (dentro de `Tabs.Root`). Só aparecem as abas que o tipo do produto usa (PR-12). */
export function ProductRecordPanels({
  form,
  data,
  onChange,
  options,
  entries,
  entriesLoading,
  editing,
  productUuid,
}: ProductRecordPanelsProps) {
  const { languageGB } = useLanguage();
  const fiscalText = languageGB.productFiscal;
  const { layout, defaults, group, agroKind, effective, shownErrors } = form;
  const shows = (value: ProductRecordTab) => layout.tabs.includes(value);
  const sectionProps = { data, onChange, errors: shownErrors, options, readOnly: !editing };
  const fiscalErrors = Object.fromEntries(
    Object.entries(shownErrors)
      .filter(([key]) => key.startsWith('fiscal.'))
      .map(([key, message]) => [key.slice('fiscal.'.length), message])
  ) as Partial<Record<ProductFiscalField, string>>;

  return (
    <Box pt={5}>
      <Tabs.Content value="general">
        <GeneralSection {...sectionProps} unitInGeneral={layout.unitInGeneral} />
      </Tabs.Content>
      {shows('units') && (
        <Tabs.Content value="units">
          <UnitsSection
            {...sectionProps}
            entries={entries}
            entriesLoading={entriesLoading}
            groupTaxation={defaults.taxation}
            groupName={group?.description ?? null}
          />
        </Tabs.Content>
      )}
      {shows('stock') && (
        <Tabs.Content value="stock">
          <StockSection {...sectionProps} agroKind={agroKind} tracking={layout.tracking} />
        </Tabs.Content>
      )}
      <Tabs.Content value="fiscal">
        {editing || !productUuid ? (
          <ProductFiscalStep
            value={data.fiscal}
            onChange={(fiscal) => onChange({ ...data, fiscal })}
            groupType={defaults.product_type}
            groupTaxation={defaults.taxation}
            groupName={group?.description ?? null}
            errors={fiscalErrors}
            entries={entries}
            entriesLoading={entriesLoading}
            productUuid={productUuid}
            omitFields={layout.unitInGeneral ? [] : ['tax_unit']}
            showOperations={false}
            compact
          />
        ) : (
          <ProductFiscalSummary productUuid={productUuid} showOperations={false} showHistory={false} compact />
        )}
      </Tabs.Content>
      {shows('suppliers') && (
        <Tabs.Content value="suppliers">
          <ProductSupplierCodesSection {...sectionProps} />
        </Tabs.Content>
      )}
      {agroKind && shows('agronomic') && (
        <Tabs.Content value="agronomic">
          <AgronomicSection {...sectionProps} agroKind={agroKind} />
        </Tabs.Content>
      )}
      <Tabs.Content value="operations">
        <FormSection title={fiscalText.step.sections.operations} hint={fiscalText.hints.operations}>
          <ProductOperations productType={effective.product_type} />
        </FormSection>
      </Tabs.Content>
      <Tabs.Content value="history">
        {productUuid ? (
          <RecordHistory
            area="product_fiscal"
            recordUuid={productUuid}
            fieldLabels={fiscalText.fields as unknown as Record<string, string>}
          />
        ) : (
          <Text fontSize="md" color="fg.muted">
            —
          </Text>
        )}
      </Tabs.Content>
    </Box>
  );
}
