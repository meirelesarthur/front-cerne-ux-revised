// src/pages/CadastrosBase/OperacoesFiscais/CreateOrUpdateTipoOperacao.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (01/12/2026, não portar) — formulário (novo e editar) de TIPO DE OPERAÇÃO.
// Rotas: /cadastros-base/tipos-de-operacao/novo e /cadastros-base/tipos-de-operacao/:uuid.
//
// Linha de cima: Nome, Descrição e Status. Seção "Regra do tipo": Direção, Produto ou serviço e
// Finalidade. Seção "O que gera": interruptores de Financeiro, Estoque, Fiscal e Contábil. Num tipo
// novo, trocar a Finalidade sugere os efeitos (`suggestedEffects`); a pessoa pode mudar depois.
// O detalhe fiscal (CFOP, tributação por UF) fica para a próxima fase, com a frente fiscal.
// -----------------------------------------------------------------------------

import { useEffect } from 'react';

import { SimpleGrid } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { ButtonSaveAndNext } from '@/components/ButtonSaveAndNext';
import { Form } from '@/components/Form';
import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';
import { useRequest } from '@/hooks/useRequest';

import { columnsForm } from '@/constants/coluns-form';

import type { Option } from '@/@types/option';

import {
  EFFECT_LABEL_KEY,
  OPERATION_DIRECTIONS,
  OPERATION_EFFECT_KEYS,
  OPERATION_ITEM_KINDS,
  OPERATION_PURPOSES,
  type OperationDirection,
  type OperationEffectKey,
  type OperationItemKind,
  type OperationPurpose,
  suggestedEffects,
} from './operationRules';
import {
  createOperationType,
  getOperationType,
  OPERATION_TYPES_ROUTE,
  operationQueryKey,
  operationTypeQueryKey,
  type OperationTypePayload,
  updateOperationType,
} from './operationService';

type FormValues = OperationTypePayload & { description: string };

const DEFAULT_VALUES: FormValues = {
  name: '',
  description: '',
  is_enabled: true,
  direction: 'entrada',
  item_kind: 'produto',
  purpose: 'insumo',
  ...suggestedEffects('insumo'),
};

const NAME_MAX = 60;
const DESCRIPTION_MAX = 120;

export default function CreateOrUpdateTipoOperacao() {
  const { uuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const text = languageGB.fiscalOperations.operationType;
  const options = languageGB.fiscalOperations.options;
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
    queryKey: [operationTypeQueryKey.detail, uuid],
    queryFn: async () => (await getOperationType(uuid as string)).data,
    enabled: isEditing,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    const data = detailQuery.data;
    if (!data) return;
    reset({
      name: data.name,
      description: data.description ?? '',
      is_enabled: data.is_enabled,
      direction: data.direction,
      item_kind: data.item_kind,
      purpose: data.purpose,
      generates_financial: data.generates_financial,
      moves_stock: data.moves_stock,
      generates_fiscal: data.generates_fiscal,
      generates_accounting: data.generates_accounting,
    });
  }, [detailQuery.data, reset]);

  const isLoading = isEditing && detailQuery.isLoading;

  const mutation = useRequest({
    asyncFunction: async (data: FormValues) => {
      const payload: OperationTypePayload = {
        ...data,
        name: data.name.trim(),
        description: data.description.trim() || null,
      };
      return isEditing ? updateOperationType(uuid as string, payload) : createOperationType(payload);
    },
    entityName: text.singularLabel,
    queryKey: operationTypeQueryKey.list,
    queryKey2: operationTypeQueryKey.options,
    // a lista de operações mostra a direção e o item do tipo
    queryKey3: operationQueryKey.list,
    typesRequest: isEditing ? 'update' : 'create',
    actionSuccess: () => navigate(OPERATION_TYPES_ROUTE),
  });
  const isSubmitting = mutation.isPending;

  async function onSubmit(data: FormValues) {
    await mutation.mutateAsync(data);
  }

  const set = <K extends keyof FormValues>(field: K, value: FormValues[K]) =>
    setValue(field, value as never, { shouldDirty: true, shouldValidate: true });

  function changePurpose(purpose: OperationPurpose) {
    set('purpose', purpose);
    // Só num tipo novo: a finalidade sugere os efeitos. Na edição, nada muda sozinho.
    if (!isEditing) {
      const suggested = suggestedEffects(purpose);
      OPERATION_EFFECT_KEYS.forEach((key) => set(key, suggested[key]));
    }
  }

  const directionOptions: Option<OperationDirection>[] = OPERATION_DIRECTIONS.map((v) => ({
    value: v,
    label: options.direction[v],
  }));
  const itemKindOptions: Option<OperationItemKind>[] = OPERATION_ITEM_KINDS.map((v) => ({
    value: v,
    label: options.itemKind[v],
  }));
  const purposeOptions: Option<OperationPurpose>[] = OPERATION_PURPOSES.map((v) => ({
    value: v,
    label: options.purpose[v],
  }));
  const enabledOptions: Option<boolean>[] = [
    { value: true, label: text.list.table.active },
    { value: false, label: text.list.table.inactive },
  ];

  const effectHint: Record<OperationEffectKey, string> = {
    generates_financial: form.effects.generatesFinancialHint,
    moves_stock: form.effects.movesStockHint,
    generates_fiscal: form.effects.generatesFiscalHint,
    generates_accounting: form.effects.generatesAccountingHint,
  };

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
        <SimpleGrid columns={columnsForm.threeColumns} gap={6} mb={6}>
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

        <FormSection title={form.sections.general} subtitle={form.sections.generalHint}>
          <SimpleGrid columns={columnsForm.threeColumns} gap={6} mb={6}>
            <Select
              label={form.fields.direction}
              name="direction"
              value={directionOptions.find((o) => o.value === values.direction) ?? null}
              onChange={(opt: Option<OperationDirection> | null) => opt && set('direction', opt.value)}
              options={directionOptions}
              isRequired
              noClearable
              isDisabled={!canSave}
              loading={isLoading}
            />
            <Select
              label={form.fields.itemKind}
              name="item_kind"
              value={itemKindOptions.find((o) => o.value === values.item_kind) ?? null}
              onChange={(opt: Option<OperationItemKind> | null) => opt && set('item_kind', opt.value)}
              options={itemKindOptions}
              isRequired
              noClearable
              isDisabled={!canSave}
              loading={isLoading}
            />
            <Select
              label={form.fields.purpose}
              name="purpose"
              value={purposeOptions.find((o) => o.value === values.purpose) ?? null}
              onChange={(opt: Option<OperationPurpose> | null) => opt && changePurpose(opt.value)}
              options={purposeOptions}
              isRequired
              noClearable
              isDisabled={!canSave}
              loading={isLoading}
            />
          </SimpleGrid>
        </FormSection>

        <FormSection title={form.sections.effects} subtitle={form.sections.effectsHint}>
          <SimpleGrid columns={columnsForm.twoColumns} gap={4}>
            {OPERATION_EFFECT_KEYS.map((key) => (
              <ToggleRow
                key={key}
                label={form.effects[EFFECT_LABEL_KEY[key]]}
                checked={values[key]}
                onChange={(v) => set(key, v)}
                hint={effectHint[key]}
                disabled={!canSave}
              />
            ))}
          </SimpleGrid>
        </FormSection>
      </Form>
    </FormContainer>
  );
}
