// src/pages/CadastrosBase/OperacoesFiscais/CreateOrUpdateOperacao.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (01/12/2026, não portar) — formulário (novo e editar) de OPERAÇÃO.
// Rotas: /cadastros-base/operacoes/novo e /cadastros-base/operacoes/:uuid (02/12/2026;
// ~~/cadastros-base/operacoes-fiscais/…~~ redireciona).
//
// Nome livre, Descrição, Status e Tipo de operação (obrigatório). Abaixo, o quadro "O que esta
// operação faz" mostra, só para leitura, a regra que vem do tipo escolhido.
// -----------------------------------------------------------------------------

import { useEffect } from 'react';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';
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

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';
import { useRequest } from '@/hooks/useRequest';

import { columnsForm } from '@/constants/coluns-form';

import type { Option } from '@/@types/option';

import { EffectBadges } from './EffectBadges';
import {
  createOperation,
  getOperation,
  listOperationTypeOptions,
  type OperationPayload,
  operationQueryKey,
  OPERATIONS_ROUTE,
  operationTypeQueryKey,
  updateOperation,
} from './operationService';

interface FormValues {
  name: string;
  description: string;
  is_enabled: boolean;
  operation_type_uuid: string;
}

const DEFAULT_VALUES: FormValues = { name: '', description: '', is_enabled: true, operation_type_uuid: '' };

const NAME_MAX = 60;
const DESCRIPTION_MAX = 120;

export default function CreateOrUpdateOperacao() {
  const { uuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const text = languageGB.fiscalOperations.operation;
  const options = languageGB.fiscalOperations.options;
  const typeTexts = languageGB.fiscalOperations.operationType;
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
      name: data.name,
      description: data.description ?? '',
      is_enabled: data.is_enabled,
      operation_type_uuid: data.operation_type?.uuid ?? '',
    });
  }, [detailQuery.data, reset]);

  const typesQuery = useQuery({
    queryKey: [operationTypeQueryKey.options],
    queryFn: listOperationTypeOptions,
  });
  const typeOptions: Option<string>[] = (typesQuery.data ?? []).map((t) => ({ value: t.uuid, label: t.name }));
  const selectedType = (typesQuery.data ?? []).find((t) => t.uuid === values.operation_type_uuid) ?? null;

  // registra o campo para a validação de obrigatório (o valor vem do Select)
  register('operation_type_uuid', { required: form.validation.operationTypeRequired });

  const isLoading = isEditing && detailQuery.isLoading;

  const mutation = useRequest({
    asyncFunction: async (data: FormValues) => {
      const payload: OperationPayload = {
        name: data.name.trim(),
        description: data.description.trim() || null,
        is_enabled: data.is_enabled,
        operation_type_uuid: data.operation_type_uuid,
      };
      return isEditing ? updateOperation(uuid as string, payload) : createOperation(payload);
    },
    entityName: text.singularLabel,
    queryKey: operationQueryKey.list,
    queryKey2: operationQueryKey.detail,
    // a contagem de uso do tipo muda junto
    queryKey3: operationTypeQueryKey.list,
    typesRequest: isEditing ? 'update' : 'create',
    actionSuccess: () => navigate(OPERATIONS_ROUTE),
  });
  const isSubmitting = mutation.isPending;

  async function onSubmit(data: FormValues) {
    await mutation.mutateAsync(data);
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
        <SimpleGrid columns={columnsForm.twoColumns} gap={6} mb={6}>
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
          <Select
            label={form.fields.operationType}
            name="operation_type_uuid"
            placeholder={form.placeholders.operationType}
            tooltip={form.operationTypeHint}
            value={typeOptions.find((o) => o.value === values.operation_type_uuid) ?? null}
            onChange={(opt: Option<string> | null) =>
              setValue('operation_type_uuid', opt?.value ?? '', { shouldDirty: true, shouldValidate: true })
            }
            options={typeOptions}
            error={errors.operation_type_uuid?.message}
            isRequired
            isDisabled={!canSave}
            loading={isLoading || typesQuery.isLoading}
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
            onChange={(opt: Option<boolean> | null) =>
              setValue('is_enabled', !!opt?.value, { shouldDirty: true, shouldValidate: true })
            }
            options={enabledOptions}
            isRequired
            noClearable
            isDisabled={!canSave}
            loading={isLoading}
          />
        </SimpleGrid>

        <FormSection title={form.summaryTitle}>
          {selectedType ? (
            <SimpleGrid columns={columnsForm.fourColumns} gap={6}>
              <Box>
                <Text fontSize="sm" color="fg.muted">
                  {typeTexts.form.fields.direction}
                </Text>
                <Text fontWeight="medium">{options.direction[selectedType.direction]}</Text>
              </Box>
              <Box>
                <Text fontSize="sm" color="fg.muted">
                  {typeTexts.form.fields.itemKind}
                </Text>
                <Text fontWeight="medium">{options.itemKind[selectedType.item_kind]}</Text>
              </Box>
              <Box>
                <Text fontSize="sm" color="fg.muted">
                  {typeTexts.form.fields.purpose}
                </Text>
                <Text fontWeight="medium">{options.purpose[selectedType.purpose]}</Text>
              </Box>
              <Flex direction="column" gap={1}>
                <Text fontSize="sm" color="fg.muted">
                  {typeTexts.list.table.effects}
                </Text>
                <EffectBadges effects={selectedType} emptyLabel={typeTexts.list.table.noEffects} />
              </Flex>
            </SimpleGrid>
          ) : (
            <Text color="fg.muted">{form.summaryEmpty}</Text>
          )}
        </FormSection>
      </Form>
    </FormContainer>
  );
}
