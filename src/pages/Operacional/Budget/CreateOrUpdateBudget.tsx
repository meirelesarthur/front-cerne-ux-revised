// src/pages/Operacional/Budget/CreateOrUpdateBudget.tsx
// -----------------------------------------------------------------------------
// Formulário de CRIAÇÃO/EDIÇÃO de Orçamento (Budget — Operacional / Vendas,
// F-018, 97-Esteiras/054, TASK-BG-FE-03/04). Rotas `/operacional/orcamentos/novo`
// (`budgets_create`) e `/operacional/orcamentos/:uuid` (`budgets_edit`),
// MESMO componente (mirror `Invoices`, `budgets-frontend-contract.md §5.2`).
//
// Mirror ESTRUTURAL DIRETO de `Administrativo/Requisition/
// CreateRequisition.tsx` (casca `FormContainer`+`Form`, `useFieldArray`
// vivendo no PAI, editores recebendo `control`/`fields`/`append`/`remove`/
// `errors` por prop) + `get_pwa_form_query_pattern` (`useCustomFormQueryById`+
// `fillForm` nomeada, Lei 2).
//
// ESCOPO: cabeçalho (`FLD-01..06`, `TASK-BG-FE-03`) + editor de ITENS
// (`BudgetItemsEditor.tsx`, `FLD-07..14`, `TASK-BG-FE-03`) + editor de
// PAGAMENTOS (`BudgetPaymentsEditor.tsx`, `FLD-20..34`, `TASK-BG-FE-04`,
// `useFieldArray` no mesmo nível de `items`; o bloco financeiro de
// parcelamento — `useFieldArray` aninhado — vive em `BudgetPaymentRow.tsx`).
//
// GAP-BG-FE-09 (RESOLVIDO nesta Tarefa): `TASK-BG-FE-03` documentava que o
// schema `payments.min(1)` bloqueava o submit de CRIAÇÃO por falta de UI de
// pagamentos — `BudgetPaymentsEditor` (`TASK-BG-FE-04`) fecha essa lacuna;
// criar um orçamento com >=1 pagamento agora é salvável normalmente.
//
// Decisão "A" do dono (19/12/2026) — Operação e IBS/CBS:
//   - cabeçalho com "Operação" (só saída, ativas), pré-preenchida no NOVO por `GET /budgets/defaults` (parâmetro da
//     empresa); vai em `operation_uuid` (ausente no POST = parâmetro; `null` remove);
//   - cada item pode ter Operação própria (`items[].operation_uuid`; `null` = a do cabeçalho);
//   - 422 em `operation_uuid` / `items.N.operation_uuid` vai para o campo (`applyBudgetOperationErrors`);
//   - rodapé: Subtotal, Desconto, Frete, Total, "Total dos tributos" e "Total com tributos" (o Total NÃO muda; os
//     tributos vêm da última gravação).
// Ajustes de tela de 18/12/2026: cabeçalho em cima e abas "Itens" e "Pagamentos"; Frete com largura própria (não
// ocupa a linha toda).
// Neste front (ux-revised, 22/12/2026): portado do front oficial com o kit (`SimpleTable`, `TotalsSummary`).
// 29/12/2026 (front oficial): a Operação padrão da empresa volta a preencher o orçamento novo (tela "Parâmetros
// comerciais"); as formas de pagamento cobrem o TOTAL A PAGAR (`budget-payable.ts`), com a recusa 422 e o botão
// "Usar R$ X"; mudança fiscal em orçamento já enviado pede o motivo (`TaxReasonField`).
// -----------------------------------------------------------------------------

import { useEffect, useRef, useState } from 'react';

import { Box, Flex, SimpleGrid, Skeleton, Tabs, Text, VStack } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { ButtonSaveAndNext } from '@/components/ButtonSaveAndNext';
import { DateInput } from '@/components/DateInput';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { Form } from '@/components/Form';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { MoneyInput } from '@/components/Form/MoneyInput';
import { SelectAsyncPaginate } from '@/components/Form/SelectAsyncPaginate';
import { Textarea } from '@/components/Form/Textarea';
import { FormContainer } from '@/components/Layout/FormContainer';
import {
  applyTaxReasonError,
  salesFiscalDirty,
  taxReasonRequired,
} from '@/components/Sales/sales-fiscal';
import { SalesOperationSelect } from '@/components/Sales/SalesOperationSelect';
import { TaxReasonField } from '@/components/Sales/TaxReasonField';
import { toaster } from '@/components/ui/toaster';

import { useAuth } from '@/hooks/useAuth';
import { useCustomFormQueryById } from '@/hooks/useCustomFormQueryById';
import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';
import { useRequest } from '@/hooks/useRequest';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';

import { checkLoadingStatus } from '@/utils/checkLoadingStatus';
import { todayLocalIso } from '@/utils/localDate';
import { regex } from '@/utils/regex-id';

import { budgetPaymentMethodOptions } from '@/constants/Budgets/options';
import { FIELD_LIMITS } from '@/constants/fieldLimits.generated';
import { queryKey } from '@/constants/query-key';

import { budgetSchemaResolver } from '@/validations/schemas/Budgets/budget-schema';

import {
  createBudget,
  getBudget,
  getBudgetDefaults,
  getNextBudgetCode,
  updateBudget,
} from '@/services/v2/Budgets/budget-service';
import { listClients } from '@/services/v2/CadastrosBase/Client/client-service';

import type {
  BudgetData,
  BudgetForm,
  BudgetItemPayload,
  BudgetPaymentPayload,
  CreateOrUpdateBudgetPayload,
} from '@/@types/v2/Budgets';
import type { ClientListItem } from '@/@types/v2/CadastrosBase/client';

import { computeBudgetItemDiscountPercent } from './budget-item-discount';
import {
  applyBudgetOperationErrors,
  type BudgetOperationOption,
  budgetOperationOption,
  itemOperationFromApi,
  itemOperationPayload,
} from './budget-operation';
import {
  type BudgetPayableOverride,
  type BudgetPaymentsTotalError,
  budgetYear,
  readBudgetPaymentsTotalError,
} from './budget-payable';
import { BudgetItemsEditor, createEmptyBudgetItem } from './BudgetItemsEditor';
import { BudgetPaymentsEditor, emptyPaymentRow } from './BudgetPaymentsEditor';
import { BudgetTotals } from './BudgetTotals';

import type { BudgetItemsFieldValues } from './BudgetItemsEditor';
import type { BudgetPaymentsFieldValues } from './BudgetPaymentsEditor';
import type { Control, FieldErrors, UseFieldArrayAppend } from 'react-hook-form';

function mapClientOption(item: ClientListItem) {
  return { label: item.name ?? '—', value: item.uuid };
}

const findParamsFromSearch = (search: string | { search: string }) => ({
  search: typeof search === 'string' ? search : search.search,
});

function todayIso(): string {
  return todayLocalIso();
}

// UT-000830 — `@/utils/isEmpty` é INVERTIDO neste projeto (retorna `true` quando
// o objeto TEM chaves). Usá-lo como "sem alterações" fazia o Salvar da edição
// retornar em silêncio justamente quando havia alteração. Helper local, sem
// mexer no util compartilhado (sistêmico, fora do escopo).
// UT-000834 R3 — o `useFieldArray.replace` do bloco de parcelas (re-geração na
// hidratação, pré-existente) deixa `dirtyFields` com a ÁRVORE inteira de
// folhas `false`: contar chaves acusava "sujo" sem alteração real. Dirty de
// verdade = alguma folha `true`.
function hasDirty(dirtyFields: unknown): boolean {
  if (dirtyFields === true) return true;
  if (Array.isArray(dirtyFields)) return dirtyFields.some(hasDirty);
  if (dirtyFields && typeof dirtyFields === 'object') {
    return Object.values(dirtyFields).some(hasDirty);
  }
  return false;
}

function firstErrorMessage(errors: FieldErrors<any>): string | undefined {
  for (const value of Object.values(errors ?? {})) {
    if (!value) continue;
    const node = value as any;
    if (typeof node.message === 'string' && node.message) return node.message;
    const nested = Array.isArray(node)
      ? node.map((n) => (n ? firstErrorMessage(n) : undefined)).find(Boolean)
      : firstErrorMessage(node);
    if (nested) return nested;
  }
  return undefined;
}

function roundTo2(value: number): number {
  return Math.round(value * 100) / 100;
}

export default function CreateOrUpdateBudget() {
  const { uuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const { user: authUser } = useAuth();
  const text = languageGB.budgets.budget;
  const header = text.form.fields.header;
  const footerText = text.form.fields.footer;

  const isEditing = !!uuid;
  const canSave = can(isEditing ? 'budgets_edit' : 'budgets_create');

  // Guard de navegação — `uuid` malformado não deve chegar ao hook de query
  // (mirror `get_pwa_form_query_pattern`, "Guard de navegação").
  useEffect(() => {
    if (!uuid) return;
    if (uuid.length !== 36 || uuid.replace(regex, '').length > 0) {
      navigate('/operacional/orcamentos');
    }
  }, [uuid, navigate]);

  // DEC-534 (P7): o schema lê `$taxReasonRequired` deste objeto (mutável, atualizado a cada render) para exigir o
  // motivo só com mudança fiscal depois do envio.
  const validationContext = useRef({ taxReasonRequired: false });

  // UT-001215 — recusa 422 `budget.payments_total` da última tentativa e o valor posto pelo botão "Usar R$ X".
  const [totalMismatch, setTotalMismatch] = useState<BudgetPaymentsTotalError | null>(null);
  const [payableOverride, setPayableOverride] = useState<BudgetPayableOverride | null>(null);
  // Aba controlada: a recusa das formas de pagamento abre "Pagamentos".
  const [activeTab, setActiveTab] = useState<string>('items');

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    setValue,
    getValues,
    formState: { errors, dirtyFields, isSubmitting },
  } = useForm<BudgetForm>({
    mode: 'onChange',
    resolver: budgetSchemaResolver(languageGB),
    context: validationContext.current,
    reValidateMode: 'onChange',
    defaultValues: {
      code: '',
      date: todayIso(),
      client: null,
      operation: null,
      freight: 0,
      note: null,
      tax_reason: null,
      // AJUSTE #3 (homologação do dono) — modo CREATE já nasce com 1 linha
      // de item vazia (mesma shape do botão "Adicionar Item +",
      // `createEmptyBudgetItem` de `BudgetItemsEditor.tsx` — sem duplicar a
      // shape), já que o mínimo de 1 item é obrigatório de qualquer forma.
      // Modo EDIT não regride: `items` é sobrescrito pelos itens reais em
      // `fillBudgetForm` (`resetForce` na carga inicial), então o item
      // vazio aqui nunca sobrevive à edição.
      items: isEditing ? [] : [createEmptyBudgetItem()],
      // Mesma regra para Pagamentos (`.min(1)`): criação já nasce com 1 forma
      // em branco. O `total` da linha é ressincronizado pelo `BudgetPaymentRow`
      // com o total do orçamento (UT-000834), então o `0` inicial não fica stale.
      payments: isEditing ? [] : [emptyPaymentRow(todayIso(), 0)],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const {
    fields: paymentFields,
    append: appendPayment,
    remove: removePayment,
  } = useFieldArray({ control, name: 'payments' });

  // ✅ LEI 2 — função nomeada com guarda de `dirtyFields`, `resetForce` na
  // carga inicial (`useCustomFormQueryById` sempre chama com `true`).
  function fillBudgetForm(data: BudgetData, resetForce?: boolean) {
    if (!hasDirty(dirtyFields) || resetForce) {
      const headerOperation = budgetOperationOption(data.operation);
      reset({
        code: data.code,
        date: data.date,
        client: data.client ? { label: data.client.name ?? '—', value: data.client.uuid } : null,
        operation: headerOperation,
        freight: data.freight,
        note: data.note,
        tax_reason: null,
        items: data.items.map((item) => ({
          uuid: item.uuid,
          product: { label: item.product.description, value: item.product.uuid },
          unit: item.product.unit ?? '',
          quantity: item.quantity,
          amount: item.amount,
          discount: item.discount,
          discount_percent: computeBudgetItemDiscountPercent(
            Number(item.discount) || 0,
            roundTo2(Number(item.quantity) * Number(item.amount))
          ),
          total: item.total,
          // A API devolve a Operação EFETIVA do item: igual à do cabeçalho = "do cabeçalho" (`null`).
          operation: itemOperationFromApi(item.operation, headerOperation?.value),
          product_is_service: null,
          taxes: item.taxes ?? null,
          tax_sheet: item.tax_sheet ?? null,
        })),
        // Hidratado sem UI própria nesta Tarefa (ver docblock, GAP-BG-FE-09)
        // — reenviado intacto no submit para não apagar pagamentos reais
        // via diff-por-uuid do servidor.
        payments: data.payments.map((payment) => ({
          uuid: payment.uuid,
          payment_method: budgetPaymentMethodOptions.getOption(payment.payment_method, languageGB),
          installments: payment.installments,
          interval: payment.interval,
          due_date: payment.due_date,
          amount: payment.amount,
          total: payment.total,
          installment_details: payment.installment_details,
        })),
      });
    }
  }

  const budgetQuery = useCustomFormQueryById<BudgetData>({
    registrationId: uuid ?? '',
    asyncFunction: getBudget,
    queryKey: queryKey.budgets.budget,
    fillForm: fillBudgetForm,
  });

  // Prévia do próximo `code` — só em CRIAÇÃO (`GET /budgets/next-code`,
  // GAP-BG-05, mirror `getServiceOrderNextCode`/`CreateRequisition.tsx`).
  // Falha na consulta mantém '—' (fallback, não quebra o formulário).
  const nextCodeQuery = useQuery({
    queryKey: [queryKey.budgets.nextCode],
    queryFn: async () => (await getNextBudgetCode()).data.code,
    enabled: !isEditing,
    retry: false,
    refetchOnWindowFocus: false,
  });

  // Decisão "A" (19/12/2026): no NOVO, a Operação do cabeçalho vem do parâmetro da empresa (`GET /budgets/defaults`,
  // `budgets_create`). Só preenche se a pessoa ainda não escolheu outra.
  const defaultsQuery = useQuery({
    queryKey: [queryKey.budgets.budget, 'defaults'],
    queryFn: async () => (await getBudgetDefaults()).data,
    enabled: !isEditing && can('budgets_create'),
    retry: false,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (isEditing) return;
    const suggested = budgetOperationOption(defaultsQuery.data?.operation);
    if (suggested && !getValues('operation')) {
      setValue('operation', suggested, { shouldDirty: false });
    }
  }, [isEditing, defaultsQuery.data]);

  // `useCustomFormQueryById` (convenção REAL do fork) devolve o `useQuery`
  // cru mas TIPADO como `Response<TData>` (mirror `CreateOrUpdatePlanning.tsx`
  // — o próprio TS não enxerga `isLoading` no tipo declarado, só em runtime)
  // — `checkLoadingStatus([budgetQuery as any])` é o idioma já usado nesta
  // base para contornar essa divergência de tipo sem alterar o hook.
  const isLoadingBudgetQuery = isEditing && checkLoadingStatus([budgetQuery as any]);

  // Leva 2 — orçamento gravado (ausente no novo), mudança fiscal desde a gravação e o motivo do recálculo.
  const savedBudget: BudgetData | undefined = isEditing ? budgetQuery.data : undefined;
  const fiscalDirty = isEditing && salesFiscalDirty(dirtyFields as Record<string, unknown>);
  const needsTaxReason =
    isEditing && taxReasonRequired({ kind: 'budget', status: savedBudget?.status }, fiscalDirty);
  validationContext.current.taxReasonRequired = needsTaxReason;

  // UT-001215 — botão "Usar R$ X": vale enquanto o total local for o da recusa; a pessoa salva de novo.
  function handleUseExpectedTotal(localTotal: number) {
    if (!totalMismatch) return;
    setPayableOverride({ value: totalMismatch.expectedTotal, localTotal });
    clearErrors('payments');
  }
  const codeValue = isEditing ? (budgetQuery.data?.code ?? '—') : (nextCodeQuery.data ?? '—');
  const codeLoading = isEditing ? isLoadingBudgetQuery : nextCodeQuery.isLoading;

  const budgetMutation = useRequest({
    asyncFunction: tryPersistBudget,
    entityName: text.singularLabel,
    queryKey: queryKey.budgets.budget,
    queryKey2: queryKey.budgets.budgets,
    typesRequest: isEditing ? 'update' : 'create',
    actionSuccess: () => {
      navigate(-1);
    },
  });

  // ✅ LEI 3 — wrapper nomeado; monta o payload real (`code`/`subtotal`/
  // `total`/`discount` NUNCA entram — sempre gerados/recalculados no
  // servidor, `budgets-api-contract.md §4.3`).
  async function tryPersistBudget(data: BudgetForm) {
    const headerUuid = data.operation?.value ?? null;
    const payload: CreateOrUpdateBudgetPayload = {
      date: data.date,
      client_uuid: data.client!.value,
      // Decisão "A": com Operação escolhida, vai o uuid; na edição, sem Operação = `null` (remove); no novo, sem
      // Operação o campo não vai (a API usa o parâmetro da empresa).
      ...(headerUuid ? { operation_uuid: headerUuid } : isEditing ? { operation_uuid: null } : {}),
      freight: Number(data.freight) || 0,
      note: data.note || null,
      // DEC-534 (P7): só com mudança fiscal depois do envio; sem ela o campo não vai.
      ...(needsTaxReason ? { tax_reason: (data.tax_reason ?? '').trim() } : {}),
      items: data.items.map((item): BudgetItemPayload => ({
        uuid: item.uuid,
        product_uuid: item.product!.value,
        quantity: Number(item.quantity),
        amount: Number(item.amount),
        discount: item.discount ?? null,
        // `null` = a do cabeçalho.
        operation_uuid: itemOperationPayload(item, headerUuid),
      })),
      // Reenviado intacto (ver `fillBudgetForm`, GAP-BG-FE-09) — esta Tarefa
      // não altera pagamentos, só preserva o que já existia.
      payments: data.payments.map((payment): BudgetPaymentPayload => ({
        uuid: payment.uuid,
        payment_method: payment.payment_method!.value,
        installments: Number(payment.installments),
        interval: Number(payment.interval),
        due_date: payment.due_date,
        amount: payment.amount,
        total: Number(payment.total),
        installment_details: payment.installment_details,
      })),
    };

    try {
      const response =
        isEditing && uuid ? await updateBudget(uuid, payload) : await createBudget(payload);
      setTotalMismatch(null);
      setPayableOverride(null);
      return response;
    } catch (error) {
      // 422 de Operação (cabeçalho ou item, inclusive a de compatibilidade serviço ↔ produto) aparece no campo; o
      // toast de erro do `useRequest` continua.
      applyBudgetOperationErrors(error, (field, fieldError) =>
        setError(field as keyof BudgetForm, fieldError)
      );
      // UT-001215 — formas de pagamento fora do total a pagar: erro em `payments.N.total`, aviso com o botão e a aba
      // "Pagamentos" aberta.
      const mismatch = readBudgetPaymentsTotalError(error);
      if (mismatch) {
        setTotalMismatch(mismatch);
        setPayableOverride(null);
        Object.entries(mismatch.fieldErrors).forEach(([field, message]) =>
          setError(field as `payments.${number}.total`, { type: 'server', message })
        );
        setActiveTab('payments');
      }
      // DEC-534 — a API pode recusar a falta do motivo (`REASON_REQUIRED`): a frase vai para o campo.
      applyTaxReasonError(error, (message) => setError('tax_reason', { type: 'server', message }));
      throw error;
    }
  }

  async function onSubmit(data: BudgetForm) {
    if (isEditing && !hasDirty(dirtyFields)) {
      // Lei 2 — nada a salvar, mas nunca em silêncio (UT-000830).
      toaster.info({ title: text.singularLabel, description: text.form.noChangesToast });
      return;
    }
    await budgetMutation.mutateAsync(data);
  }

  // UT-000830 — validação client reprovada: toast com a 1ª mensagem + foco no
  // 1º campo inválido (campos Controller sem ref não são focados pelo RHF).
  function onInvalid(formErrors: FieldErrors<BudgetForm>) {
    toaster.error({
      title: text.singularLabel,
      description: firstErrorMessage(formErrors) ?? text.form.invalidFieldsToast,
      duration: 6000,
    });
    setTimeout(() => {
      const el = document.querySelector<HTMLElement>('[aria-invalid="true"]');
      el?.focus?.();
      el?.scrollIntoView?.({ block: 'center' });
    }, 0);
  }

  const isSaving = budgetMutation.isPending || isSubmitting;

  // Guarda de saída sem salvar — mirror `CreateOrUpdatePlanning.tsx`.
  const hasUnsavedChanges = hasDirty(dirtyFields);
  const { isConfirmOpen, confirmNavigation, cancelNavigation, guardedNavigate } =
    useUnsavedChangesGuard(hasUnsavedChanges);

  const isLoadingBudget = isLoadingBudgetQuery;

  return (
    <>
      <FormContainer
        title={isEditing ? text.form.title.edit : text.form.title.create}
        footer={
          <>
            <Button
              title={languageGB.defaltStrings?.cancel || 'Cancelar'}
              variant="secondary"
              type="button"
              onClick={() => guardedNavigate(-1)}
            />
            {canSave && (
              <ButtonSaveAndNext
                create={!isEditing}
                dirtyFields={dirtyFields}
                type="button"
                onClick={handleSubmit(onSubmit, onInvalid)}
                languageGB={languageGB}
                loading={isSaving}
                disabled={isSaving || isLoadingBudget}
              />
            )}
          </>
        }
      >
        {isLoadingBudget ? (
          <VStack align="stretch" gap={4}>
            <Skeleton height="60px" />
            <Skeleton height="60px" />
            <Skeleton height="200px" />
          </VStack>
        ) : (
          <Form noPadding onSubmit={handleSubmit(onSubmit, onInvalid)}>
            {/* Cabeçalho — ORDEM FIEL ao legado (`FLD-01..04`): código
                (readonly) → responsável (readonly, decorativo — mirror
                `CreateRequisition.tsx`, NUNCA no schema/payload, `user_id`
                é NAO_APLICAVEL como input) → data → cliente. `note`
                (FLD-06) vive no rodapé (ordem VISUAL, `budgets-frontend-
                contract.md §5.2`). */}
            {/* Refino de 22/12/2026: duas linhas — dados curtos (Código, Responsável, Data) e, embaixo, os campos de
                nome longo (Cliente e Operação) com metade da largura cada, para o nome não ser cortado. */}
            <SimpleGrid columns={{ base: 1, md: 3 }} gap={6}>
              <InputReadOnly
                name="code"
                label={header.code}
                value={codeValue}
                loading={codeLoading}
              />

              {/* Na edição, o responsável é o do orçamento (o mesmo da lista e da visualização); no novo, quem está criando. */}
              <InputReadOnly
                label={header.user}
                value={(isEditing ? budgetQuery.data?.responsavel : authUser?.username) ?? '—'}
              />

              {/* `DateInput` não tem prop `label`/`error` própria — wrapper
                  Box+Text é o MESMO padrão já usado em
                  `Invoices/CreateOrUpdateInvoice.tsx` (`dt_emission`). */}
              <Box>
                <Text fontSize="sm" fontWeight="medium" mb={1}>
                  {header.date}
                </Text>
                <Controller
                  name="date"
                  control={control}
                  render={({ field, fieldState: { error } }) => (
                    <>
                      <DateInput
                        value={field.value ?? null}
                        onChange={(value) => field.onChange(value ?? '')}
                        disabled={!canSave}
                      />
                      {error?.message && (
                        <Text fontSize="xs" color="fg.error" mt={1}>
                          {error.message}
                        </Text>
                      )}
                    </>
                  )}
                />
              </Box>
            </SimpleGrid>

            <SimpleGrid columns={{ base: 1, md: 2 }} gap={6} mt={6}>
              <Controller
                name="client"
                control={control}
                render={({ field, fieldState: { error } }) => (
                  <SelectAsyncPaginate
                    name={field.name}
                    label={header.client}
                    service={listClients}
                    mapOptions={mapClientOption}
                    findParams={(search: string | { search: string }) => ({
                      ...findParamsFromSearch(search),
                      is_enabled: true,
                    })}
                    value={field.value ?? null}
                    onChange={(option: any) => field.onChange(option ?? null)}
                    error={error?.message}
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                    isRequired
                    isDisabled={!canSave}
                  />
                )}
              />

              {/* Decisão "A" (19/12/2026): Operação do cabeçalho — só saída, ativas; vale para os itens sem Operação
                  própria. No novo, vem do parâmetro da empresa. */}
              <Box data-testid="budget-header-operation">
                <Controller
                  name="operation"
                  control={control}
                  render={({ field, fieldState: { error } }) => (
                    <SalesOperationSelect
                      name={field.name}
                      label={header.operation}
                      ariaLabel={header.operation}
                      tooltip={header.operationHint}
                      placeholder={header.operationPlaceholder}
                      value={(field.value as BudgetOperationOption | null) ?? null}
                      onChange={(option) => field.onChange(option)}
                      error={error?.message}
                      disabled={!canSave}
                      isClearable
                    />
                  )}
                />
              </Box>
            </SimpleGrid>

            <Box mt={6}>
              <Textarea
                label={header.note}
                maxLength={FIELD_LIMITS.BudgetRequest.note}
                {...register('note')}
                error={errors.note?.message}
                disabled={!canSave}
              />
            </Box>

            {/* Ajuste de 18/12/2026: cabeçalho em cima e ABAS "Itens" e "Pagamentos" (mesmo `Tabs.Root` de Compras). */}
            {/* Neste front, as abas seguem o visual da Ordem de compra (variante `outline`). */}
            <Tabs.Root
              value={activeTab}
              onValueChange={(details: { value: string }) => setActiveTab(details.value)}
              variant="outline"
              mt={6}
              data-testid="budget-tabs"
            >
              <Tabs.List>
                <Tabs.Trigger value="items" data-testid="budget-tab-items">
                  {text.form.fields.tabs.items}
                </Tabs.Trigger>
                <Tabs.Trigger value="payments" data-testid="budget-tab-payments">
                  {text.form.fields.tabs.payments}
                </Tabs.Trigger>
              </Tabs.List>

              <Tabs.Content value="items" pt={4}>
                {/* Editor de itens — `useFieldArray` vive AQUI (pai), mirror `CreateRequisition.tsx`. */}
                <BudgetItemsEditor
                  control={control}
                  fields={fields}
                  append={append as unknown as UseFieldArrayAppend<BudgetItemsFieldValues, 'items'>}
                  remove={remove}
                  errors={errors}
                  languageGB={languageGB}
                  disabled={!canSave}
                />

                {/* Rodapé — subtotal/desconto/total SEMPRE readonly (recalculados no servidor, CV-02/03/04);
                    `freight` é o ÚNICO campo editável. Ajuste de 18/12: Frete com largura própria. Decisão "A": total
                    dos tributos e total com tributos AO LADO do Total, que não os inclui. */}
                {/* Refino de 22/12/2026: Frete (o único editável) à esquerda e o resumo dos totais à direita
                    (`BudgetTotals`): em destaque, o Total ou, com a chave do ano Sim, o Total a pagar. */}
                <Flex mt={6} gap={6} align="flex-start" justify="space-between" wrap="wrap">
                  <Box w={{ base: '100%', sm: '200px' }} data-testid="budget-freight">
                    <Controller
                      name="freight"
                      control={control}
                      render={({ field, fieldState: { error } }) => (
                        <MoneyInput
                          name={field.name}
                          label={footerText.freight}
                          value={field.value}
                          onValueChange={field.onChange}
                          error={error?.message}
                          disabled={!canSave}
                        />
                      )}
                    />
                  </Box>
                  <BudgetFooterTotals
                    control={control}
                    saved={savedBudget}
                    fiscalDirty={fiscalDirty}
                    staleText={text.form.fields.item.taxesStale}
                    emptyText={footerText.taxesOnSave}
                  />
                </Flex>
              </Tabs.Content>

              <Tabs.Content value="payments" pt={4}>
                {/* Editor de PAGAMENTOS (`TASK-BG-FE-04`) — `useFieldArray` no mesmo nível de `items` (PAI). Bloco
                    financeiro de parcelamento (`useFieldArray` aninhado) vive em `BudgetPaymentRow.tsx`. */}
                <BudgetPaymentsEditor
                  control={control}
                  fields={paymentFields}
                  append={
                    appendPayment as unknown as UseFieldArrayAppend<
                      BudgetPaymentsFieldValues,
                      'payments'
                    >
                  }
                  remove={removePayment}
                  errors={errors}
                  languageGB={languageGB}
                  disabled={!canSave}
                  saved={savedBudget ?? null}
                  fiscalDirty={fiscalDirty}
                  payableOverride={payableOverride}
                  totalMismatch={totalMismatch}
                  onUseExpectedTotal={handleUseExpectedTotal}
                />
              </Tabs.Content>
            </Tabs.Root>

            {/* UT-001228 (DEC-534, P7): orçamento já enviado com mudança fiscal — motivo obrigatório, fora das abas
                para ficar visível nas duas. */}
            {needsTaxReason && (
              <TaxReasonField
                {...register('tax_reason')}
                label={text.form.taxReason.label}
                hint={text.form.taxReason.hint}
                maxLength={FIELD_LIMITS.BudgetRequest.tax_reason}
                error={errors.tax_reason?.message}
                disabled={!canSave}
                testId="budget-tax-reason"
              />
            )}
          </Form>
        )}
      </FormContainer>

      <DeleteConfirmDialog
        isOpen={isConfirmOpen}
        onClose={cancelNavigation}
        onConfirm={confirmNavigation}
        tone="warning"
        colorPalette="orange"
        title={text.form.unsavedChangesDialog.title}
        description={text.form.unsavedChangesDialog.description}
        confirmButtonText={text.form.unsavedChangesDialog.confirmButton}
        hideQuestionMark
        warningText=""
      />
    </>
  );
}

// Rodapé de totais — `useWatch` local (Controller genérico via `control`
// tipado do PAI) para não recalcular via estado próprio (Lei 4). Extraído
// como subcomponente para isolar o `useWatch('items')`/`useWatch('freight')`
// do resto do form (evita re-render do formulário inteiro a cada tecla).
interface BudgetFooterTotalsProps {
  control: Control<BudgetForm>;
  /** Orçamento gravado (tributos, total a pagar e a chave do ano); ausente = novo ("Calculado ao salvar"). */
  saved?: BudgetData;
  /** Houve mudança fiscal desde a gravação: o total a pagar é estimativa. */
  fiscalDirty: boolean;
  /** Aviso "valores da última gravação". */
  staleText: string;
  emptyText: string;
}

/**
 * Totais do rodapé (preview client-side do que o servidor recalcula). O Total NÃO inclui os tributos; com a chave do
 * ano Sim, "Total com tributos" é a estimativa do Total a pagar.
 * @param {object[]} items - itens do formulário (quantidade, valor e desconto).
 * @param {number} freightValue - valor do frete.
 * @param {number|undefined} taxesTotal - total dos tributos da última gravação; ausente = orçamento novo.
 * @return {object} subtotal, desconto, frete, total, tributos e total com tributos (`null` quando sem tributos).
 */
export function budgetFooterTotals(
  items: Pick<BudgetForm['items'][number], 'quantity' | 'amount' | 'discount'>[],
  freightValue: number,
  taxesTotal: number | undefined
) {
  const subtotal = roundTo2(
    items.reduce(
      (sum, item) => sum + (Number(item?.quantity) || 0) * (Number(item?.amount) || 0),
      0
    )
  );
  const discount = roundTo2(items.reduce((sum, item) => sum + (Number(item?.discount) || 0), 0));
  const freight = roundTo2(Number(freightValue) || 0);
  const total = roundTo2(subtotal + freight - discount);
  const taxes = taxesTotal === undefined || taxesTotal === null ? null : roundTo2(taxesTotal);
  return {
    subtotal,
    discount,
    freight,
    total,
    taxes,
    totalWithTaxes: taxes === null ? null : roundTo2(total + taxes),
  };
}

function BudgetFooterTotals({
  control,
  saved,
  fiscalDirty,
  staleText,
  emptyText,
}: BudgetFooterTotalsProps) {
  const items = useWatch({ control, name: 'items' }) ?? [];
  const freightValue = Number(useWatch({ control, name: 'freight' })) || 0;
  const date = useWatch({ control, name: 'date' });
  const totals = budgetFooterTotals(items, freightValue, saved?.taxes_total);
  // Sem mudança fiscal vale o total a pagar gravado; com mudança, a estimativa "total + tributos salvos".
  const payable =
    !fiscalDirty && typeof saved?.total_payable === 'number' ? saved.total_payable : totals.totalWithTaxes;

  return (
    <BudgetTotals
      testId="budget-footer"
      subtotal={totals.subtotal}
      discount={totals.discount}
      freight={totals.freight}
      total={totals.total}
      taxes={totals.taxes}
      totalWithTaxes={totals.totalWithTaxes}
      payable={payable}
      taxesInTotal={!!saved?.taxes_in_total}
      year={budgetYear(date)}
      pendingItems={saved?.taxes_partial ? (saved.taxes_pending_items ?? 0) : 0}
      staleText={fiscalDirty ? staleText : undefined}
      emptyText={emptyText}
    />
  );
}
