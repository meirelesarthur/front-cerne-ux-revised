// src/pages/CadastrosBase/TiposOcorrencia/CreateOrUpdateTipoOcorrencia.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (28/12/2026; não portar enquanto a API não tiver o cadastro) — formulário (novo e editar) de TIPO DE
// OCORRÊNCIA. Regras puras em `occurrenceTypeRules.ts`.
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

import { OCCURRENCE_TYPES_ROUTE } from './occurrenceTypeRoutes';
import {
  DEFAULT_OCCURRENCE_TYPE_PARAMS,
  normalizeOccurrenceTypeParams,
  OCCURRENCE_TYPE_LIMITS,
  type OccurrenceTypeParams,
} from './occurrenceTypeRules';
import {
  createOccurrenceType,
  getOccurrenceType,
  occurrenceTypeQueryKey,
  updateOccurrenceType,
} from './occurrenceTypeService';

interface FormValues extends OccurrenceTypeParams {
  name: string;
  description: string;
  is_enabled: boolean;
}

const DEFAULT_VALUES: FormValues = { ...DEFAULT_OCCURRENCE_TYPE_PARAMS, name: '', description: '', is_enabled: true };

export default function CreateOrUpdateTipoOcorrencia() {
  const { uuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const text = languageGB.occurrenceTypes;
  const form = text.form;

  const isEditing = !!uuid;
  const canSave = isEditing ? can('occurrence-types_edit') : can('occurrence-types_create');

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
    queryKey: [occurrenceTypeQueryKey.detail, uuid],
    queryFn: async () => (await getOccurrenceType(uuid as string)).data,
    enabled: isEditing,
    refetchOnWindowFocus: false,
  });
  const isLoading = isEditing && detailQuery.isLoading;

  useEffect(() => {
    const data = detailQuery.data;
    if (!data) return;
    reset({
      name: data.name,
      description: data.description ?? '',
      is_enabled: data.is_enabled,
      interrupts_execution: data.interrupts_execution,
      asks_items: data.asks_items,
      allows_purchase_request: data.allows_purchase_request,
      requires_diagnosis: data.requires_diagnosis,
    });
  }, [detailQuery.data, reset]);

  const mutation = useRequest({
    asyncFunction: async (data: FormValues) => {
      const payload = {
        ...data,
        ...normalizeOccurrenceTypeParams(data),
        name: data.name.trim(),
        description: data.description.trim() || null,
        is_enabled: data.is_enabled,
      };
      return isEditing ? updateOccurrenceType(uuid as string, payload) : createOccurrenceType(payload);
    },
    entityName: text.singularLabel,
    queryKey: occurrenceTypeQueryKey.list,
    queryKey2: occurrenceTypeQueryKey.detail,
    queryKey3: occurrenceTypeQueryKey.options,
    typesRequest: isEditing ? 'update' : 'create',
    actionSuccess: () => navigate(OCCURRENCE_TYPES_ROUTE),
  });

  async function onSubmit(data: FormValues) {
    await mutation.mutateAsync(data);
  }

  const enabledOptions: Option<boolean>[] = [
    { value: true, label: text.list.table.active },
    { value: false, label: text.list.table.inactive },
  ];

  const toggle = (field: keyof OccurrenceTypeParams, disabled = false) => (
    <ToggleRow
      label={form.params[field]}
      hint={form.hints[field]}
      checked={values[field]}
      onChange={(checked) => {
        setValue(field, checked, { shouldDirty: true });
        if (field === 'asks_items' && !checked) setValue('allows_purchase_request', false, { shouldDirty: true });
      }}
      disabled={!canSave || disabled}
    />
  );

  return (
    <FormContainer
      title={isEditing ? form.title.edit : form.title.create}
      footer={
        <>
          <Button
            title={languageGB.defaltStrings.cancel}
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
              loading={mutation.isPending}
              disabled={mutation.isPending || isLoading}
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
            maxLength={OCCURRENCE_TYPE_LIMITS.name}
            {...register('name', { validate: (v) => v.trim().length > 0 || form.validation.nameRequired })}
            error={errors.name?.message}
            isRequired
            loading={isLoading}
            disabled={!canSave}
          />
          <Input
            label={form.fields.description}
            placeholder={form.placeholders.description}
            maxLength={OCCURRENCE_TYPE_LIMITS.description}
            {...register('description')}
            loading={isLoading}
            disabled={!canSave}
          />
          <Select
            label={form.fields.isEnabled}
            name="is_enabled"
            value={enabledOptions.find((o) => o.value === values.is_enabled) ?? null}
            onChange={(opt: Option<boolean> | null) => setValue('is_enabled', !!opt?.value, { shouldDirty: true })}
            options={enabledOptions}
            isRequired
            noClearable
            isDisabled={!canSave}
            loading={isLoading}
          />
        </SimpleGrid>

        <FormSection title={form.sections.behavior}>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={3}>
            {toggle('interrupts_execution')}
            {toggle('asks_items')}
            {toggle('allows_purchase_request', !values.asks_items)}
            {toggle('requires_diagnosis')}
          </SimpleGrid>
        </FormSection>
      </Form>
    </FormContainer>
  );
}
