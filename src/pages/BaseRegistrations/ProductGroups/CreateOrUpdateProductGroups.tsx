// src/pages/BaseRegistrations/ProductGroups/CreateOrUpdateProductGroups.tsx
// -----------------------------------------------------------------------------
// Tela de CRIAÇÃO e EDIÇÃO de GRUPO DE PRODUTO (mesmo arquivo para os dois
// casos, TASK-GRP-02). Rotas: /cadastros-base/produtos/grupos/novo (criar) e
// /cadastros-base/produtos/grupos/:groupProductId (editar, GUID) — ambas
// registradas em src/router/index.tsx, guardadas por `groupproducts_view`.
//
// Estrutura mecânica idêntica a CadastrosBase/Racas/CreateOrUpdateRaca.tsx
// (precedente mais simples do projeto — grid flat, sem hierarquia),
// simplificada ainda mais: 2 campos, sem NENHUM Select de FK (Grupos de
// Produto não tem Espécie nem Antecessor). `is_enabled` usa `Select`
// (Ativo/Inativo — seção "Componentes" da Tarefa), não `Switch`.
//
// ACHADO/DECISÃO DE IMPLEMENTAÇÃO — payload SEMPRE completo (TASK-GRP-02,
// seção "Guard vs. Payload"): `GroupProductRequest::rules()` exige
// `description` E `is_enabled` como `required` em AMBOS os verbos (POST e
// PUT) — confirmado por leitura direta de
// `api_root/app/Http/Requests/Api/V1/GroupProductRequest.php`. Por isso
// `tryPersistProductGroup` abaixo monta o payload INTEIRO em ambos os modos
// (create/update) — nunca um delta parcial de `dirtyFields`. `dirtyFields`
// continua usado apenas para decidir SE há algo a salvar
// (`isEmpty(dirtyFields)`) e para o rótulo do `ButtonSaveAndNext` — nunca
// para montar um PATCH parcial (mesmo padrão de CreateOrUpdateRaca.tsx/
// CreateOrUpdateCentroCusto.tsx, que também nunca enviam PATCH
// verdadeiramente parcial).
//
// PROTÓTIPO FISCAL (04/12/2026; não portar até a API ter o campo): com `FISCAL_PROTOTYPE`, o grupo tem o "Tipo de
// produto fiscal", que os produtos do grupo usam (decisão do dono: o tipo vem do grupo; o produto só guarda o
// próprio quando é diferente). Trocar o tipo de um grupo com produtos que o seguem é parâmetro fiscal (C-03): antes
// de gravar, `ChangeSaveDialog` mostra quantos produtos mudam junto e pede vigência e motivo.
// D-51 (07/12/2026): o grupo tem também a "Tributação padrão" (origem, unidade tributável, situações e alíquota de
// ICMS, PIS, COFINS e IPI), pelo seletor de códigos (C-02). O produto herda e só guarda a exceção. Trocar o modelo
// com produtos no grupo pede vigência e motivo, como o tipo, e entra no histórico de cada produto que muda.
// -----------------------------------------------------------------------------

import { useEffect, useRef, useState } from 'react';

import { SimpleGrid, Stack, Tabs } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { ButtonSaveAndNext } from '@/components/ButtonSaveAndNext';
import { Form } from '@/components/Form';
import { Input } from '@/components/Form/Input';
import { PercentInput } from '@/components/Form/PercentInput';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import { FiscalCodeSelect } from '@/components/ui/FiscalCodeSelect';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';

import { useCustomFormQueryByGuid } from '@/hooks/useCustomFormQueryByGuid';
import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';
import { useRequest } from '@/hooks/useRequest';

import { checkLoadingStatus } from '@/utils/checkLoadingStatus';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { isValidGuid } from '@/utils/guid';
import { isEmpty } from '@/utils/isEmpty';
import {
  type GroupTaxation,
  groupTaxationChanges,
  type GroupTaxationField,
  PRODUCT_FISCAL_CODE_CONTEXT,
  PRODUCT_FISCAL_CODE_KINDS,
  PRODUCT_FISCAL_TYPES,
} from '@/utils/productFiscalCompleteness';

import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  getProductGroupUsage,
  PRODUCT_FISCAL_CATALOG_KINDS,
  productFiscalQueryKey,
  useFiscalCatalogs,
} from '@/pages/Fiscal/prototype/productFiscalService';

import { columnsForm } from '@/constants/coluns-form';
import { queryKey } from '@/constants/query-key';

import { productGroupsSchemaResolver } from '@/validations/schemas/BaseRegistrations/productGroups-schema';

import {
  createProductGroup,
  getProductGroup,
  updateProductGroup,
} from '@/services/v2/ProductGroups/product-group-service';

import type { Option } from '@/@types/option';
import type {
  ProductGroupDetail,
  ProductGroupForm as ProductGroupFormType,
  ProductGroupPayload,
} from '@/@types/v2/ProductGroups/product-group';

/** Ajustes fiscais de 18–21/12/2026: a tributação padrão em abas por regime (só o ICMS muda por regime no protótipo). */
const GROUP_SHARED_FIELDS: GroupTaxationField[] = ['origin', 'tax_unit'];
const GROUP_REGIME_FIELDS: Record<'normal' | 'simples', GroupTaxationField[]> = {
  normal: ['icms_cst', 'icms_rate'],
  simples: ['icms_csosn'],
};
const GROUP_TAX_CST_FIELDS: GroupTaxationField[] = ['pis_cst', 'cofins_cst', 'ipi_cst'];

export default function CreateOrUpdateProductGroups() {
  const { groupProductId } = useParams<{ groupProductId: string }>();
  const navigate = useNavigate();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();

  // É edição quando existe um GUID válido na rota ("novo" não casa com
  // `/:groupProductId` — é uma rota irmã distinta registrada em
  // router/index.tsx).
  const isEditing = isValidGuid(groupProductId);

  // Guard de navegação: um `groupProductId` presente mas que NÃO é um GUID
  // válido (ex.: URL adulterada manualmente) não deve chegar ao hook de
  // query nem renderizar um form "fantasma" — redireciona para a listagem,
  // mesmo racional do guard de CreateOrUpdateRaca.tsx/
  // CreateOrUpdateCentroCusto.tsx.
  useEffect(() => {
    if (groupProductId && !isValidGuid(groupProductId)) {
      navigate('/cadastros-base/produtos/grupos', { replace: true });
    }
  }, [groupProductId, navigate]);

  const text = languageGB.productGroups.productGroup;
  const queryClient = useQueryClient();

  const enabledOptions: Option<string>[] = [
    { value: 'true', label: text.form.isEnabledOptions.active },
    { value: 'false', label: text.form.isEnabledOptions.inactive },
  ];

  // Protótipo fiscal: tipo de produto fiscal do grupo (lista fixa da plataforma, os mesmos nomes do produto).
  const typeOptions: Option<string>[] = PRODUCT_FISCAL_TYPES.map((type) => ({
    value: type,
    label: languageGB.fiscalOperations.options.productType[type],
  }));
  const [savedType, setSavedType] = useState<FiscalProductType | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const pendingData = useRef<ProductGroupFormType | null>(null);
  const changeInput = useRef<{ reason: string | null; effective_from: string } | null>(null);
  const usageQuery = useQuery({
    queryKey: [productFiscalQueryKey.groupUsage, groupProductId],
    queryFn: () => getProductGroupUsage(groupProductId as string),
    enabled: FISCAL_PROTOTYPE && isEditing,
    refetchOnWindowFocus: false,
  });
  const following = usageQuery.data?.following ?? 0;
  // D-51: tributação padrão do grupo (fora do formulário de produção; conferida pela comparação com a gravada).
  const [taxation, setTaxation] = useState<GroupTaxation>({});
  const [savedTaxation, setSavedTaxation] = useState<GroupTaxation | null>(null);
  const taxationChanged = FISCAL_PROTOTYPE && groupTaxationChanges(savedTaxation, taxation).length > 0;
  const followingTaxation = usageQuery.data?.following_taxation ?? usageQuery.data?.total ?? 0;
  const { entries, loading: entriesLoading } = useFiscalCatalogs(PRODUCT_FISCAL_CATALOG_KINDS, FISCAL_PROTOTYPE);
  const fieldLabels = languageGB.productFiscal.fields as unknown as Record<string, string>;

  /** Um campo da tributação padrão: alíquota do ICMS em percentual; o resto pelo seletor de códigos (C-02). */
  function taxationField(field: GroupTaxationField) {
    if (field === 'icms_rate') {
      return (
        <PercentInput
          key={field}
          name={`taxation.${field}`}
          label={fieldLabels[field]}
          maxValue={100}
          value={taxation.icms_rate ?? null}
          onValueChange={(rate) => setTaxation({ ...taxation, icms_rate: rate })}
          onClear={() => setTaxation({ ...taxation, icms_rate: null })}
          disabled={!canSave}
        />
      );
    }
    const kind = PRODUCT_FISCAL_CODE_KINDS[field];
    if (!kind) return null;
    return (
      <FiscalCodeSelect
        key={field}
        name={`taxation.${field}`}
        label={fieldLabels[field]}
        kind={kind}
        entries={entries}
        context={PRODUCT_FISCAL_CODE_CONTEXT[field]}
        value={(taxation[field] as string | null | undefined) ?? null}
        onChange={(code) => setTaxation({ ...taxation, [field]: code })}
        disabled={!canSave}
        loading={entriesLoading || isLoading}
      />
    );
  }

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, dirtyFields },
  } = useForm<ProductGroupFormType>({
    mode: 'onChange',
    resolver: productGroupsSchemaResolver(languageGB) as any,
    reValidateMode: 'onChange',
    defaultValues: {
      description: '',
      is_enabled: 'true',
      ...(FISCAL_PROTOTYPE ? { product_type: null } : {}),
    },
  });

  function fillForm(data: ProductGroupDetail, resetForce?: boolean) {
    if (FISCAL_PROTOTYPE) {
      setSavedType(data.product_type ?? null);
      setSavedTaxation(data.taxation ?? null);
      setTaxation({ ...(data.taxation ?? {}) });
    }
    if (!isEmpty(dirtyFields) || resetForce) {
      reset({
        description: data.description,
        is_enabled: data.is_enabled ? 'true' : 'false',
        ...(FISCAL_PROTOTYPE ? { product_type: data.product_type ?? null } : {}),
      });
    }
  }

  const productGroupQuery = useCustomFormQueryByGuid<ProductGroupDetail>({
    registrationId: isEditing ? groupProductId : undefined,
    queryKey: queryKey.productGroups.detail,
    asyncFunction: getProductGroup,
    fillForm,
  });

  const isLoading = isEditing && checkLoadingStatus([productGroupQuery as any]);

  // Sem flags de autorização por item no `GroupProductResource` — permissão
  // GLOBAL basta (mesmo padrão de Perfil/Racas/CreateOrUpdate*.tsx).
  const canSave = isEditing ? can('groupproducts_edit') : can('groupproducts_create');

  const productGroupMutation = useRequest({
    asyncFunction: tryPersistProductGroup,
    entityName: text.singularLabel,
    queryKey: queryKey.productGroups.list,
    queryKey2: queryKey.productGroups.detail,
    typesRequest: isEditing ? 'update' : 'create',
    actionSuccess: () => {
      // Protótipo fiscal: o tipo do grupo muda o tipo dos produtos que o seguem (lista, ficha e histórico).
      if (FISCAL_PROTOTYPE) {
        void queryClient.invalidateQueries({ queryKey: [productFiscalQueryKey.list] });
        void queryClient.invalidateQueries({ queryKey: [productFiscalQueryKey.fiscal] });
        void queryClient.invalidateQueries({ queryKey: [productFiscalQueryKey.groupUsage] });
        void queryClient.invalidateQueries({ queryKey: ['prototype-change-log'] });
        // A ficha do produto lê o tipo e a tributação do grupo pela lista de opções.
        void queryClient.invalidateQueries({ queryKey: ['prototype-product-record-options'] });
        void queryClient.invalidateQueries({ queryKey: ['prototype-product-record'] });
      }
      navigate(-1);
    },
  });

  // Ver nota de cabeçalho do arquivo: payload SEMPRE completo (create e
  // update) — `GroupProductRequest::rules()` exige `description`/
  // `is_enabled` em ambos os verbos, sem suporte a PATCH parcial.
  async function tryPersistProductGroup(data: ProductGroupFormType) {
    const payload: ProductGroupPayload = {
      description: data.description.trim(),
      is_enabled: data.is_enabled === 'true',
      ...(FISCAL_PROTOTYPE
        ? {
            product_type: data.product_type ?? null,
            taxation,
            reason: changeInput.current?.reason ?? null,
            effective_from: changeInput.current?.effective_from ?? null,
          }
        : {}),
    };

    if (isEditing && groupProductId) {
      return await updateProductGroup(groupProductId, payload);
    }
    return await createProductGroup(payload);
  }

  // Guard do submit: só dispara a chamada de update quando HÁ mudança real
  // (`isEmpty(dirtyFields)` — `isEmpty` é MAL NOMEADA: retorna `true` quando
  // o objeto TEM chaves, ou seja, quando NÃO está vazio; ver
  // src/utils/isEmpty.ts). Em modo criação, sempre dispara. Em edição sem
  // nenhum campo tocado (`dirtyFields` vazio → `isEmpty` retorna `false`),
  // evita um PUT desnecessário — apenas volta.
  async function onSubmit(data: ProductGroupFormType) {
    // Protótipo fiscal: trocar o tipo com produtos que seguem o grupo pede vigência, motivo e mostra o impacto (C-03).
    const typeChanged = (data.product_type ?? null) !== savedType;
    if (FISCAL_PROTOTYPE && isEditing && ((typeChanged && following > 0) || (taxationChanged && followingTaxation > 0))) {
      pendingData.current = data;
      setConfirmOpen(true);
      return;
    }
    changeInput.current = null;
    if (isEditing && (isEmpty(dirtyFields) || taxationChanged)) {
      await productGroupMutation.mutateAsync(data);
      return;
    }

    if (isEditing) {
      navigate(-1);
      return;
    }

    await productGroupMutation.mutateAsync(data);
  }

  const isSubmitting = productGroupMutation.isPending;

  const watchedDescription = watch('description');
  const descriptionLength = (watchedDescription ?? '').length;

  return (
    <FormContainer
      title={isEditing ? text.form.title.edit : text.form.title.create}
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
        <SimpleGrid columns={columnsForm.default} gap={6}>
          <Input
            label={text.form.fields.description}
            placeholder={text.form.placeholders.description}
            helperText={errors.description?.message ? undefined : `${descriptionLength}/100`}
            {...register('description')}
            error={errors.description?.message}
            isRequired
            loading={isLoading}
            disabled={!canSave}
          />

          <Controller
            name="is_enabled"
            control={control}
            render={({ field: { name, value, onChange }, fieldState: { error } }) => (
              <Select
                label={text.form.fields.isEnabled}
                name={name}
                value={enabledOptions.find((o) => o.value === value) ?? null}
                onChange={(opt: Option<string> | null) =>
                  onChange(opt?.value as ProductGroupFormType['is_enabled'])
                }
                options={enabledOptions}
                error={error?.message}
                isRequired
                isDisabled={!canSave}
                loading={isLoading}
              />
            )}
          />

          {FISCAL_PROTOTYPE && (
            <Controller
              name="product_type"
              control={control}
              render={({ field: { name, value, onChange } }) => (
                <Select
                  label={text.fiscal.productType}
                  name={name}
                  placeholder={text.fiscal.placeholder}
                  tooltip={text.fiscal.productTypeHint}
                  value={typeOptions.find((o) => o.value === value) ?? null}
                  onChange={(opt: Option<string> | null) => onChange((opt?.value as FiscalProductType | undefined) ?? null)}
                  options={typeOptions}
                  isDisabled={!canSave}
                  loading={isLoading}
                />
              )}
            />
          )}
        </SimpleGrid>
        {FISCAL_PROTOTYPE && (
          <Stack mt={8}>
            <FormSection title={text.fiscal.taxationTitle} hint={text.fiscal.taxationHint}>
              {/* Ajustes fiscais de 18–21/12/2026 (como o front oficial): abas Regime normal e Simples Nacional; sem
                  alíquota de PIS/COFINS (vem do emissor). No protótipo, só o ICMS muda por regime (CST e alíquota no
                  normal, CSOSN no Simples); origem, unidade e as situações de PIS, COFINS e IPI valem para os dois e
                  ficam fora das abas, para o mesmo campo não aparecer duas vezes. */}
              <Stack gap={4} data-testid="group-taxation">
                {/* Refino de 22/12/2026: as situações de PIS, COFINS e IPI (comuns aos dois regimes) vêm ANTES das abas
                    e em 2 colunas — depois das abas pareciam da aba aberta, e em 3 colunas o texto do CST era cortado. */}
                <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                  {GROUP_SHARED_FIELDS.map(taxationField)}
                  {GROUP_TAX_CST_FIELDS.map(taxationField)}
                </SimpleGrid>
                <Tabs.Root defaultValue="normal" variant="outline">
                  <Tabs.List>
                    <Tabs.Trigger value="normal">{languageGB.fiscalIssuers.regime.normal}</Tabs.Trigger>
                    <Tabs.Trigger value="simples">{languageGB.fiscalIssuers.regime.simples}</Tabs.Trigger>
                  </Tabs.List>
                  <Tabs.Content value="normal">
                    <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} pt={4}>
                      {GROUP_REGIME_FIELDS.normal.map(taxationField)}
                    </SimpleGrid>
                  </Tabs.Content>
                  <Tabs.Content value="simples">
                    <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} pt={4}>
                      {GROUP_REGIME_FIELDS.simples.map(taxationField)}
                    </SimpleGrid>
                  </Tabs.Content>
                </Tabs.Root>
              </Stack>
            </FormSection>
          </Stack>
        )}
      </Form>
      {FISCAL_PROTOTYPE && (
        <ChangeSaveDialog
          isOpen={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          area="product_fiscal"
          title={text.fiscal.save.title}
          confirmLabel={text.fiscal.save.confirm}
          cancelLabel={text.fiscal.save.cancel}
          impact={[
            ...((pendingData.current?.product_type ?? null) !== savedType
              ? [
                  {
                    key: 'following',
                    label: countLabel(following, text.fiscal.save.followingOne, text.fiscal.save.followingMany),
                    count: following,
                  },
                ]
              : []),
            ...(taxationChanged
              ? [
                  {
                    key: 'following_taxation',
                    label: countLabel(followingTaxation, text.fiscal.save.followingTaxationOne, text.fiscal.save.followingTaxationMany),
                    count: followingTaxation,
                  },
                ]
              : []),
          ]}
          impactLoading={usageQuery.isLoading}
          onConfirm={async (input) => {
            if (!pendingData.current) return null;
            changeInput.current = input;
            try {
              await productGroupMutation.mutateAsync(pendingData.current);
            } catch (error) {
              return extractApiErrorMessage(error) ?? text.fiscal.save.title;
            }
            setConfirmOpen(false);
            return null;
          }}
        />
      )}
    </FormContainer>
  );
}
