// src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProdutoFormPrototype.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — criação e edição do produto com
// a etapa Fiscal nova (T-09, ESP-11). Só com `FISCAL_PROTOTYPE` (a rota troca `CreateOrUpdateProduto` por esta).
// Reaproveita o controlador e os campos de produção (`useProductFormController`, `ProductFormFields`): as etapas
// Identificação e Estoque são as mesmas; o NCM sai da Identificação e vai para a etapa Fiscal (premissa PF4-1).
//
// Gravação:
//   - produto novo: grava o cadastro (produção) e, em seguida, a classificação (entra no histórico como criação);
//   - edição com a classificação mudada: é parâmetro fiscal (C-03 e C-15) — pede vigência, motivo e mostra o
//     impacto (notas em digitação) antes de gravar; o histórico guarda antes e depois;
//   - edição sem mudança na classificação: só o cadastro, como hoje.
// A tela recusa o mesmo que o simulador, com a mesma frase (`productFiscalProblems`).
// Tipo de produto fiscal (decisão do dono, 04/12/2026): vem do grupo escolhido na Identificação; a etapa Fiscal
// mostra o do grupo e o produto só guarda o próprio quando é diferente. A conferência olha o tipo que vale.
// -----------------------------------------------------------------------------

import { useEffect, useRef, useState } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';

import { FormContainer } from '@/components/Layout/FormContainer';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import type { ImpactItem } from '@/components/ui/ImpactPanel';
import { StepFooter } from '@/components/ui/StepFooter';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { isValidGuid } from '@/utils/guid';
import {
  classificationChanges,
  EMPTY_PRODUCT_FISCAL,
  hasProductFiscalProblems,
  type ProductFiscalClassification,
  productFiscalProblemMessages,
  productFiscalProblems,
  withGroupType,
} from '@/utils/productFiscalCompleteness';

import { getProductGroup } from '@/services/v2/ProductGroups/product-group-service';

import { countLabel, productFiscalProblemTexts } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  getProductFiscal,
  PRODUCT_FISCAL_CATALOG_KINDS,
  PRODUCTS_ROUTE,
  productFiscalQueryKey,
  saveProductFiscal,
  useFiscalCatalogs,
} from '@/pages/Fiscal/prototype/productFiscalService';

import type { ProductData, ProductForm as ProductFormType } from '@/@types/v2/Products';

import { ProductFormFields } from '../ProductFormFields';
import { useProductFormController } from '../useProductFormController';
import { type ProductFiscalErrors, ProductFiscalStep } from './ProductFiscalStep';

export default function ProdutoFormPrototype() {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const text = languageGB.products.product;
  const fiscalText = languageGB.productFiscal;

  const isEditing = isValidGuid(productId);
  // Editar a classificação usa a permissão de editar produto (o papel de responsável fiscal é da onda F10;
  // premissa PF4-6).
  const canSave = isEditing ? can('products_edit') : can('products_create');

  useEffect(() => {
    if (productId && !isValidGuid(productId)) navigate(PRODUCTS_ROUTE, { replace: true });
  }, [productId, navigate]);

  const [fiscal, setFiscal] = useState<ProductFiscalClassification>(EMPTY_PRODUCT_FISCAL);
  const [fiscalErrors, setFiscalErrors] = useState<ProductFiscalErrors>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const fiscalRef = useRef(fiscal);
  fiscalRef.current = fiscal;
  const pendingData = useRef<ProductFormType | null>(null);

  const fiscalQuery = useQuery({
    queryKey: [productFiscalQueryKey.fiscal, productId],
    queryFn: () => getProductFiscal(productId as string),
    enabled: isEditing,
    refetchOnWindowFocus: false,
  });
  const original = fiscalQuery.data?.fiscal ?? EMPTY_PRODUCT_FISCAL;
  useEffect(() => {
    if (fiscalQuery.data) setFiscal(fiscalQuery.data.fiscal);
  }, [fiscalQuery.data]);

  const { entries, loading: entriesLoading } = useFiscalCatalogs(PRODUCT_FISCAL_CATALOG_KINDS);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: [productFiscalQueryKey.list] });
    await queryClient.invalidateQueries({ queryKey: [productFiscalQueryKey.fiscal] });
    await queryClient.invalidateQueries({ queryKey: [productFiscalQueryKey.sources] });
    await queryClient.invalidateQueries({ queryKey: ['prototype-change-log'] });
  };

  /** Depois que o cadastro de produção gravou: no produto novo, grava a classificação. */
  const handlePersisted = async (product: ProductData) => {
    if (!isEditing && product?.uuid) {
      try {
        await saveProductFiscal(product.uuid, {
          fiscal: fiscalRef.current,
          reason: null,
          effective_from: null,
          creation: true,
          code: product.code ?? undefined,
          description: product.description,
          group_uuid: product.group?.uuid ?? null,
        });
      } catch (error) {
        toaster.error({ title: text.form.title.create, description: extractApiErrorMessage(error) });
      }
    }
    await refresh();
    navigate(-1);
  };

  const controller = useProductFormController({
    productId,
    isEditing,
    canSave,
    ncmInFiscalStep: true,
    onPersisted: (product) => void handlePersisted(product),
  });

  // O grupo escolhido na Identificação dá o tipo de produto fiscal (o produto só guarda o próprio quando é diferente).
  const groupUuid = (controller.groupValue?.value as string | undefined) ?? null;
  const groupQuery = useQuery({
    queryKey: [productFiscalQueryKey.fiscal, 'group', groupUuid],
    queryFn: () => getProductGroup(groupUuid as string),
    enabled: !!groupUuid,
    refetchOnWindowFocus: false,
  });
  const savedGroup = fiscalQuery.data?.group?.uuid === groupUuid ? fiscalQuery.data?.group : null;
  const groupType = groupQuery.data?.data?.product_type ?? savedGroup?.product_type ?? null;
  const groupName = groupQuery.data?.data?.description ?? savedGroup?.description ?? controller.groupValue?.label ?? null;
  const effectiveFiscal = withGroupType(fiscal, groupType);

  /** O cadastro (produção) tem mudança? Mesma conta do controlador. */
  const identityChanged = () => Object.keys(controller.dirtyFields ?? {}).length > 0 || controller.packageUuidsTouched;

  const persistIdentity = async (data: ProductFormType) => {
    try {
      await controller.onSubmit(data);
    } catch {
      // O `useRequest` do cadastro já mostrou o erro.
    }
  };

  const submitValid = async (data: ProductFormType) => {
    if (!isEditing) {
      await persistIdentity(data);
      return;
    }
    if (classificationChanges(original, fiscal).length > 0) {
      pendingData.current = data;
      setConfirmOpen(true);
      return;
    }
    if (identityChanged()) {
      await persistIdentity(data);
      return;
    }
    navigate(-1);
  };

  const save = async () => {
    const problems = productFiscalProblems(effectiveFiscal, entries);
    if (hasProductFiscalProblems(problems)) {
      setFiscalErrors(
        productFiscalProblemMessages(effectiveFiscal, problems, productFiscalProblemTexts(fiscalText, languageGB.fiscalKit), entries)
      );
      toaster.error({ title: isEditing ? text.form.title.edit : text.form.title.create, description: fiscalText.errors.fixBefore });
      return;
    }
    setFiscalErrors({});
    await controller.handleSubmit(submitValid, controller.onInvalid)();
  };

  const confirmClassification = async (input: { reason: string | null; effective_from: string }) => {
    if (!productId) return null;
    setSaving(true);
    try {
      await saveProductFiscal(productId, { fiscal, reason: input.reason, effective_from: input.effective_from, group_uuid: groupUuid });
    } catch (error) {
      setSaving(false);
      return extractApiErrorMessage(error) ?? fiscalText.errors.fixBefore;
    }
    setConfirmOpen(false);
    if (identityChanged() && pendingData.current) {
      await persistIdentity(pendingData.current);
      setSaving(false);
      return null;
    }
    setSaving(false);
    toaster.success({ title: fiscalText.save.savedToast });
    await refresh();
    navigate(-1);
    return null;
  };

  const drafts = fiscalQuery.data?.draft_invoices ?? 0;
  const impact: ImpactItem[] = drafts
    ? [{ key: 'drafts', label: countLabel(drafts, fiscalText.save.draftsOne, fiscalText.save.draftsMany), count: drafts }]
    : [];

  const busy = controller.isSubmitting || saving;
  const onFiscalStep = controller.tabValue === '2';

  return (
    <FormContainer
      title={isEditing ? text.form.title.edit : text.form.title.create}
      footer={
        <StepFooter
          stepLabel={`${text.form.stepCounter.label} ${Number(controller.tabValue) + 1} ${text.form.stepCounter.of} 3`}
          backLabel={controller.tabValue === '0' ? languageGB.defaltStrings.cancel : languageGB.defaltStrings.previous}
          nextLabel={onFiscalStep ? languageGB.defaltStrings.save : languageGB.defaltStrings.next}
          onBack={controller.tabValue === '0' ? () => navigate(-1) : controller.handleBack}
          onNext={onFiscalStep ? save : controller.handleNext}
          backDisabled={busy}
          nextLoading={busy}
          nextDisabled={busy || controller.isLoading || (isEditing && fiscalQuery.isLoading)}
          hideNext={onFiscalStep && !canSave}
        />
      }
    >
      <ProductFormFields
        {...controller}
        isEditing={isEditing}
        onCancel={() => navigate(-1)}
        renderFooter={false}
        xmlNcmHintLabel={controller.xmlNcmHintLabel}
        fiscalStep={
          <ProductFiscalStep
            value={fiscal}
            groupType={groupType}
            groupName={groupName}
            onChange={(next) => {
              setFiscal(next);
              if (Object.keys(fiscalErrors).length) setFiscalErrors({});
            }}
            errors={fiscalErrors}
            entries={entries}
            entriesLoading={entriesLoading}
            productUuid={isEditing ? productId : undefined}
          />
        }
      />
      <ChangeSaveDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        area="product_fiscal"
        title={fiscalText.save.title}
        confirmLabel={fiscalText.save.confirm}
        cancelLabel={fiscalText.save.cancel}
        impact={impact}
        impactLoading={fiscalQuery.isLoading}
        onConfirm={confirmClassification}
      />
    </FormContainer>
  );
}
