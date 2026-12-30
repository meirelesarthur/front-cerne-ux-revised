// src/pages/BaseRegistrations/IbsCbsDefaults/index.tsx
// -----------------------------------------------------------------------------
// Parâmetros de cálculo IBS/CBS da empresa (29/12/2026; porte do front oficial). Rota /cadastros-base/ibs-cbs-padrao
// (`tax-rules_view`; `tax-rules_edit` libera Salvar), item `cad-fis-ibscbs` do menu.
//   - Onde calcular: pedido e nota de saída; nota de entrada (+ "somente emissão própria"); CT-e; NFS-e; RPA (travado em
//     Não); ordem de compra. Operações de referência, com busca. Notas antigas e Padrão: CST e classe tributária;
//   - Salvar pede o motivo e mostra como fica; todos os documentos em "Não" é aceito, com aviso. A recusa do servidor
//     volta no campo certo. A condição de cada emissor fica em Emissores (uma linha com o link);
//   - Estados: carregando, erro (tentar de novo), sem permissão, leitura, sem gravação ainda, configurado, salvando.
// Kit: `FormContainer`, `BlockNotice`, `SegmentedControl`, `ChangeSaveDialog`, `ChangeHistory`.
// -----------------------------------------------------------------------------

import { type ReactNode, useCallback, useMemo, useState } from 'react';

import { Box, Flex, SimpleGrid, Skeleton, Stack, Tabs, Text } from '@chakra-ui/react';
import { type UseQueryResult, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { format } from 'date-fns';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { type NoticeProps, components as selectComponents } from 'react-select';

import { Button } from '@/components/Button';
import { SelectAsyncPaginate } from '@/components/Form/SelectAsyncPaginate';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { ChangeHistory } from '@/components/ui/ChangeHistory';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { toaster } from '@/components/ui/toaster';

import { useCustomFormQuery } from '@/hooks/useCustomFormQuery';
import { useCustomSearch } from '@/hooks/useCustomSearch';
import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { fiscalCodeLabel } from '@/utils/fiscalCodeRules';

import { queryKey } from '@/constants/query-key';

import {
  getIbsCbsDefault,
  listIbsCbsDefaultHistory,
  saveIbsCbsDefault,
} from '@/services/v2/IbsCbsDefaults/ibs-cbs-default-service';
import { listOperationOptionsPaginated } from '@/services/v2/Operations/operation-options-service';

import type { IbsCbsCodeRef, IbsCbsDefault, IbsCbsDefaultForm } from '@/@types/v2/IbsCbsDefaults';
import type { OperationOption } from '@/@types/v2/Operations/operation-options';

import { EMPTY_FORM, allDocumentsOff, toForm, toPayload } from './ibsCbsDefaultForm';
import { type IbsCbsDefaultFormField, readIbsCbsDefaultError } from './ibsCbsDefaultErrors';
import { PairCodeSelect } from './PairCodeSelect';
import { useIbsCbsPairs } from './useIbsCbsPairs';

const FORM_ID = 'ibs-cbs-default-form';
const TAB_KEYS = ['data', 'history'] as const;
const ISSUERS_PATH = '/cadastros-base/emissores';

type AnswerField = 'nfe_out' | 'nfe_in' | 'nfe_in_own_only' | 'cte' | 'nfse' | 'purchase_order';

// `@/utils/isEmpty` do repositório é mal nomeado (devolve `true` quando HÁ chaves); aqui a leitura é explícita.
const hasKeys = (value: object | undefined) => Object.keys(value ?? {}).length > 0;

function formatWhen(at: string | null): string {
  if (!at) return '';
  const date = new Date(at);
  return Number.isNaN(date.getTime()) ? '' : format(date, 'dd/MM/yyyy HH:mm');
}

function FieldGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box as="section" aria-label={title}>
      <Text fontSize="sm" fontWeight="semibold" color="cardTextPrimary" mb={3}>
        {title}
      </Text>
      <Stack gap={4}>{children}</Stack>
    </Box>
  );
}

interface QuestionRowProps {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (next: boolean) => void;
  yesLabel: string;
  noLabel: string;
  disabled?: boolean;
  indent?: boolean;
  error?: string;
  testId: string;
}

// Uma pergunta do ERP: texto à esquerda, "Sim | Não" à direita. Desabilitado = só leitura (mostra a resposta).
function QuestionRow({
  label,
  hint,
  value,
  onChange,
  yesLabel,
  noLabel,
  disabled,
  indent,
  error,
  testId,
}: QuestionRowProps) {
  return (
    <Flex
      data-testid={testId}
      direction={{ base: 'column', md: 'row' }}
      justify="space-between"
      align={{ base: 'flex-start', md: 'center' }}
      gap={2}
      ps={indent ? { base: 4, md: 8 } : 0}
    >
      <Stack gap={0} minW={0}>
        <Text fontSize="sm" color="strongText">
          {label}
        </Text>
        {hint && (
          <Text fontSize="xs" color="fg.muted">
            {hint}
          </Text>
        )}
        {error && (
          <Text fontSize="xs" color="fg.error" role="alert">
            {error}
          </Text>
        )}
      </Stack>
      {disabled ? (
        <Text
          fontSize="sm"
          fontWeight="semibold"
          color="fg.muted"
          data-testid={`${testId}-value`}
          aria-label={label}
        >
          {value ? yesLabel : noLabel}
        </Text>
      ) : (
        <SegmentedControl
          ariaLabel={label}
          value={value ? 'yes' : 'no'}
          onChange={(key) => onChange(key === 'yes')}
          options={[
            { key: 'yes', label: yesLabel },
            { key: 'no', label: noLabel },
          ]}
        />
      )}
    </Flex>
  );
}

export default function IbsCbsDefaults() {
  const queryClient = useQueryClient();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const text = languageGB.ibsCbsDefaults;
  const canView = can('tax-rules_view');
  const canEdit = can('tax-rules_edit');
  const { tabIndex, handleTabsChange } = useCustomSearch(0);
  const tab = TAB_KEYS[tabIndex] ?? 'data';
  const pairs = useIbsCbsPairs(canView);

  const [saveOpen, setSaveOpen] = useState(false);
  const [documentsError, setDocumentsError] = useState<string | null>(null);
  const [operationsLoadFailed, setOperationsLoadFailed] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    clearErrors,
    getValues,
    formState: { errors, dirtyFields, isDirty },
  } = useForm<IbsCbsDefaultForm>({ defaultValues: EMPTY_FORM });

  const watched = useWatch({ control });
  const cstUuid = watched.cst_uuid ?? null;
  const classificationUuid = watched.classification_uuid ?? null;
  const legacyCstUuid = watched.legacy_cst_uuid ?? null;
  const legacyClassificationUuid = watched.legacy_classification_uuid ?? null;

  // Lei 2: só repõe o formulário quando a pessoa não está editando (refetch não apaga o que ela digitou).
  function fillIbsCbsDefaultForm(data: IbsCbsDefault) {
    if (!hasKeys(dirtyFields)) {
      reset(toForm(data));
    }
  }

  const detailQuery = useCustomFormQuery<IbsCbsDefault>({
    asyncFunction: getIbsCbsDefault,
    queryKey: queryKey.ibsCbsDefaults.detail,
    fillForm: fillIbsCbsDefaultForm,
    enabled: canView,
  }) as unknown as UseQueryResult<IbsCbsDefault>;

  const historyQuery = useQuery({
    queryKey: [queryKey.ibsCbsDefaults.history],
    queryFn: listIbsCbsDefaultHistory,
    enabled: canView && tab === 'history',
    refetchOnWindowFocus: false,
  });
  // Formato do `ChangeHistory` do kit: a gravação vale na hora, então a vigência é o dia da gravação.
  const historyEntries = (historyQuery.data ?? []).map((entry, index) => ({
    uuid: entry.uuid ?? String(index),
    record_uuid: 'ibs-cbs-defaults',
    record_label: text.singularLabel,
    changes: entry.changes,
    author: { name: entry.author?.name ?? '—' },
    at: entry.created_at ?? '',
    effective_from: (entry.created_at ?? '').slice(0, 10),
    reason: entry.reason,
  }));

  const current = detailQuery.data;
  const forbidden =
    !canView || (isAxiosError(detailQuery.error) && detailQuery.error.response?.status === 403);

  const legacyClassificationEntries = pairs.classificationEntries(legacyCstUuid);
  const classificationEntries = pairs.classificationEntries(cstUuid);

  const answers = {
    yes: text.choice.yes,
    no: text.choice.no,
  };
  const answerText = (value: boolean) => (value ? answers.yes : answers.no);

  function codeLabel(
    entries: { value: string; code: string; description: string }[],
    uuid: string | null,
    fallback: IbsCbsCodeRef | null | undefined
  ) {
    if (!uuid) return text.save.impactNone;
    const entry = entries.find((item) => item.value === uuid);
    if (entry) return fiscalCodeLabel(entry);
    if (fallback?.uuid === uuid) {
      return fiscalCodeLabel({ code: fallback.code, description: fallback.description ?? '' });
    }
    return uuid;
  }

  const fallbackLabel = (ref: IbsCbsCodeRef | null | undefined, uuid: string | null) =>
    ref && ref.uuid === uuid
      ? fiscalCodeLabel({ code: ref.code, description: ref.description ?? '' })
      : null;

  function discardChanges() {
    reset(toForm(current));
    clearErrors();
    setDocumentsError(null);
  }

  function openSaveDialog() {
    setSaveOpen(true);
  }

  // Aplica a mensagem do servidor ao campo certo; devolve o texto do rodapé do diálogo.
  function showServerFields(fields: Partial<Record<IbsCbsDefaultFormField, string>>) {
    setDocumentsError(fields.documents ?? null);
    (Object.entries(fields) as [IbsCbsDefaultFormField, string][]).forEach(([field, message]) => {
      if (field === 'documents') return;
      setError(field, { type: 'server', message });
    });
  }

  async function confirmSave(input: { reason: string | null }): Promise<string | null> {
    const payload = toPayload(getValues(), input.reason ?? '', toForm(current));
    if (!payload) return null;
    try {
      const saved = await saveIbsCbsDefault(payload);
      reset(toForm(saved));
      setDocumentsError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: [queryKey.ibsCbsDefaults.detail] }),
        queryClient.invalidateQueries({ queryKey: [queryKey.ibsCbsDefaults.history] }),
      ]);
      toaster.success({ title: text.singularLabel, description: text.save.successToast });
      setSaveOpen(false);
      return null;
    } catch (error) {
      const problem = readIbsCbsDefaultError(error, {
        text,
        reasonRequired: languageGB.goodsOrigins.errors.reasonRequired,
        forbidden: languageGB.goodsOrigins.errors.forbidden,
      });
      if (problem.reason) return languageGB.goodsOrigins.errors.reasonRequired;
      showServerFields(problem.fields);
      return problem.message;
    }
  }

  const values = getValues();
  const answerLine = (label: string, value: boolean) =>
    text.save.impactAnswer.replace('{question}', label).replace('{value}', answerText(value));
  const impact = [
    answerLine(text.questions.nfeOut.label, values.nfe_out),
    answerLine(text.questions.nfeIn.label, values.nfe_in),
    answerLine(text.questions.nfeInOwn.label, values.nfe_in_own_only),
    answerLine(text.questions.cte.label, values.cte),
    answerLine(text.questions.nfse.label, values.nfse),
    answerLine(text.questions.purchaseOrder.label, values.purchase_order),
    text.save.impactOutboundOperation.replace(
      '{value}',
      values.outbound_operation?.label ?? text.save.impactNone
    ),
    text.save.impactInboundOperation.replace(
      '{value}',
      values.inbound_operation?.label ?? text.save.impactNone
    ),
    text.save.impactLegacyPair
      .replace('{cst}', codeLabel(pairs.cstEntries, values.legacy_cst_uuid, current?.legacy_cst))
      .replace(
        '{classification}',
        codeLabel(
          pairs.classificationEntries(values.legacy_cst_uuid),
          values.legacy_classification_uuid,
          current?.legacy_classification
        )
      ),
    text.save.impactStandardPair
      .replace('{cst}', codeLabel(pairs.cstEntries, values.cst_uuid, current?.cst))
      .replace(
        '{classification}',
        codeLabel(
          pairs.classificationEntries(values.cst_uuid),
          values.classification_uuid,
          current?.classification
        )
      ),
  ];

  const loadingDetail = canView && detailQuery.isLoading;
  const showFooter = canEdit && tab === 'data' && !!current && !forbidden;
  const fieldsDisabled = !canEdit;

  // Busca estável (não recria a cada render); sinaliza a falha no campo e repassa o erro (toast do select).
  const searchOperations = useCallback(
    async (params: Parameters<typeof listOperationOptionsPaginated>[0]) => {
      try {
        const response = await listOperationOptionsPaginated(params);
        setOperationsLoadFailed(false);
        return response;
      } catch (err) {
        setOperationsLoadFailed(true);
        throw err;
      }
    },
    []
  );

  const NoOptionsMessage = useMemo(
    () => (props: NoticeProps<unknown, false>) => (
      <selectComponents.NoOptionsMessage {...props}>
        {text.fields.operationEmpty}
      </selectComponents.NoOptionsMessage>
    ),
    [text.fields.operationEmpty]
  );

  const operationField = (
    name: 'outbound_operation' | 'inbound_operation',
    label: string,
    hint: string | undefined,
    direction: 'saida' | 'entrada'
  ) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <SelectAsyncPaginate
          name={name}
          label={label}
          aria-label={label}
          tooltip={hint}
          placeholder={text.fields.operationPlaceholder}
          service={searchOperations}
          findParams={(search: string | { search: string }) => ({
            search: typeof search === 'string' ? search : search.search,
            direction,
            is_active: true,
          })}
          mapOptions={(item: OperationOption) => ({
            label: `${item.code} - ${item.name}`,
            value: item.uuid,
          })}
          value={field.value ?? null}
          onChange={(option: unknown) =>
            field.onChange((option as IbsCbsDefaultForm['outbound_operation']) ?? null)
          }
          error={errors[name]?.message}
          helperText={
            !errors[name]?.message && operationsLoadFailed
              ? text.fields.operationLoadError
              : undefined
          }
          isDisabled={fieldsDisabled}
          isClearable
          components={{ NoOptionsMessage }}
          menuPortalTarget={document.body}
          menuPosition="fixed"
        />
      )}
    />
  );

  const answerController = (
    name: AnswerField,
    label: string,
    hint: string | undefined,
    testId: string,
    options: { indent?: boolean; disabled?: boolean; hintWhenDisabled?: string } = {}
  ) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <QuestionRow
          testId={testId}
          label={label}
          hint={options.disabled && options.hintWhenDisabled ? options.hintWhenDisabled : hint}
          value={!!field.value}
          onChange={(next) => {
            field.onChange(next);
            setDocumentsError(null);
          }}
          yesLabel={answers.yes}
          noLabel={answers.no}
          disabled={fieldsDisabled || options.disabled}
          indent={options.indent}
          error={name === 'nfe_in_own_only' ? errors.nfe_in_own_only?.message : undefined}
        />
      )}
    />
  );

  return (
    <FormContainer
      title={text.title}
      subtitle={text.subtitle}
      footer={
        showFooter ? (
          <Flex gap={3} justify="flex-end" w="full">
            <Button
              title={text.actions.discard}
              iconName="undo"
              variant="secondary"
              type="button"
              onClick={discardChanges}
              disabled={!isDirty}
              data-testid="ibs-cbs-discard"
            />
            <Button
              title={text.actions.save}
              iconName="save"
              type="submit"
              form={FORM_ID}
              disabled={!isDirty || pairs.loading}
              data-testid="ibs-cbs-save"
            />
          </Flex>
        ) : undefined
      }
    >
      <Box px={{ base: 4, md: 10 }} pb={8}>
        {forbidden ? (
          <Box data-testid="ibs-cbs-no-access">
            <BlockNotice
              tone="warn"
              title={text.noAccess.title}
              reason={text.noAccess.reason}
              mt={0}
            />
          </Box>
        ) : (
          <>
            {!canEdit && <BlockNotice tone="info" reason={text.readOnly} mt={0} />}

            <Tabs.Root
              value={tab}
              onValueChange={(details: { value: string }) =>
                handleTabsChange(
                  Math.max(0, TAB_KEYS.indexOf(details.value as (typeof TAB_KEYS)[number]))
                )
              }
              variant="outline"
              mt={4}
            >
              {/* @ts-ignore */}
              <Tabs.List>
                {/* @ts-ignore */}
                <Tabs.Trigger value="data">{text.tabs.data}</Tabs.Trigger>
                {/* @ts-ignore */}
                <Tabs.Trigger value="history">{text.tabs.history}</Tabs.Trigger>
              </Tabs.List>

              {/* @ts-ignore */}
              <Tabs.Content value="data">
                <Box pt={4}>
                  {loadingDetail ? (
                    <Stack gap={3} aria-busy="true" data-testid="ibs-cbs-loading">
                      <Skeleton height="56px" borderRadius="lg" />
                      <Skeleton height="160px" borderRadius="lg" />
                    </Stack>
                  ) : detailQuery.isError || !current ? (
                    <Flex align="center" gap={3} role="alert" data-testid="ibs-cbs-error">
                      <Text fontSize="sm" color="fg.error">
                        {text.loadError}
                      </Text>
                      <Button
                        title={text.retry}
                        variant="outline"
                        size="sm"
                        type="button"
                        onClick={() => detailQuery.refetch()}
                        loading={detailQuery.isFetching}
                      />
                    </Flex>
                  ) : (
                    <Stack gap={8}>
                      {!current.configured && (
                        <Box data-testid="ibs-cbs-not-configured">
                          <BlockNotice
                            tone="warn"
                            title={text.notConfigured.title}
                            reason={text.notConfigured.reason}
                            mt={0}
                          />
                        </Box>
                      )}

                      <Text fontSize="xs" color="fg.muted" data-testid="ibs-cbs-last-update">
                        {current.configured && current.updated_at
                          ? text.lastUpdate
                              .replace('{date}', formatWhen(current.updated_at))
                              .replace(
                                '{name}',
                                current.updated_by?.name ?? '—'
                              )
                          : text.notSaved}
                      </Text>

                      {pairs.isError ? (
                        <Flex align="center" gap={3} role="alert">
                          <Text fontSize="sm" color="fg.error">
                            {text.pairsLoadError}
                          </Text>
                          <Button
                            title={text.retry}
                            variant="outline"
                            size="sm"
                            type="button"
                            onClick={() => pairs.refetch()}
                          />
                        </Flex>
                      ) : pairs.copyNotReady ? (
                        <BlockNotice tone="info" reason={text.copyNotReady} mt={0} />
                      ) : (
                        pairs.empty && <BlockNotice tone="info" reason={text.noPairs} mt={0} />
                      )}

                      <form id={FORM_ID} onSubmit={handleSubmit(openSaveDialog)} noValidate>
                        <Stack gap={8}>
                          <FieldGroup title={text.sections.where}>
                            {answerController(
                              'nfe_out',
                              text.questions.nfeOut.label,
                              text.questions.nfeOut.hint,
                              'ibs-cbs-q-nfe-out'
                            )}
                            {answerController(
                              'nfe_in',
                              text.questions.nfeIn.label,
                              text.questions.nfeIn.hint,
                              'ibs-cbs-q-nfe-in'
                            )}
                            {answerController(
                              'nfe_in_own_only',
                              text.questions.nfeInOwn.label,
                              text.questions.nfeInOwn.hint,
                              'ibs-cbs-q-nfe-in-own',
                              {
                                indent: true,
                                disabled: !watched.nfe_in,
                                hintWhenDisabled: text.questions.nfeInOwn.disabledHint,
                              }
                            )}
                            {answerController(
                              'cte',
                              text.questions.cte.label,
                              text.questions.cte.hint,
                              'ibs-cbs-q-cte'
                            )}
                            {answerController(
                              'nfse',
                              text.questions.nfse.label,
                              text.questions.nfse.hint,
                              'ibs-cbs-q-nfse'
                            )}
                            <QuestionRow
                              testId="ibs-cbs-q-rpa"
                              label={text.questions.rpa.label}
                              hint={`${text.questions.rpa.locked}. ${text.questions.rpa.hint}`}
                              value={false}
                              onChange={() => undefined}
                              yesLabel={answers.yes}
                              noLabel={text.questions.rpa.value}
                              disabled
                            />
                            {answerController(
                              'purchase_order',
                              text.questions.purchaseOrder.label,
                              text.questions.purchaseOrder.hint,
                              'ibs-cbs-q-purchase-order'
                            )}
                            {documentsError && (
                              <Text
                                fontSize="sm"
                                color="fg.error"
                                role="alert"
                                data-testid="ibs-cbs-documents-error"
                              >
                                {documentsError}
                              </Text>
                            )}
                          </FieldGroup>

                          <FieldGroup title={text.sections.operations}>
                            <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                              <Box data-testid="ibs-cbs-outbound-operation">
                                {operationField(
                                  'outbound_operation',
                                  text.fields.outboundOperation,
                                  text.fields.outboundOperationHint,
                                  'saida'
                                )}
                              </Box>
                              <Box data-testid="ibs-cbs-inbound-operation">
                                {operationField(
                                  'inbound_operation',
                                  text.fields.inboundOperation,
                                  undefined,
                                  'entrada'
                                )}
                                <Text
                                  fontSize="xs"
                                  color="fg.muted"
                                  mt={1}
                                  data-testid="ibs-cbs-inbound-not-used"
                                >
                                  {text.fields.inboundOperationHint}
                                </Text>
                              </Box>
                            </SimpleGrid>
                          </FieldGroup>

                          <FieldGroup title={text.sections.legacy}>
                            <Text fontSize="sm" color="fg.muted">
                              {text.fields.legacyHint}
                            </Text>
                            <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                              <Controller
                                name="legacy_cst_uuid"
                                control={control}
                                render={({ field }) => (
                                  <PairCodeSelect
                                    name="legacy_cst_uuid"
                                    label={text.fields.legacyCst}
                                    entries={pairs.cstEntries}
                                    value={field.value}
                                    onChange={(value) => {
                                      field.onChange(value);
                                      const keep =
                                        !!value &&
                                        pairs.hasPair(
                                          value,
                                          getValues('legacy_classification_uuid')
                                        );
                                      if (!keep) {
                                        setValue('legacy_classification_uuid', null, {
                                          shouldDirty: true,
                                        });
                                      }
                                    }}
                                    error={errors.legacy_cst_uuid?.message}
                                    disabled={fieldsDisabled}
                                    loading={pairs.loading}
                                    fallbackLabel={fallbackLabel(current.legacy_cst, legacyCstUuid)}
                                  />
                                )}
                              />
                              <Controller
                                name="legacy_classification_uuid"
                                control={control}
                                rules={{
                                  validate: (value) =>
                                    !!value ||
                                    !getValues('legacy_cst_uuid') ||
                                    text.errors.legacyClassificationRequired,
                                }}
                                render={({ field }) => (
                                  <PairCodeSelect
                                    name="legacy_classification_uuid"
                                    label={text.fields.legacyClassification}
                                    hint={text.fields.classificationHint}
                                    entries={legacyClassificationEntries}
                                    value={field.value}
                                    onChange={field.onChange}
                                    error={errors.legacy_classification_uuid?.message}
                                    disabled={fieldsDisabled || !legacyCstUuid}
                                    loading={pairs.loading}
                                    fallbackLabel={fallbackLabel(
                                      current.legacy_classification,
                                      legacyClassificationUuid
                                    )}
                                  />
                                )}
                              />
                            </SimpleGrid>
                          </FieldGroup>

                          <FieldGroup title={text.sections.standard}>
                            <Text fontSize="sm" color="fg.muted">
                              {text.fields.standardHint}
                            </Text>
                            <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                              <Controller
                                name="cst_uuid"
                                control={control}
                                rules={{ required: text.errors.cstRequired }}
                                render={({ field }) => (
                                  <PairCodeSelect
                                    name="cst_uuid"
                                    label={text.fields.cst}
                                    entries={pairs.cstEntries}
                                    value={field.value}
                                    onChange={(value) => {
                                      field.onChange(value);
                                      const keep =
                                        !!value &&
                                        pairs.hasPair(value, getValues('classification_uuid'));
                                      if (!keep) {
                                        setValue('classification_uuid', null, {
                                          shouldDirty: true,
                                        });
                                      }
                                    }}
                                    error={errors.cst_uuid?.message}
                                    isRequired
                                    disabled={fieldsDisabled}
                                    loading={pairs.loading}
                                    fallbackLabel={fallbackLabel(current.cst, cstUuid)}
                                  />
                                )}
                              />
                              <Controller
                                name="classification_uuid"
                                control={control}
                                rules={{ required: text.errors.classificationRequired }}
                                render={({ field }) => (
                                  <PairCodeSelect
                                    name="classification_uuid"
                                    label={text.fields.classification}
                                    hint={text.fields.classificationHint}
                                    entries={classificationEntries}
                                    value={field.value}
                                    onChange={field.onChange}
                                    error={errors.classification_uuid?.message}
                                    isRequired
                                    disabled={fieldsDisabled || !cstUuid}
                                    loading={pairs.loading}
                                    fallbackLabel={fallbackLabel(
                                      current.classification,
                                      classificationUuid
                                    )}
                                  />
                                )}
                              />
                            </SimpleGrid>
                          </FieldGroup>
                        </Stack>
                      </form>

                      <BlockNotice
                        tone="info"
                        reason={text.issuers.text}
                        action={{ label: text.issuers.open, to: ISSUERS_PATH }}
                        mt={0}
                      />
                    </Stack>
                  )}
                </Box>
              </Tabs.Content>

              {/* @ts-ignore */}
              <Tabs.Content value="history">
                <Box pt={4}>
                  {historyQuery.isError ? (
                    <QueryErrorState error={historyQuery.error} onRetry={() => historyQuery.refetch()} isRetrying={historyQuery.isFetching} />
                  ) : (
                  <ChangeHistory
                    entries={historyEntries}
                    fieldLabel={(field) =>
                      (text.history.fields as Record<string, string>)[field] ?? field
                    }
                    formatValue={(_field, value) =>
                      typeof value === 'boolean' ? answerText(value) : String(value)
                    }
                    loading={historyQuery.isLoading}
                  />
                  )}
                </Box>
              </Tabs.Content>
            </Tabs.Root>
          </>
        )}
      </Box>

      <ChangeSaveDialog
        isOpen={saveOpen}
        onClose={() => setSaveOpen(false)}
        title={text.save.title}
        warning={allDocumentsOff(getValues()) ? text.save.allOffWarning : undefined}
        area="tax_rule"
        effectiveDate={false}
        impact={impact.map((label, index) => ({ key: String(index), label, count: 1 }))}
        impactFootnote={text.save.impactScope}
        confirmLabel={text.actions.save}
        cancelLabel={languageGB.goodsOrigins.dialog.cancel}
        onConfirm={confirmSave}
      />
    </FormContainer>
  );
}
