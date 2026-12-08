// src/pages/BaseRegistrations/TaxRules/prototype/TaxExceptionDetail.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — detalhe da EXCEÇÃO FISCAL (Regras
// Fiscais como camada de exceção; T-07 alternativa A, ESP-10, ESP-04). Rotas /cadastros-base/regras-fiscais/novo e
// /cadastros-base/regras-fiscais/:taxRuleId, só com `FISCAL_PROTOTYPE`; sem a flag, o cadastro de produção.
//   - abre em leitura; "Editar", "Desativar" e "Ativar" só com `tax-rules_edit` (Contador e Faturista ficam em
//     leitura); "Nova exceção" só com `tax-rules_create`;
//   - antes de salvar, a pessoa vê os produtos, as Operações e as UFs afetados (regra 4, aceite 2) e o conflito de
//     escopo bloqueia a gravação, com o caminho para a outra exceção (C-16; regra 3, aceite 3);
//   - gravar passa pelo `ChangeSaveDialog`: impacto (C-03: notas em digitação dos emissores no escopo, produtos e
//     Operações), "Vale a partir de" (C-15) e motivo obrigatório (ESP-04, regras 1 a 5). Na criação, o "Vale a
//     partir de" é o início da exceção (premissa PF5-30); na edição, a mudança vale na hora e a data fica no
//     histórico (PF5-31);
//   - aba Histórico (C-04) com antes e depois de cada campo, autor, data, vigência e motivo (ESP-04, aceite 2).
//   - 07/12/2026 (decisões do dono): ficha no padrão do kit — cabeçalho com abas (`RecordHeader` + `RecordTabList`):
//     nome, situação, vigência, a quem se aplica, alcance e última alteração (as ações vão para o rodapé fixo desde
//     08/12/2026, `ActionFooter`); abas Dados · A quem se
//     aplica · Tributação · Histórico, com contador de erros por aba (o conflito conta em "A quem se aplica").
//     A tela se chama "Exceções fiscais"; o escopo aceita grupo de produto; o conflito só existe quando os campos
//     se sobrepõem (a prévia recebe os valores do rascunho); "Vale a partir de" só aparece na criação, quando é o
//     início da exceção (na edição a mudança vale na hora).
// -----------------------------------------------------------------------------

import { type ReactNode, useEffect, useMemo, useState } from 'react';

import { Box, Flex, Spinner, Stack, Tabs } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import type { ImpactItem } from '@/components/ui/ImpactPanel';
import { RecordHeader } from '@/components/ui/RecordHeader';
import { type RecordTab, RecordTabList } from '@/components/ui/RecordTabList';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { todayYmd } from '@/utils/fiscalCodeRules';
import { EMPTY_EXCEPTION_SCOPE, scopeGroups } from '@/utils/taxExceptionScope';

import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import { useFiscalCatalogs } from '@/pages/Fiscal/prototype/productFiscalService';
import { RecordHistory } from '@/pages/Fiscal/prototype/RecordHistory';
import { RecordLastChange, useTabErrorLabel } from '@/pages/Fiscal/prototype/recordSheet';
import {
  createTaxException,
  getTaxException,
  getTaxExceptionOptions,
  previewTaxException,
  saveTaxException,
  TAX_RULES_ROUTE,
  type TaxExceptionDetail as TaxExceptionDetailView,
  type TaxExceptionEditable,
  taxExceptionQueryKey,
} from '@/pages/Fiscal/prototype/taxExceptionService';

import { TaxExceptionAffected, TaxExceptionConflictNotice } from './TaxExceptionAffected';
import { TaxExceptionEditFields, type TaxExceptionPart } from './TaxExceptionEditFields';
import {
  conflictMessage,
  exceptionTaxFields,
  hasTaxExceptionFormErrors,
  sanitizeExceptionValues,
  scopeDirection,
  scopeRegimes,
  taxExceptionFormErrors,
  type TaxExceptionFormErrors,
} from './taxExceptionForm';
import { ExceptionStatusTag, filledTaxFields, scopeSummary, scopeTexts, taxValueText, validityText, ymdToBr } from './taxExceptionView';

type Tab = 'data' | 'scope' | 'taxation' | 'history';

/** A aba de cada campo com erro (o conflito conta em "A quem se aplica"). */
const errorTab = (field: string): Tab => (field === 'name' || field === 'valid_until' ? 'data' : 'taxation');

const CODE_KINDS = ['cst_icms', 'csosn', 'cst_pis_cofins', 'cst_ipi'] as const;

const EMPTY_DRAFT: TaxExceptionEditable = {
  name: '',
  description: null,
  scope: EMPTY_EXCEPTION_SCOPE,
  values: {},
  valid_until: null,
  is_enabled: true,
};

function editableOf(detail: TaxExceptionDetailView): TaxExceptionEditable {
  return {
    name: detail.name,
    description: detail.description,
    scope: {
      product_uuids: [...detail.scope.product_uuids],
      product_types: [...detail.scope.product_types],
      product_group_uuids: [...scopeGroups(detail.scope)],
      operation_uuids: [...detail.scope.operation_uuids],
      ufs: [...detail.scope.ufs],
    },
    values: { ...detail.values },
    valid_until: detail.valid_until,
    is_enabled: detail.is_enabled,
  };
}

export default function TaxExceptionDetail() {
  const { taxRuleId } = useParams<{ taxRuleId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const { languageGB } = useLanguage();
  const text = languageGB.taxExceptions;
  const kit = languageGB.fiscalKit;
  const typeLabels = languageGB.fiscalOperations.options.productType;
  const S = text.detail.sections;
  const F = text.detail.fields;
  const H = text.detail.hints;
  const today = todayYmd();
  const tabErrorLabel = useTabErrorLabel();

  const isNew = !taxRuleId || taxRuleId === 'novo';
  const canEdit = can('tax-rules_edit');
  const canCreate = can('tax-rules_create');

  const detailQuery = useQuery({
    queryKey: [taxExceptionQueryKey.detail, taxRuleId],
    queryFn: () => getTaxException(taxRuleId as string),
    enabled: !isNew,
    refetchOnWindowFocus: false,
  });
  const optionsQuery = useQuery({
    queryKey: [taxExceptionQueryKey.options],
    queryFn: getTaxExceptionOptions,
    refetchOnWindowFocus: false,
  });
  const catalogs = useFiscalCatalogs(CODE_KINDS);
  const detail = detailQuery.data ?? null;
  const options = optionsQuery.data;

  const [mode, setMode] = useState<'view' | 'edit'>(isNew || (searchParams.get('editar') === '1' && canEdit) ? 'edit' : 'view');
  const [tab, setTab] = useState<Tab>('data');
  const [draft, setDraft] = useState<TaxExceptionEditable | null>(isNew ? { ...EMPTY_DRAFT } : null);
  const [errors, setErrors] = useState<TaxExceptionFormErrors>({});
  const [saveOpen, setSaveOpen] = useState(false);

  useEffect(() => {
    if (detail) setDraft(editableOf(detail));
  }, [detail]);

  const editing = mode === 'edit' && !!draft;
  const validFrom = detail?.valid_from ?? null;

  // Campos de tributação pelo escopo do rascunho (regime das UFs e direção das Operações).
  const direction = useMemo(() => (draft && options ? scopeDirection(draft.scope.operation_uuids, options.operations) : null), [draft, options]);
  const fields = useMemo(
    () => (draft && options ? exceptionTaxFields(scopeRegimes(draft.scope.ufs, options.uf_regimes), direction) : []),
    [draft, options, direction]
  );

  // Prévia dos itens afetados e dos conflitos, antes de salvar (ESP-10, regras 3 e 4). Também ao ativar ou
  // desativar pela leitura (diálogo aberto).
  const previewInput = draft
    ? {
        uuid: detail?.uuid ?? null,
        scope: draft.scope,
        // Com os valores: duas exceções só conflitam quando mexem no mesmo campo (07/12/2026).
        values: draft.values,
        is_enabled: draft.is_enabled,
        valid_from: validFrom ?? today,
        valid_until: draft.valid_until,
      }
    : null;
  const previewQuery = useQuery({
    queryKey: [taxExceptionQueryKey.preview, JSON.stringify(previewInput)],
    queryFn: () => previewTaxException(previewInput as NonNullable<typeof previewInput>),
    enabled: !!previewInput && (editing || saveOpen),
    placeholderData: (previous) => previous,
    refetchOnWindowFocus: false,
  });
  const preview = previewQuery.data;
  const conflicts = draft?.is_enabled ? (preview?.conflicts ?? []) : [];

  const patch = (change: Partial<TaxExceptionEditable>) => {
    setDraft((current) => (current ? { ...current, ...change } : current));
    if (hasTaxExceptionFormErrors(errors)) setErrors({});
  };

  function startSave() {
    if (!draft) return;
    const found = taxExceptionFormErrors(
      {
        name: draft.name,
        values: draft.values,
        fields,
        direction,
        valid_from: validFrom ?? today,
        valid_until: draft.valid_until,
        until_changed: !detail || draft.valid_until !== detail.valid_until,
        other_names: (options?.exception_names ?? []).filter((e) => e.uuid !== detail?.uuid).map((e) => e.name),
        entries: catalogs.entries,
        today,
      },
      { exc: text, kit }
    );
    if (hasTaxExceptionFormErrors(found)) {
      setErrors(found);
      // Abre a primeira aba com erro (Dados antes de Tributação).
      const tabsWithError = Object.keys(found).map(errorTab);
      setTab(tabsWithError.includes('data') ? 'data' : 'taxation');
      toaster.error({ title: isNew ? text.save.titleNew : text.save.title, description: text.errors.fixBefore });
      return;
    }
    if (conflicts.length) {
      setTab('scope');
      toaster.error({ title: isNew ? text.save.titleNew : text.save.title, description: conflictMessage(conflicts[0], text.errors.conflict) });
      return;
    }
    if (detail && JSON.stringify(editableOf(detail)) === JSON.stringify(payloadOf(draft))) {
      setMode('view');
      return;
    }
    setSaveOpen(true);
  }

  /** O que vai para a gravação: só os valores que valem para o escopo. */
  function payloadOf(current: TaxExceptionEditable): TaxExceptionEditable {
    return {
      ...current,
      name: current.name.trim(),
      description: current.description?.trim() || null,
      values: sanitizeExceptionValues(current.values, fields.length ? fields : filledTaxFields(current.values)),
    };
  }

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: [taxExceptionQueryKey.list] });
    await queryClient.invalidateQueries({ queryKey: [taxExceptionQueryKey.detail] });
    await queryClient.invalidateQueries({ queryKey: [taxExceptionQueryKey.options] });
    await queryClient.invalidateQueries({ queryKey: ['prototype-change-log'] });
  }

  async function save(input: { reason: string | null; effective_from: string }): Promise<string | null> {
    if (!draft) return null;
    try {
      if (isNew) {
        const created = await createTaxException({ exception: payloadOf(draft), reason: input.reason, effective_from: input.effective_from });
        await refresh();
        toaster.success({ title: text.save.createdToast });
        setSaveOpen(false);
        navigate(`${TAX_RULES_ROUTE}/${created.uuid}`, { replace: true });
        return null;
      }
      if (!detail) return null;
      await saveTaxException(detail.uuid, { exception: payloadOf(draft), reason: input.reason, effective_from: input.effective_from });
      await refresh();
      toaster.success({ title: text.save.savedToast });
      setSaveOpen(false);
      setMode('view');
      return null;
    } catch (err) {
      return extractApiErrorMessage(err) ?? text.errors.fixBefore;
    }
  }

  function closeSave() {
    setSaveOpen(false);
    // Ativar ou desativar pela leitura não deixa rascunho para trás.
    if (mode === 'view' && detail) setDraft(editableOf(detail));
  }

  function toggleEnabled() {
    if (!detail) return;
    setDraft({ ...editableOf(detail), is_enabled: !detail.is_enabled });
    setSaveOpen(true);
  }

  function cancel() {
    if (isNew) {
      navigate(TAX_RULES_ROUTE);
      return;
    }
    if (detail) setDraft(editableOf(detail));
    setErrors({});
    setMode('view');
  }

  // ---- impacto (C-03) ----
  const impactSource = preview ?? (detail ? { affected: detail.affected, draft_invoices: detail.draft_invoices } : null);
  const saveImpact: ImpactItem[] = impactSource
    ? [
        {
          key: 'drafts',
          label: countLabel(impactSource.draft_invoices, text.save.draftsOne, text.save.draftsMany),
          count: impactSource.draft_invoices,
        },
        {
          key: 'products',
          label: countLabel(impactSource.affected.products.length, text.save.productsOne, text.save.productsMany),
          count: impactSource.affected.products.length,
        },
        {
          key: 'operations',
          label: countLabel(impactSource.affected.operations.length, text.save.operationsOne, text.save.operationsMany),
          count: impactSource.affected.operations.length,
        },
      ].filter((item) => item.count > 0)
    : [];

  const saveTitle = isNew
    ? text.save.titleNew
    : mode === 'view' && detail && draft && draft.is_enabled !== detail.is_enabled
      ? draft.is_enabled
        ? text.save.titleActivate
        : text.save.titleDeactivate
      : text.save.title;

  // ---- leitura ----
  const scope = detail ? scopeTexts(detail.scope, options, text, typeLabels) : null;
  const taxFields = detail ? filledTaxFields(detail.values) : [];

  const readViews: Record<Exclude<Tab, 'history'>, ReactNode> | null = detail && scope
    ? {
        data: (
    <Stack gap={6}>
      <FormSection title={S.general} hint={H.general}>
        <DetailGrid
          columns={{ base: 1, md: 2, lg: 3 }}
          items={[
            { label: F.name, value: detail.name },
            { label: F.description, value: detail.description || text.detail.none },
            { label: F.status, value: <ExceptionStatusTag status={detail.status} label={text.status[detail.status]} /> },
          ]}
        />
      </FormSection>

      <FormSection title={S.validity}>
        <DetailGrid
          columns={{ base: 1, md: 2 }}
          items={[
            { label: F.validFrom, value: ymdToBr(detail.valid_from) },
            { label: F.validUntil, hint: H.validUntil, value: detail.valid_until ? ymdToBr(detail.valid_until) : text.detail.noEnd },
          ]}
        />
      </FormSection>
    </Stack>
        ),
        scope: (
    <Stack gap={6}>
      <FormSection title={S.scope} hint={H.scope}>
        <DetailGrid
          columns={{ base: 1, md: 2 }}
          items={[
            { label: F.products, hint: H.products, value: scope.products },
            { label: F.productGroups, hint: H.productGroups, value: scope.productGroups },
            { label: F.productTypes, hint: H.productTypes, value: scope.productTypes },
            { label: F.operations, hint: H.operations, value: scope.operations },
            { label: F.ufs, hint: H.ufs, value: scope.ufs },
          ]}
        />
      </FormSection>

      <FormSection title={S.affected} hint={H.affected}>
        <TaxExceptionAffected affected={detail.affected} text={text} />
      </FormSection>
    </Stack>
        ),
        taxation: (
      <FormSection title={S.taxation} hint={H.taxation}>
        {taxFields.length ? (
          <DetailGrid
            columns={{ base: 1, md: 2 }}
            items={taxFields.map((field) => ({
              label: text.detail.tax[field],
              value: taxValueText(field, detail.values[field], catalogs.entries, text),
            }))}
          />
        ) : (
          <DetailGrid items={[{ value: text.summary.noValues }]} />
        )}
      </FormSection>
        ),
      }
    : null;

  const editView = (part: TaxExceptionPart) => draft && (
    <TaxExceptionEditFields
      part={part}
      draft={draft}
      onChange={patch}
      errors={errors}
      options={options}
      optionsLoading={optionsQuery.isLoading}
      entries={catalogs.entries}
      entriesLoading={catalogs.loading}
      fields={fields}
      direction={direction}
      validFrom={validFrom}
      today={today}
      text={text}
      typeLabels={typeLabels}
      affected={
        <Stack gap={4}>
          <TaxExceptionConflictNotice conflicts={conflicts} text={text} />
          <TaxExceptionAffected affected={preview?.affected} loading={previewQuery.isLoading} text={text} />
        </Stack>
      }
    />
  );

  // ---- cabeçalho com abas (padrão de ficha do kit, 07/12/2026) ----
  const count = (wanted: Tab) => Object.keys(errors).filter((field) => errorTab(field) === wanted).length;
  const tabs: RecordTab[] = [
    { value: 'data', label: text.detail.tabs.data, errorCount: editing ? count('data') : 0 },
    { value: 'scope', label: S.scope, errorCount: editing ? conflicts.length : 0 },
    { value: 'taxation', label: S.taxation, errorCount: editing ? count('taxation') : 0 },
    // Histórico só existe depois de gravada (nenhuma aba vazia).
    ...(detail ? [{ value: 'history', label: text.detail.tabs.history }] : []),
  ];
  // Na leitura, o cabeçalho mostra o gravado; na edição e na criação, o rascunho.
  const shown = (editing ? draft : detail) ?? draft ?? null;
  const affectedNow = preview?.affected ?? detail?.affected;
  const header = (
    <RecordHeader
      title={shown?.name.trim() || text.detail.newTitle}
      status={detail && <ExceptionStatusTag status={detail.status} label={text.status[detail.status]} />}
      items={[
        {
          key: 'validity',
          label: S.validity,
          value: validFrom ? validityText(validFrom, shown?.valid_until ?? null, today, text) : text.detail.startsOnSave,
        },
        { key: 'scope', label: S.scope, value: shown ? scopeSummary(shown.scope, options, text, typeLabels) : text.detail.none },
        {
          key: 'affected',
          label: S.affected,
          value: affectedNow
            ? [
                countLabel(affectedNow.products.length, text.summary.productsOne, text.summary.productsMany),
                countLabel(affectedNow.operations.length, text.summary.operationsOne, text.summary.operationsMany),
                countLabel(affectedNow.ufs.length, text.summary.ufsOne, text.summary.ufsMany),
              ].join(' · ')
            : text.detail.none,
        },
      ]}
      aside={detail ? <RecordLastChange area="tax_rule" recordUuid={detail.uuid} /> : undefined}
    >
      <RecordTabList tabs={tabs} errorLabel={tabErrorLabel} />
    </RecordHeader>
  );

  // Rodapé fixo (08/12/2026, dono): ações da ficha no rodapé, juntas à direita, a principal na ponta. "Voltar" é o
  // X do `FormContainer`.
  const footer =
    (isNew || detail) && (editing || canEdit) ? (
      <ActionFooter>
        {editing ? (
          <>
            <Button title={text.actions.cancel} variant="secondary" type="button" onClick={cancel} />
            <Button title={isNew ? text.actions.create : text.actions.save} type="button" onClick={startSave} />
          </>
        ) : (
          detail && (
            <>
              <Button
                title={detail.is_enabled ? text.actions.deactivate : text.actions.activate}
                // 08/12/2026: a ação mais destrutiva da ficha fica em perigo (aqui não há Excluir).
                variant={detail.is_enabled ? 'outline_danger' : 'secondary'}
                type="button"
                onClick={toggleEnabled}
              />
              <Button title={text.actions.edit} type="button" onClick={() => setMode('edit')} />
            </>
          )
        )}
      </ActionFooter>
    ) : undefined;

  // "Nova exceção" sem permissão de criar: motivo e caminho (C-16), nunca só um botão desabilitado.
  if (isNew && !canCreate) {
    return (
      <FormContainer title={text.detail.newTitle}>
        <BlockNotice
          reason={text.detail.noPermission.reason}
          nextStep={text.detail.noPermission.nextStep}
          action={{ label: text.detail.noPermission.back, to: TAX_RULES_ROUTE }}
          mt={0}
        />
      </FormContainer>
    );
  }

  return (
    <FormContainer title={text.pageTitle} fullBleed footer={footer}>
      <Box h="100%" overflowY="auto" px={5} pb={8} data-testid="tax-exception-record">
        {detailQuery.isLoading && (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        )}
        {detailQuery.isError && (
          <Box pt={4}>
            <QueryErrorState error={detailQuery.error} onRetry={() => detailQuery.refetch()} isRetrying={detailQuery.isFetching} />
          </Box>
        )}

        {(isNew || detail) && (
          <Tabs.Root value={tab} onValueChange={(details: { value: string }) => setTab(details.value as Tab)} variant="outline">
            {header}
            {(['data', 'scope', 'taxation'] as const).map((part) => (
              <Tabs.Content key={part} value={part}>
                <Box pt={4}>{editing ? editView(part) : readViews?.[part]}</Box>
              </Tabs.Content>
            ))}
            {detail && (
              <Tabs.Content value="history">
                <Box pt={4}>
                  <RecordHistory area="tax_rule" recordUuid={detail.uuid} fieldLabels={text.historyFields} />
                </Box>
              </Tabs.Content>
            )}
          </Tabs.Root>
        )}
      </Box>

      <ChangeSaveDialog
        isOpen={saveOpen}
        onClose={closeSave}
        area="tax_rule"
        // "Vale a partir de" só na criação, quando é o início da exceção; na edição a mudança vale na hora.
        effectiveDate={isNew}
        title={saveTitle}
        confirmLabel={isNew ? text.save.confirmNew : text.save.confirm}
        cancelLabel={text.actions.cancel}
        impact={saveImpact}
        impactLoading={previewQuery.isLoading && !impactSource}
        // Ativar pela leitura uma exceção que conflita: o conflito aparece antes de confirmar (o servidor recusa).
        warning={conflicts.length ? conflictMessage(conflicts[0], text.errors.conflict) : undefined}
        onConfirm={save}
      />
    </FormContainer>
  );
}
