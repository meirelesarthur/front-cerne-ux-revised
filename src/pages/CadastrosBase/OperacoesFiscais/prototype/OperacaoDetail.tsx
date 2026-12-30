// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperacaoDetail.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; ficha igual à do front oficial em 29/12/2026; não portar enquanto a API não
// existir) — ficha da OPERAÇÃO. Rotas /cadastros-base/operacoes/:uuid e, desde 29/12/2026, /novo (a mesma ficha em
// branco; ~~a criação por modelo~~ ficou só em "Usar modelos").
//   - cabeçalho do kit, bloco Identificação sempre à vista e as abas do oficial: Configurações, Financeiro/Impostos,
//     CFOP, PIS/COFINS, Mensagens, Tributações, Onde é usada e Histórico (na criação, só as seis de preenchimento);
//     `?aba=` abre a aba; `?editar=1` abre em edição;
//   - abre em LEITURA; "Editar", "Desativar/Ativar" e "Restaurar padrão" só com `natop_edit`; "Excluir" só com
//     `natop_delete`; criar, com `natop_create`. "Comparar com o modelo" é leitura;
//   - salvar: conferência pura (`operationFiscalForm.ts`, as mesmas frases do simulador), erro no campo e contador na
//     aba, a primeira aba com erro abre, e o `ChangeSaveDialog` com impacto e motivo (obrigatório também ao criar).
//     Recusa do servidor: no campo e no rodapé do diálogo;
//   - Entrada/Saída é da Operação (obrigatória); o Tipo vale para as duas direções e só sugere valores ao criar; a
//     direção contrária à natureza do Tipo avisa em amarelo e não bloqueia (decisões 22, 2-B e "A" do dono);
//   - aviso de Operações parecidas (não bloqueia; PF5-19); excluir só sem uso (com uso, oferece Desativar);
//   - onda F10: com "Exigir segunda checagem" ligada, a alteração vai para "Aguardando aprovação"; "Restaurar o
//     padrão" grava direto (PF10-2).
// -----------------------------------------------------------------------------

import { type ReactNode, useEffect, useMemo, useState } from 'react';

import { Box, Flex, SimpleGrid, Spinner, Stack, Tabs } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { DetailGrid, type DetailItem } from '@/components/Form/DetailGrid';
import { Input } from '@/components/Form/Input';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { Badge } from '@/components/ui/Badge';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import { CompletenessIndicator } from '@/components/ui/CompletenessIndicator';
import { FiscalCodeSelect } from '@/components/ui/FiscalCodeSelect';
import type { ImpactItem } from '@/components/ui/ImpactPanel';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { RecordHeader } from '@/components/ui/RecordHeader';
import { type RecordTab, RecordTabList } from '@/components/ui/RecordTabList';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { mainCfop } from '@/utils/cfopScenario';
import { secondCheckApplies } from '@/utils/changeLogRules';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import type { FiscalCodeKind } from '@/utils/fiscalCodeRules';

import { ufOptions } from '@/constants/BaseRegistrations/options/uf-options';

import { changeLogF10QueryKey, getChangeLogSettings } from '@/pages/Fiscal/prototype/changeLogService';
import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import { NOTE_MESSAGES_ROUTE } from '@/pages/Fiscal/prototype/noteMessageService';
import {
  createOperationFiscal,
  deleteOperationFiscal,
  getOperationFiscal,
  getOperationFiscalOptions,
  getOperationImpact,
  listOperationsByIntent,
  type OperationFiscalDetail,
  operationFiscalQueryKey,
  restoreOperationDefaults,
  saveOperationFiscal,
} from '@/pages/Fiscal/prototype/operationFiscalService';
import { useFiscalCatalogs } from '@/pages/Fiscal/prototype/productFiscalService';
import { RecordHistory } from '@/pages/Fiscal/prototype/RecordHistory';
import { HeaderStat, RecordLastChange, useTabErrorLabel } from '@/pages/Fiscal/prototype/recordSheet';

import type { Option } from '@/@types/option';

import { financialCategoryQueryKey, listFinancialCategoryOptions } from '../financialCategories';
import { operationMissing, type UnsupportedReason, unsupportedCfopReason, unsupportedTaxReason } from '../operationFiscalRules';
import {
  DOCUMENT_SITUATION_CODES,
  effectiveUfRules,
  exportCfopOf,
  OPERATION_FORM_TABS,
  OPERATION_TAB_SLUG,
  OPERATION_TABS,
  operationErrorTab,
  type OperationTab,
  operationTabFromSlug,
  suggestedFinancialTax,
  suggestedSettings,
} from '../operationRecordRules';
import { directionAgainstNature, OPERATION_DIRECTIONS, type OperationDirection } from '../operationRules';
import {
  listOperationTypeOptions,
  OPERATION_TYPES_ROUTE,
  OPERATIONS_ROUTE,
  operationQueryKey,
  type OperationTypeOption,
  operationTypeQueryKey,
} from '../operationService';
import { findSimilarOperations } from '../similarOperations';
import { OperationCompareDialog } from './OperationCompareDialog';
import { codeText, isoToBr, operationHistoryLabels, OperationStatusTag, RecordLink, serverFieldErrors, ymdToBr } from './OperationDetailView';
import {
  blankOperationDraft,
  draftOfOperation,
  hasOperationFormErrors,
  type OperationDraft,
  type OperationFormErrors,
  operationFormErrors,
  operationPayload,
} from './operationFiscalForm';
import { joinNames, missingLabels, similarCandidateOf } from './OperationListRules';
import { OperationPreviewPanel } from './OperationPreviewPanel';
import { optionsOf } from './OperationRecordFields';
import { CfopTab, FinancialTaxTab, MessagesTab, type OperationTabProps, PisCofinsTab, SettingsTab, type TaxationInnerTab, TaxationTab } from './OperationRecordTabs';
import { OperationUsageTab } from './OperationUsageTab';

type SaveKind = 'save' | 'create' | 'activate' | 'deactivate' | 'restore';

const NAME_LIMIT = 80;
const CODE_KINDS: readonly FiscalCodeKind[] = ['cfop', 'finalidade_nfe', 'cst_icms', 'csosn', 'cst_pis_cofins', 'cst_ipi'];
const OPTIONS_QUERY_KEY = 'prototype-operation-fiscal-options';
const ALL_UFS = ufOptions.map((option) => option.value);

/** Chaves que a gravação invalida (lista por intenção, detalhe, impacto, comparação, prévia e histórico). */
const REFRESH_KEYS = new Set<string>([
  operationFiscalQueryKey.intentList,
  operationFiscalQueryKey.detail,
  operationFiscalQueryKey.impact,
  operationFiscalQueryKey.compare,
  operationFiscalQueryKey.preview,
  operationQueryKey.list,
  operationQueryKey.detail,
  OPTIONS_QUERY_KEY,
  'prototype-change-log',
]);

const isNotFound = (error: unknown) => isAxiosError(error) && error.response?.status === 404;

/** O cenário que a nota lê hoje: os dois CFOPs de contribuinte e o da linha de Exportação. */
const scenarioOfDraft = (draft: OperationDraft) => {
  const exportCode = draft.direction === 'saida' ? exportCfopOf(draft.special_cfops) : null;
  return { inside: draft.cfops.inside, outside: draft.cfops.outside, export: exportCode, export_enabled: !!exportCode };
};

export default function OperacaoDetail() {
  const { uuid } = useParams<{ uuid: string }>();
  const creating = !uuid;
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const { languageGB } = useLanguage();
  const shared = languageGB.operationFiscal;
  const D = languageGB.operationFiscalDetail;
  const T = languageGB.operationRecord;
  const FO = languageGB.fiscalOperations.operation.form;
  const kit = languageGB.fiscalKit;
  const GOV = languageGB.governance;

  const canEdit = can('natop_edit');
  const canCreate = can('natop_create');
  const canDelete = can('natop_delete');
  const tabErrorLabel = useTabErrorLabel();

  const detailQuery = useQuery({
    queryKey: [operationFiscalQueryKey.detail, uuid],
    queryFn: () => getOperationFiscal(uuid as string),
    enabled: !creating,
    retry: (failureCount, error) => !isNotFound(error) && failureCount < 2,
    refetchOnWindowFocus: false,
  });
  const detail = detailQuery.data ?? null;

  const optionsQuery = useQuery({
    queryKey: [OPTIONS_QUERY_KEY],
    queryFn: getOperationFiscalOptions,
    enabled: creating || !!detail,
    refetchOnWindowFocus: false,
  });
  const catalogs = useFiscalCatalogs(CODE_KINDS);
  const entries = catalogs.entries;

  const visibleTabs = creating ? OPERATION_FORM_TABS : OPERATION_TABS;
  const [mode, setMode] = useState<'view' | 'edit'>(creating || (searchParams.get('editar') === '1' && canEdit) ? 'edit' : 'view');
  const [tab, setTabState] = useState<OperationTab>(() => operationTabFromSlug(searchParams.get('aba'), visibleTabs));
  const [taxTab, setTaxTab] = useState<TaxationInnerTab>('defaults');
  const [draft, setDraft] = useState<OperationDraft | null>(creating ? blankOperationDraft() : null);
  const [errors, setErrors] = useState<OperationFormErrors>({});
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveKind, setSaveKind] = useState<SaveKind>('save');
  const [restoreFields, setRestoreFields] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [inUseOpen, setInUseOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (detail) setDraft(draftOfOperation(detail));
  }, [detail]);

  const setTab = (next: OperationTab) => {
    setTabState(next);
    setSearchParams(
      (current) => {
        current.set('aba', OPERATION_TAB_SLUG[next]);
        return current;
      },
      { replace: true }
    );
  };

  const editing = mode === 'edit' && !!draft && (creating || !!detail);
  const direction = draft?.direction ?? null;

  // Todos os Tipos (valem para entrada e saída).
  const typesQuery = useQuery({
    queryKey: [operationTypeQueryKey.options],
    queryFn: listOperationTypeOptions,
    enabled: editing,
    refetchOnWindowFocus: false,
  });
  const chosenType = (typesQuery.data ?? []).find((option) => option.uuid === draft?.operation_type_uuid);
  const type = chosenType ?? (detail?.operation_type?.uuid === draft?.operation_type_uuid ? detail?.operation_type : null) ?? null;
  const natureWarning =
    type && type.nature_direction && directionAgainstNature(type.nature_direction, direction)
      ? FO.typeNature.warning.replace('{type}', type.name).replace('{direction}', FO.typeNature.directions[type.nature_direction])
      : null;
  const typeLabel = (option: Pick<OperationTypeOption, 'name' | 'number'>) => (option.number ? `${option.number} - ${option.name}` : option.name);
  const typeChoices: Option[] = (typesQuery.data ?? []).map((option) => ({ value: option.uuid, label: typeLabel(option) }));
  const directionChoices: Option[] = OPERATION_DIRECTIONS.map((value) => ({ value, label: shared.directions[value] }));
  const statusChoices: Option[] = [
    { value: 'active', label: shared.status.active },
    { value: 'inactive', label: shared.status.inactive },
  ];
  const documentChoices = optionsOf(DOCUMENT_SITUATION_CODES, T.options.documentSituation);

  const categoriesQuery = useQuery({
    queryKey: [financialCategoryQueryKey.options],
    queryFn: listFinancialCategoryOptions,
    enabled: editing,
    refetchOnWindowFocus: false,
  });
  // As outras Operações do cliente: nome único (conferência da tela) e aviso de parecidas ao salvar.
  const intentQuery = useQuery({
    queryKey: [operationFiscalQueryKey.intentList, 'detail-check'],
    queryFn: () => listOperationsByIntent({}),
    enabled: editing || saveOpen,
    refetchOnWindowFocus: false,
  });
  const impactQuery = useQuery({
    queryKey: [operationFiscalQueryKey.impact, uuid],
    queryFn: () => getOperationImpact(uuid as string),
    enabled: saveOpen && !creating,
    refetchOnWindowFocus: false,
  });
  // Onda F10: a opção "Exigir segunda checagem" do Histórico de alterações (o aviso no diálogo de salvar).
  const settingsQuery = useQuery({
    queryKey: [changeLogF10QueryKey.settings],
    queryFn: getChangeLogSettings,
    enabled: saveOpen && !creating,
    refetchOnWindowFocus: false,
  });

  // Completude ao vivo na edição (C-10); em leitura, a que veio gravada.
  const issuers = optionsQuery.data?.issuers;
  const missing = useMemo(() => {
    if (!detail) return [];
    if (!editing || !draft || !draft.direction || !issuers) return detail.missing;
    const issuerUfs = [...new Map(issuers.map((issuer) => [issuer.uf, { uf: issuer.uf, regime: issuer.regime }])).values()];
    return operationMissing({
      direction: draft.direction,
      cfop: scenarioOfDraft(draft),
      finality: draft.finality,
      uf_rules: effectiveUfRules(draft.taxation, issuerUfs),
      issuer_ufs: issuerUfs,
    });
  }, [detail, editing, draft, issuers]);
  const missingTexts = missingLabels(missing, shared);

  // Cenário que o Cerne não emite: só aviso (a nota decide). Na edição, o do rascunho.
  const unsupported: UnsupportedReason | null = useMemo(() => {
    if (!editing || !draft) return detail?.unsupported ?? null;
    return (
      unsupportedCfopReason(draft.cfops.inside) ??
      unsupportedCfopReason(draft.cfops.outside) ??
      draft.taxation.map((row) => unsupportedTaxReason(row.values)).find(Boolean) ??
      null
    );
  }, [editing, draft, detail]);

  // ---- rascunho ----
  const patch = (change: Partial<OperationDraft>) => {
    setDraft((current) => (current ? { ...current, ...change } : current));
    if (hasOperationFormErrors(errors)) setErrors({});
  };

  /** Só na criação o Tipo e a direção sugerem valores de partida; depois, o que está gravado é da Operação. */
  function changeType(typeUuid: string | null) {
    if (!draft) return;
    const next = (typesQuery.data ?? []).find((option) => option.uuid === typeUuid);
    if (!creating || !next) {
      patch({ operation_type_uuid: typeUuid });
      return;
    }
    const isReturn = !!next.characteristics?.is_return;
    const base = suggestedSettings({ moves_stock: next.moves_stock, stock_with_third_party: next.stock_with_third_party, is_return: isReturn });
    patch({
      operation_type_uuid: typeUuid,
      settings: {
        ...draft.settings,
        stock_movement_code: base.stock_movement_code,
        stock_control_code: base.stock_control_code,
        requires_invoice_link: base.requires_invoice_link,
      },
      financial_tax: { ...draft.financial_tax, apportions_source: isReturn },
    });
  }

  function changeDirection(value: OperationDirection | null) {
    if (!draft) return;
    if (!creating || !value) {
      patch({ direction: value });
      return;
    }
    const base = suggestedFinancialTax(value, true);
    patch({
      direction: value,
      financial_tax: {
        ...draft.financial_tax,
        generates_payable: base.generates_payable,
        generates_receivable: base.generates_receivable,
        tax_direction: value === 'entrada' ? 'E' : 'S',
      },
    });
  }

  function startEdit() {
    if (detail) setDraft(draftOfOperation(detail));
    setErrors({});
    // Edita na aba em que está (Onde é usada e Histórico não têm campo: volta para a primeira).
    if (!OPERATION_FORM_TABS.includes(tab)) setTab('settings');
    setMode('edit');
  }

  function cancel() {
    if (creating) {
      navigate(OPERATIONS_ROUTE);
      return;
    }
    if (detail) setDraft(draftOfOperation(detail));
    setErrors({});
    setMode('view');
  }

  /** Mostra os erros e abre a primeira aba com erro, na ordem das abas (erro da Identificação fica à vista). */
  function showErrors(found: OperationFormErrors) {
    setErrors(found);
    const keys = Object.keys(found);
    if (keys.some((key) => operationErrorTab(key) === null)) return;
    const first = OPERATION_FORM_TABS.find((candidate) => keys.some((key) => operationErrorTab(key) === candidate));
    if (!first) return;
    setTab(first);
    if (first === 'taxation') {
      setTaxTab(keys.some((key) => operationErrorTab(key) === 'taxation' && key.includes('.default.')) ? 'defaults' : 'byUf');
    }
  }

  const saveTitle = {
    save: D.save.title,
    create: T.save.createTitle,
    activate: D.save.titleActivate,
    deactivate: D.save.titleDeactivate,
    restore: D.save.titleRestore,
  };

  function startSave() {
    if (!draft) return;
    const found = operationFormErrors(
      draft,
      { other_names: (intentQuery.data ?? []).filter((row) => row.uuid !== uuid).map((row) => row.name), entries },
      {
        nameRequired: shared.errors.nameRequired,
        nameTaken: shared.errors.nameTaken,
        directionRequired: FO.validation.directionRequired,
        record: T.validation,
        codeProblems: kit.codeSelect.problems,
      }
    );
    if (hasOperationFormErrors(found)) {
      showErrors(found);
      toaster.error({ title: creating ? T.save.createTitle : D.save.title, description: shared.errors.fixBefore });
      return;
    }
    if (detail && JSON.stringify(operationPayload(draftOfOperation(detail))) === JSON.stringify(operationPayload(draft))) {
      setMode('view');
      return;
    }
    setSaveKind(creating ? 'create' : 'save');
    setSaveOpen(true);
  }

  function toggleEnabled() {
    if (!detail) return;
    setDraft({ ...draftOfOperation(detail), is_enabled: !detail.is_enabled });
    setSaveKind(detail.is_enabled ? 'deactivate' : 'activate');
    setSaveOpen(true);
  }

  function openRestore(fields: string[]) {
    setRestoreFields(fields);
    setCompareOpen(false);
    setSaveKind('restore');
    setSaveOpen(true);
  }

  function closeSave() {
    setSaveOpen(false);
    // Ativar, desativar ou restaurar pela leitura não deixa rascunho para trás.
    if (mode === 'view' && detail) setDraft(draftOfOperation(detail));
  }

  async function refresh() {
    await queryClient.invalidateQueries({ predicate: (query) => REFRESH_KEYS.has(String(query.queryKey[0])) });
  }

  async function confirmSave(input: { reason: string | null; effective_from: string }): Promise<string | null> {
    if (!draft) return null;
    try {
      if (saveKind === 'create') {
        const created = await createOperationFiscal({ operation: operationPayload(draft), ...input });
        toaster.success({ title: T.save.createdToast });
        setSaveOpen(false);
        await refresh();
        navigate(`${OPERATIONS_ROUTE}/${created.uuid}`, { replace: true });
        return null;
      }
      if (!detail) return null;
      let pending = false;
      if (saveKind === 'restore') {
        await restoreOperationDefaults(detail.uuid, input);
      } else {
        const saved = await saveOperationFiscal(detail.uuid, { operation: operationPayload(draft), ...input });
        pending = !!saved.pending_change;
      }
      // Onda F10 (ESP-04, regra 7): com a segunda checagem ligada, a alteração espera outro responsável aprovar.
      if (pending) {
        toaster.success({ title: GOV.operationSave.pendingToast, description: GOV.operationSave.pendingDescription });
      } else {
        toaster.success({
          title: saveKind === 'restore' ? D.save.restoredToast : D.save.savedToast,
          description: D.save.savedDescription.replace('{date}', ymdToBr(input.effective_from)),
        });
      }
      setSaveOpen(false);
      setErrors({});
      setMode('view');
      await refresh();
      return null;
    } catch (err) {
      // Recusa do servidor: no campo (na edição) e no rodapé do diálogo.
      const fieldErrors = serverFieldErrors(err);
      if (mode === 'edit' && Object.keys(fieldErrors).length) showErrors(fieldErrors);
      return extractApiErrorMessage(err) ?? shared.errors.fixBefore;
    }
  }

  // ---- excluir ----
  const inUse = !!detail && (detail.usage_90d > 0 || detail.draft_invoices > 0);

  async function confirmDelete() {
    if (!detail) return;
    setDeleting(true);
    try {
      await deleteOperationFiscal(detail.uuid);
      toaster.success({ title: D.delete.deletedToast });
      setDeleteOpen(false);
      await queryClient.invalidateQueries({ predicate: (query) => REFRESH_KEYS.has(String(query.queryKey[0])) && query.queryKey[0] !== operationFiscalQueryKey.detail });
      navigate(OPERATIONS_ROUTE);
    } catch (err) {
      setDeleteOpen(false);
      toaster.error({ title: D.delete.title, description: extractApiErrorMessage(err) ?? shared.errors.inUse });
    } finally {
      setDeleting(false);
    }
  }

  // ---- diálogo de gravação (C-03 e motivo) ----
  const impact = impactQuery.data;
  const saveImpact: ImpactItem[] = impact
    ? [
        { key: 'drafts', label: countLabel(impact.drafts, D.save.impact.draftsOne, D.save.impact.draftsMany), count: impact.drafts, to: impact.draft_link ?? undefined },
        { key: 'messages', label: countLabel(impact.messages, D.save.impact.messagesOne, D.save.impact.messagesMany), count: impact.messages },
      ].filter((item) => item.count > 0)
    : [];

  // Operações parecidas (mesmo tipo, direção e CFOP principal), ativas: aviso que sugere reutilizar.
  const similar = useMemo(() => {
    if (!draft || !draft.is_enabled || saveKind === 'deactivate' || saveKind === 'restore') return [];
    return findSimilarOperations(
      { uuid: uuid ?? '', operation_type_uuid: draft.operation_type_uuid, direction: draft.direction, cfop: mainCfop(scenarioOfDraft(draft)) },
      (intentQuery.data ?? []).map(similarCandidateOf)
    );
  }, [uuid, draft, saveKind, intentQuery.data]);

  const similarWarning =
    saveKind === 'restore'
      ? D.compare.restoreWarning.replace('{fields}', joinNames(restoreFields))
      : similar.length === 1
        ? D.save.similarOne.replace('{names}', similar[0].name)
        : similar.length > 1
          ? D.save.similarMany.replace('{count}', String(similar.length)).replace('{names}', joinNames(similar.map((op) => op.name)))
          : undefined;
  const pendingWarning =
    saveKind !== 'restore' && settingsQuery.data && secondCheckApplies(settingsQuery.data, 'operation') ? GOV.operationSave.pendingWarning : undefined;
  // Decisão "A" (19/12/2026): ao salvar, o aviso da direção contrária ao Tipo volta no diálogo e não impede gravar.
  const natureSaveWarning = (saveKind === 'save' || saveKind === 'create') && natureWarning ? `${FO.typeNature.savedTitle}: ${natureWarning}` : undefined;
  const saveWarning = [natureSaveWarning, pendingWarning, similarWarning].filter(Boolean).join(' ') || undefined;

  // ---- Identificação ----
  function identificationItems(current: OperationFiscalDetail): DetailItem[] {
    return [
      { itemKey: 'code', label: T.fields.code, value: current.code },
      { itemKey: 'name', label: T.fields.name, value: current.name },
      {
        itemKey: 'document',
        label: T.fields.documentType,
        hint: T.notUsed,
        value: documentChoices.find((option) => option.value === current.document_situation_code)?.label ?? D.empty.value,
      },
      {
        itemKey: 'type',
        label: T.fields.operationType,
        hint: T.hints.operationType,
        value: current.operation_type ? <RecordLink to={`${OPERATION_TYPES_ROUTE}/${current.operation_type.uuid}`} label={current.operation_type.name} /> : D.empty.value,
      },
      { itemKey: 'finality', label: T.fields.finality, value: codeText(entries, 'finalidade_nfe', current.finality, D.empty.value) },
      { itemKey: 'direction', label: T.fields.direction, hint: T.hints.direction, value: current.direction ? shared.directions[current.direction] : D.empty.value },
      { itemKey: 'status', label: T.fields.status, value: <OperationStatusTag enabled={current.is_enabled} text={shared} /> },
      originItem(current),
    ];
  }

  /** De qual modelo a Operação nasceu (só leitura, nos dois modos). */
  function originItem(current: OperationFiscalDetail): DetailItem {
    const template = current.template;
    const validated = template?.validated_by
      ? shared.validatedBy.replace('{name}', template.validated_by.name).replace('{date}', isoToBr(template.validated_by.at))
      : shared.notValidated;
    return {
      itemKey: 'origin',
      label: T.fields.origin,
      hint: template ? `${shared.packageDefault} · ${validated}. ${D.hints.origin}` : D.hints.origin,
      value: (
        <Flex align="center" gap={2} wrap="wrap">
          <Badge label={shared.originKind[current.origin_kind]} variant="neutral" />
          {template?.name}
        </Flex>
      ),
    };
  }

  const identification = draft && (
    <FormSection title={T.blocks.identification}>
      {editing ? (
        <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} gap={4} alignItems="start">
          <InputReadOnly label={T.fields.code} value={detail?.code ?? ''} tooltip={creating ? T.hints.code : undefined} />
          <Box gridColumn={{ lg: 'span 2' }}>
            <Input
              name="name"
              label={T.fields.name}
              tooltip={D.hints.name}
              placeholder={D.placeholders.name}
              helperText={T.counter.replace('{n}', String(draft.name.length)).replace('{max}', String(NAME_LIMIT))}
              isRequired
              maxLength={NAME_LIMIT}
              value={draft.name}
              onChange={(event) => patch({ name: event.target.value })}
              error={errors.name}
            />
          </Box>
          <Select
            name="document_situation_code"
            label={T.fields.documentType}
            ariaLabel={T.fields.documentType}
            tooltip={T.notUsed}
            isRequired
            noClearable
            options={documentChoices}
            value={documentChoices.find((option) => option.value === draft.document_situation_code) ?? null}
            onChange={(selected: Option | null) => patch({ document_situation_code: String(selected?.value ?? '') })}
            error={errors.document_situation_code}
          />
          <Select
            name="operation_type_uuid"
            label={T.fields.operationType}
            ariaLabel={T.fields.operationType}
            tooltip={creating ? T.hints.operationType : T.hints.operationTypeLocked}
            placeholder={FO.placeholders.operationType}
            isRequired
            noClearable
            options={typeChoices}
            loading={typesQuery.isLoading}
            value={typeChoices.find((option) => option.value === draft.operation_type_uuid) ?? (type ? { value: type.uuid, label: type.name } : null)}
            onChange={(selected: Option | null) => changeType(selected ? String(selected.value) : draft.operation_type_uuid)}
            error={errors.operation_type_uuid}
          />
          <FiscalCodeSelect
            name="finality"
            label={T.fields.finality}
            kind="finalidade_nfe"
            entries={entries}
            value={draft.finality}
            onChange={(code) => patch({ finality: code })}
            error={errors.finality}
            loading={catalogs.loading}
          />
          <Stack gap={2}>
            <Select
              name="direction"
              label={T.fields.direction}
              ariaLabel={T.fields.direction}
              tooltip={T.hints.direction}
              placeholder={FO.placeholders.direction}
              isRequired
              noClearable
              options={directionChoices}
              value={directionChoices.find((option) => option.value === draft.direction) ?? null}
              onChange={(selected: Option | null) => changeDirection((selected?.value ?? null) as OperationDirection | null)}
              error={errors.direction}
            />
            {natureWarning && <BlockNotice mt={0} tone="warn" reason={natureWarning} />}
          </Stack>
          <Select
            name="is_enabled"
            label={T.fields.status}
            ariaLabel={T.fields.status}
            noClearable
            options={statusChoices}
            value={statusChoices[draft.is_enabled ? 0 : 1]}
            onChange={(selected: Option | null) => patch({ is_enabled: selected?.value !== 'inactive' })}
          />
          {detail?.template && (
            <Box gridColumn={{ lg: 'span 4' }}>
              <DetailGrid columns={{ base: 1 }} items={[originItem(detail)]} />
            </Box>
          )}
        </SimpleGrid>
      ) : (
        <Stack gap={4}>
          {detail && <DetailGrid columns={{ base: 1, md: 2, lg: 4 }} items={identificationItems(detail)} />}
          {natureWarning && <BlockNotice mt={0} tone="warn" reason={natureWarning} />}
        </Stack>
      )}
    </FormSection>
  );

  // ---- abas ----
  const errorCount = (wanted: OperationTab) => (editing ? Object.keys(errors).filter((key) => operationErrorTab(key) === wanted).length : 0);
  const tabs: RecordTab[] = visibleTabs.map((value) => ({ value, label: T.tabs[value], errorCount: errorCount(value) }));

  const savedCategory = detail?.financial_category;
  const categories: Option[] = (categoriesQuery.data ?? []).map((category) => ({ value: category.uuid, label: category.name }));
  if (savedCategory && !categories.some((option) => option.value === savedCategory.uuid)) categories.push({ value: savedCategory.uuid, label: savedCategory.name });

  const tabContent = (current: OperationDraft): Record<OperationTab, ReactNode> => {
    const common: OperationTabProps = { editing, draft: current, onChange: patch, errors, entries, entriesLoading: catalogs.loading };
    return {
      settings: <SettingsTab {...common} />,
      financialTax: <FinancialTaxTab {...common} categories={categories} categoriesLoading={categoriesQuery.isLoading} />,
      cfop: <CfopTab {...common} />,
      pisCofins: <PisCofinsTab {...common} />,
      messages: (
        <MessagesTab
          {...common}
          options={optionsQuery.data}
          optionsLoading={optionsQuery.isLoading}
          action={
            !editing && detail && canEdit ? (
              <Box>
                <Button title={D.actions.newMessage} variant="secondary" type="button" onClick={() => navigate(`${NOTE_MESSAGES_ROUTE}/novo?operacao=${detail.uuid}`)} />
              </Box>
            ) : undefined
          }
        />
      ),
      taxation: (
        <TaxationTab
          {...common}
          inner={taxTab}
          onInnerChange={setTaxTab}
          unsupportedReason={unsupported ? shared.unsupported.reasons[unsupported] : undefined}
          preview={
            !editing && detail ? (
              <OperationPreviewPanel detail={detail} options={optionsQuery.data} optionsLoading={optionsQuery.isLoading} entries={entries} shared={shared} text={D} />
            ) : undefined
          }
        />
      ),
      usage: detail && <OperationUsageTab detail={detail} />,
      history: detail && <RecordHistory area="operation" recordUuid={detail.uuid} fieldLabels={operationHistoryLabels(ALL_UFS, shared)} />,
    };
  };

  // ---- cabeçalho e rodapé (padrão de ficha do kit) ----
  const header = (
    <RecordHeader
      eyebrow={detail ? T.code.replace('{code}', detail.code) : undefined}
      title={(editing ? draft?.name.trim() : '') || detail?.name || T.newTitle}
      status={detail ? <OperationStatusTag enabled={detail.is_enabled} text={shared} /> : undefined}
      items={
        detail
          ? [
              { key: 'type', label: T.fields.operationType, value: detail.operation_type?.name ?? D.empty.value },
              { key: 'direction', label: T.fields.direction, value: detail.direction ? shared.directions[detail.direction] : D.empty.value },
              { key: 'cfop', label: T.tabs.cfop, value: detail.cfops.inside ?? D.empty.value },
            ]
          : []
      }
      aside={
        detail ? (
          <>
            <HeaderStat label={kit.record.completeness}>
              {/* Na Operação a completude é indicativa: "Recomendado", não barra a nota (PF5-3). */}
              <CompletenessIndicator level="recommended" missing={missingTexts} loading={catalogs.loading && editing} />
            </HeaderStat>
            <RecordLastChange area="operation" recordUuid={detail.uuid} />
          </>
        ) : undefined
      }
    />
  );

  const footer = (creating || detail) && (
    <ActionFooter>
      {editing || !detail ? (
        <>
          <Button title={D.actions.cancel} variant="secondary" type="button" onClick={cancel} />
          {(!creating || canCreate) && <Button title={D.actions.save} type="button" onClick={startSave} />}
        </>
      ) : (
        <>
          {canDelete && (
            <Button title={D.actions.delete} variant="outline_danger" type="button" onClick={() => (inUse ? setInUseOpen(true) : setDeleteOpen(true))} />
          )}
          {detail.template && <Button title={D.actions.compare} variant="ghost" type="button" onClick={() => setCompareOpen(true)} />}
          {canEdit && <Button title={detail.is_enabled ? D.actions.deactivate : D.actions.activate} variant="secondary" type="button" onClick={toggleEnabled} />}
          {canEdit && <Button title={D.actions.edit} type="button" onClick={startEdit} />}
        </>
      )}
    </ActionFooter>
  );

  const notFound = detailQuery.isError && isNotFound(detailQuery.error);
  const contents = draft && (creating || detail) ? tabContent(draft) : null;

  return (
    <FormContainer title={creating ? T.newTitle : shared.pageTitle} fullBleed footer={footer || undefined}>
      <Box h="100%" overflowY="auto" px={5} pb={8} data-testid="operation-record">
        {!creating && detailQuery.isLoading && (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        )}
        {notFound && (
          <Box pt={4}>
            <BlockNotice reason={shared.errors.notFound} nextStep={D.errors.notFoundNextStep} action={{ label: D.actions.back, to: OPERATIONS_ROUTE }} mt={0} />
          </Box>
        )}
        {detailQuery.isError && !notFound && (
          <Box pt={4}>
            <QueryErrorState error={detailQuery.error} onRetry={() => detailQuery.refetch()} isRetrying={detailQuery.isFetching} />
          </Box>
        )}

        {contents && (
          <>
            {header}
            <Box pt={4}>{identification}</Box>
            <Tabs.Root value={tab} onValueChange={(details: { value: string }) => setTab(details.value as OperationTab)} variant="outline" aria-label={T.ariaTabs}>
              <RecordTabList tabs={tabs} errorLabel={tabErrorLabel} />
              {visibleTabs.map((value) => (
                <Tabs.Content key={value} value={value}>
                  <Box pt={4}>{contents[value]}</Box>
                </Tabs.Content>
              ))}
            </Tabs.Root>
          </>
        )}
      </Box>

      <ChangeSaveDialog
        isOpen={saveOpen}
        onClose={closeSave}
        area="operation"
        title={saveTitle[saveKind]}
        confirmLabel={D.save.confirm}
        cancelLabel={D.actions.cancel}
        impact={saveImpact}
        impactLoading={!creating && impactQuery.isLoading}
        effectiveDate={false}
        warning={saveWarning}
        onConfirm={confirmSave}
      />

      {detail && (
        <OperationCompareDialog
          isOpen={compareOpen}
          onClose={() => setCompareOpen(false)}
          operationUuid={detail.uuid}
          canRestore={canEdit}
          onRestore={openRestore}
          shared={shared}
          text={D}
        />
      )}

      {detail && (
        <ProportionalConfirmDialog
          isOpen={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          onConfirm={confirmDelete}
          action="delete_operation"
          title={D.delete.title}
          description={D.delete.description.replace('{name}', detail.name)}
          confirmLabel={D.delete.confirm}
          destructive
          loading={deleting}
        />
      )}

      {detail && (
        <CustomDialog
          isOpen={inUseOpen}
          onClose={() => setInUseOpen(false)}
          title={D.delete.inUseTitle}
          size="sm"
          footer={<Button title={D.actions.close} variant="secondary" type="button" onClick={() => setInUseOpen(false)} />}
        >
          <BlockNotice
            reason={shared.errors.inUse}
            action={
              canEdit && detail.is_enabled
                ? {
                    label: D.actions.deactivate,
                    onClick: () => {
                      setInUseOpen(false);
                      toggleEnabled();
                    },
                  }
                : undefined
            }
            mt={0}
          />
        </CustomDialog>
      )}
    </FormContainer>
  );
}
