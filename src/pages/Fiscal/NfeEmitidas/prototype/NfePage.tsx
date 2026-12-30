// src/pages/Fiscal/NfeEmitidas/prototype/NfePage.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F6, 03/12/2026; não portar enquanto a API não existir) — a NF-e de saída (T-10, ESP-15;
// T-11, ESP-17). Rotas /fiscal/nfe-emitidas/novo e /fiscal/nfe-emitidas/:nfeId, só com `FISCAL_PROTOTYPE`:
//   - a pessoa diz o que vai fazer (C-11, Operação por intenção), escolhe o cliente e os produtos; o resto vem
//     pronto: emissor padrão (inscrição e série dele), destino e CFOP pelo destino, tributação por item com a
//     origem (C-01), mensagens por item, financeiro e rateio seguindo a Operação (ESP-15, regras 1 a 9);
//   - "Conferir e emitir" roda a pré-validação (C-06) com o caminho de cada pendência ("Ir para o campo",
//     "Completar produto" no painel lateral, "Abrir a Operação"); sem pendência que impeça, o resumo e a
//     transmissão na própria tela, com os estados do envio; rejeitada, a explicação e "Corrigir na origem"
//     (regras 10 a 12); SEFAZ fora do ar deixa a nota salva para tentar de novo;
//   - rascunho e duplicar (regra 11); valor fiscal alterado com permissão e motivo (regra 6); C-09 em homologação;
//   - nota autorizada: leitura congelada, eventos (cancelar com C-05 reforçada, carta de correção), DANFE, XML e
//     comprovantes a um clique, histórico;
//   - onda F8: a nota autorizada com saldo oferece "Devolver" (devolução a partir do documento, ESP-16);
//   - 07/12/2026 (decisão do dono): padrão de ficha do kit — cabeçalho com abas (`RecordHeader`: número e série,
//     destinatário, situação, emissor, Operação, ambiente, total, ICMS e última alteração; desde 08/12/2026 as ações
//     ficam no rodapé fixo, `ActionFooter`, com "Conferir e emitir" sempre à vista na ponta direita) e abas (`RecordTabList`): Itens · Destinatário e transporte · Financeiro ·
//     Mensagens · Eventos · Histórico. Cada aba mostra quantas pendências que impedem a emissão ela tem; a
//     conferência que falha abre a primeira aba com pendência. Aba que não se aplica não aparece (Eventos sem
//     evento e sem nota autorizada; Histórico e Eventos na nota nova; Financeiro na nota lida que não gera título).
//     Alterar tributação ou o financeiro na nota pede a permissão própria `nfe_tax_edit` (antes `natop_edit`).
//   - 29/12/2026 (front oficial): a nota também nasce de Venda, Venda de animais, Baixa de estoque e Pesagem
//     (`sourcePrefill.ts`), com a faixa da origem, a Operação sugerida pelo Pedido e o financeiro travado quando a
//     origem já o gerou; vínculos que a Operação exige, nota de débito ou de crédito, forma de pagamento, placa,
//     pesos e guia; "Total a receber" quando difere do total da nota; "Emitir complementar" na nota autorizada.
// Duplicar uma nota de produção e as notas que não são do protótipo continuam na nota de produção
// (`../CreateOrUpdateNfe.tsx`). Sem a flag, a rota é a de produção (nada muda).
// -----------------------------------------------------------------------------

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';

import { Box, Flex, SimpleGrid, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { DetailGrid, type DetailItem } from '@/components/Form/DetailGrid';
import { Input } from '@/components/Form/Input';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { RequirePermission } from '@/components/RequirePermission';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { Badge } from '@/components/ui/Badge';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { EnvironmentBanner } from '@/components/ui/EnvironmentBanner';
import { IntentSelect, type IntentSelectItem } from '@/components/ui/IntentSelect';
import { LastChange } from '@/components/ui/LastChange';
import {
  type PreValidationEntry,
  type PreValidationGroup,
  PreValidationPanel,
} from '@/components/ui/PreValidationPanel';
import { RecordHeader } from '@/components/ui/RecordHeader';
import { type RecordTab, RecordTabList } from '@/components/ui/RecordTabList';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { round2, spreadByPercent } from '@/utils/apportionmentRules';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import {
  applyOperationChange,
  type OperationChangeImpact,
  operationChangeImpact,
} from '@/utils/fiscalValueOverride';
import { rescaleInstallments } from '@/utils/nfeFinancialEffect';
import { payableDiffers } from '@/utils/nfePayable';
import { canTransmit, groupIssues, type NfeIssue } from '@/utils/nfePreValidation';
import type { TaxValue } from '@/utils/taxPrecedence';

import { ufOptions } from '@/constants/BaseRegistrations/options/uf-options';
import { nfeTypeGuideOptions, nfeTypePaymentOptions } from '@/constants/Fiscal/nfe-fiscal-catalogs';
import { queryKey } from '@/constants/query-key';

import { getStockWriteoffNfeDraft } from '@/services/v2/StockWriteoffs/stock-writeoff-service';

import type { Option } from '@/@types/option';

import { INTENT_GROUPS } from '@/pages/CadastrosBase/OperacoesFiscais/operationFiscalRules';
import { OPERATIONS_ROUTE } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import { codeText } from '@/pages/CadastrosBase/OperacoesFiscais/prototype/OperationDetailView';
import { complementaryPath } from '@/pages/Fiscal/Complementar/complementaryRules';
import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  nfeCheck,
  type NfeCheckLabels,
  nfeIssueText,
  receivableTotal,
} from '@/pages/Fiscal/prototype/nfeCheck';
import {
  createNfe,
  duplicateNfe,
  EMPTY_NFE_DRAFT,
  getNfe,
  getNfeOptions,
  NFE_FREIGHTS,
  NFE_ROUTE,
  type NfeDetail,
  type NfeDraft,
  type NfeDraftItem,
  type NfeFreight,
  nfeQueryKey,
  type NfeResolved,
  type NfeResolvedItem,
  resolveNfe,
  saveNfe,
  transmitNfe,
} from '@/pages/Fiscal/prototype/nfeService';
import { useFiscalCatalogs } from '@/pages/Fiscal/prototype/productFiscalService';
import { returnPath } from '@/pages/Fiscal/prototype/returnRules';

import { NfeEmitDialog, type NfeEmitPhase } from './NfeEmitDialog';
import { NfeEventDialog, type NfeEventKind } from './NfeEventDialogs';
import { NfeEventsPanel, NfeHistoryPanel } from './NfeEventsTab';
import { downloadDanfe } from './nfeFiles';
import { NfeFinancialSection } from './NfeFinancialSection';
import { NfeItemCard } from './NfeItemCard';
import { NFE_CATALOG_KINDS, NfeItemFiscalDialog } from './NfeItemFiscalDialog';
import { intentItemsWithPersisted } from './nfeItemTaxation';
import { NfeProductPanel } from './NfeProductPanel';
import { dateBr, fill, money, NfeStatusTag, useNfeAuthor } from './nfeView';
import { nextNoteTypeValue, noteTypeKind, noteTypeOptions, operationNoteType } from './noteTypes';
import {
  applyNoteSource,
  type NoteSourcePrefill,
  noteSourceLabel,
  noteSourcePath,
  prioritizeGroup,
  readNoteSource,
  readStockWriteoffSource,
  showsTransportGuide,
  stockWriteoffToNote,
} from './sourcePrefill';

const ProductionNfeForm = lazy(() => import('../CreateOrUpdateNfe'));

/** Duplicar uma nota de produção segue na nota de produção. */
const duplicatesProductionNote = (state: unknown) =>
  !!(state as { duplicateFromUuid?: string | null } | null)?.duplicateFromUuid;

/** Tamanhos oficiais dos campos (tabela da NF-e). */
const REF_NFE_LENGTH = 44;
const ORDER_NUMBER_MAX = 15;
const GUIDE_MAX = 20;

/** Campos da aba Destinatário e transporte. */
const RECIPIENT_TAB_FIELDS = [
  'recipient',
  'payment_type',
  'vehicle_plate',
  'uf_guide',
  'number_guide',
].map((field) => `nfe-field-${field}`);

type Tab = 'items' | 'recipient' | 'financial' | 'messages' | 'events' | 'history';

const TAB_ORDER: readonly Tab[] = ['items', 'recipient', 'financial', 'messages', 'events', 'history'];

/** A aba em que mora o campo de cada pendência (para o contador da aba e para "Ir para o campo"). */
function issueTab(issue: NfeIssue): Tab {
  if (issue.group === 'recipient') return 'recipient';
  if (issue.group === 'financial') return 'financial';
  return 'items';
}

/** A aba do elemento para onde "Ir para o campo" leva. */
function tabOfElement(id: string): Tab {
  if (RECIPIENT_TAB_FIELDS.includes(id)) return 'recipient';
  if (id === 'nfe-field-installments' || id === 'nfe-field-apportionment') return 'financial';
  return 'items';
}

let itemSeq = 0;
const newItemKey = () => {
  itemSeq += 1;
  return `item-${Date.now().toString(36)}-${itemSeq}`;
};

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), ms);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

/** Valores da ordem da tributação do item (para dizer o que muda ao trocar a Operação). */
function orderValues(item: NfeResolvedItem | undefined): Record<string, TaxValue> {
  if (!item) return {};
  const values: Record<string, TaxValue> = { cfop: item.cfop.resolved };
  for (const tax of item.taxes) values[tax.field] = tax.resolved;
  return values;
}

// ---- entrada da rota ---------------------------------------------------------------------------------------------

export default function NfePage() {
  const { nfeId } = useParams<{ nfeId: string }>();
  const location = useLocation();

  if (nfeId) return <NfeExisting key={nfeId} nfeId={nfeId} />;
  if (duplicatesProductionNote(location.state)) {
    return (
      <Suspense fallback={null}>
        <ProductionNfeForm />
      </Suspense>
    );
  }
  const writeoff = readStockWriteoffSource(location.state);
  if (writeoff) return <NfeFromStockWriteoff key={writeoff.uuid} {...writeoff} />;
  return <NfeEditor nfeId={null} prefill={readNoteSource(location.state)} />;
}

/** Nota da Baixa de estoque: busca o rascunho dela antes de abrir a nota. */
function NfeFromStockWriteoff({ uuid, code }: { uuid: string; code: string | null }) {
  const { languageGB } = useLanguage();
  const draftQuery = useQuery({
    queryKey: [nfeQueryKey.options, 'stock-writeoff', uuid],
    queryFn: () => getStockWriteoffNfeDraft(uuid),
    refetchOnWindowFocus: false,
    retry: false,
  });
  if (draftQuery.data)
    return (
      <NfeEditor nfeId={null} prefill={stockWriteoffToNote(draftQuery.data.data, uuid, code)} />
    );
  return (
    <FormContainer title={languageGB.nfeEmission.pageTitle}>
      {draftQuery.isError ? (
        <QueryErrorState
          error={draftQuery.error}
          onRetry={() => draftQuery.refetch()}
          isRetrying={draftQuery.isFetching}
        />
      ) : (
        <Flex justify="center" py={16}>
          <Spinner />
        </Flex>
      )}
    </FormContainer>
  );
}

/** Nota que não é do protótipo (aberta de outra tela): segue na nota de produção, com a permissão de hoje. */
function NfeExisting({ nfeId }: { nfeId: string }) {
  const { languageGB } = useLanguage();
  const detailQuery = useQuery({
    queryKey: [nfeQueryKey.detail, nfeId],
    queryFn: () => getNfe(nfeId),
    refetchOnWindowFocus: false,
    retry: false,
  });

  if (
    detailQuery.isError &&
    isAxiosError(detailQuery.error) &&
    detailQuery.error.response?.status === 404
  ) {
    return (
      <RequirePermission permission="nfe_edit">
        <Suspense fallback={null}>
          <ProductionNfeForm />
        </Suspense>
      </RequirePermission>
    );
  }
  if (!detailQuery.data) {
    return (
      <FormContainer title={languageGB.nfeEmission.pageTitle}>
        {detailQuery.isError ? (
          <QueryErrorState
            error={detailQuery.error}
            onRetry={() => detailQuery.refetch()}
            isRetrying={detailQuery.isFetching}
          />
        ) : (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        )}
      </FormContainer>
    );
  }
  // A complementar abre na tela dela, com os valores a mais por item; autorizada, abre aqui (eventos e cancelamento).
  const { resolved: loaded, status } = detailQuery.data;
  const { complement } = loaded;
  if (complement && status !== 'authorized' && status !== 'cancelled')
    return <Navigate to={complementaryPath(complement.source_uuid, nfeId)} replace />;
  return <NfeEditor nfeId={nfeId} />;
}

// ---- a nota ------------------------------------------------------------------------------------------------------

function NfeEditor({
  nfeId,
  prefill: initialPrefill = null,
}: {
  nfeId: string | null;
  /** O que a origem (Venda, Venda de animais, Baixa ou Pesagem) trouxe para a nota nova. */
  prefill?: NoteSourcePrefill | null;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const author = useNfeAuthor();
  const text = languageGB.nfeEmission;
  const S = text.sections;
  const F = text.fields;
  const H = text.hints;
  const A = text.actions;
  const taxLabels: Record<string, string> = {
    ...languageGB.operationFiscal.taxFields,
    ...text.icmsFields,
  };

  const isNew = !nfeId;
  const [prefill] = useState(initialPrefill);

  // ---- dados ----
  const detailQuery = useQuery({
    queryKey: [nfeQueryKey.detail, nfeId],
    queryFn: () => getNfe(nfeId as string),
    enabled: !!nfeId,
    refetchOnWindowFocus: false,
    refetchInterval: (query) =>
      (query.state.data as NfeDetail | undefined)?.status === 'processing' ? 400 : false,
  });
  const detail = detailQuery.data ?? null;
  const optionsQuery = useQuery({
    queryKey: [nfeQueryKey.options],
    queryFn: getNfeOptions,
    refetchOnWindowFocus: false,
  });
  const options = optionsQuery.data;
  const { entries, loading: entriesLoading } = useFiscalCatalogs(NFE_CATALOG_KINDS);

  // ---- permissões (premissas PF6-1 e PF6-2) ----
  const statusEditable = isNew || detail?.status === 'draft' || detail?.status === 'rejected';
  const canWrite = isNew ? can('nfe_create') : can('nfe_edit');
  const editable = statusEditable && canWrite;
  // Decisão do dono, 07/12/2026 (substitui a PF6-2, `natop_edit`): permissão própria "Alterar tributação na nota",
  // só no perfil Responsável fiscal. Quem ajusta um item não precisa poder editar a Operação.
  const canOverride = can('nfe_tax_edit');
  // Decisão do dono, 04/12/2026 (presunção 14): cancelar e carta de correção também para a Faturista — quem emite
  // (`nfe_edit`, da tarefa "Emitir, corrigir e cancelar notas"). A inutilização segue com `issue_edit` (PF6-1).
  const canEvents = can('nfe_edit');
  const canCompleteProduct = can('products_edit');
  const canDuplicate = can('nfe_create');
  // Devolução a partir do documento (onda F8, premissa PF8-1): quem emite NF-e devolve.
  const canReturn = can('nfe_create');

  // ---- rascunho ----
  const [draft, setDraft] = useState<NfeDraft>(() => {
    const empty = { ...EMPTY_NFE_DRAFT, issuer_uuid: searchParams.get('emissor') || null };
    return prefill ? applyNoteSource(empty, prefill, newItemKey) : empty;
  });
  const baseDraft = useRef<string>(JSON.stringify(draft));
  const loadedStamp = useRef<string | null>(null);
  const draftJson = JSON.stringify(draft);
  const dirty = draftJson !== baseDraft.current;

  useEffect(() => {
    if (!detail) return;
    const stamp = `${detail.uuid}|${detail.updated_at}|${detail.status}`;
    if (loadedStamp.current === stamp) return;
    const wasDirty = loadedStamp.current !== null && JSON.stringify(draft) !== baseDraft.current;
    loadedStamp.current = stamp;
    baseDraft.current = JSON.stringify(detail.draft);
    if (!wasDirty || !statusEditable) setDraft(detail.draft);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail]);

  const patch = (next: Partial<NfeDraft>) => setDraft((current) => ({ ...current, ...next }));
  const patchItem = (key: string, next: Partial<NfeDraftItem>) =>
    setDraft((current) => ({
      ...current,
      items: current.items.map((item) => (item.key === key ? { ...item, ...next } : item)),
    }));

  // A origem só sugere, uma vez, quando as opções chegam: a Operação do Pedido (se ainda pode ser usada); o cliente
  // e os produtos que a nota não conhece ficam para a pessoa escolher.
  const prefillApplied = useRef(false);
  useEffect(() => {
    if (!prefill || !options || prefillApplied.current) return;
    prefillApplied.current = true;
    const suggested = prefill.suggestedOperation?.uuid;
    setDraft((current) => ({
      ...current,
      operation_uuid:
        current.operation_uuid ??
        options.operations.find((o) => o.uuid === suggested && !o.unsupported)?.uuid ??
        null,
      recipient_uuid: options.recipients.some((r) => r.uuid === current.recipient_uuid)
        ? current.recipient_uuid
        : null,
      items: current.items.filter((item) =>
        options.products.some((p) => p.uuid === item.product_uuid)
      ),
    }));
  }, [prefill, options]);

  // ---- nota resolvida (viva em digitação; congelada depois) ----
  const debounced = useDebounced(draft, 300);
  const debouncedJson = JSON.stringify(debounced);
  const resolveQuery = useQuery({
    queryKey: [nfeQueryKey.resolve, nfeId ?? 'new', debouncedJson],
    queryFn: () => resolveNfe(debounced, nfeId),
    // Só depois de carregar a nota gravada e quando a digitação parou (o atraso alcançou o rascunho).
    enabled: editable && (isNew || loadedStamp.current !== null) && debouncedJson === draftJson,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });
  const resolved: NfeResolved | null = editable
    ? (resolveQuery.data ?? detail?.resolved ?? null)
    : (detail?.resolved ?? null);
  const resolving = editable && (resolveQuery.isFetching || debouncedJson !== draftJson);

  // O total a receber mudou: parcelas e rateio já ajustados acompanham na mesma proporção.
  const titleTotal = resolved ? receivableTotal(resolved.totals) : null;
  const lastTotal = useRef<number | null>(null);
  useEffect(() => {
    if (!editable || titleTotal === null || resolving) return;
    const total = titleTotal;
    if (lastTotal.current === null || lastTotal.current === total) {
      lastTotal.current = total;
      return;
    }
    lastTotal.current = total;
    setDraft((current) => {
      const installments = current.financial.installments
        ? rescaleInstallments(current.financial.installments, total)
        : null;
      let apportionment = current.financial.apportionment;
      if (
        apportionment &&
        apportionment.length &&
        round2(apportionment.reduce((s, r) => s + (Number(r.percent) || 0), 0)) === 100
      ) {
        const spread = spreadByPercent(
          apportionment.map((row) => ({
            category: null,
            cost_center: null,
            value: row.value,
            percent: row.percent,
            origin: null,
          })),
          total
        );
        apportionment = apportionment.map((row, index) => ({ ...row, value: spread[index].value }));
      }
      if (
        installments === current.financial.installments &&
        apportionment === current.financial.apportionment
      )
        return current;
      return { ...current, financial: { ...current.financial, installments, apportionment } };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [titleTotal, resolving]);

  // Nota de débito ou de crédito: o tipo acompanha a Operação enquanto a pessoa não escolher outro.
  const typeKind = noteTypeKind(resolved?.operation?.finality);
  const appliedNoteType = useRef<string | null>(null);
  useEffect(() => {
    if (!editable || !resolved || resolving) return;
    const fromOperation = typeKind
      ? operationNoteType(typeKind, resolved.operation?.note_type)
      : null;
    const next = typeKind
      ? nextNoteTypeValue(draft.note_type, appliedNoteType.current, fromOperation)
      : draft.note_type
        ? null
        : undefined;
    appliedNoteType.current = fromOperation;
    if (next !== undefined) patch({ note_type: next });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeKind, resolved?.operation?.uuid, resolving]);

  // ---- conferência (C-06) ----
  const checkLabels: NfeCheckLabels = useMemo(
    () => ({
      productField: languageGB.productFiscal.fields,
      taxField: languageGB.operationFiscal.taxFields,
      apportionment: languageGB.fiscalKit.apportionment.errors,
    }),
    [languageGB]
  );
  const issues = useMemo(
    () => (resolved ? nfeCheck(resolved, checkLabels) : []),
    [resolved, checkLabels]
  );
  const [checkOpen, setCheckOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);

  // ---- diálogos e painéis ----
  const [tab, setTab] = useState<Tab>('items');
  // O contador de erros das abas aparece depois da primeira conferência (como na ficha do produto).
  const [checked, setChecked] = useState(false);
  const [detailsKey, setDetailsKey] = useState<string | null>(null);
  const [productPanel, setProductPanel] = useState<{ uuid: string; name: string } | null>(null);
  const [emitOpen, setEmitOpen] = useState(false);
  const [transmitting, setTransmitting] = useState(false);
  const [eventKind, setEventKind] = useState<NfeEventKind | null>(null);
  const [changingIssuer, setChangingIssuer] = useState(false);
  const [showSefaz, setShowSefaz] = useState(false);
  const [pendingOperation, setPendingOperation] = useState<{
    next: NfeDraft;
    impact: OperationChangeImpact;
  } | null>(null);

  const goTo = (id: string, selector?: string) => {
    // O painel da conferência fica acima das abas; os demais destinos moram numa aba.
    if (id !== 'nfe-check') setTab(tabOfElement(id));
    window.setTimeout(() => {
      const element = document.getElementById(id);
      if (!element) return;
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const target =
        (selector ? element.querySelector(selector) : null) ??
        element.querySelector('input:not([type=hidden]), textarea, button');
      (target as HTMLElement | null)?.focus({ preventScroll: true });
    }, 60);
  };

  const openOperation = (uuid: string) =>
    window.open(`${OPERATIONS_ROUTE}/${uuid}`, '_blank', 'noopener');

  const entryFor = (issue: NfeIssue, index: number): PreValidationEntry => {
    const base = {
      key: `${issue.code}-${index}`,
      message: nfeIssueText(issue, text),
      blocking: issue.blocking,
    };
    const target = issue.target;
    if (target.kind === 'field') {
      const id =
        target.field === 'state_registration' ? 'nfe-field-recipient' : `nfe-field-${target.field}`;
      return { ...base, action: { label: A.goToField, onClick: () => goTo(id) } };
    }
    if (target.kind === 'item') {
      return {
        ...base,
        action: {
          label: A.goToField,
          onClick: () =>
            goTo(`nfe-item-${target.key}`, `[name="items.${target.key}.${target.field}"]`),
        },
      };
    }
    if (target.kind === 'product') {
      const product = resolved?.items.find((item) => item.key === target.key);
      const toItem = { label: A.goToField, onClick: () => goTo(`nfe-item-${target.key}`) };
      if (editable && canCompleteProduct && product) {
        return {
          ...base,
          action: {
            label: A.completeProduct,
            onClick: () =>
              setProductPanel({ uuid: target.product_uuid, name: product.product_name }),
          },
          secondaryAction: toItem,
        };
      }
      return { ...base, action: toItem };
    }
    return {
      ...base,
      action: { label: A.openOperation, onClick: () => openOperation(target.operation_uuid) },
    };
  };

  const groupsOf = (list: NfeIssue[]): PreValidationGroup[] =>
    groupIssues(list).map(({ group, issues: grouped }) => ({
      key: group,
      title: text.check.groups[group],
      entries: grouped.map((issue, index) => entryFor(issue, index)),
    }));
  const checkGroups = groupsOf(issues);
  const blockingCount = issues.filter((i) => i.blocking).length;
  const warningCount = issues.length - blockingCount;
  const checkSummary =
    [
      blockingCount
        ? countLabel(blockingCount, text.check.blockingOne, text.check.blockingMany)
        : null,
      warningCount
        ? countLabel(warningCount, text.check.warningsOne, text.check.warningsMany)
        : null,
    ]
      .filter(Boolean)
      .join(' ') || text.check.ready;
  const warningGroups = groupsOf(issues.filter((i) => !i.blocking));

  // ---- gravar, duplicar, conferir e emitir ----
  const invalidateList = () => queryClient.invalidateQueries({ queryKey: [nfeQueryKey.list] });

  const persist = async (
    opts: { silent?: boolean; emit?: boolean } = {}
  ): Promise<NfeDetail | null> => {
    setSaving(true);
    try {
      if (isNew) {
        const created = await createNfe(draft, author);
        await invalidateList();
        if (!opts.silent) toaster.success({ title: text.emission.createdToast });
        navigate(`${NFE_ROUTE}/${created.uuid}`, {
          replace: true,
          state: opts.emit ? { emit: true } : null,
        });
        return created;
      }
      if (!dirty && detail) return detail;
      const saved = await saveNfe(nfeId as string, draft, author);
      queryClient.setQueryData([nfeQueryKey.detail, nfeId], saved);
      await invalidateList();
      if (!opts.silent) toaster.success({ title: text.emission.savedToast });
      return saved;
    } catch (error) {
      toaster.error({ title: A.saveDraft, description: extractApiErrorMessage(error) });
      return null;
    } finally {
      setSaving(false);
    }
  };

  const checkAndEmit = async () => {
    setChecking(true);
    try {
      const fresh = await resolveNfe(draft, nfeId);
      const found = nfeCheck(fresh, checkLabels);
      setChecked(true);
      if (!canTransmit(found)) {
        setCheckOpen(true);
        // Abre a primeira aba com pendência que impede (na ordem das abas).
        const blockingTabs = found.filter((i) => i.blocking).map(issueTab);
        const firstTab = TAB_ORDER.find((candidate) => blockingTabs.includes(candidate));
        if (firstTab) setTab(firstTab);
        goTo('nfe-check');
        toaster.error({ title: text.check.title, description: text.errors.fixBefore });
        return;
      }
      if (isNew) {
        await persist({ silent: true, emit: true });
        return;
      }
      const saved = await persist({ silent: true });
      if (saved) setEmitOpen(true);
    } catch (error) {
      toaster.error({ title: text.check.title, description: extractApiErrorMessage(error) });
    } finally {
      setChecking(false);
    }
  };

  // A nota nova é criada e aberta já pedindo a emissão.
  const autoEmit = useRef((location.state as { emit?: boolean } | null)?.emit === true);
  useEffect(() => {
    if (!autoEmit.current || !detail || !editable) return;
    autoEmit.current = false;
    navigate(location.pathname, { replace: true, state: null });
    void checkAndEmit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail, editable]);

  const transmit = async () => {
    if (!nfeId) return;
    setTransmitting(true);
    try {
      const next = await transmitNfe(nfeId, draft, author);
      queryClient.setQueryData([nfeQueryKey.detail, nfeId], next);
    } catch (error) {
      setEmitOpen(false);
      setCheckOpen(true);
      toaster.error({ title: text.emission.title, description: extractApiErrorMessage(error) });
    } finally {
      setTransmitting(false);
    }
  };

  const fileLabels = {
    taxField: taxLabels,
    homologation: languageGB.fiscalKit.environment.homologation,
  };

  // A resposta da SEFAZ fecha o envio e aparece na nota.
  const lastStatus = useRef(detail?.status);
  useEffect(() => {
    const previous = lastStatus.current;
    lastStatus.current = detail?.status;
    if (!detail || previous !== 'processing' || detail.status === 'processing') return;
    setEmitOpen(false);
    void invalidateList();
    if (detail.status === 'authorized') {
      setCheckOpen(false);
      // A venda passa a mostrar a nota dela.
      if (detail.draft.source?.kind === 'sale')
        void queryClient.invalidateQueries({ queryKey: [queryKey.sales.sale] });
      toaster.success({
        title: text.emission.authorizedToast,
        description: fill(text.emission.authorizedTitle, {
          number: detail.authorization?.number ?? detail.number ?? '',
        }),
        action: { label: A.danfe, onClick: () => downloadDanfe(detail, text, fileLabels) },
      });
    } else if (detail.status === 'rejected') {
      toaster.error({ title: text.emission.rejectedToast });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail?.status]);

  const duplicate = async () => {
    if (!nfeId) return;
    try {
      const created = await duplicateNfe(nfeId, author);
      await invalidateList();
      toaster.success({ title: text.emission.duplicatedToast });
      navigate(`${NFE_ROUTE}/${created.uuid}`);
    } catch (error) {
      toaster.error({ title: A.duplicate, description: extractApiErrorMessage(error) });
    }
  };

  // ---- trocar a Operação (ESP-15, regra 4) ----
  const changeOperation = async (uuid: string | null) => {
    if (uuid === draft.operation_uuid) return;
    const next: NfeDraft = {
      ...draft,
      operation_uuid: uuid,
      // As parcelas que vieram da Venda valem até a primeira Operação escolhida, inclusive.
      financial: {
        ...draft.financial,
        installments: draft.operation_uuid ? null : draft.financial.installments,
        apportionment: null,
      },
    };
    if (!uuid || !draft.operation_uuid || !draft.items.length || !resolved) {
      setDraft(next);
      return;
    }
    try {
      const after = await resolveNfe(next, nfeId);
      const impact = operationChangeImpact(
        draft.items.map((item) => {
          const before = resolved.items.find((i) => i.key === item.key);
          return {
            key: item.key,
            name: before?.product_name ?? '',
            before: orderValues(before),
            after: orderValues(after.items.find((i) => i.key === item.key)),
            overrides: item.overrides,
          };
        })
      );
      if (impact.manual.length) {
        setPendingOperation({ next, impact });
        return;
      }
      setDraft(next);
      if (impact.changed.length)
        toaster.info({ title: text.operationChange.title, description: changedText(impact) });
    } catch {
      setDraft(next);
    }
  };

  const changedText = (impact: OperationChangeImpact) =>
    fill(
      countLabel(
        impact.changed.length,
        text.operationChange.changedOne,
        text.operationChange.changedMany
      ),
      {
        names: impact.changed.map((c) => c.name).join(', '),
      }
    );

  const applyPendingOperation = (keepManual: boolean) => {
    if (!pendingOperation) return;
    const { next } = pendingOperation;
    setDraft({
      ...next,
      items: next.items.map((item) => ({
        ...item,
        overrides: applyOperationChange(item.overrides, keepManual),
      })),
    });
    setPendingOperation(null);
  };

  // ---- opções ----
  const operation = options?.operations.find((o) => o.uuid === draft.operation_uuid) ?? null;
  const intentGroups = prioritizeGroup(
    INTENT_GROUPS.map((group) => ({
      key: group,
      label: languageGB.operationFiscal.intentGroups[group],
    })),
    prefill?.suggestedGroup ?? null
  );
  // 22/12/2026 (ajustes fiscais de 18 a 21/12, tela 16): a lista só traz Operações de saída ativas, mas a GRAVADA na
  // nota continua nela mesmo inativa (front oficial: `persistedNatureOptionRef`), com o selo "Inativa".
  const savedOperation = detail?.resolved.operation ?? null;
  const persistedOperation =
    savedOperation && detail?.draft.operation_uuid === savedOperation.uuid
      ? { uuid: savedOperation.uuid, name: savedOperation.name, intent_group: savedOperation.intent_group }
      : null;
  const intentItems: IntentSelectItem[] = intentItemsWithPersisted(
    (options?.operations ?? []).map((o) => ({
      value: o.uuid,
      label: o.name,
      group: o.intent_group,
      description: o.usage,
      example: o.example,
      unavailable: !!o.unsupported,
    })),
    persistedOperation,
    text.operationInactive
  );
  const recipientOptions: Option[] = (options?.recipients ?? []).map((r) => ({
    value: r.uuid,
    label: `${r.name} · ${r.document ?? r.country}`,
  }));
  const productAllowed = (productType: string | null) =>
    !operation ||
    !operation.accepted_product_types.length ||
    (!!productType && operation.accepted_product_types.includes(productType));
  const productOptions: Option[] = (options?.products ?? [])
    .filter((p) => p.issues_invoice)
    .map((p) => ({
      value: p.uuid,
      label: productAllowed(p.product_type)
        ? `${p.code} · ${p.name}`
        : `${p.code} · ${p.name} — ${text.item.notAllowed}`,
      disabled: !productAllowed(p.product_type),
    }));
  const harvestOptions: Option[] = (options?.harvests ?? []).map((h) => ({ value: h, label: h }));
  const freightOptions: Option[] = NFE_FREIGHTS.map((f) => ({ value: f, label: text.freight[f] }));
  const issuerOptions: Option[] = (options?.issuers ?? []).map((i) => ({
    value: i.uuid,
    label: `${i.name} · ${i.uf ?? ''}`,
  }));

  const addProduct = (uuid: string) => {
    const product = options?.products.find((p) => p.uuid === uuid);
    if (!product) return;
    patch({
      items: [
        ...draft.items,
        {
          key: newItemKey(),
          product_uuid: uuid,
          quantity: 0,
          unit_price: product.price ?? 0,
          overrides: {},
        },
      ],
    });
  };

  // ---- leitura ----
  /** A regra do ano soma IBS e CBS: o total a receber difere do total da nota. */
  const hasPayable = payableDiffers(resolved?.totals.total, resolved?.totals.payable);
  const recipient = resolved?.recipient ?? null;
  const missingLabels = (item: NfeResolvedItem) =>
    item.fiscal_missing_fields.map(
      (field) =>
        (languageGB.productFiscal.fields as unknown as Record<string, string>)[field] ?? field
    );
  const finalityLabel = (code: string | null | undefined) =>
    code
      ? ((text.finality as Record<string, string>)[code] ??
        codeText(entries, 'finalidade_nfe', code, '—'))
      : '—';
  const registrationText = recipient
    ? (recipient.state_registration ?? (recipient.foreign ? F.foreign : F.notContributor))
    : '—';

  // Aba Itens: a Operação e o que ela decide (CFOP pelo destino, finalidade) e a safra.
  const operationItems: DetailItem[] = [
    ...(!editable
      ? [{ itemKey: 'operation', label: F.operation, value: resolved?.operation?.name ?? '—' }]
      : []),
    {
      itemKey: 'cfop',
      label: F.cfop,
      hint: H.cfop,
      value: resolved?.operation_cfop
        ? codeText(entries, 'cfop', resolved.operation_cfop, '—')
        : '—',
    },
    { itemKey: 'finality', label: F.finality, value: finalityLabel(resolved?.operation?.finality) },
    ...(!editable ? [{ itemKey: 'harvest', label: F.harvest, value: draft.harvest ?? '—' }] : []),
  ];

  // Aba Destinatário e transporte: quem recebe, o destino e a saída.
  const optionLabel = (list: Option[], value: string | null | undefined) =>
    value ? (list.find((o) => o.value === value)?.label ?? value) : '—';
  const weight = (value: number | null | undefined) =>
    value === null || value === undefined
      ? '—'
      : value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

  // Pagamento e frete, e a guia (leitura).
  const paymentItems: DetailItem[] = [
    {
      itemKey: 'payment',
      label: F.paymentType,
      value: optionLabel(nfeTypePaymentOptions, draft.payment_type),
    },
    { itemKey: 'freight', label: F.freight, value: text.freight[draft.freight] },
    { itemKey: 'vehicle', label: text.noteLinks.vehicle, value: draft.vehicle_plate ?? '—' },
  ];
  const guideItems: DetailItem[] = [
    { itemKey: 'net', label: text.transportGuide.netWeight, value: weight(draft.net_weight) },
    { itemKey: 'gross', label: text.transportGuide.grossWeight, value: weight(draft.gross_weight) },
    {
      itemKey: 'type',
      label: text.transportGuide.typeGuide,
      value: optionLabel(nfeTypeGuideOptions, draft.type_guide),
    },
    { itemKey: 'uf', label: text.transportGuide.ufGuide, value: draft.uf_guide ?? '—' },
    { itemKey: 'number', label: text.transportGuide.numberGuide, value: draft.number_guide ?? '—' },
    { itemKey: 'serie', label: text.transportGuide.serieGuide, value: draft.serie_guide ?? '—' },
    { itemKey: 'gta', label: text.transportGuide.gta, value: draft.gta ?? '—' },
  ];

  const factItems: DetailItem[] = [
    ...(!editable
      ? [
          {
            itemKey: 'recipient',
            label: F.recipient,
            value: recipient
              ? `${recipient.name} · ${recipient.document ?? recipient.country}`
              : '—',
          },
        ]
      : []),
    { itemKey: 'registration', label: F.stateRegistration, value: registrationText },
    {
      itemKey: 'destination',
      label: F.destination,
      hint: H.destination,
      value: resolved?.scope
        ? `${text.scope[resolved.scope]}${recipient?.uf && !recipient.foreign ? ` · ${recipient.uf}` : ''}`
        : '—',
    },
    ...(!editable
      ? [
          {
            itemKey: 'departure',
            label: F.departureDate,
            value: draft.departure_date ? dateBr(draft.departure_date) : '—',
          },
        ]
      : []),
  ];

  const issuer = resolved?.issuer ?? null;
  const issuerItems: DetailItem[] = [
    {
      itemKey: 'issuer',
      label: F.issuer,
      hint: H.issuer,
      value: issuer ? `${issuer.name} · ${issuer.document}` : '—',
    },
    {
      itemKey: 'registration',
      label: F.issuerRegistration,
      value: issuer?.state_registration ?? '—',
    },
    { itemKey: 'series', label: F.series, value: issuer?.series ?? '—' },
    {
      itemKey: 'number',
      label: detail?.authorization ? F.number : F.nextNumber,
      value: detail?.authorization?.number ?? detail?.number ?? issuer?.next_number ?? '—',
    },
    {
      itemKey: 'environment',
      label: F.environment,
      value: issuer ? (
        <Badge
          label={text.environment[issuer.environment]}
          variant={issuer.environment === 'homologacao' ? 'warning' : 'success'}
        />
      ) : (
        '—'
      ),
    },
  ];

  // ---- avisos do topo ----
  const rejection = detail?.status === 'rejected' ? detail.rejection : null;
  const rejectionTarget = rejection?.target ?? null;
  const rejectionAction = (() => {
    if (!rejectionTarget || !editable) return undefined;
    if (rejectionTarget.kind === 'product') {
      const item = resolved?.items.find((i) => i.key === rejectionTarget.item_key);
      if (canCompleteProduct) {
        return {
          label: A.fixAtOrigin,
          onClick: () =>
            setProductPanel({ uuid: rejectionTarget.product_uuid, name: item?.product_name ?? '' }),
        };
      }
      return { label: A.goToField, onClick: () => goTo(`nfe-item-${rejectionTarget.item_key}`) };
    }
    if (rejectionTarget.kind === 'field')
      return { label: A.goToField, onClick: () => goTo('nfe-field-recipient') };
    return {
      label: A.fixAtOrigin,
      to: `${OPERATIONS_ROUTE}/${rejectionTarget.operation_uuid}`,
      newTab: true,
    };
  })();
  const rejectionReason = rejection
    ? rejection.reason && text.rejection.reasons[rejection.reason]
      ? fill(text.rejection.reasons[rejection.reason], rejection.params)
      : text.rejection.unknown
    : null;
  const rejectionNext = rejection
    ? rejection.reason && text.rejection.next[rejection.reason]
      ? text.rejection.next[rejection.reason]
      : text.rejection.support
    : null;

  // Onda F10 (03/12/2026; ESP-27, aceite 1): o aviso do sino abre a nota no campo a corrigir (`?campo=rejeicao`), uma
  // vez: o item do produto sem o dado ou o destinatário; na Operação, o aviso da rejeição já leva a ela.
  const focusRejection = useRef(searchParams.get('campo') === 'rejeicao');
  useEffect(() => {
    if (!focusRejection.current || !rejectionTarget || !editable) return;
    focusRejection.current = false;
    if (rejectionTarget.kind === 'product') goTo(`nfe-item-${rejectionTarget.item_key}`);
    else if (rejectionTarget.kind === 'field') goTo('nfe-field-recipient');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rejectionTarget, editable]);

  const unavailable = detail?.status === 'draft' ? detail.unavailable : null;
  const authorization = detail?.authorization ?? null;
  const emitPhase: NfeEmitPhase =
    detail?.status === 'processing'
      ? detail.transmission === 'waiting'
        ? 'waiting'
        : 'sending'
      : 'summary';

  // ---- seções ----
  // O que a origem da nota nova sugere para a Operação.
  const saleText = languageGB.sales.sale.nfeDraft;
  const suggestedGroup = intentGroups.find((group) => group.key === prefill?.suggestedGroup);
  const operationHint =
    prefill?.suggestedOperation && draft.operation_uuid === prefill.suggestedOperation.uuid
      ? fill(saleText.suggestedOperation, { operation: prefill.suggestedOperation.label })
      : suggestedGroup && !draft.operation_uuid
        ? fill(text.source.suggestedGroup, { group: suggestedGroup.label })
        : null;
  const operationChoices = (prefill?.operationChoices ?? []).filter((choice) =>
    options?.operations.some((o) => o.uuid === choice.uuid)
  );
  // Aberta na nota de Venda de animais ou de Pesagem, ou com algum dado dela; não some quando a pessoa apaga o campo.
  const guideOpened = useRef(false);
  guideOpened.current = guideOpened.current || showsTransportGuide(draft);
  const guideShown = guideOpened.current;

  const operationSection = (
    <FormSection title={S.operation} hint={H.operation}>
      <Stack gap={4}>
        {editable && (
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} alignItems="start">
            <Box id="nfe-field-operation" minW={0}>
              <IntentSelect
                name="operation_uuid"
                label={F.operation}
                tooltip={H.operation}
                placeholder={F.operationPlaceholder}
                groups={intentGroups}
                items={intentItems}
                value={draft.operation_uuid}
                onChange={(value) => void changeOperation(value)}
                isRequired
                loading={optionsQuery.isLoading}
              />
              {operationHint && (
                <Text fontSize="xs" color="fg.muted" mt={1}>
                  {operationHint}
                </Text>
              )}
            </Box>
            <Select
              name="harvest"
              label={F.harvest}
              placeholder={F.harvestPlaceholder}
              options={harvestOptions}
              value={harvestOptions.find((o) => o.value === draft.harvest) ?? null}
              onChange={(selected) =>
                patch({ harvest: (selected as Option | null)?.value ?? null })
              }
            />
          </SimpleGrid>
        )}
        {isNew && prefill?.operationConflict && (
          <BlockNotice
            mt={0}
            title={saleText.operationConflict}
            reason={operationChoices.length ? saleText.operationConflictHint : undefined}
            items={operationChoices.map((choice) => ({
              key: choice.uuid,
              text: choice.label,
              action: {
                label: saleText.useOperation,
                onClick: () => void changeOperation(choice.uuid),
              },
            }))}
          />
        )}
        {isNew && prefill?.operationWarning && (
          <BlockNotice mt={0} tone="info" title={prefill.operationWarning} />
        )}
        {isNew && prefill?.hasServiceItems && (
          <BlockNotice mt={0} tone="info" title={saleText.serviceItems} />
        )}
        <DetailGrid columns={{ base: 1, md: 2, lg: 3 }} items={operationItems} />
      </Stack>
    </FormSection>
  );

  // Vínculos que a Operação exige (ou que a nota já tem). O veículo fica em "Pagamento e frete".
  const requires = resolved?.operation?.requires;
  const showRefNfe = !!requires?.invoice || !!draft.ref_nfe;
  const showOrder = !!requires?.order || !!draft.order_number;
  const linksSection = (showRefNfe || showOrder) && (
    <FormSection title={text.noteLinks.title} hint={text.noteLinks.hint}>
      {editable ? (
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} alignItems="start">
          {showRefNfe && (
            <Box id="nfe-field-ref_nfe" minW={0}>
              <MaskedInput
                kind="digits"
                name="ref_nfe"
                label={text.noteLinks.refNfe}
                maxLength={REF_NFE_LENGTH}
                isRequired={!!requires?.invoice}
                value={draft.ref_nfe ?? ''}
                onChange={(event) => patch({ ref_nfe: event.target.value || null })}
              />
            </Box>
          )}
          {showOrder && (
            <Box id="nfe-field-order_number" minW={0}>
              <Input
                name="order_number"
                label={text.noteLinks.orderNumber}
                maxLength={ORDER_NUMBER_MAX}
                isRequired={!!requires?.order}
                value={draft.order_number ?? ''}
                onChange={(event) => patch({ order_number: event.target.value || null })}
              />
            </Box>
          )}
        </SimpleGrid>
      ) : (
        <DetailGrid
          columns={{ base: 1, md: 2 }}
          items={[
            ...(showRefNfe
              ? [{ itemKey: 'ref', label: text.noteLinks.refNfe, value: draft.ref_nfe ?? '—' }]
              : []),
            ...(showOrder
              ? [
                  {
                    itemKey: 'order',
                    label: text.noteLinks.orderNumber,
                    value: draft.order_number ?? '—',
                  },
                ]
              : []),
          ]}
        />
      )}
    </FormSection>
  );

  const noteTypeLabel =
    typeKind === 'credit' ? text.noteTypes.typeCredit : text.noteTypes.typeDebt;
  const noteTypeSection = typeKind && (
    <FormSection title={text.noteTypes.title} hint={text.noteTypes.hint}>
      {editable ? (
        <Box id="nfe-field-note_type" maxW={{ base: 'full', md: '560px' }}>
          <Select
            name="note_type"
            label={noteTypeLabel}
            isRequired
            options={noteTypeOptions(typeKind)}
            value={noteTypeOptions(typeKind).find((o) => o.value === draft.note_type) ?? null}
            onChange={(selected) =>
              patch({ note_type: (selected as Option | null)?.value ?? null })
            }
          />
        </Box>
      ) : (
        <DetailGrid
          items={[
            {
              itemKey: 'note_type',
              label: noteTypeLabel,
              value: optionLabel(noteTypeOptions(typeKind), draft.note_type),
            },
          ]}
        />
      )}
    </FormSection>
  );

  const recipientSection = (
    <FormSection title={S.recipient} hint={H.destination}>
      <Stack gap={4}>
        {editable && (
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} alignItems="start">
            <Box id="nfe-field-recipient" minW={0}>
              <Select
                name="recipient_uuid"
                label={F.recipient}
                placeholder={F.recipientPlaceholder}
                isRequired
                options={recipientOptions}
                loading={optionsQuery.isLoading}
                value={recipientOptions.find((o) => o.value === draft.recipient_uuid) ?? null}
                onChange={(selected) =>
                  patch({ recipient_uuid: (selected as Option | null)?.value ?? null })
                }
              />
            </Box>
            <Input
              name="departure_date"
              type="date"
              label={F.departureDate}
              value={draft.departure_date ?? ''}
              onChange={(event) => patch({ departure_date: event.target.value || null })}
            />
          </SimpleGrid>
        )}
        <DetailGrid columns={{ base: 1, md: 2, lg: 3 }} items={factItems} />
      </Stack>
    </FormSection>
  );

  const paymentSection = (
    <FormSection title={S.transport}>
      {editable ? (
        <SimpleGrid columns={{ base: 1, md: 3 }} gap={4} alignItems="start">
          <Box id="nfe-field-payment_type" minW={0}>
            <Select
              name="payment_type"
              label={F.paymentType}
              placeholder={F.paymentTypePlaceholder}
              isRequired
              options={nfeTypePaymentOptions}
              value={nfeTypePaymentOptions.find((o) => o.value === draft.payment_type) ?? null}
              onChange={(selected) =>
                patch({ payment_type: (selected as Option | null)?.value ?? null })
              }
            />
          </Box>
          <Select
            name="freight"
            label={F.freight}
            options={freightOptions}
            noClearable
            value={freightOptions.find((o) => o.value === draft.freight) ?? null}
            onChange={(selected) =>
              patch({ freight: ((selected as Option | null)?.value as NfeFreight) ?? 'none' })
            }
          />
          <Box id="nfe-field-vehicle_plate" minW={0}>
            <MaskedInput
              kind="plate"
              name="vehicle_plate"
              label={text.noteLinks.vehicle}
              isRequired={!!requires?.vehicle}
              value={draft.vehicle_plate ?? ''}
              onChange={(event) => patch({ vehicle_plate: event.target.value || null })}
            />
          </Box>
        </SimpleGrid>
      ) : (
        <DetailGrid columns={{ base: 1, md: 3 }} items={paymentItems} />
      )}
    </FormSection>
  );

  const G = text.transportGuide;
  const guideSection = guideShown && (
    <FormSection title={G.title} hint={G.hint}>
      {editable ? (
        <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4} alignItems="start">
          <MaskedInput
            kind="weight"
            name="net_weight"
            label={G.netWeight}
            decimalPlaces={3}
            value={draft.net_weight ?? null}
            onValueChange={(value) => patch({ net_weight: value })}
          />
          <MaskedInput
            kind="weight"
            name="gross_weight"
            label={G.grossWeight}
            decimalPlaces={3}
            value={draft.gross_weight ?? null}
            onValueChange={(value) => patch({ gross_weight: value })}
          />
          <Select
            name="type_guide"
            label={G.typeGuide}
            options={nfeTypeGuideOptions}
            value={nfeTypeGuideOptions.find((o) => o.value === draft.type_guide) ?? null}
            onChange={(selected) =>
              patch({ type_guide: (selected as Option | null)?.value ?? null })
            }
          />
          <Box id="nfe-field-uf_guide" minW={0}>
            <Select
              name="uf_guide"
              label={G.ufGuide}
              isRequired={!!draft.type_guide}
              options={ufOptions}
              value={ufOptions.find((o) => o.value === draft.uf_guide) ?? null}
              onChange={(selected) =>
                patch({ uf_guide: (selected as Option | null)?.value ?? null })
              }
            />
          </Box>
          <Box id="nfe-field-number_guide" minW={0}>
            <Input
              name="number_guide"
              label={G.numberGuide}
              isRequired={!!draft.type_guide}
              maxLength={GUIDE_MAX}
              value={draft.number_guide ?? ''}
              onChange={(event) => patch({ number_guide: event.target.value || null })}
            />
          </Box>
          <Input
            name="serie_guide"
            label={G.serieGuide}
            maxLength={GUIDE_MAX}
            value={draft.serie_guide ?? ''}
            onChange={(event) => patch({ serie_guide: event.target.value || null })}
          />
          <Input
            name="gta"
            label={G.gta}
            maxLength={GUIDE_MAX}
            value={draft.gta ?? ''}
            onChange={(event) => patch({ gta: event.target.value || null })}
          />
        </SimpleGrid>
      ) : (
        <DetailGrid columns={{ base: 1, md: 2, lg: 3 }} items={guideItems} />
      )}
    </FormSection>
  );

  const issuerSection = (
    <FormSection title={S.issuer}>
      <Stack gap={3} id="nfe-field-issuer">
        <DetailGrid columns={{ base: 1, md: 2, lg: 3 }} items={issuerItems} />
        {editable && (options?.issuers.length ?? 0) > 1 && (
          <Flex gap={3} align="flex-end" wrap="wrap">
            {changingIssuer ? (
              <>
                <Box flex="1" minW="220px" maxW="420px">
                  <Select
                    name="issuer_uuid"
                    label={F.issuer}
                    options={issuerOptions}
                    noClearable
                    value={
                      issuerOptions.find((o) => o.value === (draft.issuer_uuid ?? issuer?.uuid)) ??
                      null
                    }
                    onChange={(selected) => {
                      patch({ issuer_uuid: (selected as Option | null)?.value ?? null });
                      setChangingIssuer(false);
                    }}
                  />
                </Box>
                <Button
                  title={A.keepIssuer}
                  action="cancel"
                  variant="ghost"
                  size="sm"
                  type="button"
                  onClick={() => setChangingIssuer(false)}
                />
              </>
            ) : (
              <Button
                title={A.changeIssuer}
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => setChangingIssuer(true)}
              />
            )}
          </Flex>
        )}
      </Stack>
    </FormSection>
  );

  const itemsSection = resolved && (
    <FormSection title={S.items} hint={H.items}>
      <Stack gap={4}>
        {editable && (
          <Box maxW={{ base: 'full', md: '560px' }}>
            <Select
              name="product_picker"
              label={F.product}
              placeholder={F.productPlaceholder}
              options={productOptions}
              isOptionDisabled={(option) => !!option.disabled}
              loading={optionsQuery.isLoading}
              value={null}
              onChange={(selected) => {
                const value = (selected as Option | null)?.value;
                if (value) addProduct(value);
              }}
            />
          </Box>
        )}
        {resolved.items.map((item) => (
          <NfeItemCard
            key={item.key}
            item={item}
            draft={draft.items.find((d) => d.key === item.key) ?? null}
            editable={editable}
            missing={missingLabels(item)}
            hasOperation={!!resolved.operation}
            canCompleteProduct={canCompleteProduct}
            onChange={(next) => patchItem(item.key, next)}
            onRemove={() => patch({ items: draft.items.filter((d) => d.key !== item.key) })}
            onDetails={() => setDetailsKey(item.key)}
            onCompleteProduct={() =>
              setProductPanel({ uuid: item.product_uuid, name: item.product_name })
            }
          />
        ))}
        {resolved.items.length > 0 && (
          <Flex justify="flex-end" gap={3} align="baseline" wrap="wrap">
            <Text color="fg.muted">{F.total}</Text>
            <Text fontSize="xl" fontWeight="semibold" css={{ fontVariantNumeric: 'tabular-nums' }}>
              {money(resolved.totals.total)}
            </Text>
            {hasPayable && (
              <>
                <Text color="fg.muted">{text.payable.total}</Text>
                <Text
                  fontSize="xl"
                  fontWeight="semibold"
                  css={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {money(resolved.totals.payable)}
                </Text>
              </>
            )}
          </Flex>
        )}
      </Stack>
    </FormSection>
  );

  // Mensagens que a nota leva em cada item (da Operação, da UF, do destino e do produto; ESP-09).
  const itemsWithMessages = (resolved?.items ?? []).filter((item) => item.messages.length > 0);
  const itemMessagesSection = itemsWithMessages.length > 0 && (
    <FormSection title={S.itemMessages} hint={H.messages}>
      <DetailGrid
        columns={{ base: 1 }}
        items={itemsWithMessages.map((item) => ({
          itemKey: item.key,
          label: `${item.position}. ${item.product_name}`,
          value: (
            <Stack gap={1}>
              {item.messages.map((message, index) => (
                <Text key={`${item.key}-${index}`}>{message}</Text>
              ))}
            </Stack>
          ),
        }))}
      />
    </FormSection>
  );

  const messagesSection = (
    <FormSection title={S.messages} hint={H.messages}>
      {editable ? (
        <Textarea
          name="complement"
          label={F.complement}
          tooltip={H.complement}
          placeholder={F.complementPlaceholder}
          maxLength={2000}
          value={draft.complement}
          onChange={(event) => patch({ complement: event.target.value })}
        />
      ) : (
        <DetailGrid
          items={[
            { itemKey: 'complement', label: F.complement, value: draft.complement.trim() || '—' },
          ]}
        />
      )}
    </FormSection>
  );

  const financialSection = resolved && (
    <FormSection title={S.financial}>
      <NfeFinancialSection
        resolved={resolved}
        draft={draft}
        editable={editable}
        canChange={canOverride}
        onChange={(financial) => patch({ financial })}
        author={author}
        receivable={detail?.receivable ?? null}
        frozen={!!authorization}
      />
    </FormSection>
  );

  const authorizedSection = authorization && (
    <FormSection title={S.note}>
      <DetailGrid
        columns={{ base: 1, md: 2 }}
        items={[
          {
            itemKey: 'number',
            label: F.number,
            value: `${authorization.number} · ${fill(text.void.seriesOption, { number: authorization.series })}`,
          },
          {
            itemKey: 'authorizedAt',
            label: F.authorizedAt,
            value: dateBr(authorization.authorized_at),
          },
          {
            itemKey: 'key',
            label: F.accessKey,
            hint: H.accessKey,
            value: (
              <Text as="span" css={{ fontVariantNumeric: 'tabular-nums', wordBreak: 'break-all' }}>
                {authorization.access_key}
              </Text>
            ),
          },
          { itemKey: 'protocol', label: F.protocol, value: authorization.protocol },
        ]}
      />
    </FormSection>
  );

  // Avisos e conferência: acima das abas, à vista em qualquer uma.
  const notices = (
    <Stack gap={2}>
      {draft.source && (
        <BlockNotice
          mt={0}
          tone="info"
          title={fill(text.source.noteFrom, { origin: noteSourceLabel(draft.source, text.source) })}
          reason={isNew ? text.source.hint : undefined}
          action={{
            label: text.source.openOrigin,
            to: noteSourcePath(draft.source),
            newTab: true,
          }}
        />
      )}
      {rejection && (
        <Box>
          <BlockNotice
            mt={0}
            reason={rejectionReason}
            nextStep={rejectionNext}
            action={rejectionAction}
            secondaryAction={{
              label: text.rejection.details,
              onClick: () => setShowSefaz((v) => !v),
            }}
          />
          {showSefaz && (
            <Text fontSize="sm" color="fg.muted" mt={2} px={4}>
              {fill(text.rejection.code, { code: rejection.code, text: rejection.text })}
            </Text>
          )}
        </Box>
      )}
      {unavailable && (
        <BlockNotice
          mt={0}
          reason={text.unavailable.title}
          nextStep={text.unavailable.description}
          action={editable ? { label: A.retry, onClick: () => void checkAndEmit() } : undefined}
        />
      )}
      {checkOpen && editable && (
        <Box pt={2}>
          <PreValidationPanel
            id="nfe-check"
            title={text.check.title}
            groups={checkGroups}
            loading={resolving}
            summary={resolving ? text.check.checking : checkSummary}
            footer={
              <Button
                title={A.close}
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => setCheckOpen(false)}
              />
            }
          />
        </Box>
      )}
    </Stack>
  );

  // ---- abas (07/12/2026): só as que se aplicam; nenhuma aba à vista fica vazia ----
  const kit = languageGB.fiscalKit;
  const hasEvents = !!detail && (detail.events.length > 0 || detail.status === 'authorized');
  const hasHistory = !!detail && detail.history.length > 0;
  const hasFinancial = !!resolved && (editable || resolved.financial.generates);
  const hasMessages = editable || itemsWithMessages.length > 0 || !!draft.complement.trim();
  const visibleTabs: Tab[] = TAB_ORDER.filter(
    (candidate) =>
      (candidate !== 'financial' || hasFinancial) &&
      (candidate !== 'messages' || hasMessages) &&
      (candidate !== 'events' || hasEvents) &&
      (candidate !== 'history' || hasHistory)
  );
  const activeTab: Tab = visibleTabs.includes(tab) ? tab : 'items';
  const tabErrors = (candidate: Tab) =>
    editable && checked ? issues.filter((i) => i.blocking && issueTab(i) === candidate).length : 0;
  const recordTabs: RecordTab[] = visibleTabs.map((candidate) => ({
    value: candidate,
    label: text.page.tabs[candidate],
    errorCount: tabErrors(candidate),
  }));

  // ---- cabeçalho com abas ----
  const number = authorization?.number ?? detail?.number ?? null;
  const series = authorization?.series ?? detail?.series ?? issuer?.series ?? null;
  const eyebrow = isNew
    ? text.page.newTitle
    : number !== null
      ? `${fill(text.page.title, { number })}${series !== null ? ` · ${fill(text.void.seriesOption, { number: series })}` : ''}`
      : text.page.draftTitle;
  const title = recipient?.name ?? resolved?.operation?.name ?? text.page.newTitle;
  const lastEntry = detail?.history.length
    ? [...detail.history].sort((a, b) => a.at.localeCompare(b.at))[detail.history.length - 1]
    : null;

  // Ações no RODAPÉ fixo (08/12/2026, dono: nunca no cabeçalho da ficha), juntas à direita, "Conferir e emitir"
  // (principal) na ponta. "Voltar" é o X do `FormContainer`.
  const showDuplicate =
    !isNew && canDuplicate && detail?.status !== 'processing' && !detail?.resolved.complement;
  const showReturn = detail?.status === 'authorized' && detail.returnable && canReturn;
  const showComplement = !!detail?.complementable && can('nfe_create');
  const footerActions = (
    <>
      {showDuplicate && (
        <Button
          title={A.duplicate}
          variant="secondary"
          type="button"
          onClick={() => void duplicate()}
        />
      )}
      {showReturn && detail && (
        <Button
          title={A.returnNote}
          variant="secondary"
          type="button"
          onClick={() => navigate(returnPath('sale', detail.uuid))}
        />
      )}
      {showComplement && detail && (
        <Button
          title={languageGB.fiscalReturn.complementary.action}
          variant="secondary"
          type="button"
          onClick={() => navigate(complementaryPath(detail.uuid))}
        />
      )}
      {editable && (
        <Button
          title={A.saveDraft}
          variant="secondary"
          type="button"
          onClick={() => void persist()}
          loading={saving}
          disabled={checking}
        />
      )}
      {editable && (
        <Button
          title={A.check}
          type="button"
          onClick={() => void checkAndEmit()}
          loading={checking}
          disabled={saving || !resolved}
        />
      )}
    </>
  );

  const loading = (!isNew && !detail) || (editable && !resolved) || optionsQuery.isLoading;
  const detailsItem = resolved?.items.find((i) => i.key === detailsKey) ?? null;
  const fieldLabel = (field: string) => (field === 'cfop' ? F.cfop : (taxLabels[field] ?? field));
  const hasFooter = !loading && (showDuplicate || showReturn || showComplement || editable);

  return (
    <FormContainer
      title={text.pageTitle}
      fullBleed
      footer={hasFooter ? <ActionFooter>{footerActions}</ActionFooter> : undefined}
    >
      <Box h="100%" overflowY="auto" px={5} pb={8} data-testid="nfe-record">
        {optionsQuery.isError && (
          <Box pt={4}>
            <QueryErrorState
              error={optionsQuery.error}
              onRetry={() => optionsQuery.refetch()}
              isRetrying={optionsQuery.isFetching}
            />
          </Box>
        )}
        {loading ? (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        ) : (
          <Tabs.Root
            value={activeTab}
            onValueChange={(details: { value: string }) => setTab(details.value as Tab)}
            variant="outline"
          >
            <RecordHeader
              eyebrow={eyebrow}
              title={title}
              status={detail ? <NfeStatusTag status={detail.status} text={text} /> : undefined}
              items={[
                { key: 'issuer', label: F.issuer, value: issuer?.name ?? '—' },
                { key: 'operation', label: F.operation, value: resolved?.operation?.name ?? '—' },
                {
                  key: 'environment',
                  label: F.environment,
                  value: issuer ? (
                    <Badge
                      label={text.environment[authorization?.environment ?? issuer.environment]}
                      variant={
                        (authorization?.environment ?? issuer.environment) === 'homologacao'
                          ? 'warning'
                          : 'success'
                      }
                    />
                  ) : (
                    '—'
                  ),
                },
                {
                  key: 'total',
                  label: F.total,
                  value: (
                    <Text
                      fontSize="inherit"
                      fontWeight="semibold"
                      css={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {money(resolved?.totals.total)}
                    </Text>
                  ),
                },
                ...(hasPayable
                  ? [
                      {
                        key: 'payable',
                        label: text.payable.amount,
                        value: (
                          <Text
                            fontSize="inherit"
                            fontWeight="semibold"
                            css={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            {money(resolved?.totals.payable)}
                          </Text>
                        ),
                      },
                    ]
                  : []),
                {
                  key: 'icms',
                  label: text.page.icms,
                  value: (
                    <Text fontSize="inherit" css={{ fontVariantNumeric: 'tabular-nums' }}>
                      {money(resolved?.totals.icms)}
                    </Text>
                  ),
                },
              ]}
              aside={
                detail ? (
                  <Stack gap={1}>
                    <Text fontSize="xs" color="fg.muted">
                      {kit.record.lastChange}
                    </Text>
                    <LastChange at={lastEntry?.at ?? detail.updated_at} by={lastEntry?.author} />
                  </Stack>
                ) : undefined
              }
            >
              <RecordTabList
                tabs={recordTabs}
                errorLabel={(count) =>
                  countLabel(count, kit.record.tabErrorsOne, kit.record.tabErrorsMany)
                }
              />
            </RecordHeader>

            <Box pt={4}>
              <EnvironmentBanner
                environment={authorization?.environment ?? issuer?.environment ?? null}
              />
              {notices}
            </Box>

            <Tabs.Content value="items">
              <Stack gap={2} pt={2}>
                {authorizedSection}
                {operationSection}
                {linksSection}
                {noteTypeSection}
                {issuerSection}
                {itemsSection}
              </Stack>
            </Tabs.Content>
            <Tabs.Content value="recipient">
              <Stack gap={2} pt={2}>
                {recipientSection}
                {paymentSection}
                {guideSection}
              </Stack>
            </Tabs.Content>
            {hasFinancial && (
              <Tabs.Content value="financial">
                <Box pt={2}>{financialSection}</Box>
              </Tabs.Content>
            )}
            {hasMessages && (
              <Tabs.Content value="messages">
                <Stack gap={2} pt={2}>
                  {itemMessagesSection}
                  {(editable || !!draft.complement.trim()) && messagesSection}
                </Stack>
              </Tabs.Content>
            )}
            {detail && hasEvents && (
              <Tabs.Content value="events">
                <Box pt={4}>
                  <NfeEventsPanel
                    detail={detail}
                    canEvents={canEvents}
                    onCancel={() => setEventKind('cancel')}
                    onCorrection={() => setEventKind('correction')}
                  />
                </Box>
              </Tabs.Content>
            )}
            {detail && hasHistory && (
              <Tabs.Content value="history">
                <Box pt={4}>
                  <NfeHistoryPanel detail={detail} fieldLabel={fieldLabel} />
                </Box>
              </Tabs.Content>
            )}
          </Tabs.Root>
        )}
      </Box>

      <NfeItemFiscalDialog
        isOpen={!!detailsItem}
        onClose={() => setDetailsKey(null)}
        item={detailsItem}
        issuer={issuer}
        scope={resolved?.scope ?? null}
        editable={editable}
        canChange={canOverride}
        overrides={draft.items.find((d) => d.key === detailsKey)?.overrides ?? {}}
        onChange={(overrides) => detailsKey && patchItem(detailsKey, { overrides })}
        entries={entries}
        entriesLoading={entriesLoading}
        author={author}
      />

      <NfeProductPanel
        product={productPanel}
        onClose={() => setProductPanel(null)}
        nfeUuid={nfeId}
        canEdit={canCompleteProduct}
        author={author}
        onSaved={async () => {
          await resolveQuery.refetch();
        }}
      />

      {resolved && (
        <NfeEmitDialog
          isOpen={emitOpen}
          onClose={() => setEmitOpen(false)}
          phase={emitPhase}
          totals={resolved.totals}
          environment={resolved.issuer?.environment ?? null}
          warnings={warningGroups}
          onTransmit={() => void transmit()}
          transmitting={transmitting}
        />
      )}

      {detail && (
        <NfeEventDialog
          kind={eventKind}
          onClose={() => setEventKind(null)}
          detail={detail}
          onDone={async (next) => {
            queryClient.setQueryData([nfeQueryKey.detail, nfeId], next);
            await invalidateList();
          }}
        />
      )}

      <CustomDialog
        isOpen={!!pendingOperation}
        onClose={() => setPendingOperation(null)}
        title={text.operationChange.title}
        size="md"
        footer={
          <>
            <Button
              title={A.cancel}
              variant="secondary"
              type="button"
              onClick={() => setPendingOperation(null)}
            />
            <Button
              title={text.operationChange.replace}
              variant="secondary"
              type="button"
              onClick={() => applyPendingOperation(false)}
            />
            <Button
              title={text.operationChange.keep}
              action="cancel"
              type="button"
              onClick={() => applyPendingOperation(true)}
            />
          </>
        }
      >
        {pendingOperation && (
          <Stack gap={3}>
            {pendingOperation.impact.changed.length > 0 && (
              <Text>{changedText(pendingOperation.impact)}</Text>
            )}
            <Text>
              {fill(text.operationChange.manual, {
                names: pendingOperation.impact.manual.map((m) => m.name).join(', '),
              })}
            </Text>
          </Stack>
        )}
      </CustomDialog>
    </FormContainer>
  );
}
