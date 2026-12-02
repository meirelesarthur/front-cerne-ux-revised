// src/pages/CadastrosBase/ServicosAgricolas/CreateOrUpdateServico.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (27/11/2026, revisto em 02/12/2026; não portar) — formulário (novo e editar) de SERVIÇO, tela
// cheia como as demais. Rotas: /cadastros-base/servicos/novo e /cadastros-base/servicos/:uuid (como no
// front oficial). Permissões `services_*`.
//
// Campos e regras do oficial (`ServiceRequest`), decisões do dono de 02/12/2026:
//   - Tipo de serviço: UM, obrigatório (um Tipo tem N Serviços); os parâmetros do Apontamento vêm dele;
//   - Valor/Hectare (obrigatório, >= 0);
//   - ~~Tipo de custo (Custeio, Investimento, À Definir)~~ saiu (D-21, uma fonte só): entra a "Categoria
//     financeira padrão" (obrigatória) e, ao lado, só leitura, a classificação HERDADA dela (Custeio ou
//     Investimento). O `type` do payload é derivado da categoria (`serviceCostTypeFromClassification`);
//   - Nome até 50, Descrição até 50, Status.
// Serviço já usado em lançamentos não troca de Tipo de serviço: o simulador responde 422 no campo, como a
// API, e a mensagem aparece no próprio campo. Regras puras em `serviceRules.ts`.
// -----------------------------------------------------------------------------

import { useEffect } from 'react';

import { SimpleGrid } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Controller, type Resolver, useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { ButtonSaveAndNext } from '@/components/ButtonSaveAndNext';
import { Form } from '@/components/Form';
import { Input } from '@/components/Form/Input';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';
import { FormContainer } from '@/components/Layout/FormContainer';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';
import { useRequest } from '@/hooks/useRequest';

import { columnsForm } from '@/constants/coluns-form';

import type { Option } from '@/@types/option';

import { financialCategoryQueryKey, listFinancialCategoryOptions } from '../OperacoesFiscais/financialCategories';
import { SERVICES_ROUTE } from '../TiposServico/serviceTypeRoutes';
import { listServiceTypeOptions, serviceTypeQueryKey } from '../TiposServico/serviceTypeService';
import { SERVICE_LIMITS, serviceCostTypeFromClassification, validateService } from './serviceRules';
import {
  createService,
  getService,
  type ServicePayload,
  serviceQueryKey,
  updateService,
} from './serviceService';

interface FormValues {
  name: string;
  description: string;
  is_enabled: boolean;
  vl_hectare: number | null;
  financial_category_uuid: string | null;
  service_type_uuid: string | null;
}

const DEFAULT_VALUES: FormValues = {
  name: '',
  description: '',
  is_enabled: true,
  vl_hectare: 0,
  financial_category_uuid: null,
  service_type_uuid: null,
};

const FORM_FIELDS: (keyof FormValues)[] = [
  'name',
  'description',
  'is_enabled',
  'vl_hectare',
  'financial_category_uuid',
  'service_type_uuid',
];

export default function CreateOrUpdateServico() {
  const { uuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const text = languageGB.serviceTypes.service;
  const form = text.form;

  const isEditing = !!uuid && uuid !== 'novo';
  const canSave = isEditing ? can('services_edit') : can('services_create');

  // Mesmas regras da API (`serviceRules.ts`), com as mensagens do idioma ativo.
  const resolver: Resolver<FormValues> = async (values) => {
    const found = validateService(values);
    const errors = Object.fromEntries(
      Object.entries(found).map(([field, code]) => [field, { type: 'validate', message: form.validation[code] }])
    );
    return Object.keys(errors).length ? { values: {}, errors } : { values, errors: {} };
  };

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, dirtyFields },
  } = useForm<FormValues>({ mode: 'onChange', resolver, defaultValues: DEFAULT_VALUES });
  const categoryUuid = watch('financial_category_uuid');

  const detailQuery = useQuery({
    queryKey: [serviceQueryKey.detail, uuid],
    queryFn: async () => (await getService(uuid as string)).data,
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
      vl_hectare: Number(data.vl_hectare) || 0,
      // Serviço antigo sem categoria ("não classificado"): a tela pede a categoria ao salvar.
      financial_category_uuid: data.financial_category_uuid ?? data.financial_category?.uuid ?? null,
      service_type_uuid: data.service_type_uuid ?? data.service_type?.uuid ?? null,
    });
  }, [detailQuery.data, reset]);

  const typesQuery = useQuery({
    queryKey: [serviceTypeQueryKey.options],
    queryFn: listServiceTypeOptions,
  });
  // Só os tipos ativos entram na lista; na edição, o tipo atual aparece mesmo se estiver inativo.
  const currentType = detailQuery.data?.service_type;
  const typeOptions: Option<string>[] = [
    ...(typesQuery.data ?? []).map((t) => ({ value: t.uuid, label: t.name })),
    ...(currentType && !(typesQuery.data ?? []).some((t) => t.uuid === currentType.uuid)
      ? [{ value: currentType.uuid, label: currentType.name }]
      : []),
  ];

  const categoriesQuery = useQuery({
    queryKey: [financialCategoryQueryKey.options],
    queryFn: listFinancialCategoryOptions,
  });
  const categories = categoriesQuery.data ?? [];
  const categoryOptions: Option<string>[] = categories.map((c) => ({ value: c.uuid, label: c.name }));
  const selectedCategory = categories.find((c) => c.uuid === categoryUuid) ?? null;
  // Classificação HERDADA da categoria (D-21), só leitura.
  const classificationLabel = selectedCategory
    ? selectedCategory.classification === 'investimento'
      ? text.classificationOptions.investment
      : text.classificationOptions.costing
    : text.classificationOptions.unclassified;
  const enabledOptions: Option<boolean>[] = [
    { value: true, label: text.list.table.active },
    { value: false, label: text.list.table.inactive },
  ];

  const isLoading = isEditing && detailQuery.isLoading;

  const mutation = useRequest({
    asyncFunction: async (data: FormValues) => {
      const payload: ServicePayload = {
        name: data.name.trim(),
        description: data.description.trim() || null,
        is_enabled: data.is_enabled,
        vl_hectare: Number(data.vl_hectare),
        // `type` derivado da classificação da categoria (Custeio → 1, Investimento → 2), para a API de hoje.
        type: serviceCostTypeFromClassification(
          categories.find((c) => c.uuid === data.financial_category_uuid)?.classification
        ),
        service_type_uuid: data.service_type_uuid as string,
        financial_category_uuid: data.financial_category_uuid as string,
      };
      try {
        return isEditing ? await updateService(uuid as string, payload) : await createService(payload);
      } catch (error) {
        // 422 por campo (ex.: `service_type_uuid` de serviço já usado em lançamentos) vai para o campo;
        // o `throw` mantém o aviso padrão do `useRequest`.
        if (isAxiosError(error) && error.response?.status === 422) {
          const fieldErrors = error.response.data?.errors as Record<string, string[]> | null | undefined;
          Object.entries(fieldErrors ?? {}).forEach(([field, messages]) => {
            if (messages?.[0] && FORM_FIELDS.includes(field as keyof FormValues)) {
              setError(field as keyof FormValues, { type: 'server', message: messages[0] });
            }
          });
        }
        throw error;
      }
    },
    entityName: text.singularLabel,
    queryKey: serviceQueryKey.list,
    queryKey2: serviceQueryKey.detail,
    // A contagem de Serviços por tipo muda (lista e formulário do Tipo de serviço).
    queryKey3: serviceTypeQueryKey.list,
    queryKey4: serviceQueryKey.byType,
    typesRequest: isEditing ? 'update' : 'create',
    actionSuccess: () => navigate(SERVICES_ROUTE),
  });

  const isSubmitting = mutation.isPending;

  async function onSubmit(data: FormValues) {
    await mutation.mutateAsync(data);
  }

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
        <SimpleGrid columns={columnsForm.threeColumns} gap={6}>
          <Input
            label={form.fields.name}
            placeholder={form.placeholders.name}
            maxLength={SERVICE_LIMITS.name}
            {...register('name')}
            error={errors.name?.message}
            isRequired
            loading={isLoading}
            disabled={!canSave}
          />

          <Controller
            name="service_type_uuid"
            control={control}
            render={({ field: { name, value, onChange }, fieldState: { error } }) => (
              <Select
                label={form.fields.serviceType}
                placeholder={form.placeholders.serviceType}
                tooltip={form.serviceTypeHint}
                name={name}
                value={typeOptions.find((o) => o.value === value) ?? null}
                onChange={(opt: Option<string> | null) => onChange(opt?.value ?? null)}
                options={typeOptions}
                error={error?.message}
                isRequired
                isDisabled={!canSave}
                loading={isLoading || typesQuery.isLoading}
              />
            )}
          />

          <Input
            label={form.fields.description}
            placeholder={form.placeholders.description}
            maxLength={SERVICE_LIMITS.description}
            {...register('description')}
            error={errors.description?.message}
            loading={isLoading}
            disabled={!canSave}
          />

          <Controller
            name="vl_hectare"
            control={control}
            render={({ field: { name, value, onChange }, fieldState: { error } }) => (
              // Máscara monetária (R$, milhar e 2 casas); o valor enviado é sempre número puro.
              <MaskedInput
                kind="currency"
                name={name}
                label={form.fields.vlHectare}
                value={value}
                onValueChange={onChange}
                error={error?.message}
                isRequired
                disabled={!canSave}
                loading={isLoading}
              />
            )}
          />

          <Controller
            name="financial_category_uuid"
            control={control}
            render={({ field: { name, value, onChange }, fieldState: { error } }) => (
              <Select
                label={form.fields.financialCategory}
                placeholder={form.placeholders.financialCategory}
                tooltip={form.financialCategoryHint}
                name={name}
                value={categoryOptions.find((o) => o.value === value) ?? null}
                onChange={(opt: Option<string> | null) => onChange(opt?.value ?? null)}
                options={categoryOptions}
                error={error?.message}
                isRequired
                isDisabled={!canSave}
                loading={isLoading || categoriesQuery.isLoading}
              />
            )}
          />

          <InputReadOnly
            label={form.fields.classification}
            value={classificationLabel}
            helperText={form.classificationHelper}
            loading={isLoading}
          />

          <Controller
            name="is_enabled"
            control={control}
            render={({ field: { name, value, onChange } }) => (
              <Select
                label={form.fields.isEnabled}
                name={name}
                value={enabledOptions.find((o) => o.value === value) ?? null}
                onChange={(opt: Option<boolean> | null) => onChange(!!opt?.value)}
                options={enabledOptions}
                isRequired
                noClearable
                isDisabled={!canSave}
                loading={isLoading}
              />
            )}
          />
        </SimpleGrid>
      </Form>
    </FormContainer>
  );
}
