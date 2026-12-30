// src/pages/Operacional/CommercialParameters/index.tsx
// -----------------------------------------------------------------------------
// "Parâmetros comerciais" (Operacional › Vendas, `/operacional/parametros-comerciais`; front oficial UT-001227,
// 29/12/2026). Registro único sobre `GET/PUT /tenant-parameters`: seção "Orçamento" com a Operação padrão.
//   - Permissão `tenant-parameters_edit` para ler e gravar (guarda na rota).
//   - O PUT envia SÓ `budget_default_operation_uuid`: o ICMS desonerado não é tocado aqui.
//   - Recusa 422 em `budget_default_operation_uuid` vai para o campo (sem toast).
//   - Ao salvar, invalida os padrões do orçamento (`GET /budgets/defaults`): o orçamento novo já vem com a escolhida.
//   - Sem fazenda ativa: estado informativo, sem chamar o GET.
// -----------------------------------------------------------------------------

import { Text, VStack } from '@chakra-ui/react';
import { useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';

import {
  type BudgetOperationOption,
  budgetOperationOption,
} from '@/pages/Operacional/Budget/budget-operation';

import { Button } from '@/components/Button';
import { Form } from '@/components/Form';
import { FormFooter } from '@/components/FormFooter';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { SalesOperationSelect } from '@/components/Sales/SalesOperationSelect';

import { useCustomFormQuery } from '@/hooks/useCustomFormQuery';
import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';
import { useRequest } from '@/hooks/useRequest';

import { checkLoadingStatus } from '@/utils/checkLoadingStatus';
import { firstFieldMessage, parseFiscalApiError } from '@/utils/fiscalApiError';
import { isEmpty } from '@/utils/isEmpty';

import { queryKey } from '@/constants/query-key';

import {
  getTenantParameters,
  updateTenantParameters,
} from '@/services/v2/BaseRegistrations/tenantParameters-service';

import type {
  TenantParameterData,
  TenantParameterPayload,
} from '@/@types/v2/BaseRegistrations/tenantParameters';

interface CommercialParametersForm {
  budget_default_operation: BudgetOperationOption | null;
}

/** Campo da API que recebe a recusa 422 da Operação padrão. */
export const BUDGET_DEFAULT_OPERATION_FIELD = 'budget_default_operation_uuid';

/** Mesma chave da consulta do orçamento novo (`GET /budgets/defaults`). */
export const BUDGET_DEFAULTS_QUERY_KEY = [queryKey.budgets.budget, 'defaults'];

/** Corpo do PUT: só a Operação padrão do orçamento (`null` limpa). */
export function commercialParametersPayload(data: CommercialParametersForm): TenantParameterPayload {
  return { budget_default_operation_uuid: data.budget_default_operation?.value ?? null };
}

const FORM_ID = 'commercial-parameters-form';

export default function CommercialParameters() {
  const { languageGB } = useLanguage();
  const { can, hasFarm } = usePermissions();
  const queryClient = useQueryClient();
  const base = languageGB.baseRegistrations.tenantParameters;
  const text = base.commercial;
  const fields = base.form.fields;

  const canSave = can('tenant-parameters_edit');

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, dirtyFields },
  } = useForm<CommercialParametersForm>({
    mode: 'onChange',
    defaultValues: { budget_default_operation: null },
  });

  // `isEmpty` deste projeto é invertido (`true` quando HÁ chaves): `!isEmpty(dirtyFields)` = nada alterado. Só então a
  // nova leitura repõe o formulário; com `resetForce` (após salvar) repõe sempre.
  function fillCommercialParametersForm(data: TenantParameterData, resetForce?: boolean) {
    if (!isEmpty(dirtyFields) || resetForce) {
      reset({ budget_default_operation: budgetOperationOption(data.budget_default_operation) });
    }
  }

  function handleFieldError(error: unknown): boolean {
    const message = firstFieldMessage(parseFiscalApiError(error), BUDGET_DEFAULT_OPERATION_FIELD);
    if (!message) return false;
    setError('budget_default_operation', { type: 'server', message });
    return true;
  }

  const query = useCustomFormQuery<TenantParameterData>({
    queryKey: queryKey.baseRegistrations.tenantParameters,
    asyncFunction: getTenantParameters,
    fillForm: fillCommercialParametersForm,
    enabled: hasFarm,
  });
  const isLoading = hasFarm && checkLoadingStatus([query as any]);

  const mutation = useRequest({
    asyncFunction: (data: CommercialParametersForm) =>
      updateTenantParameters(commercialParametersPayload(data)),
    entityName: text.title,
    queryKey: queryKey.baseRegistrations.tenantParameters,
    typesRequest: 'update',
    personalizedMessage: text.savedToast,
    actionSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: BUDGET_DEFAULTS_QUERY_KEY });
      fillCommercialParametersForm(data, true);
    },
    isHandledError: handleFieldError,
  });

  // Só grava com mudança real.
  async function onSubmit(data: CommercialParametersForm) {
    if (!isEmpty(dirtyFields)) return;
    await mutation.mutateAsync(data);
  }

  if (!hasFarm) {
    return (
      <FormContainer title={text.title} subtitle={text.subtitle} showDivider>
        <VStack
          align="flex-start"
          gap={2}
          p={4}
          bg="bg.subtle"
          borderRadius="md"
          data-testid="commercial-parameters-no-farm"
        >
          <Text fontWeight="medium">{base.form.noFarmSelected.title}</Text>
          <Text fontSize="sm" color="fg.muted">
            {text.noFarmDescription}
          </Text>
        </VStack>
      </FormContainer>
    );
  }

  return (
    <FormContainer title={text.title} subtitle={text.subtitle} showDivider>
      <Form id={FORM_ID} onSubmit={handleSubmit(onSubmit)}>
        <div data-testid="commercial-parameters-budget">
          <FormSection title={text.sections.budget} columns={2}>
            <Controller
              name="budget_default_operation"
              control={control}
              render={({ field: { name, value, onChange } }) => (
                <SalesOperationSelect
                  name={name}
                  label={fields.budgetDefaultOperation}
                  ariaLabel={fields.budgetDefaultOperation}
                  tooltip={fields.budgetDefaultOperationHelper}
                  placeholder={fields.budgetDefaultOperationPlaceholder}
                  value={value}
                  onChange={onChange}
                  error={errors.budget_default_operation?.message}
                  isClearable
                  disabled={!canSave || isLoading || mutation.isPending}
                />
              )}
            />
          </FormSection>
        </div>

        <FormFooter noPadding>
          {canSave && (
            <Button
              title={languageGB.defaltStrings.save}
              type="submit"
              form={FORM_ID}
              loading={mutation.isPending}
              disabled={mutation.isPending || isLoading}
            />
          )}
        </FormFooter>
      </Form>
    </FormContainer>
  );
}
