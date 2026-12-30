// src/pages/CadastrosBase/OperacoesFiscais/CreateOrUpdateOperacao.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (01/12/2026, revisto em 02/12/2026; não portar) — formulário (novo e editar) de OPERAÇÃO, usado só SEM
// `FISCAL_PROTOTYPE`. Com a flag, /novo e /:uuid abrem a ficha completa (`prototype/OperacaoDetail.tsx`); desde
// 29/12/2026 a criação também é a ficha (~~seletor por intenção sobre os modelos, `OperacaoCreateByIntent`~~: os modelos
// ficaram em "Usar modelos", na lista, como no front oficial).
//
// A Operação é a natureza de operação evoluída (na API, a mesma tabela, D-15). Decisões do dono de
// 02/12/2026 (ESP-08, ESP-22), que valem sem a flag:
//   - nasce de um MODELO: a tela começa pela escolha do modelo, que define o tipo (fixo depois) e sugere
//     o nome (ajustável); ~~escolher o Tipo de operação~~. Na edição, o modelo de origem fica só leitura;
//   - aviso de duplicidade: operação ATIVA do mesmo tipo com nome parecido (`findSimilarOperation`) mostra
//     um aviso com link; não bloqueia;
//   - "Categoria financeira padrão" (opcional; só compra que gera financeiro) e "Exige ordem de compra na
//     entrada" (só tipos de entrada de compra);
//   - quadro "O que esta operação faz" (a regra do tipo, só leitura). ~~"Dados fiscais" (frase, sem
//     campos)~~ saiu em 02/12/2026 (alta fidelidade: nada de "chega depois" na tela).
// -----------------------------------------------------------------------------

import { useEffect } from 'react';

import { Flex, SimpleGrid, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { ButtonSaveAndNext } from '@/components/ButtonSaveAndNext';
import { Form } from '@/components/Form';
import { Input } from '@/components/Form/Input';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';
import { useRequest } from '@/hooks/useRequest';

import { columnsForm } from '@/constants/coluns-form';

import type { Option } from '@/@types/option';

import { ParameterNotice } from '@/pages/Administrativo/OrdensCompra/parametrizacoes/ApprovalRoundPanel';

import { financialCategoryQueryKey, listFinancialCategoryOptions } from './financialCategories';
import { OperationLink, OperationTypeFacts } from './OperationTypeFacts';
import { acceptsDefaultCategory, findSimilarOperation, isPurchaseType, type OperationDirection } from './operationRules';
import {
  createOperation,
  getOperation,
  listOperationOptions,
  listOperationTemplates,
  type OperationPayload,
  type OperationTypeOption,
  operationQueryKey,
  OPERATIONS_ROUTE,
  operationTypeQueryKey,
  updateOperation,
} from './operationService';

interface FormValues {
  template_uuid: string;
  name: string;
  description: string;
  is_enabled: boolean;
  /** '' = sem categoria padrão. */
  financial_category_uuid: string;
  requires_purchase_order: boolean;
}

const DEFAULT_VALUES: FormValues = {
  template_uuid: '',
  name: '',
  description: '',
  is_enabled: true,
  financial_category_uuid: '',
  requires_purchase_order: false,
};

/** A regra da Operação: o Tipo com a direção e o financeiro da própria Operação (19/12/2026). */
function operationRuleOf(
  type: OperationTypeOption | null,
  direction: OperationDirection | null | undefined,
  generatesFinancial: boolean | undefined
) {
  if (!type || !direction) return null;
  return {
    direction,
    purchase_use: type.purchase_use,
    generates_financial: generatesFinancial ?? true,
    moves_stock: type.moves_stock,
    ...(type.stock_with_third_party ? { stock_with_third_party: true } : {}),
  };
}

const NAME_MAX = 60;
const DESCRIPTION_MAX = 120;

export default function CreateOrUpdateOperacao() {
  const { uuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const fiscal = languageGB.fiscalOperations;
  const text = fiscal.operation;
  const form = text.form;

  const isEditing = !!uuid && uuid !== 'novo';
  const canSave = isEditing ? can('natop_edit') : can('natop_create');

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, dirtyFields },
  } = useForm<FormValues>({ mode: 'onChange', defaultValues: DEFAULT_VALUES });
  const values = watch();

  const detailQuery = useQuery({
    queryKey: [operationQueryKey.detail, uuid],
    queryFn: async () => (await getOperation(uuid as string)).data,
    enabled: isEditing,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    const data = detailQuery.data;
    if (!data) return;
    reset({
      template_uuid: data.template?.uuid ?? '',
      name: data.name,
      description: data.description ?? '',
      is_enabled: data.is_enabled,
      financial_category_uuid: data.financial_category?.uuid ?? '',
      requires_purchase_order: data.requires_purchase_order,
    });
  }, [detailQuery.data, reset]);

  const templatesQuery = useQuery({
    queryKey: [operationQueryKey.templates],
    queryFn: listOperationTemplates,
    enabled: !isEditing,
  });
  const templates = templatesQuery.data ?? [];
  const templateOptions: Option<string>[] = templates.map((t) => ({
    value: t.uuid,
    label: `${t.name} — ${t.operation_type.name}`,
  }));
  const selectedTemplate = templates.find((t) => t.uuid === values.template_uuid) ?? null;

  const categoriesQuery = useQuery({
    queryKey: [financialCategoryQueryKey.options],
    queryFn: listFinancialCategoryOptions,
  });
  const categoryOptions: Option<string>[] = (categoriesQuery.data ?? []).map((c) => ({
    value: c.uuid,
    label: `${c.name} · ${fiscal.options.classification[c.classification]}`,
  }));

  // Operações ativas (todas as direções), para o aviso de duplicidade.
  const activeOperationsQuery = useQuery({
    queryKey: [operationQueryKey.options, 'all'],
    queryFn: () => listOperationOptions(),
  });

  // O tipo vem do modelo (criação) ou da operação gravada (edição); não se troca depois. 19/12/2026: a direção e o
  // financeiro são da Operação (gravada ou com que ela nasce do modelo).
  const type = isEditing ? (detailQuery.data?.operation_type ?? null) : (selectedTemplate?.operation_type ?? null);
  const rule = isEditing
    ? operationRuleOf(type, detailQuery.data?.direction, detailQuery.data?.generates_financial)
    : operationRuleOf(type, selectedTemplate?.direction, selectedTemplate?.generates_financial);
  const showCategory = !!rule && acceptsDefaultCategory(rule);
  const showRequiresOrder = !!rule && isPurchaseType(rule);

  const similar = findSimilarOperation(
    { uuid: isEditing ? uuid : null, name: values.name, operation_type_uuid: type?.uuid ?? null },
    (activeOperationsQuery.data ?? []).map((o) => ({
      uuid: o.uuid,
      name: o.name,
      operation_type_uuid: o.operation_type_uuid ?? null,
    }))
  );

  // registra o modelo para a validação de obrigatório (o valor vem do Select); só na criação
  register('template_uuid', { validate: (v) => isEditing || !!v || form.validation.templateRequired });

  const isLoading = isEditing && detailQuery.isLoading;

  const mutation = useRequest({
    asyncFunction: async (data: FormValues) => {
      const payload: OperationPayload = {
        name: data.name.trim(),
        description: data.description.trim() || null,
        is_enabled: data.is_enabled,
        operation_type_uuid: type?.uuid ?? '',
        financial_category_uuid: showCategory ? data.financial_category_uuid || null : null,
        requires_purchase_order: showRequiresOrder ? data.requires_purchase_order : false,
        ...(isEditing ? {} : { template_uuid: data.template_uuid }),
      };
      return isEditing ? updateOperation(uuid as string, payload) : createOperation(payload);
    },
    entityName: text.singularLabel,
    queryKey: operationQueryKey.list,
    queryKey2: operationQueryKey.detail,
    // a contagem e a lista de operações do tipo mudam junto
    queryKey3: operationTypeQueryKey.list,
    // seletores de Operação (Solicitação, Cotação, Ordem) e o aviso de duplicidade
    queryKey4: operationQueryKey.options,
    typesRequest: isEditing ? 'update' : 'create',
    actionSuccess: () => navigate(OPERATIONS_ROUTE),
  });
  const isSubmitting = mutation.isPending;

  async function onSubmit(data: FormValues) {
    await mutation.mutateAsync(data);
  }

  const set = <K extends keyof FormValues>(field: K, value: FormValues[K]) =>
    setValue(field, value as never, { shouldDirty: true, shouldValidate: true });

  /** O modelo define o tipo e sugere o nome (sem apagar um nome já ajustado) e os padrões da compra. */
  function chooseTemplate(templateUuid: string) {
    const previous = selectedTemplate;
    const next = templates.find((t) => t.uuid === templateUuid) ?? null;
    set('template_uuid', templateUuid);
    if (!next) return;
    if (!values.name.trim() || values.name === previous?.name) set('name', next.name);
    const nextRule = operationRuleOf(next.operation_type, next.direction, next.generates_financial);
    set('financial_category_uuid', nextRule && acceptsDefaultCategory(nextRule) ? (next.financial_category_uuid ?? '') : '');
    set('requires_purchase_order', nextRule && isPurchaseType(nextRule) ? next.requires_purchase_order : false);
  }

  const enabledOptions: Option<boolean>[] = [
    { value: true, label: text.list.table.active },
    { value: false, label: text.list.table.inactive },
  ];

  return (
    <FormContainer
      title={isEditing ? form.title.edit : form.title.create}
      footer={
        <>
          <Button
            title={languageGB.defaltStrings?.cancel || 'Cancelar'}
            variant="secondary"
            type="button"
            onClick={() => navigate(-1)}
          />
          {canSave && (
            <ButtonSaveAndNext
              create={!isEditing}
              dirtyFields={dirtyFields}
              type="button"
              onClick={handleSubmit(onSubmit)}
              languageGB={languageGB}
              loading={isSubmitting}
              disabled={isSubmitting || isLoading}
            />
          )}
        </>
      }
    >
      <Form noPadding onSubmit={handleSubmit(onSubmit)}>
        <SimpleGrid columns={columnsForm.twoColumns} gap={6}>
          {isEditing ? (
            <InputReadOnly
              label={form.fields.template}
              value={detailQuery.data?.template?.name ?? form.noTemplate}
              loading={isLoading}
            />
          ) : (
            <Select
              label={form.fields.template}
              name="template_uuid"
              placeholder={form.placeholders.template}
              tooltip={form.templateHint}
              value={templateOptions.find((o) => o.value === values.template_uuid) ?? null}
              onChange={(opt: Option<string> | null) => chooseTemplate(opt?.value ?? '')}
              options={templateOptions}
              error={errors.template_uuid?.message}
              isRequired
              isDisabled={!canSave}
              loading={templatesQuery.isLoading}
            />
          )}
          <Input
            label={form.fields.name}
            placeholder={form.placeholders.name}
            {...register('name', {
              required: form.validation.nameRequired,
              validate: (v) => v.trim().length > 0 || form.validation.nameRequired,
              maxLength: { value: NAME_MAX, message: form.validation.nameMaxLength },
            })}
            error={errors.name?.message}
            isRequired
            loading={isLoading}
            disabled={!canSave}
          />
          <Input
            label={form.fields.description}
            placeholder={form.placeholders.description}
            {...register('description', {
              maxLength: { value: DESCRIPTION_MAX, message: form.validation.descriptionMaxLength },
            })}
            error={errors.description?.message}
            loading={isLoading}
            disabled={!canSave}
          />
          <Select
            label={form.fields.isEnabled}
            name="is_enabled"
            value={enabledOptions.find((o) => o.value === values.is_enabled) ?? null}
            onChange={(opt: Option<boolean> | null) => set('is_enabled', !!opt?.value)}
            options={enabledOptions}
            isRequired
            noClearable
            isDisabled={!canSave}
            loading={isLoading}
          />
        </SimpleGrid>

        {similar && (
          <ParameterNotice>
            <Flex gap={3} align="center" wrap="wrap">
              <Text fontSize="sm" fontWeight="medium">
                {form.duplicate.message.replace('{name}', similar.name)}
              </Text>
              <Text fontSize="sm">
                <OperationLink uuid={similar.uuid} name={form.duplicate.open} />
              </Text>
            </Flex>
          </ParameterNotice>
        )}

        <Flex direction="column" mt={6}>
          {(showCategory || showRequiresOrder) && (
            <FormSection title={form.sections.defaults} hint={form.sections.defaultsHint}>
              <SimpleGrid columns={columnsForm.twoColumns} gap={6} alignItems="end">
                {showCategory && (
                  <Select
                    label={form.fields.financialCategory}
                    name="financial_category_uuid"
                    placeholder={form.placeholders.financialCategory}
                    tooltip={form.financialCategoryHint}
                    value={categoryOptions.find((o) => o.value === values.financial_category_uuid) ?? null}
                    onChange={(opt: Option<string> | null) => set('financial_category_uuid', opt?.value ?? '')}
                    options={categoryOptions}
                    isDisabled={!canSave}
                    loading={isLoading || categoriesQuery.isLoading}
                  />
                )}
                {showRequiresOrder && (
                  <ToggleRow
                    label={form.fields.requiresPurchaseOrder}
                    checked={values.requires_purchase_order}
                    onChange={(v) => set('requires_purchase_order', v)}
                    hint={form.requiresPurchaseOrderHint}
                    disabled={!canSave}
                  />
                )}
              </SimpleGrid>
            </FormSection>
          )}

          <FormSection title={form.sections.summary}>
            {type && rule ? (
              <OperationTypeFacts rule={rule} typeName={type.name} />
            ) : (
              <Text color="fg.muted">{form.sections.summaryEmpty}</Text>
            )}
          </FormSection>
          {/* 02/12 (alta fidelidade): ~~seção "Dados fiscais" ("Chegam com a reestruturação fiscal…")~~ — os
              campos fiscais entram na tela quando existirem. */}
        </Flex>
      </Form>
    </FormContainer>
  );
}
