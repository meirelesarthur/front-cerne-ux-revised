// src/pages/CadastrosBase/OperacoesFiscais/CreateOrUpdateOperacao.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (01/12/2026, revisto em 02/12/2026; não portar) — formulário (novo e editar) de OPERAÇÃO.
// Rotas: /cadastros-base/operacoes/novo e /cadastros-base/operacoes/:uuid (02/12/2026;
// ~~/cadastros-base/operacoes-fiscais/…~~ redireciona).
//
// A Operação é a natureza de operação evoluída (na API, a mesma tabela, D-15). Decisões do dono de
// 02/12/2026 (ESP-08, ESP-22):
//   - nasce de um MODELO: a tela começa pela escolha do modelo, que define o tipo (fixo depois) e sugere
//     o nome (ajustável); ~~escolher o Tipo de operação~~. Na edição, o modelo de origem fica só leitura;
//   - aviso de duplicidade: operação ATIVA do mesmo tipo com nome parecido (`findSimilarOperation`) mostra
//     um aviso com link; não bloqueia;
//   - "Categoria financeira padrão" (opcional; só compra que gera financeiro) e "Exige ordem de compra na
//     entrada" (só tipos de entrada de compra);
//   - quadro "O que esta operação faz" (a regra do tipo, só leitura). ~~"Dados fiscais" (frase, sem
//     campos)~~ saiu em 02/12/2026 (alta fidelidade: nada de "chega depois" na tela).
//
// Onda F5 da fila fiscal (03/12/2026), SÓ com `FISCAL_PROTOTYPE` e só em /novo (com a flag, /:uuid abre o detalhe
// da Operação completa, `prototype/OperacaoDetail.tsx`): a criação passa a `OperacaoCreateByIntent` (abaixo).
//   - o modelo vira o seletor por intenção (C-11, `IntentSelect`) sobre os modelos do pacote padrão: agrupados
//     pela intenção, com a descrição de uso e o exemplo; cenário que o Cerne não emite aparece com o selo e não
//     pode ser escolhido. `?modelo=<uuid>` já abre com o modelo; se ele for indisponível, a mensagem de bloqueio
//     (C-16) com o motivo e o próximo passo;
//   - nome repetido (sem diferença de acento nem de maiúscula) é recusado na tela, com a mesma frase do servidor;
//   - aviso de parecidas pelo CENÁRIO (mesmo tipo, direção e CFOP principal do modelo; ESP-08, aceite 7): link para
//     a existente e sugestão de reutilizar; não bloqueia (~~nome parecido~~, que vale sem a flag);
//   - depois de criar, abre o detalhe da Operação criada; recusas do servidor no campo certo.
// Sem a flag, nada muda (`OperacaoForm`).
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { ButtonSaveAndNext } from '@/components/ButtonSaveAndNext';
import { Form } from '@/components/Form';
import { Input } from '@/components/Form/Input';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { IntentSelect, type IntentSelectItem } from '@/components/ui/IntentSelect';
import { toaster } from '@/components/ui/toaster';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';
import { useRequest } from '@/hooks/useRequest';

import { mainCfop } from '@/utils/cfopScenario';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { columnsForm } from '@/constants/coluns-form';

import type { Option } from '@/@types/option';

import { ParameterNotice } from '@/pages/Administrativo/OrdensCompra/parametrizacoes/ApprovalRoundPanel';
import {
  getOperationPackage,
  listOperationsByIntent,
  operationFiscalQueryKey,
} from '@/pages/Fiscal/prototype/operationFiscalService';

import { financialCategoryQueryKey, listFinancialCategoryOptions } from './financialCategories';
import { INTENT_GROUPS } from './operationFiscalRules';
import { OperationLink, OperationTypeFacts } from './OperationTypeFacts';
import {
  acceptsDefaultCategory,
  directionAgainstNature,
  findSimilarOperation,
  isPurchaseType,
  OPERATION_DIRECTIONS,
  type OperationDirection,
} from './operationRules';
import { createRefusalFields, isOperationNameTaken, joinNames, similarCandidateOf } from './prototype/OperationListRules';
import { findSimilarOperations } from './similarOperations';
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
  /** 19/12/2026 (decisão 22): Entrada/Saída da Operação; '' = ainda não escolhida. */
  direction: OperationDirection | '';
}

const DEFAULT_VALUES: FormValues = {
  template_uuid: '',
  name: '',
  description: '',
  is_enabled: true,
  financial_category_uuid: '',
  requires_purchase_order: false,
  direction: '',
};

/** A regra da Operação: o Tipo com a direção e o financeiro da própria Operação (19/12/2026). */
function operationRuleOf(
  type: OperationTypeOption | null,
  direction: OperationDirection | '' | null | undefined,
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
  const isEditing = !!uuid && uuid !== 'novo';
  // Onda F5 (03/12/2026): com a flag, a criação é pelo seletor por intenção. Sem a flag, nada muda.
  if (FISCAL_PROTOTYPE && !isEditing) return <OperacaoCreateByIntent />;
  return <OperacaoForm />;
}

function OperacaoForm() {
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
      // Onda F1 da fila fiscal (02/12/2026): quem só consulta (ex.: Contador) abre em modo leitura — o título é
      // o nome da Operação, sem "Editar" nem "Salvar" (critério geral 5). Sem a flag, como antes.
      title={
        isEditing
          ? FISCAL_PROTOTYPE && !canSave
            ? (detailQuery.data?.name ?? text.singularLabel)
            : form.title.edit
          : form.title.create
      }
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

// ---- Onda F5 (03/12/2026; só com `FISCAL_PROTOTYPE`): criação pelo seletor por intenção ------------------------

function OperacaoCreateByIntent() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const fiscal = languageGB.fiscalOperations;
  const legacy = fiscal.operation;
  const form = legacy.form;
  const shared = languageGB.operationFiscal;
  const text = languageGB.operationFiscalList;
  const canSave = can('natop_create');

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors, dirtyFields },
  } = useForm<FormValues>({ mode: 'onChange', defaultValues: DEFAULT_VALUES });
  const values = watch();
  const [submitting, setSubmitting] = useState(false);

  const packageQuery = useQuery({
    queryKey: [operationFiscalQueryKey.package],
    queryFn: getOperationPackage,
    refetchOnWindowFocus: false,
  });
  const templatesQuery = useQuery({ queryKey: [operationQueryKey.templates], queryFn: listOperationTemplates });
  // Todas as Operações do cliente (sem filtro): nome repetido e parecidas pelo cenário.
  const rowsQuery = useQuery({
    queryKey: [operationFiscalQueryKey.intentList],
    queryFn: () => listOperationsByIntent({}),
    refetchOnWindowFocus: false,
  });
  const categoriesQuery = useQuery({
    queryKey: [financialCategoryQueryKey.options],
    queryFn: listFinancialCategoryOptions,
  });

  const packageItems = packageQuery.data ?? [];
  const templates = templatesQuery.data ?? [];
  const rows = rowsQuery.data ?? [];
  const chosen = packageItems.find((item) => item.uuid === values.template_uuid) ?? null;
  const chosenTemplate = templates.find((t) => t.uuid === values.template_uuid) ?? null;
  const type = chosenTemplate?.operation_type ?? null;
  // 19/12/2026 (decisão 22): Entrada/Saída é da Operação — vem sugerida pelo modelo, é obrigatória e se troca.
  const rule = operationRuleOf(type, values.direction, chosenTemplate?.generates_financial);
  const showCategory = !!rule && acceptsDefaultCategory(rule);
  const showRequiresOrder = !!rule && isPurchaseType(rule);
  // Decisão "A" (19/12/2026): direção contrária à natureza do Tipo = aviso amarelo, nunca bloqueia.
  const natureWarning =
    type?.nature_direction && directionAgainstNature(type.nature_direction, values.direction || null)
      ? form.typeNature.warning.replace('{type}', type.name).replace('{direction}', form.typeNature.directions[type.nature_direction])
      : null;
  const directionOptions: Option<string>[] = OPERATION_DIRECTIONS.map((value) => ({ value, label: shared.directions[value] }));

  const intentGroups = INTENT_GROUPS.map((group) => ({ key: group, label: shared.intentGroups[group] }));
  const intentItems: IntentSelectItem[] = packageItems.map((item) => ({
    value: item.uuid,
    label: item.name,
    group: item.intent_group,
    description: item.usage,
    example: item.example,
    unavailable: !!item.unsupported,
    badge: item.unsupported ? shared.unsupported.badge : item.in_use ? text.package.inUse : null,
    badgeTone: item.unsupported ? 'warning' : 'neutral',
  }));

  const categoryOptions: Option<string>[] = (categoriesQuery.data ?? []).map((c) => ({
    value: c.uuid,
    label: `${c.name} · ${fiscal.options.classification[c.classification]}`,
  }));
  const enabledOptions: Option<boolean>[] = [
    { value: true, label: legacy.list.table.active },
    { value: false, label: legacy.list.table.inactive },
  ];

  // Parecidas pelo cenário do modelo: mesmo tipo, mesma direção e mesmo CFOP principal (ESP-08, aceite 7).
  const similar =
    chosen && !chosen.unsupported
      ? findSimilarOperations(
          { operation_type_uuid: chosen.operation_type.uuid, direction: values.direction || chosen.direction, cfop: mainCfop(chosen.cfop) },
          rows.map(similarCandidateOf)
        )
      : [];

  register('template_uuid', {
    validate: (v) => {
      if (!v) return shared.errors.templateRequired;
      if (packageItems.find((item) => item.uuid === v)?.unsupported) return shared.errors.templateUnavailable;
      return true;
    },
  });
  register('direction', { validate: (v) => !!v || form.validation.directionRequired });

  const set = <K extends keyof FormValues>(field: K, value: FormValues[K]) =>
    setValue(field, value as never, { shouldDirty: true, shouldValidate: true });

  /** O modelo sugere o nome (sem apagar um nome já ajustado) e os padrões da compra. */
  function chooseTemplate(templateUuid: string) {
    const previousName = chosen?.name ?? chosenTemplate?.name;
    const nextItem = packageItems.find((item) => item.uuid === templateUuid) ?? null;
    const nextTemplate = templates.find((t) => t.uuid === templateUuid) ?? null;
    set('template_uuid', templateUuid);
    const nextName = nextItem?.name ?? nextTemplate?.name;
    if (nextName && (!values.name.trim() || values.name === previousName)) set('name', nextName);
    if (nextTemplate) {
      // A direção sugerida pelo modelo (a pessoa pode trocar).
      set('direction', nextTemplate.direction);
      const nextRule = operationRuleOf(nextTemplate.operation_type, nextTemplate.direction, nextTemplate.generates_financial);
      set('financial_category_uuid', nextRule && acceptsDefaultCategory(nextRule) ? (nextTemplate.financial_category_uuid ?? '') : '');
      set('requires_purchase_order', nextRule && isPurchaseType(nextRule) ? nextTemplate.requires_purchase_order : false);
    }
  }

  // `?modelo=<uuid>`: abre já com o modelo (vindo de "Usar modelos" ou de um link).
  const preset = searchParams.get('modelo');
  useEffect(() => {
    if (!preset || values.template_uuid || !packageQuery.data || !templatesQuery.data) return;
    if (packageQuery.data.some((item) => item.uuid === preset)) chooseTemplate(preset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, packageQuery.data, templatesQuery.data]);

  async function onSubmit(data: FormValues) {
    if (!chosen) return;
    setSubmitting(true);
    try {
      const response = await createOperation({
        name: data.name.trim(),
        description: data.description.trim() || null,
        is_enabled: data.is_enabled,
        operation_type_uuid: type?.uuid ?? chosen.operation_type.uuid,
        ...(data.direction ? { direction: data.direction } : {}),
        financial_category_uuid: showCategory ? data.financial_category_uuid || null : null,
        requires_purchase_order: showRequiresOrder ? data.requires_purchase_order : false,
        template_uuid: data.template_uuid,
      });
      toaster.success({ title: text.create.createdToast });
      for (const key of [
        operationFiscalQueryKey.intentList,
        operationFiscalQueryKey.package,
        operationQueryKey.list,
        operationQueryKey.options,
        operationTypeQueryKey.list,
      ]) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
      navigate(`${OPERATIONS_ROUTE}/${response.data.uuid}`);
    } catch (err) {
      const refusal = createRefusalFields(err, shared.errors);
      if (refusal.fields.name) setError('name', { type: 'server', message: refusal.fields.name });
      if (refusal.fields.template_uuid) setError('template_uuid', { type: 'server', message: refusal.fields.template_uuid });
      if (!refusal.fields.name && !refusal.fields.template_uuid) {
        toaster.error({ title: form.title.create, description: refusal.general ?? extractApiErrorMessage(err) ?? undefined });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormContainer
      title={form.title.create}
      footer={
        <>
          <Button title={languageGB.defaltStrings?.cancel || 'Cancelar'} variant="secondary" type="button" onClick={() => navigate(-1)} />
          {canSave && (
            <ButtonSaveAndNext
              create
              dirtyFields={dirtyFields}
              type="button"
              onClick={handleSubmit(onSubmit)}
              languageGB={languageGB}
              loading={submitting}
              disabled={submitting}
            />
          )}
        </>
      }
    >
      <Form noPadding onSubmit={handleSubmit(onSubmit)}>
        <SimpleGrid columns={columnsForm.twoColumns} gap={6}>
          <IntentSelect
            name="template_uuid"
            label={form.fields.template}
            tooltip={text.create.templateHint}
            groups={intentGroups}
            items={intentItems}
            value={values.template_uuid || null}
            onChange={(value) => chooseTemplate(value ?? '')}
            error={errors.template_uuid?.message}
            isRequired
            isDisabled={!canSave}
            loading={packageQuery.isLoading}
          />
          <Stack gap={2}>
            <Select
              label={form.fields.direction}
              name="direction"
              placeholder={form.placeholders.direction}
              tooltip={form.hints.direction}
              value={directionOptions.find((o) => o.value === values.direction) ?? null}
              onChange={(opt: Option<string> | null) => set('direction', (opt?.value ?? '') as FormValues['direction'])}
              options={directionOptions}
              error={errors.direction?.message}
              isRequired
              noClearable
              isDisabled={!canSave}
            />
            {natureWarning && <BlockNotice mt={0} tone="warn" reason={natureWarning} />}
          </Stack>
          <Input
            label={form.fields.name}
            placeholder={form.placeholders.name}
            {...register('name', {
              validate: (v) => {
                if (!v.trim()) return shared.errors.nameRequired;
                if (isOperationNameTaken(v, rows)) return shared.errors.nameTaken;
                return true;
              },
              maxLength: { value: NAME_MAX, message: form.validation.nameMaxLength },
            })}
            error={errors.name?.message}
            isRequired
            disabled={!canSave}
          />
          <Input
            label={form.fields.description}
            placeholder={form.placeholders.description}
            {...register('description', {
              maxLength: { value: DESCRIPTION_MAX, message: form.validation.descriptionMaxLength },
            })}
            error={errors.description?.message}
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
          />
        </SimpleGrid>

        {chosen?.unsupported && (
          <BlockNotice reason={shared.unsupported.reasons[chosen.unsupported]} nextStep={shared.unsupported.nextStep} />
        )}

        {similar.length > 0 && (
          <BlockNotice
            reason={(similar.length > 1 ? text.create.similarReasonMany : text.create.similarReason)
              .replace('{count}', String(similar.length))
              .replace('{names}', joinNames(similar.map((op) => op.name)))}
            nextStep={similar.length > 1 ? text.create.similarNextStepMany : text.create.similarNextStep}
            action={{ label: text.create.openSimilar.replace('{name}', similar[0].name), to: `${OPERATIONS_ROUTE}/${similar[0].uuid}` }}
          />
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
                    loading={categoriesQuery.isLoading}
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
        </Flex>
      </Form>
    </FormContainer>
  );
}
