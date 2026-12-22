// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperacaoDetail.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — detalhe da OPERAÇÃO completa
// (T-06; ESP-08, regras 1 a 13, aceites 1 a 6, 9 e 13; ESP-02, aceites 2 e 3; ESP-03, aceite 2; ESP-04, aceites 2
// a 4; H-07, H-12, H-13). Rota /cadastros-base/operacoes/:uuid, só com `FISCAL_PROTOTYPE` (a criação, em /novo,
// continua no formulário que nasce do modelo).
//   - abre em LEITURA; "Editar", "Desativar/Ativar" e "Restaurar padrão" só com `natop_edit`; "Excluir" só com
//     `natop_delete` (Contador e Faturista ficam em leitura). "Comparar com o modelo" é leitura;
//   - abas Dados e Histórico (C-04, área `operation`, com os moldes por UF `tax.{UF}.{campo}` e `uf_rule.{UF}`);
//   - seções, nesta ordem: Identificação; CFOP do cenário; O que esta Operação faz; Produtos permitidos e compra;
//     Tributação (C-14, com a frase da ordem, padrão por regime, regras por UF, exceções e a prévia de um item);
//     Mensagens da nota (sempre à vista); Onde é usada;
//   - salvar: conferência pura (`operationFiscalForm.ts`, as mesmas frases do simulador), erro no campo visível,
//     depois o `ChangeSaveDialog` (impacto C-03 com notas em digitação, exceções e mensagens; vigência C-15;
//     motivo) e o aviso de Operações parecidas (não bloqueia; premissa PF5-19). Sucesso: "vale para notas a
//     partir de {data}". Recusa do servidor: no campo e no rodapé do diálogo;
//   - excluir só sem uso (C-05 simples); com uso, aviso C-16 que oferece Desativar;
//   - a reforma tributária da Operação fica de fora até a Q-07 (premissa PF5-14);
//   - onda F10 (03/12/2026; ESP-04, regra 7): com "Exigir segunda checagem" ligada, salvar, ativar e desativar vão
//     para "Aguardando aprovação" (o diálogo avisa; o aviso de sucesso diz que espera outro responsável) e a
//     Operação não muda até a aprovação; "Restaurar o padrão" grava direto (premissa PF10-2).
//   - ajustes fiscais de 18–21/12/2026 (decisões 22, 2-B e "A" do dono, como o front oficial): Entrada/Saída é da
//     Operação, sempre editável e obrigatória; o Tipo se troca na edição, com TODOS os tipos (sem filtro por direção);
//     quando a direção contraria a natureza do Tipo, aviso amarelo logo abaixo de Entrada/Saída (também na leitura) e
//     o mesmo aviso no diálogo de salvar, que não impede gravar. Decisão de UX (21/12/2026): ficam os dois avisos — o do
//     campo enquanto a pessoa escolhe e o do diálogo como última conferência (ela pode ter rolado a ficha), na mesma
//     faixa de aviso do diálogo, sem janela a mais. "Tipos de produto aceitos" saiu de "Produtos permitidos e compra"
//     (o Tipo não tem mais).
// -----------------------------------------------------------------------------

import { type ReactNode, useEffect, useMemo, useState } from 'react';

import { Box, Flex, SimpleGrid, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { DetailGrid, type DetailItem } from '@/components/Form/DetailGrid';
import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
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
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { mainCfop, sanitizeCfopScenario, type CfopScenario } from '@/utils/cfopScenario';
import { secondCheckApplies } from '@/utils/changeLogRules';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import type { FiscalCodeKind, TaxRegime } from '@/utils/fiscalCodeRules';
import { pickRegimeFields, type TaxValues } from '@/utils/taxPrecedence';

import { changeLogF10QueryKey, getChangeLogSettings } from '@/pages/Fiscal/prototype/changeLogService';
import { HeaderStat, RecordLastChange, useTabErrorLabel } from '@/pages/Fiscal/prototype/recordSheet';
import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import { NOTE_MESSAGES_ROUTE } from '@/pages/Fiscal/prototype/noteMessageService';
import {
  deleteOperationFiscal,
  getOperationFiscal,
  getOperationFiscalOptions,
  getOperationImpact,
  listOperationsByIntent,
  type OperationFiscalDetail,
  type OperationFiscalEditable,
  operationFiscalQueryKey,
  restoreOperationDefaults,
  saveOperationFiscal,
} from '@/pages/Fiscal/prototype/operationFiscalService';
import { useFiscalCatalogs } from '@/pages/Fiscal/prototype/productFiscalService';
import { RecordHistory } from '@/pages/Fiscal/prototype/RecordHistory';

import type { Option } from '@/@types/option';

import { financialCategoryQueryKey, listFinancialCategoryOptions } from '../financialCategories';
import {
  effectSentences,
  operationMissing,
  type UnsupportedReason,
  unsupportedCfopReason,
  unsupportedTaxReason,
} from '../operationFiscalRules';
import {
  acceptsDefaultCategory,
  directionAgainstNature,
  isPurchaseType,
  linkLines,
  OPERATION_DIRECTIONS,
  type OperationDirection,
} from '../operationRules';
import {
  listOperationTypeOptions,
  OPERATION_TYPES_ROUTE,
  OPERATIONS_ROUTE,
  operationQueryKey,
  operationTypeQueryKey,
} from '../operationService';
import { OperationLink, purchaseUseText } from '../OperationTypeFacts';
import { findSimilarOperations } from '../similarOperations';
import { hasOperationFormErrors, operationFormErrors, type OperationFormErrors, sanitizeRuleValues } from './operationFiscalForm';
import { OperationCfopFields } from './OperationCfopFields';
import { OperationCompareDialog } from './OperationCompareDialog';
import {
  codeText,
  isoToBr,
  operationHistoryLabels,
  OperationStatusTag,
  RecordLink,
  serverFieldErrors,
  ymdToBr,
} from './OperationDetailView';
import { joinNames, missingLabels, similarCandidateOf } from './OperationListRules';
import { OperationPreviewPanel } from './OperationPreviewPanel';
import { OperationTaxationSection, type OperationTaxationRuleDraft, type OperationTaxationTab } from './OperationTaxationSection';

/**
 * Abas da ficha (07/12/2026; padrão do kit, `RecordHeader` + `RecordTabList`): Dados (identificação, o que faz,
 * produtos e compra) · CFOP do cenário · Tributação · Mensagens da nota · Onde é usada · Histórico.
 */
type Tab = 'data' | 'cfop' | 'taxation' | 'messages' | 'usage' | 'history';
/** A aba do campo com erro (chaves de `operationFiscalForm.ts`: `tax.<UF>.<campo>`, `cfop.<campo>`, o resto em Dados). */
const errorTab = (key: string): Tab => (key.startsWith('tax.') ? 'taxation' : key.startsWith('cfop.') ? 'cfop' : 'data');
type SaveKind = 'save' | 'activate' | 'deactivate' | 'restore';

const CODE_KINDS: readonly FiscalCodeKind[] = ['cfop', 'finalidade_nfe', 'cst_icms', 'csosn', 'cst_pis_cofins', 'cst_ipi'];
const OPTIONS_QUERY_KEY = 'prototype-operation-fiscal-options';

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

interface OperationDraft {
  name: string;
  description: string;
  is_enabled: boolean;
  /** 19/12/2026: obrigatória e sempre editável. */
  direction: OperationDirection | null;
  operation_type_uuid: string | null;
  finality: string | null;
  cfop: CfopScenario;
  financial_category_uuid: string | null;
  requires_purchase_order: boolean;
  rules: Record<string, OperationTaxationRuleDraft>;
  message_uuids: string[];
}

const filled = (value: unknown) => value !== null && value !== undefined && String(value).trim() !== '';
const isNotFound = (error: unknown) => isAxiosError(error) && error.response?.status === 404;

function draftOf(detail: OperationFiscalDetail): OperationDraft {
  return {
    name: detail.name,
    description: detail.description ?? '',
    is_enabled: detail.is_enabled,
    direction: detail.direction,
    operation_type_uuid: detail.operation_type?.uuid ?? null,
    finality: detail.finality,
    cfop: { ...detail.cfop },
    financial_category_uuid: detail.financial_category?.uuid ?? null,
    requires_purchase_order: detail.requires_purchase_order,
    rules: Object.fromEntries(detail.uf_rules.map((rule) => [rule.uf, { enabled: rule.values !== null, values: { ...(rule.values ?? {}) } }])),
    message_uuids: detail.messages.map((message) => message.uuid),
  };
}

const regimeOfUf = (detail: OperationFiscalDetail, uf: string): TaxRegime => detail.uf_rules.find((rule) => rule.uf === uf)?.regime ?? 'normal';

/** O que vai para a gravação: só os campos que valem (cenário da direção, campos do regime, regras ligadas). */
function payloadOf(draft: OperationDraft, detail: OperationFiscalDetail): OperationFiscalEditable {
  return {
    name: draft.name.trim(),
    description: draft.description.trim() || null,
    is_enabled: draft.is_enabled,
    ...(draft.direction ? { direction: draft.direction } : {}),
    ...(draft.operation_type_uuid ? { operation_type_uuid: draft.operation_type_uuid } : {}),
    finality: draft.finality || null,
    cfop: draft.direction ? sanitizeCfopScenario(draft.cfop, draft.direction) : draft.cfop,
    financial_category_uuid: draft.financial_category_uuid,
    requires_purchase_order: draft.requires_purchase_order,
    uf_rules: Object.entries(draft.rules)
      .filter(([, rule]) => rule.enabled)
      .map(([uf, rule]) => ({ uf, values: sanitizeRuleValues(regimeOfUf(detail, uf), rule.values) }))
      .sort((a, b) => a.uf.localeCompare(b.uf)),
    message_uuids: [...draft.message_uuids].sort(),
  };
}

/** Motivo de cenário não suportado que vem do modelo (não sai do CFOP nem da tributação gravados). */
function declaredUnsupported(detail: OperationFiscalDetail): UnsupportedReason | null {
  const derived =
    unsupportedCfopReason(detail.cfop.inside) ??
    unsupportedCfopReason(detail.cfop.outside) ??
    detail.uf_rules.map((rule) => unsupportedTaxReason(rule.values)).find(Boolean) ??
    null;
  return derived ? null : detail.unsupported;
}

export default function OperacaoDetail() {
  const { uuid } = useParams<{ uuid: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const { languageGB } = useLanguage();
  const shared = languageGB.operationFiscal;
  const D = languageGB.operationFiscalDetail;
  const kit = languageGB.fiscalKit;
  const GOV = languageGB.governance;
  const typeOptions = languageGB.fiscalOperations.options;
  const S = D.sections;
  const F = D.fields;
  const H = D.hints;

  const canEdit = can('natop_edit');
  const canDelete = can('natop_delete');
  const tabErrorLabel = useTabErrorLabel();

  const detailQuery = useQuery({
    queryKey: [operationFiscalQueryKey.detail, uuid],
    queryFn: () => getOperationFiscal(uuid as string),
    enabled: !!uuid,
    retry: (failureCount, error) => !isNotFound(error) && failureCount < 2,
    refetchOnWindowFocus: false,
  });
  const detail = detailQuery.data ?? null;
  const FO = languageGB.fiscalOperations.operation.form;

  const optionsQuery = useQuery({
    queryKey: [OPTIONS_QUERY_KEY],
    queryFn: getOperationFiscalOptions,
    enabled: !!detail,
    refetchOnWindowFocus: false,
  });
  const catalogs = useFiscalCatalogs(CODE_KINDS);

  const [mode, setMode] = useState<'view' | 'edit'>(searchParams.get('editar') === '1' && canEdit ? 'edit' : 'view');
  const [tab, setTab] = useState<Tab>('data');
  const [taxTab, setTaxTab] = useState<OperationTaxationTab>('regime');
  const [draft, setDraft] = useState<OperationDraft | null>(null);
  const [errors, setErrors] = useState<OperationFormErrors>({});
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveKind, setSaveKind] = useState<SaveKind>('save');
  const [restoreFields, setRestoreFields] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [inUseOpen, setInUseOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (detail) setDraft(draftOf(detail));
  }, [detail]);

  const editing = mode === 'edit' && !!draft && !!detail;

  // 19/12/2026: todos os Tipos (sem filtro por direção) para a troca na edição.
  const typeOptionsQuery = useQuery({
    queryKey: [operationTypeQueryKey.options],
    queryFn: listOperationTypeOptions,
    enabled: editing,
    refetchOnWindowFocus: false,
  });
  const editedType = editing ? (typeOptionsQuery.data ?? []).find((option) => option.uuid === draft?.operation_type_uuid) : undefined;
  const type = editedType ?? detail?.operation_type ?? null;
  const direction = (editing ? draft?.direction : detail?.direction) ?? null;
  const operationRule = type && direction ? { direction, purchase_use: type.purchase_use, generates_financial: !!detail?.generates_financial } : null;
  const showCategory = !!operationRule && acceptsDefaultCategory(operationRule);
  const showPurchaseOrder = !!operationRule && isPurchaseType(operationRule);
  // Decisão "A" (19/12/2026): a direção contraria a natureza do Tipo? Só aviso, nunca bloqueia.
  const natureWarning =
    type && type.nature_direction && directionAgainstNature(type.nature_direction, direction)
      ? FO.typeNature.warning.replace('{type}', type.name).replace('{direction}', FO.typeNature.directions[type.nature_direction])
      : null;
  const typeChoices: Option[] = (typeOptionsQuery.data ?? []).map((option) => ({ value: option.uuid, label: option.name }));
  const directionChoices: Option[] = OPERATION_DIRECTIONS.map((value) => ({ value, label: shared.directions[value] }));

  const categoriesQuery = useQuery({
    queryKey: [financialCategoryQueryKey.options],
    queryFn: listFinancialCategoryOptions,
    enabled: editing && showCategory,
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
    enabled: saveOpen && !!uuid,
    refetchOnWindowFocus: false,
  });
  // Onda F10: a opção "Exigir segunda checagem" do Histórico de alterações (o aviso no diálogo de salvar).
  const settingsQuery = useQuery({
    queryKey: [changeLogF10QueryKey.settings],
    queryFn: getChangeLogSettings,
    enabled: saveOpen,
    refetchOnWindowFocus: false,
  });

  const enabledRules = useMemo(
    () => (draft && detail ? Object.entries(draft.rules).filter(([, rule]) => rule.enabled).map(([uf, rule]) => ({ uf, regime: regimeOfUf(detail, uf), values: rule.values })) : []),
    [draft, detail]
  );

  // Completude ao vivo na edição (C-10); em leitura, a que veio gravada.
  const missing = useMemo(() => {
    if (!detail) return [];
    if (!editing || !draft || !direction) return detail.missing;
    return operationMissing({
      direction,
      cfop: draft.cfop,
      finality: draft.finality,
      uf_rules: enabledRules,
      issuer_ufs: detail.uf_rules.map((rule) => ({ uf: rule.uf, regime: rule.regime })),
    });
  }, [detail, editing, draft, direction, enabledRules]);
  const missingTexts = missingLabels(missing, shared);

  // Cenário não suportado: na edição, o do rascunho (e o que vem do modelo); em leitura, o gravado.
  const unsupported: UnsupportedReason | null = useMemo(() => {
    if (!detail) return null;
    if (!editing || !draft) return detail.unsupported;
    return (
      unsupportedCfopReason(draft.cfop.inside) ??
      unsupportedCfopReason(draft.cfop.outside) ??
      enabledRules.map((rule) => unsupportedTaxReason(rule.values)).find(Boolean) ??
      declaredUnsupported(detail)
    );
  }, [detail, editing, draft, enabledRules]);

  // ---- rascunho ----
  const patch = (change: Partial<OperationDraft>) => {
    setDraft((current) => (current ? { ...current, ...change } : current));
    if (hasOperationFormErrors(errors)) setErrors({});
  };

  const setRule = (uf: string, rule: OperationTaxationRuleDraft) => {
    if (!draft || !detail) return;
    const previous = draft.rules[uf];
    let next = rule;
    // Ligar a regra de uma UF sem valores: nasce do padrão do regime do modelo (premissa PF5-2).
    if (rule.enabled && !previous?.enabled && !Object.values(rule.values).some(filled)) {
      const regime = regimeOfUf(detail, uf);
      const seed = pickRegimeFields(regime, detail.regime_defaults[regime] ?? {});
      next = { enabled: true, values: Object.fromEntries(Object.entries(seed).filter(([, value]) => filled(value))) as TaxValues };
    }
    patch({ rules: { ...draft.rules, [uf]: next } });
  };

  function startEdit() {
    if (detail) setDraft(draftOf(detail));
    setErrors({});
    // Edita na aba em que está (Histórico e Onde é usada não têm campo: volta para Dados).
    if (tab === 'history' || tab === 'usage') setTab('data');
    // Na edição, o que se muda são as regras por UF (o padrão por regime é do modelo).
    setTaxTab('ufRules');
    setMode('edit');
  }

  function cancel() {
    if (detail) setDraft(draftOf(detail));
    setErrors({});
    setMode('view');
  }

  function startSave() {
    if (!draft || !detail) return;
    const found = operationFormErrors(
      {
        name: draft.name,
        direction,
        cfop: draft.cfop,
        finality: draft.finality,
        uf_rules: enabledRules.map(({ uf, values }) => ({ uf, values })),
        uf_regimes: detail.uf_rules.map((rule) => ({ uf: rule.uf, regime: rule.regime })),
        other_names: (intentQuery.data ?? []).filter((row) => row.uuid !== detail.uuid).map((row) => row.name),
        entries: catalogs.entries,
      },
      {
        nameRequired: shared.errors.nameRequired,
        nameTaken: shared.errors.nameTaken,
        taxRequired: shared.errors.taxRequired,
        unsupported: shared.errors.unsupported,
        codeProblems: kit.codeSelect.problems,
        rate: shared.errors.rate,
      }
    );
    // 19/12/2026: Entrada/Saída é obrigatória.
    if (!draft.direction) found.direction = FO.validation.directionRequired;
    if (hasOperationFormErrors(found)) {
      setErrors(found);
      if (Object.keys(found).some((key) => key.startsWith('tax.'))) setTaxTab('ufRules');
      // Abre a primeira aba com erro, na ordem das abas.
      const withError = Object.keys(found).map(errorTab);
      setTab((['data', 'cfop', 'taxation'] as Tab[]).find((candidate) => withError.includes(candidate)) ?? 'data');
      toaster.error({ title: D.save.title, description: shared.errors.fixBefore });
      return;
    }
    if (unsupported) {
      toaster.error({ title: D.save.title, description: shared.errors.unsupported });
      return;
    }
    if (JSON.stringify(payloadOf(draftOf(detail), detail)) === JSON.stringify(payloadOf(draft, detail))) {
      setMode('view');
      return;
    }
    setSaveKind('save');
    setSaveOpen(true);
  }

  function toggleEnabled() {
    if (!detail) return;
    setDraft({ ...draftOf(detail), is_enabled: !detail.is_enabled });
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
    if (mode === 'view' && detail) setDraft(draftOf(detail));
  }

  async function refresh() {
    await queryClient.invalidateQueries({ predicate: (query) => REFRESH_KEYS.has(String(query.queryKey[0])) });
  }

  async function confirmSave(input: { reason: string | null; effective_from: string }): Promise<string | null> {
    if (!detail || !draft) return null;
    try {
      let pending = false;
      if (saveKind === 'restore') {
        await restoreOperationDefaults(detail.uuid, input);
      } else {
        const saved = await saveOperationFiscal(detail.uuid, {
          operation: payloadOf(draft, detail),
          reason: input.reason,
          effective_from: input.effective_from,
        });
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
      if (mode === 'edit' && saveKind === 'save' && Object.keys(fieldErrors).length) {
        setErrors(fieldErrors);
        if (Object.keys(fieldErrors).some((key) => key.startsWith('tax.'))) setTaxTab('ufRules');
      }
      return extractApiErrorMessage(err) ?? shared.errors.fixBefore;
    }
  }

  // ---- excluir ----
  const inUse = !!detail && (detail.usage_90d > 0 || detail.draft_invoices > 0);

  function startDelete() {
    if (inUse) setInUseOpen(true);
    else setDeleteOpen(true);
  }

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

  // ---- diálogo de gravação (C-03, C-15, motivo) ----
  const impact = impactQuery.data;
  const saveImpact: ImpactItem[] = impact
    ? [
        {
          key: 'drafts',
          label: countLabel(impact.drafts, D.save.impact.draftsOne, D.save.impact.draftsMany),
          count: impact.drafts,
          to: impact.draft_link ?? undefined,
        },
        {
          key: 'exceptions',
          label: countLabel(impact.exceptions, D.save.impact.exceptionsOne, D.save.impact.exceptionsMany),
          count: impact.exceptions,
        },
        {
          key: 'messages',
          label: countLabel(impact.messages, D.save.impact.messagesOne, D.save.impact.messagesMany),
          count: impact.messages,
        },
      ].filter((item) => item.count > 0)
    : [];

  // Operações parecidas (mesmo tipo, direção e CFOP principal), ativas: aviso que sugere reutilizar.
  const similar = useMemo(() => {
    if (!detail || !draft || !draft.is_enabled || (saveKind !== 'save' && saveKind !== 'activate')) return [];
    const cfop = draft.direction ? sanitizeCfopScenario(draft.cfop, draft.direction) : draft.cfop;
    return findSimilarOperations(
      { uuid: detail.uuid, operation_type_uuid: draft.operation_type_uuid, direction: draft.direction, cfop: mainCfop(cfop) },
      (intentQuery.data ?? []).map(similarCandidateOf)
    );
  }, [detail, draft, saveKind, intentQuery.data]);

  const similarWarning =
    saveKind === 'restore'
      ? D.compare.restoreWarning.replace('{fields}', joinNames(restoreFields))
      : similar.length === 1
        ? D.save.similarOne.replace('{names}', similar[0].name)
        : similar.length > 1
          ? D.save.similarMany.replace('{count}', String(similar.length)).replace('{names}', joinNames(similar.map((op) => op.name)))
          : undefined;
  // Onda F10: com a segunda checagem ligada, salvar, ativar e desativar esperam outro responsável aprovar
  // ("Restaurar o padrão" grava direto; premissa PF10-2).
  const pendingWarning =
    saveKind !== 'restore' && settingsQuery.data && secondCheckApplies(settingsQuery.data, 'operation')
      ? GOV.operationSave.pendingWarning
      : undefined;
  // Decisão "A" (19/12/2026): ao salvar, o aviso da direção contrária ao Tipo volta no diálogo e não impede gravar.
  const natureSaveWarning = saveKind === 'save' && natureWarning ? `${FO.typeNature.savedTitle}: ${natureWarning}` : undefined;
  const saveWarning = [natureSaveWarning, pendingWarning, similarWarning].filter(Boolean).join(' ') || undefined;

  const saveTitle = { save: D.save.title, activate: D.save.titleActivate, deactivate: D.save.titleDeactivate, restore: D.save.titleRestore }[saveKind];

  // ---- leitura ----
  const yesNo = (value: boolean) => (value ? shared.historyValues.yes : shared.historyValues.no);
  const entries = catalogs.entries;

  const categoryOptions: Option[] = (categoriesQuery.data ?? []).map((category) => ({ value: category.uuid, label: category.name }));
  const messageOptions: Option[] = useMemo(() => {
    const list = (optionsQuery.data?.messages ?? []).map((message) => ({
      value: message.uuid,
      label: message.is_enabled ? message.name : `${message.name} · ${D.messages.inactive}`,
    }));
    // As já ligadas aparecem mesmo que a lista ainda não tenha chegado.
    for (const message of detail?.messages ?? []) {
      if (!list.some((o) => o.value === message.uuid)) list.push({ value: message.uuid, label: message.title });
    }
    return list;
  }, [optionsQuery.data, detail, D.messages.inactive]);

  const dataRest = detail && draft ? dataRestOf(detail, draft) : null;
  const messagesSection = detail && draft ? messagesSectionOf(detail, draft) : null;
  const usageSection = detail ? usageSectionOf(detail) : null;

  const sections: Record<Exclude<Tab, 'history'>, ReactNode> | null = detail && draft ? {
    data: (
    <Stack gap={2}>
      {/* 1. Identificação */}
      <FormSection title={S.identification} hint={D.sectionHints.identification}>
        <Stack gap={4}>
          {editing && (
            <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} alignItems="start">
              <Input
                name="name"
                label={F.name}
                tooltip={H.name}
                placeholder={D.placeholders.name}
                isRequired
                maxLength={120}
                value={draft.name}
                onChange={(event) => patch({ name: event.target.value })}
                error={errors.name}
              />
              <FiscalCodeSelect
                name="finality"
                label={F.finality}
                hint={H.finality}
                kind="finalidade_nfe"
                entries={entries}
                value={draft.finality}
                onChange={(code) => patch({ finality: code })}
                error={errors.finality}
                loading={catalogs.loading}
              />
              {/* 19/12/2026: o Tipo se troca (todos os tipos, sem filtro por direção) e Entrada/Saída é obrigatória. */}
              <Select
                name="operation_type_uuid"
                label={FO.fields.operationType}
                tooltip={FO.hints.operationType}
                placeholder={FO.placeholders.operationType}
                noClearable
                options={typeChoices}
                loading={typeOptionsQuery.isLoading}
                value={typeChoices.find((option) => option.value === draft.operation_type_uuid) ?? (type ? { value: type.uuid, label: type.name } : null)}
                onChange={(selected) => patch({ operation_type_uuid: (selected as Option | null)?.value ?? draft.operation_type_uuid })}
                error={errors.operation_type_uuid}
              />
              <Stack gap={2}>
                <Select
                  name="direction"
                  label={FO.fields.direction}
                  tooltip={FO.hints.direction}
                  placeholder={FO.placeholders.direction}
                  isRequired
                  noClearable
                  options={directionChoices}
                  value={directionChoices.find((option) => option.value === draft.direction) ?? null}
                  onChange={(selected) => patch({ direction: ((selected as Option | null)?.value ?? null) as OperationDirection | null })}
                  error={errors.direction}
                />
                {natureWarning && <BlockNotice mt={0} tone="warn" reason={natureWarning} />}
              </Stack>
              <Box gridColumn={{ md: 'span 2' }}>
                <Textarea
                  name="description"
                  label={F.description}
                  placeholder={D.placeholders.description}
                  maxLength={500}
                  value={draft.description}
                  onChange={(event) => patch({ description: event.target.value })}
                  error={errors.description}
                />
              </Box>
            </SimpleGrid>
          )}
          <DetailGrid columns={{ base: 1, md: 2, lg: 3 }} items={identificationItems(detail)} />
          {!editing && natureWarning && <BlockNotice mt={0} tone="warn" reason={natureWarning} />}
        </Stack>
      </FormSection>
      {dataRest}
    </Stack>
    ),
    cfop: (
      /* 2. CFOP do cenário */
      <FormSection title={S.cfop} hint={D.sectionHints.cfop}>
        <OperationCfopFields
          mode={editing ? 'edit' : 'view'}
          direction={direction}
          cfop={editing ? draft.cfop : detail.cfop}
          onChange={(cfop) => patch({ cfop })}
          errors={errors}
          entries={entries}
          entriesLoading={catalogs.loading}
          shared={shared}
          text={D}
          yesNo={yesNo}
        />
      </FormSection>
    ),
    taxation: (
      /* 5. Tributação (C-14) */
      <OperationTaxationSection
        mode={editing ? 'edit' : 'view'}
        detail={detail}
        direction={direction}
        rules={draft.rules}
        onRuleChange={setRule}
        errors={errors}
        unsupported={unsupported}
        entries={entries}
        entriesLoading={catalogs.loading}
        tab={taxTab}
        onTabChange={setTaxTab}
        preview={
          editing ? undefined : (
            <OperationPreviewPanel
              detail={detail}
              options={optionsQuery.data}
              optionsLoading={optionsQuery.isLoading}
              entries={entries}
              shared={shared}
              text={D}
            />
          )
        }
        shared={shared}
        text={D}
      />
    ),
    messages: messagesSection,
    usage: usageSection,
  } : null;

  // As seções 3 e 4 ficam na aba Dados, depois da identificação.
  function dataRestOf(detail: OperationFiscalDetail, draft: OperationDraft) {
    return (
    <>
      {/* 3. O que esta Operação faz */}
      <FormSection title={S.effects} hint={D.sectionHints.effects}>
        <Stack gap={4}>
          {type && direction ? (
            <Stack gap={1}>
              {effectSentences(direction, { ...type, generates_financial: detail.generates_financial }).map((key) => (
                <Text key={key}>{shared.effects[key]}</Text>
              ))}
            </Stack>
          ) : (
            <Text color="fg.muted">{D.empty.value}</Text>
          )}
          {detail.type_links.length > 0 && (
            <DetailGrid
              columns={{ base: 1, md: 2 }}
              items={linkLines(detail.type_links).map((line) => ({
                itemKey: line.kind,
                label: typeOptions.linkKind[line.kind],
                value: line.names.join(', '),
              }))}
            />
          )}
        </Stack>
      </FormSection>

      {/* 4. Produtos permitidos e compra */}
      <FormSection title={S.products} hint={D.sectionHints.products}>
        <Stack gap={4}>
          <DetailGrid
            columns={{ base: 1, md: 2, lg: 3 }}
            items={[
              // 18–21/12/2026: ~~Tipos de produto aceitos~~ saiu (o Tipo não tem mais; decisão 2-B).
              { itemKey: 'purchaseUse', label: F.purchaseUse, value: (type && purchaseUseText(type, typeOptions)) || D.empty.purchaseUse },
              ...(showCategory && !editing
                ? [{ itemKey: 'category', label: F.financialCategory, hint: H.financialCategory, value: detail.financial_category?.name ?? D.empty.category }]
                : []),
              ...(showPurchaseOrder && !editing
                ? [{ itemKey: 'po', label: F.requiresPurchaseOrder, hint: H.requiresPurchaseOrder, value: yesNo(detail.requires_purchase_order) }]
                : []),
            ]}
          />
          {editing && (showCategory || showPurchaseOrder) && (
            <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} alignItems="end">
              {showCategory && (
                <Select
                  name="financial_category_uuid"
                  label={F.financialCategory}
                  tooltip={H.financialCategory}
                  placeholder={D.placeholders.financialCategory}
                  options={categoryOptions}
                  loading={categoriesQuery.isLoading}
                  value={categoryOptions.find((o) => o.value === draft.financial_category_uuid) ?? null}
                  onChange={(selected) => patch({ financial_category_uuid: (selected as Option | null)?.value ?? null })}
                />
              )}
              {showPurchaseOrder && (
                <ToggleRow
                  label={F.requiresPurchaseOrder}
                  hint={H.requiresPurchaseOrder}
                  checked={draft.requires_purchase_order}
                  onChange={(value) => patch({ requires_purchase_order: value })}
                />
              )}
            </SimpleGrid>
          )}
        </Stack>
      </FormSection>
    </>
    );
  }

  function messagesSectionOf(detail: OperationFiscalDetail, draft: OperationDraft) {
    return (
      /* 6. Mensagens da nota */
      <FormSection title={S.messages} hint={D.sectionHints.messages}>
        <Stack gap={3}>
          {editing ? (
            <Select
              name="message_uuids"
              label={F.messages}
              tooltip={H.messages}
              placeholder={D.placeholders.messages}
              options={messageOptions}
              multiple
              loading={optionsQuery.isLoading}
              value={messageOptions.filter((o) => draft.message_uuids.includes(String(o.value)))}
              onChange={(selected) => patch({ message_uuids: ((selected as Option[] | null) ?? []).map((o) => String(o.value)) })}
            />
          ) : detail.messages.length ? (
            detail.messages.map((message) => (
              <Box key={message.uuid} borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="md" p={3}>
                <Flex justify="space-between" align="center" gap={3} wrap="wrap">
                  <RecordLink to={`${NOTE_MESSAGES_ROUTE}/${message.uuid}`} label={message.title} />
                  <StatusTag
                    size="sm"
                    label={message.is_enabled ? D.messages.active : D.messages.inactive}
                    color={message.is_enabled ? 'green.600' : 'semanticNeutral.400'}
                  />
                </Flex>
                <Text fontSize="sm" color="fg.muted" lineClamp="2" pt={1}>
                  {message.excerpt}
                </Text>
                <Text fontSize="sm" color="fg.muted">
                  {`${message.uf ?? D.messages.allUfs} · ${message.product ?? D.messages.allProducts}`}
                </Text>
              </Box>
            ))
          ) : (
            <Text color="fg.muted">{D.empty.messages}</Text>
          )}
          {!editing && canEdit && (
            <Box>
              <Button
                title={D.actions.newMessage}
                variant="secondary"
                type="button"
                onClick={() => navigate(`${NOTE_MESSAGES_ROUTE}/novo?operacao=${detail.uuid}`)}
              />
            </Box>
          )}
        </Stack>
      </FormSection>
    );
  }

  function usageSectionOf(detail: OperationFiscalDetail) {
    return (
      /* 7. Onde é usada */
      <FormSection title={S.usage} hint={D.sectionHints.usage}>
        <DetailGrid
          columns={{ base: 1, md: 3 }}
          items={[
            {
              itemKey: 'usage90d',
              label: F.usage90d,
              hint: H.usage90d,
              value: detail.usage_90d === 0 ? shared.usage.none : countLabel(detail.usage_90d, shared.usage.one, shared.usage.many),
            },
            {
              itemKey: 'drafts',
              label: F.drafts,
              hint: H.drafts,
              value: detail.draft_invoices === 0 ? D.usage.drafts.none : countLabel(detail.draft_invoices, D.usage.drafts.one, D.usage.drafts.many),
            },
            {
              itemKey: 'similar',
              label: F.similar,
              hint: H.similar,
              value: detail.similar.length ? (
                <Flex gap={3} wrap="wrap">
                  {detail.similar.map((op) => (
                    <OperationLink key={op.uuid} uuid={op.uuid} name={op.name} />
                  ))}
                </Flex>
              ) : (
                D.empty.similar
              ),
            },
          ]}
        />
      </FormSection>
    );
  }

  function identificationItems(current: OperationFiscalDetail): DetailItem[] {
    const template = current.template;
    const validated = template?.validated_by
      ? shared.validatedBy.replace('{name}', template.validated_by.name).replace('{date}', isoToBr(template.validated_by.at))
      : shared.notValidated;
    return [
      ...(editing ? [] : [{ itemKey: 'name', label: F.name, hint: H.name, value: current.name }]),
      {
        itemKey: 'template',
        label: F.template,
        hint: template ? `${shared.packageDefault} · ${validated}. ${H.template}` : H.template,
        value: template?.name ?? D.empty.template,
      },
      { itemKey: 'origin', label: F.origin, hint: H.origin, value: <Badge label={shared.originKind[current.origin_kind]} variant="neutral" /> },
      // Na edição, Tipo e Entrada/Saída viram campos (19/12/2026).
      ...(editing
        ? []
        : [
            {
              itemKey: 'type',
              label: F.operationType,
              hint: FO.hints.operationType,
              value: current.operation_type ? (
                <RecordLink to={`${OPERATION_TYPES_ROUTE}/${current.operation_type.uuid}`} label={current.operation_type.name} />
              ) : (
                D.empty.value
              ),
            },
          ]),
      { itemKey: 'group', label: F.intentGroup, value: shared.intentGroups[current.intent_group] },
      ...(editing
        ? []
        : [{ itemKey: 'direction', label: F.direction, value: current.direction ? shared.directions[current.direction] : D.empty.value }]),
      ...(editing ? [] : [{ itemKey: 'finality', label: F.finality, hint: H.finality, value: codeText(entries, 'finalidade_nfe', current.finality, D.empty.value) }]),
      { itemKey: 'status', label: F.status, value: <OperationStatusTag enabled={current.is_enabled} text={shared} /> },
      ...(editing ? [] : [{ itemKey: 'description', label: F.description, value: current.description || D.empty.description }]),
      ...(template?.usage ? [{ itemKey: 'usage', label: F.usageDescription, value: template.usage }] : []),
      ...(template?.example ? [{ itemKey: 'example', label: F.example, value: template.example }] : []),
    ];
  }

  // ---- cabeçalho com abas (padrão de ficha do kit, 07/12/2026) ----
  const errorCount = (wanted: Tab) => (editing ? Object.keys(errors).filter((key) => errorTab(key) === wanted).length : 0);
  // Na leitura, a aba das mensagens só aparece quando há mensagem ligada ou a pessoa pode criar uma (nenhuma aba vazia).
  const showMessages = editing || (detail?.messages.length ?? 0) > 0 || canEdit;
  const tabs: RecordTab[] = [
    { value: 'data', label: D.tabs.data, errorCount: errorCount('data') },
    { value: 'cfop', label: S.cfop, errorCount: errorCount('cfop') },
    { value: 'taxation', label: S.taxation, errorCount: errorCount('taxation') },
    ...(showMessages ? [{ value: 'messages', label: S.messages }] : []),
    { value: 'usage', label: S.usage },
    { value: 'history', label: D.tabs.history },
  ];
  const activeTab: Tab = tabs.some((candidate) => candidate.value === tab) ? tab : 'data';

  const header = detail && (
    <RecordHeader
      eyebrow={detail.template ? `${F.template} ${detail.template.name}` : undefined}
      title={(editing ? draft?.name.trim() : '') || detail.name}
      status={<OperationStatusTag enabled={detail.is_enabled} text={shared} />}
      items={[
        { key: 'origin', label: F.origin, value: <Badge label={shared.originKind[detail.origin_kind]} variant="neutral" /> },
        { key: 'type', label: F.operationType, value: detail.operation_type?.name ?? D.empty.value },
        { key: 'direction', label: F.direction, value: detail.direction ? shared.directions[detail.direction] : D.empty.value },
        { key: 'cfop', label: S.cfop, value: (detail.direction && mainCfop(sanitizeCfopScenario(detail.cfop, detail.direction))) || D.empty.value },
      ]}
      aside={
        <>
          <HeaderStat label={kit.record.completeness}>
            {/* Na Operação a completude é indicativa: "Recomendado", não barra a nota (PF5-3). */}
            <CompletenessIndicator level="recommended" missing={missingTexts} loading={catalogs.loading && editing} />
          </HeaderStat>
          <RecordLastChange area="operation" recordUuid={detail.uuid} />
        </>
      }
    >
      <RecordTabList tabs={tabs} errorLabel={tabErrorLabel} />
    </RecordHeader>
  );

  // Rodapé fixo (08/12/2026, dono): ações da ficha no rodapé, juntas à direita — Excluir (perigo) à esquerda do
  // grupo, Editar/Salvar na ponta direita. "Voltar" é o X do `FormContainer`.
  const footer = detail && (
    <ActionFooter>
      {editing ? (
        <>
          <Button title={D.actions.cancel} variant="secondary" type="button" onClick={cancel} />
          <Button title={D.actions.save} type="button" onClick={startSave} />
        </>
      ) : (
        <>
          {canDelete && <Button title={D.actions.delete} variant="outline_danger" type="button" onClick={startDelete} />}
          {detail.template && <Button title={D.actions.compare} variant="ghost" type="button" onClick={() => setCompareOpen(true)} />}
          {canEdit && (
            <Button title={detail.is_enabled ? D.actions.deactivate : D.actions.activate} variant="secondary" type="button" onClick={toggleEnabled} />
          )}
          {canEdit && <Button title={D.actions.edit} type="button" onClick={startEdit} />}
        </>
      )}
    </ActionFooter>
  );

  const notFound = detailQuery.isError && isNotFound(detailQuery.error);

  return (
    <FormContainer title={shared.pageTitle} fullBleed footer={footer || undefined}>
      <Box h="100%" overflowY="auto" px={5} pb={8} data-testid="operation-record">
        {detailQuery.isLoading && (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        )}
        {notFound && (
          <Box pt={4}>
            <BlockNotice
              reason={shared.errors.notFound}
              nextStep={D.errors.notFoundNextStep}
              action={{ label: D.actions.back, to: OPERATIONS_ROUTE }}
              mt={0}
            />
          </Box>
        )}
        {detailQuery.isError && !notFound && (
          <Box pt={4}>
            <QueryErrorState error={detailQuery.error} onRetry={() => detailQuery.refetch()} isRetrying={detailQuery.isFetching} />
          </Box>
        )}

        {detail && (
          <Tabs.Root value={activeTab} onValueChange={(details: { value: string }) => setTab(details.value as Tab)} variant="outline">
            {header}
            {(['data', 'cfop', 'taxation', 'messages', 'usage'] as const)
              .filter((part) => part !== 'messages' || showMessages)
              .map((part) => (
                <Tabs.Content key={part} value={part}>
                  <Box pt={4}>{sections?.[part]}</Box>
                </Tabs.Content>
              ))}
            <Tabs.Content value="history">
              <Box pt={4}>
                <RecordHistory
                  area="operation"
                  recordUuid={detail.uuid}
                  fieldLabels={operationHistoryLabels(
                    detail.uf_rules.map((rule) => rule.uf),
                    shared
                  )}
                />
              </Box>
            </Tabs.Content>
          </Tabs.Root>
        )}
      </Box>

      <ChangeSaveDialog
        isOpen={saveOpen}
        onClose={closeSave}
        area="operation"
        title={saveTitle}
        confirmLabel={D.save.confirm}
        cancelLabel={D.actions.cancel}
        impact={saveImpact}
        impactLoading={impactQuery.isLoading}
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
