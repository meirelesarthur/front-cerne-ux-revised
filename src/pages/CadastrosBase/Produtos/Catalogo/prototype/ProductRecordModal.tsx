// src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductRecordModal.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (07/12/2026; não portar enquanto a API não existir) — criar ou editar o produto sem sair da tela (item
// da nota de entrada sem produto; `ProductFormModal` com `FISCAL_PROTOTYPE` em todas as telas que abrem o produto na
// hora: Solicitação, Orçamento, Ordem de compra, NF-e, Contrato de venda, Pastagem, Pesagem). Pedido do dono
// (07/12/2026): nada de cadastro em etapas — a mesma ficha da página, com cabeçalho e abas conforme o tipo de
// produto (PR-12), e a mesma etapa Fiscal do protótipo, tudo num passo só. Decisão do dono (07/12/2026): editar pelo
// modal, em qualquer tela, também usa a ficha em abas; nenhum fluxo de produto com a flag usa o formulário em etapas.
//
// Cancelar · Salvar ficam no rodapé do diálogo (`ActionFooter`; decisão do dono de 08/12/2026), não no cabeçalho.
// Compõe `CustomDialog` (tamanho de formulário), `RecordHeader` + `RecordTabList` do kit e o miolo da ficha
// (`ProductRecordForm.tsx`). Salvar confere a ficha inteira (as mesmas regras do simulador), abre a primeira aba
// com erro e só então grava (`createProductRecord` ou `saveProductRecord`). Na edição, o produto vem pelo serviço da
// ficha (`getProductRecord`); se ele não estiver no cadastro da ficha (tela com outro catálogo de demonstração), o
// modal diz que não achou. A classificação fiscal mudada (ou a troca de grupo) pede motivo e vigência
// (`ChangeSaveDialog`), como na página. O que veio do documento (descrição, unidade, NCM, fornecedor e código do
// fornecedor) entra como sugestão em `initial` (só ao criar); a pessoa confere e muda o que quiser.
// -----------------------------------------------------------------------------

import { type MutableRefObject, useRef, useState } from 'react';

import { EmptyState, Flex, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { QueryErrorState } from '@/components/QueryErrorState';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import { CompletenessIndicator } from '@/components/ui/CompletenessIndicator';
import type { ImpactItem } from '@/components/ui/ImpactPanel';
import { RecordHeader } from '@/components/ui/RecordHeader';
import { RecordTabList } from '@/components/ui/RecordTabList';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { isValidGuid } from '@/utils/guid';
import { classificationChanges } from '@/utils/productFiscalCompleteness';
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
  createProductRecord,
  getProductRecord,
  getProductRecordOptions,
  productRecordQueryKey,
  type ProductRecordDetail,
  type ProductRecordOptions,
  saveProductRecord,
} from './productRecordService';

export interface ProductRecordModalSaved {
  uuid: string;
  description: string;
}

export interface ProductRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** uuid do produto para EDITAR; vazio = criar. */
  productUuid?: string;
  /** Sugestões que vêm de onde o produto é criado (ex.: o item do documento). Só ao criar. */
  initial?: (options: ProductRecordOptions) => Partial<ProductRecordData>;
  /** Depois de criar ou gravar: quem abriu decide o que fazer (selecionar no campo, atualizar a lista). */
  onSaved: (product: ProductRecordModalSaved) => void;
}

export function ProductRecordModal({ isOpen, onClose, productUuid, initial, onSaved }: ProductRecordModalProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.productRecord;
  const editUuid = isValidGuid(productUuid) ? (productUuid as string) : null;

  const optionsQuery = useQuery({
    queryKey: [productRecordQueryKey.options],
    queryFn: getProductRecordOptions,
    enabled: isOpen,
    refetchOnWindowFocus: false,
  });
  const recordQuery = useQuery({
    queryKey: [productRecordQueryKey.record, editUuid],
    queryFn: () => getProductRecord(editUuid as string),
    enabled: isOpen && !!editUuid,
    refetchOnWindowFocus: false,
  });

  const queryError = optionsQuery.isError ? optionsQuery : recordQuery.isError ? recordQuery : null;
  const loading = optionsQuery.isLoading || (!!editUuid && recordQuery.isLoading);
  // O simulador devolve vazio para o produto que não está no cadastro da ficha (ex.: catálogo de outra tela).
  const notFound = !!editUuid && recordQuery.isSuccess && !recordQuery.data;
  const ready = !queryError && !loading && !notFound && !!optionsQuery.data;

  // Ações no RODAPÉ do diálogo (decisão do dono de 08/12/2026: nunca no cabeçalho da ficha). O miolo registra o
  // "Salvar" em `saveRef`; o estado de gravação fica aqui para o rodapé.
  const saveRef = useRef<(() => Promise<void>) | null>(null);
  const [saving, setSaving] = useState(false);

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={editUuid ? text.header.editProduct : text.header.newProduct}
      size="form"
      showFooter={ready}
      footer={
        <ActionFooter>
          <Button title={text.actions.cancel} variant="secondary" type="button" onClick={onClose} disabled={saving} />
          <Button
            title={text.actions.save}
            type="button"
            onClick={() => void saveRef.current?.()}
            loading={saving}
            disabled={saving}
          />
        </ActionFooter>
      }
      preventCloseOnOutside
    >
      {queryError && (
        <QueryErrorState
          error={queryError.error}
          onRetry={() => queryError.refetch()}
          isRetrying={queryError.isFetching}
        />
      )}
      {!queryError && loading && (
        <Flex justify="center" py={16}>
          <Spinner />
        </Flex>
      )}
      {!queryError && notFound && (
        <EmptyState.Root>
          <EmptyState.Content>
            <EmptyState.Title>{text.header.notFound}</EmptyState.Title>
            <Button title={text.actions.back} variant="secondary" type="button" onClick={onClose} />
          </EmptyState.Content>
        </EmptyState.Root>
      )}
      {ready && optionsQuery.data && (
        <ProductRecordModalBody
          saveRef={saveRef}
          setSaving={setSaving}
          key={editUuid ?? 'new'}
          options={optionsQuery.data}
          record={editUuid ? (recordQuery.data ?? null) : null}
          initial={
            editUuid && recordQuery.data
              ? recordQuery.data.data
              : { ...EMPTY_RECORD, ...(initial ? initial(optionsQuery.data) : {}) }
          }
          onSaved={onSaved}
        />
      )}
    </CustomDialog>
  );
}

interface ProductRecordModalBodyProps {
  options: ProductRecordOptions;
  /** A ficha gravada (edição); `null` ao criar. */
  record: ProductRecordDetail | null;
  initial: ProductRecordData;
  onSaved: (product: ProductRecordModalSaved) => void;
  /** Onde o miolo registra o "Salvar" que o rodapé do diálogo chama. */
  saveRef: MutableRefObject<(() => Promise<void>) | null>;
  /** O estado de gravação mora no diálogo (o rodapé mostra o carregando). */
  setSaving: (saving: boolean) => void;
}

function ProductRecordModalBody({ options, record, initial, onSaved, saveRef, setSaving }: ProductRecordModalBodyProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.productRecord;
  const fiscalText = languageGB.productFiscal;
  const { types, fieldLabel } = useProductFiscalLabels();
  const queryClient = useQueryClient();
  const { entries, loading: entriesLoading } = useFiscalCatalogs(PRODUCT_FISCAL_CATALOG_KINDS);

  const [data, setData] = useState<ProductRecordData>(initial);
  const [submitted, setSubmitted] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const form = useProductRecordForm({ data, options, entries, showErrors: submitted });
  const { group, agroKind, effective, completeness, layout, errors, tabs } = form;
  const [tab, setTab] = useRecordTab(form);

  const persist = async (input: { reason: string | null; effective_from: string | null }): Promise<string | null> => {
    setSaving(true);
    try {
      const payload = { data: normalizeRecord(data, agroKind), ...input };
      const saved = record ? await saveProductRecord(record.uuid, payload) : await createProductRecord(payload);
      await queryClient.invalidateQueries({ queryKey: [productRecordQueryKey.record] });
      await queryClient.invalidateQueries({ queryKey: [productFiscalQueryKey.list] });
      if (record) {
        await queryClient.invalidateQueries({ queryKey: [productFiscalQueryKey.fiscal] });
        await queryClient.invalidateQueries({ queryKey: ['prototype-change-log'] });
      }
      toaster.success({ title: record ? text.save.savedToast : text.save.createdToast });
      setConfirmOpen(false);
      onSaved({ uuid: saved.uuid, description: saved.data.description });
      return null;
    } catch (error) {
      const message = extractApiErrorMessage(error) ?? text.save.fixBefore;
      if (!confirmOpen) toaster.error({ title: text.actions.save, description: message });
      return message;
    } finally {
      setSaving(false);
    }
  };

  const save = async () => {
    setSubmitted(true);
    const keys = Object.keys(errors);
    if (keys.length > 0) {
      setTab(firstTabWithProblem(keys, layout) ?? 'general');
      toaster.error({ title: text.actions.save, description: text.save.fixBefore });
      return;
    }
    // Mesma regra da página: a classificação mudada (ou a troca de grupo) é parâmetro fiscal — motivo e vigência.
    const original = record?.data;
    const fiscalChanged =
      !!original &&
      (classificationChanges(original.fiscal, data.fiscal).length > 0 || original.group_uuid !== data.group_uuid);
    if (fiscalChanged) {
      setConfirmOpen(true);
      return;
    }
    await persist({ reason: null, effective_from: null });
  };
  saveRef.current = save;

  const drafts = record?.draft_invoices ?? 0;
  const impact: ImpactItem[] = drafts
    ? [
        {
          key: 'drafts',
          label: countLabel(drafts, fiscalText.save.draftsOne, fiscalText.save.draftsMany),
          count: drafts,
        },
      ]
    : [];

  return (
    <>
      <Tabs.Root
        value={tab}
        onValueChange={(details: { value: string }) => setTab(details.value as ProductRecordTab)}
        variant="outline"
      >
        <RecordHeader
          eyebrow={record ? `${text.header.code} ${record.data.code ?? '—'}` : undefined}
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
          productUuid={record?.uuid}
        />
      </Tabs.Root>

      <ChangeSaveDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        area="product_fiscal"
        title={text.save.title}
        confirmLabel={text.save.confirm}
        cancelLabel={text.save.cancel}
        impact={impact}
        onConfirm={(input) => persist({ reason: input.reason, effective_from: input.effective_from })}
      />
    </>
  );
}

export default ProductRecordModal;
