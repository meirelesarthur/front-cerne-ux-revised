// src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductRecordModal.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (07/12/2026; não portar enquanto a API não existir) — criar o produto sem sair da tela (item da nota
// de entrada sem produto; `ProductFormModal` com `FISCAL_PROTOTYPE` nas telas que criam produto na hora). Pedido do
// dono (07/12/2026): nada de cadastro em etapas — a mesma ficha da página, com cabeçalho fixo e abas conforme o
// tipo de produto (PR-12), e a mesma etapa Fiscal do protótipo, tudo num passo só.
//
// Compõe `CustomDialog` (tamanho de formulário), `RecordHeader` + `RecordTabList` do kit e o miolo da ficha
// (`ProductRecordForm.tsx`). Salvar confere a ficha inteira (as mesmas regras do simulador), abre a primeira aba
// com erro e só então grava (`createProductRecord`). O que veio do documento (descrição, unidade, NCM, fornecedor e
// código do fornecedor) entra como sugestão em `initial`; a pessoa confere e muda o que quiser.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Flex, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { QueryErrorState } from '@/components/QueryErrorState';
import { CompletenessIndicator } from '@/components/ui/CompletenessIndicator';
import { RecordHeader } from '@/components/ui/RecordHeader';
import { RecordTabList } from '@/components/ui/RecordTabList';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import {
  firstTabWithProblem,
  normalizeRecord,
  type ProductRecordData,
  type ProductRecordTab,
} from '@/utils/productRecordRules';

import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  PRODUCT_FISCAL_CATALOG_KINDS,
  productFiscalQueryKey,
  useFiscalCatalogs,
} from '@/pages/Fiscal/prototype/productFiscalService';

import { useProductFiscalLabels } from './productFiscalView';
import { EMPTY_RECORD, ProductRecordPanels, useProductRecordForm, useRecordTab } from './ProductRecordForm';
import {
  getProductRecordOptions,
  createProductRecord,
  productRecordQueryKey,
  type ProductRecordOptions,
} from './productRecordService';

export interface ProductRecordModalCreated {
  uuid: string;
  description: string;
}

export interface ProductRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Sugestões que vêm de onde o produto é criado (ex.: o item do documento). */
  initial?: (options: ProductRecordOptions) => Partial<ProductRecordData>;
  onCreated: (product: ProductRecordModalCreated) => void;
}

export function ProductRecordModal({ isOpen, onClose, initial, onCreated }: ProductRecordModalProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.productRecord;

  const optionsQuery = useQuery({
    queryKey: [productRecordQueryKey.options],
    queryFn: getProductRecordOptions,
    enabled: isOpen,
    refetchOnWindowFocus: false,
  });

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.header.newProduct}
      size="form"
      showFooter={false}
      preventCloseOnOutside
    >
      {optionsQuery.isError && (
        <QueryErrorState
          error={optionsQuery.error}
          onRetry={() => optionsQuery.refetch()}
          isRetrying={optionsQuery.isFetching}
        />
      )}
      {optionsQuery.isLoading && (
        <Flex justify="center" py={16}>
          <Spinner />
        </Flex>
      )}
      {optionsQuery.data && (
        <ProductRecordModalBody
          options={optionsQuery.data}
          initial={{ ...EMPTY_RECORD, ...(initial ? initial(optionsQuery.data) : {}) }}
          onClose={onClose}
          onCreated={onCreated}
        />
      )}
    </CustomDialog>
  );
}

interface ProductRecordModalBodyProps {
  options: ProductRecordOptions;
  initial: ProductRecordData;
  onClose: () => void;
  onCreated: (product: ProductRecordModalCreated) => void;
}

function ProductRecordModalBody({ options, initial, onClose, onCreated }: ProductRecordModalBodyProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.productRecord;
  const fiscalText = languageGB.productFiscal;
  const { types, fieldLabel } = useProductFiscalLabels();
  const queryClient = useQueryClient();
  const { entries, loading: entriesLoading } = useFiscalCatalogs(PRODUCT_FISCAL_CATALOG_KINDS);

  const [data, setData] = useState<ProductRecordData>(initial);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const form = useProductRecordForm({ data, options, entries, showErrors: submitted });
  const { group, agroKind, effective, completeness, layout, errors, tabs } = form;
  const [tab, setTab] = useRecordTab(form);

  const save = async () => {
    setSubmitted(true);
    const keys = Object.keys(errors);
    if (keys.length > 0) {
      setTab(firstTabWithProblem(keys, layout) ?? 'general');
      toaster.error({ title: text.actions.save, description: text.save.fixBefore });
      return;
    }
    setSaving(true);
    try {
      const saved = await createProductRecord({
        data: normalizeRecord(data, agroKind),
        reason: null,
        effective_from: null,
      });
      await queryClient.invalidateQueries({ queryKey: [productRecordQueryKey.record] });
      await queryClient.invalidateQueries({ queryKey: [productFiscalQueryKey.list] });
      toaster.success({ title: text.save.createdToast });
      onCreated({ uuid: saved.uuid, description: saved.data.description });
    } catch (error) {
      toaster.error({
        title: text.actions.save,
        description: extractApiErrorMessage(error) ?? text.save.fixBefore,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Tabs.Root
      value={tab}
      onValueChange={(details: { value: string }) => setTab(details.value as ProductRecordTab)}
      variant="outline"
    >
      <RecordHeader
        title={data.description.trim() || text.header.newProduct}
        items={[
          { key: 'group', label: text.header.group, value: group?.description ?? '—' },
          {
            key: 'type',
            label: text.header.productType,
            value: effective.product_type ? types[effective.product_type] : '—',
          },
          {
            key: 'unit',
            label: layout.unitInGeneral ? text.general.fields.unit : text.header.stockUnit,
            value: data.stock_unit ?? '—',
          },
        ]}
        aside={
          <Stack gap={1}>
            <Text fontSize="xs" color="fg.muted">
              {text.header.invoice}
            </Text>
            <CompletenessIndicator
              loading={entriesLoading}
              missing={completeness.missing.map(fieldLabel)}
              notApplicableLabel={completeness.status === 'not_applicable' ? fiscalText.list.notIssuing : undefined}
            />
          </Stack>
        }
        actions={
          <>
            <Button title={text.actions.cancel} variant="secondary" type="button" onClick={onClose} disabled={saving} />
            <Button
              title={text.actions.save}
              type="button"
              onClick={() => void save()}
              loading={saving}
              disabled={saving}
            />
          </>
        }
      >
        <RecordTabList tabs={tabs} errorLabel={(count) => countLabel(count, text.tabErrorsOne, text.tabErrorsMany)} />
      </RecordHeader>
      <ProductRecordPanels
        form={form}
        data={data}
        onChange={setData}
        options={options}
        entries={entries}
        entriesLoading={entriesLoading}
        editing
      />
    </Tabs.Root>
  );
}

export default ProductRecordModal;
