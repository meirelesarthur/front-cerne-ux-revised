// src/pages/Fiscal/Devolucao/prototype/ReturnFromDocumentPage.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F8, 03/12/2026; não portar enquanto a API não existir) — devolução a partir do documento
// (T-14, ESP-16). Rotas /administrativo/doc-fiscal/:invoiceId/devolver (devolução de compra, a partir da nota de
// entrada) e /fiscal/nfe-emitidas/:nfeId/devolver (devolução de venda, a partir da NF-e emitida), só com
// `FISCAL_PROTOTYPE` e sem item de menu (entra pela ação "Devolver" da nota de origem):
//   - a nota de origem em leitura, com o caminho para abri-la; origem cancelada, não lançada ou sem saldo → C-16;
//   - só as Operações que desfazem a da origem (ESP-03, aceite 4), com o CFOP do destino;
//   - ficha com cabeçalho e abas (o cabeçalho rola com a página; 07/12/2026; `RecordHeader` + `RecordTabList`, o padrão do Produto): no
//     cabeçalho a nota de origem, o parceiro, a Operação, o total da devolução, a situação da origem e a última
//     devolução ("Conferir e emitir" sempre visível, no rodapé fixo desde 08/12/2026, `ActionFooter`); abas Itens · Dados da nota · Devoluções emitidas (só
//     quando há) · Nota de origem, com o contador de erros por aba;
//   - parceiro da origem; trocar só com a permissão (`issue_edit`) e o motivo (ESP-16, regra 4); cancelar a
//     devolução pede `nfe_edit`, como o cancelamento da NF-e (decisão do dono, 07/12/2026; substitui a PF8-2);
//   - por item, o saldo (C-17: comprado ou vendido, já devolvido, saldo) com a quantidade a devolver na coluna de
//     entrada; nada passa do saldo (a recusa é a de `utils/returnBalance.ts`, a mesma do simulador);
//   - impostos na proporção, em leitura (C-01 "Do documento");
//   - "Conferir e emitir" pelo fluxo da NF-e (F6): resumo, estados do envio e C-09 em homologação;
//   - as devoluções desta nota, com o cancelamento (C-05 reforçada); cancelada, o saldo volta.
// Sem `nfe_create` (Contador), a tela só lê: a origem, o saldo e as devoluções.
//
// 29/12/2026 (front oficial): "Conferir e emitir" grava a devolução em digitação antes do resumo (`?devolucao=`), e ela
// já reserva o saldo; gravada, só mudam quantidades, motivo, frete e observação ("Salvar"). A aba Itens ganha
// "Estoque e título" (`ReturnEffectsPanel`), e o cancelamento diz cada efeito que desfaz.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useRef, useState } from 'react';

import { Box, Flex, SimpleGrid, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { NumberInput } from '@/components/Form/NumberInput';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { EnvironmentBanner } from '@/components/ui/EnvironmentBanner';
import { fitColumns } from '@/components/ui/fitColumns';
import { HintIcon } from '@/components/ui/HintIcon';
import { ItemBalance } from '@/components/ui/ItemBalance';
import { LastChange } from '@/components/ui/LastChange';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { RecordHeader } from '@/components/ui/RecordHeader';
import { type RecordTab, RecordTabList } from '@/components/ui/RecordTabList';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';
import { ValueOrigin } from '@/components/ui/ValueOrigin';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import {
  RETURN_REASON_MAX,
  RETURN_TAX_FIELDS,
  returnCheck,
  type ReturnProblem,
  returnProblemText,
  returnSourceBlock,
} from '@/utils/returnBalance';
import { cancelEffectLines } from '@/utils/returnEffects';

import type { Option } from '@/@types/option';

import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import { NFE_CANCEL_MOTIVO_MAX, NFE_EVENT_MOTIVO_MIN } from '@/pages/Fiscal/NfeEmitidas/nfe-event-limits';
import { NfeEmitDialog, type NfeEmitPhase } from '@/pages/Fiscal/NfeEmitidas/prototype/NfeEmitDialog';
import {
  dateBr,
  fill,
  money,
  NFE_STATUS_COLOR,
  useNfeAuthor,
} from '@/pages/Fiscal/NfeEmitidas/prototype/nfeView';
import { NFE_FREIGHTS, type NfeFreight, nfeQueryKey } from '@/pages/Fiscal/prototype/nfeService';
import { receivedDocumentsQueryKey } from '@/pages/Fiscal/prototype/receivedDocumentsService';
import {
  cancelReturn,
  getReturn,
  getReturnSource,
  RETURN_PARAM,
  type ReturnKind,
  returnPath,
  returnQueryKey,
  returnSourcePath,
  type ReturnView,
  saveReturn,
  transmitReturn,
} from '@/pages/Fiscal/prototype/returnService';

import { ReturnEffectsPanel } from './ReturnEffectsPanel';

const quantityText = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/** Dois campos lado a lado que passam a um por linha quando a peça é estreita (rodada final fiscal, `fitColumns`). */
const TWO_FIELDS = { base: 'minmax(0, 1fr)', md: fitColumns(2, { minWidth: '14rem', gap: 4 }) };

/** Problemas que aparecem enquanto a pessoa digita; os outros, só depois de "Conferir e emitir". */
const LIVE_PROBLEMS: ReturnProblem['code'][] = ['overBalance', 'invalid'];

type ReturnTab = 'items' | 'invoice' | 'returns' | 'source';

/** A aba de cada problema: o motivo da devolução fica em "Dados da nota"; o resto, em "Itens". */
const problemTab = (problem: ReturnProblem): ReturnTab => (problem.code === 'reasonLength' ? 'invoice' : 'items');

const SOURCE_STATE_COLOR = { active: 'green.600', cancelled: 'semanticNeutral.400', notLaunched: 'semanticNeutral.500' } as const;

export default function ReturnFromDocumentPage() {
  const { invoiceId, nfeId } = useParams<{ invoiceId?: string; nfeId?: string }>();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const kind: ReturnKind = location.pathname.startsWith('/fiscal/') ? 'sale' : 'entry';
  const sourceUuid = (kind === 'sale' ? nfeId : invoiceId) ?? '';
  const returnUuid = searchParams.get(RETURN_PARAM);
  return (
    <ReturnEditor
      key={`${kind}-${sourceUuid}-${returnUuid ?? 'new'}`}
      kind={kind}
      sourceUuid={sourceUuid}
      returnUuid={returnUuid}
    />
  );
}

interface ReturnEditorProps {
  kind: ReturnKind;
  sourceUuid: string;
  /** Devolução já gravada (`?devolucao=`); nula na devolução nova. */
  returnUuid: string | null;
}

function ReturnEditor({ kind, sourceUuid, returnUuid }: ReturnEditorProps) {
  const location = useLocation();
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const author = useNfeAuthor();
  const R = languageGB.fiscalReturn;
  const nfeText = languageGB.nfeEmission;
  const E = nfeText.events;
  const kit = languageGB.fiscalKit;

  // ---- permissões (premissa PF8-1; cancelar com `nfe_edit` desde 07/12/2026, como a NF-e) ----
  const canEmit = can('nfe_create');
  const canChangePartner = can('issue_edit');
  const canCancel = can('nfe_edit');
  const [tab, setTab] = useState<ReturnTab>('items');

  // ---- dados ----
  const sourceQuery = useQuery({
    queryKey: [returnQueryKey.source, kind, sourceUuid, returnUuid],
    queryFn: () => getReturnSource(kind, sourceUuid, returnUuid),
    refetchOnWindowFocus: false,
    retry: false,
  });
  // A devolução gravada; no envio, consulta até a resposta da SEFAZ.
  const recordQuery = useQuery({
    queryKey: [returnQueryKey.detail, returnUuid],
    queryFn: () => getReturn(returnUuid as string),
    enabled: !!returnUuid,
    refetchOnWindowFocus: false,
    retry: false,
    refetchInterval: (query) => ((query.state.data as ReturnView | undefined)?.status === 'processing' ? 400 : false),
  });
  const record = recordQuery.data ?? null;
  const isDraft = record?.status === 'draft';
  const data = returnUuid && !record ? null : (sourceQuery.data ?? null);

  // ---- rascunho ----
  const [operationUuid, setOperationUuid] = useState<string | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number | null>>({});
  const [changingPartner, setChangingPartner] = useState(false);
  const [partnerUuid, setPartnerUuid] = useState<string | null>(null);
  const [partnerReason, setPartnerReason] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [freight, setFreight] = useState<NfeFreight>('none');
  const [attempted, setAttempted] = useState(false);
  /** Mudança ainda não gravada (só conta na devolução gravada). */
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!returnUuid && data?.default_operation_uuid && operationUuid === null) setOperationUuid(data.default_operation_uuid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.default_operation_uuid]);

  // A devolução gravada preenche a tela uma vez.
  const loadedRef = useRef(false);
  useEffect(() => {
    if (!record || loadedRef.current) return;
    loadedRef.current = true;
    setOperationUuid(record.operation.uuid);
    setQuantities(Object.fromEntries(record.lines.map((line) => [line.key, line.quantity])));
    setReason(record.reason);
    setNotes(record.notes);
    setFreight(record.freight);
  }, [record]);

  // ---- emissão (mesmo fluxo da NF-e, F6) ----
  // Gravada pela primeira vez, a URL ganha `?devolucao=` e a tela remonta: o resumo abre pelo `state` da navegação.
  const [emitOpen, setEmitOpen] = useState(() => !!(location.state as { emit?: boolean } | null)?.emit);
  const [transmitting, setTransmitting] = useState(false);
  /** O envio partiu desta tela: a resposta da SEFAZ avisa a pessoa. */
  const [awaiting, setAwaiting] = useState(false);
  useEffect(() => {
    // O `state` já foi usado: recarregar a página não reabre o resumo.
    if ((location.state as { emit?: boolean } | null)?.emit)
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- cancelamento ----
  const [cancelTarget, setCancelTarget] = useState<ReturnView | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState<string | undefined>();
  const [cancelling, setCancelling] = useState(false);

  const refreshAll = async () => {
    await queryClient.invalidateQueries({ queryKey: [returnQueryKey.source] });
    await queryClient.invalidateQueries({ queryKey: [returnQueryKey.detail] });
    await queryClient.invalidateQueries({ queryKey: [nfeQueryKey.list] });
    await queryClient.invalidateQueries({ queryKey: [receivedDocumentsQueryKey.list] });
  };

  // Resposta da SEFAZ: fecha o diálogo e mostra o resultado.
  useEffect(() => {
    if (!awaiting || !record || record.status === 'processing' || record.status === 'draft') return;
    setAwaiting(false);
    setEmitOpen(false);
    if (record.status === 'authorized') {
      toaster.success({ title: fill(R.toasts.authorized, { number: record.number }) });
    } else {
      toaster.error({ title: R.returns.statuses[record.status] });
    }
    void refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [awaiting, record?.status]);

  // ---- conferência (a mesma regra do simulador) ----
  const source = data?.source ?? null;
  const items = useMemo(() => data?.items ?? [], [data?.items]);
  const operations = data?.operations ?? [];
  const selectedOperation = operations.find((operation) => operation.uuid === operationUuid) ?? null;
  const partnerChanged = !record && changingPartner && !!partnerUuid && partnerUuid !== source?.partner.uuid;
  // Depois de emitida, a devolução aberta só é lida: o saldo da origem não a impede mais.
  const block = source && (!record || isDraft) ? returnSourceBlock(source.state, items) : null;
  const editable = canEmit && !!data && !block && (!record || isDraft);
  /** Muda um campo e marca a devolução gravada como alterada. */
  const change = (apply: () => void) => {
    apply();
    setDirty(true);
  };

  const check = useMemo(
    () =>
      returnCheck({
        state: source?.state ?? 'active',
        items,
        operation: selectedOperation ? { uuid: selectedOperation.uuid, name: selectedOperation.name, undoes: true } : null,
        quantities,
        partner: { changed: partnerChanged, allowed: canChangePartner, reason: partnerReason },
        reason,
      }),
    [source?.state, items, selectedOperation, quantities, partnerChanged, canChangePartner, partnerReason, reason]
  );
  const visibleProblem =
    (attempted ? check.problems : check.problems.filter((problem) => LIVE_PROBLEMS.includes(problem.code))).find(
      (problem) => problem.code !== 'source'
    ) ?? null;
  const problemText = visibleProblem ? returnProblemText(visibleProblem, R.blocks, quantityText) : null;
  /** Erro curto no campo do item (acima do saldo ou valor inválido); a frase completa fica no C-16. */
  const fieldErrorOf = (key: string): string | undefined => {
    const problem = check.problems.find(
      (candidate) => (candidate.code === 'overBalance' || candidate.code === 'invalid') && candidate.key === key
    );
    if (!problem) return undefined;
    return problem.code === 'overBalance' ? R.balance.fieldErrors.overBalance : R.balance.fieldErrors.invalid;
  };

  /** Sem problema na conferência; com problema, abre a primeira aba com erro (Itens, depois Dados da nota). */
  const passesCheck = (): boolean => {
    setAttempted(true);
    if (check.problems.length === 0) return true;
    const pending = check.problems.filter((problem) => problem.code !== 'source');
    setTab(pending.some((problem) => problemTab(problem) === 'items') || !pending.length ? 'items' : 'invoice');
    window.setTimeout(() => document.getElementById('return-check')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0);
    return false;
  };

  /** Grava a devolução em digitação; nula quando o servidor recusa (o aviso já saiu). */
  const save = async (): Promise<ReturnView | null> => {
    setSaving(true);
    try {
      const saved = await saveReturn(
        {
          kind,
          source_uuid: sourceUuid,
          operation_uuid: operationUuid,
          quantities,
          partner_uuid: partnerChanged ? partnerUuid : null,
          partner_reason: partnerChanged ? partnerReason.trim() : '',
          can_change_partner: canChangePartner,
          reason: reason.trim(),
          notes: notes.trim(),
          freight,
          author,
        },
        returnUuid
      );
      queryClient.setQueryData([returnQueryKey.detail, saved.uuid], saved);
      setDirty(false);
      toaster.success({ title: R.toasts.saved });
      await refreshAll();
      return saved;
    } catch (error) {
      toaster.error({ title: R.actions.save, description: extractApiErrorMessage(error) });
      return null;
    } finally {
      setSaving(false);
    }
  };

  const saveDraft = () => {
    if (passesCheck()) void save();
  };

  // Grava antes do resumo: a devolução em digitação já reserva o saldo (29/12/2026, front oficial).
  const checkAndEmit = async () => {
    if (!passesCheck()) return;
    if (record && !dirty) {
      setEmitOpen(true);
      return;
    }
    const saved = await save();
    if (!saved) return;
    if (record) setEmitOpen(true);
    else navigate(returnPath(kind, sourceUuid, saved.uuid), { replace: true, state: { emit: true } });
  };

  const transmit = async () => {
    if (!record) return;
    setTransmitting(true);
    try {
      const sent = await transmitReturn(record.uuid);
      setAwaiting(true);
      queryClient.setQueryData([returnQueryKey.detail, sent.uuid], sent);
    } catch (error) {
      setEmitOpen(false);
      toaster.error({ title: R.actions.check, description: extractApiErrorMessage(error) });
    } finally {
      setTransmitting(false);
    }
  };

  const emitPhase: NfeEmitPhase =
    record?.status === 'processing' ? (record.transmission === 'waiting' ? 'waiting' : 'sending') : 'summary';

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    const length = cancelReason.trim().length;
    if (length < NFE_EVENT_MOTIVO_MIN) {
      setCancelError(fill(E.errors.reasonMin, { min: NFE_EVENT_MOTIVO_MIN }));
      return;
    }
    if (length > NFE_CANCEL_MOTIVO_MAX) {
      setCancelError(fill(E.errors.reasonMax, { max: NFE_CANCEL_MOTIVO_MAX }));
      return;
    }
    setCancelling(true);
    try {
      await cancelReturn(cancelTarget.uuid, cancelReason.trim(), author, canCancel);
      toaster.success({ title: R.toasts.cancelled });
      setCancelTarget(null);
      await refreshAll();
    } catch (error) {
      setCancelError(extractApiErrorMessage(error) ?? undefined);
    } finally {
      setCancelling(false);
    }
  };

  // ---- cabeçalho ----
  const title = source ? fill(R.title, { document: source.label }) : R.pageTitle;
  const sourcePath = returnSourcePath(kind, sourceUuid);

  // Ação no RODAPÉ fixo (08/12/2026, dono: nunca no cabeçalho da ficha): "Conferir e emitir" na ponta direita.
  // "Voltar" é o X do `FormContainer`.
  const footer = editable ? (
    <ActionFooter>
      {record && (
        <Button
          title={R.actions.save}
          variant="secondary"
          type="button"
          onClick={saveDraft}
          disabled={!dirty || saving || transmitting}
        />
      )}
      <Button title={R.actions.check} type="button" onClick={() => void checkAndEmit()} disabled={saving || transmitting} />
    </ActionFooter>
  ) : undefined;

  if (!data) {
    return (
      <FormContainer
        title={R.pageTitle}
        headerActions={<Button title={R.actions.back} variant="secondary" type="button" onClick={() => navigate(sourcePath)} />}
      >
        {sourceQuery.isError || recordQuery.isError ? (
          <QueryErrorState
            error={sourceQuery.error ?? recordQuery.error}
            onRetry={() => {
              if (sourceQuery.isError) void sourceQuery.refetch();
              if (recordQuery.isError) void recordQuery.refetch();
            }}
            isRetrying={sourceQuery.isFetching || recordQuery.isFetching}
          />
        ) : (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        )}
      </FormContainer>
    );
  }

  const partnerLabel = kind === 'entry' ? R.fields.supplier : R.fields.customer;
  const B = R.balance;

  // ---- seções ----
  const sourceSection = (
    <FormSection title={R.sections.source} columns={1}>
      <Stack gap={3}>
        <DetailGrid
          columns={{ base: 1, md: 3 }}
          items={[
            { itemKey: 'document', label: R.fields.document, value: source?.label ?? '—' },
            {
              itemKey: 'partner',
              label: partnerLabel,
              value: source ? `${source.partner.name}${source.partner.document ? ` · ${source.partner.document}` : ''}` : '—',
            },
            { itemKey: 'issuedAt', label: R.fields.issuedAt, value: dateBr(source?.issued_at) || '—' },
            { itemKey: 'farm', label: R.fields.farm, value: source?.farm?.name ?? '—' },
            { itemKey: 'value', label: R.fields.value, value: money(source?.value) },
            {
              itemKey: 'issuer',
              label: R.fields.issuer,
              value: data.issuer ? `${data.issuer.name}${data.issuer.uf ? ` · ${data.issuer.uf}` : ''}` : '—',
            },
          ]}
        />
        <Flex>
          <Button title={R.actions.openSource} variant="secondary" size="sm" type="button" onClick={() => navigate(sourcePath)} />
        </Flex>
      </Stack>
    </FormSection>
  );

  const partnerOptions: Option[] = (data.partners ?? [])
    .filter((partner) => partner.uuid !== source?.partner.uuid)
    .map((partner) => ({
      value: partner.uuid,
      label: partner.document ? `${partner.name} · ${partner.document}` : partner.name,
    }));
  const operationOptions: Option[] = operations.map((operation) => ({ value: operation.uuid, label: operation.name }));

  // Gravada, a devolução mantém a Operação e o parceiro: só leitura.
  const operationSection = record ? (
    <FormSection title={R.sections.operation} columns={1}>
      <DetailGrid
        columns={{ base: 1, md: 3 }}
        items={[
          { itemKey: 'operation', label: R.fields.operation, value: record.operation.name },
          { itemKey: 'cfop', label: R.fields.cfop, value: record.cfop ?? '—' },
          { itemKey: 'partner', label: partnerLabel, value: record.partner.name },
          ...(record.partner_reason
            ? [{ itemKey: 'partnerReason', label: R.fields.partnerReason, value: record.partner_reason }]
            : []),
        ]}
      />
    </FormSection>
  ) : editable && (
    <FormSection title={R.sections.operation} hint={R.hints.partner} columns={1}>
      <Stack gap={4}>
        <SimpleGrid templateColumns={TWO_FIELDS} gap={4} alignItems="start">
          <Box id="return-field-operation" minW={0}>
            <Select
              name="operation_uuid"
              label={R.fields.operation}
              tooltip={R.hints.operation}
              placeholder={R.placeholders.operation}
              isRequired
              noClearable
              options={operationOptions}
              value={operationOptions.find((option) => option.value === operationUuid) ?? null}
              onChange={(selected) => setOperationUuid((selected as Option | null)?.value ?? null)}
            />
          </Box>
          <Stack gap={1}>
            <Text fontSize="md" fontWeight="medium">
              {R.fields.cfop}
            </Text>
            <Flex align="center" gap={2} minH="38px">
              <Text css={{ fontVariantNumeric: 'tabular-nums' }}>{selectedOperation?.cfop ?? '—'}</Text>
              {selectedOperation?.cfop && <ValueOrigin origin="operation" />}
            </Flex>
          </Stack>
        </SimpleGrid>
        <SimpleGrid templateColumns={TWO_FIELDS} gap={4} alignItems="start">
          <Stack gap={1}>
            <Flex align="center" gap={2}>
              <Text fontSize="md" fontWeight="medium">
                {partnerLabel}
              </Text>
              {!canChangePartner && <HintIcon label={R.hints.partnerLocked} />}
            </Flex>
            <Flex align="center" gap={3} minH="38px" wrap="wrap">
              <Text>{source?.partner.name}</Text>
              {canChangePartner && !changingPartner && partnerOptions.length > 0 && (
                <Button
                  title={R.fields.changePartner}
                  variant="ghost"
                  size="sm"
                  type="button"
                  onClick={() => setChangingPartner(true)}
                />
              )}
            </Flex>
          </Stack>
          {changingPartner && (
            <Select
              name="partner_uuid"
              label={R.fields.changePartner}
              placeholder={R.placeholders.partner}
              options={partnerOptions}
              value={partnerOptions.find((option) => option.value === partnerUuid) ?? null}
              onChange={(selected) => {
                const value = (selected as Option | null)?.value ?? null;
                setPartnerUuid(value);
                if (!value) {
                  setChangingPartner(false);
                  setPartnerReason('');
                }
              }}
            />
          )}
        </SimpleGrid>
        {partnerChanged && (
          <Textarea
            name="partner_reason"
            label={R.fields.partnerReason}
            placeholder={R.placeholders.partnerReason}
            isRequired
            maxLength={RETURN_REASON_MAX}
            value={partnerReason}
            onChange={(event) => setPartnerReason(event.target.value)}
            helperText={fill(E.counter, { count: partnerReason.trim().length, max: RETURN_REASON_MAX })}
          />
        )}
      </Stack>
    </FormSection>
  );

  const itemsSection = (
    <FormSection title={R.sections.items} hint={editable ? R.hints.quantity : undefined} columns={1}>
      <ItemBalance
        ariaLabel={R.sections.items}
        labels={{ item: B.item, original: kind === 'entry' ? B.bought : B.sold, moved: B.returned, balance: B.balance }}
        formatQuantity={quantityText}
        rows={items.map((item) => ({
          key: item.key,
          label: item.description,
          sublabel: item.supplier_description && item.supplier_description !== item.description ? item.supplier_description : undefined,
          original: item.quantity,
          moved: item.returned,
          unit: item.unit,
        }))}
        entry={
          editable
            ? {
                header: B.toReturn,
                minWidth: '150px',
                render: (row, balance) =>
                  balance > 0 ? (
                    <Flex justify="flex-end">
                      <NumberInput
                        name={`quantities.${row.key}`}
                        aria-label={fill(B.toReturnAria, { item: String(row.label) })}
                        allowDot
                        decimalPlaces={3}
                        maxW="140px"
                        textAlign="right"
                        value={quantities[row.key] ?? null}
                        error={fieldErrorOf(row.key)}
                        onValueChange={(value) => change(() => setQuantities((prev) => ({ ...prev, [row.key]: value })))}
                      />
                    </Flex>
                  ) : (
                    <Flex justify="flex-end" align="center" gap={1}>
                      <Text color="fg.muted">—</Text>
                      <HintIcon label={B.zeroHint} />
                    </Flex>
                  ),
              }
            : undefined
        }
      />
    </FormSection>
  );

  const T = R.taxes;
  const returnedLines = editable
    ? check.lines
        .filter((line) => line.quantity > 0)
        .map((line) => ({ ...line, description: line.item.description, unit: line.item.unit }))
    : (record?.lines ?? []);
  const totals = editable || !record ? check.totals : record.totals;
  const taxesSection = (editable || record) && (
    <FormSection title={R.sections.taxes} hint={R.hints.taxes} columns={1}>
      <Stack gap={2}>
        <Flex justify="flex-end">
          <ValueOrigin origin="document" />
        </Flex>
        <SimpleTable
          ariaLabel={R.sections.taxes}
          columns={[
            { key: 'item', header: T.columns.item, minWidth: '180px' },
            { key: 'quantity', header: T.columns.quantity, align: 'right' },
            { key: 'products', header: T.columns.products, align: 'right' },
            ...RETURN_TAX_FIELDS.map((field) => ({ key: field, header: T.columns[field], align: 'right' as const })),
          ]}
          rows={[
            ...returnedLines.map((line) => ({
              key: line.key,
              cells: {
                item: line.description,
                quantity: `${quantityText(line.quantity)} ${line.unit}`,
                products: money(line.value),
                ...Object.fromEntries(RETURN_TAX_FIELDS.map((field) => [field, money(line.taxes[field])])),
              },
            })),
            {
              key: 'total',
              kind: 'total' as const,
              cells: {
                item: T.total,
                quantity: '',
                products: money(totals.products),
                ...Object.fromEntries(RETURN_TAX_FIELDS.map((field) => [field, money(totals[field])])),
              },
            },
          ]}
        />
        <Flex justify="flex-end" gap={2} align="baseline">
          <Text fontWeight="medium">{nfeText.emission.total}</Text>
          <Text fontWeight="semibold" css={{ fontVariantNumeric: 'tabular-nums' }}>
            {money(totals.total)}
          </Text>
        </Flex>
      </Stack>
    </FormSection>
  );

  // A prévia é a da devolução gravada: com mudança por gravar, ela espera o "Salvar".
  const effectsSection = record && (
    <ReturnEffectsPanel
      effects={record.effects}
      preview={dirty ? null : record.effects_preview}
      beforeIssue={isDraft || record.status === 'processing'}
      partnerName={record.partner.name}
      formatQuantity={quantityText}
    />
  );

  const freightOptions: Option[] = NFE_FREIGHTS.map((value) => ({ value, label: nfeText.freight[value] }));
  const transportSection = editable && (
    <FormSection title={R.sections.transport} columns={1}>
      <Stack gap={4}>
        <SimpleGrid templateColumns={TWO_FIELDS} gap={4}>
          <Select
            name="freight"
            label={R.fields.freight}
            noClearable
            options={freightOptions}
            value={freightOptions.find((option) => option.value === freight) ?? null}
            onChange={(selected) => change(() => setFreight(((selected as Option | null)?.value as NfeFreight) ?? 'none'))}
          />
        </SimpleGrid>
        <Textarea
          name="reason"
          label={R.fields.reason}
          placeholder={R.placeholders.reason}
          maxLength={RETURN_REASON_MAX}
          value={reason}
          onChange={(event) => change(() => setReason(event.target.value))}
          helperText={fill(E.counter, { count: reason.trim().length, max: RETURN_REASON_MAX })}
        />
        <Textarea
          name="notes"
          label={R.fields.notes}
          placeholder={R.placeholders.notes}
          value={notes}
          onChange={(event) => change(() => setNotes(event.target.value))}
        />
      </Stack>
    </FormSection>
  );

  const RT = R.returns;
  const numberOf = (view: ReturnView): string => {
    if (view.number !== null) return fill(nfeText.list.numberSeries, { number: view.number, series: view.series ?? '—' });
    return view.status === 'draft' ? nfeText.list.noNumber : RT.numberPending;
  };
  const returnsSection = (
    <FormSection title={R.sections.returns} columns={1}>
      {data.returns.length === 0 ? (
        <Text color="fg.muted">{RT.empty}</Text>
      ) : (
        <SimpleTable
          ariaLabel={RT.ariaLabel}
          columns={[
            { key: 'number', header: RT.columns.number, minWidth: '150px' },
            { key: 'date', header: RT.columns.date },
            { key: 'operation', header: RT.columns.operation, minWidth: '180px' },
            { key: 'total', header: RT.columns.total, align: 'right' },
            { key: 'status', header: RT.columns.status },
            { key: 'actions', header: RT.columns.actions, align: 'right' },
          ]}
          rows={data.returns.map((view) => ({
            key: view.uuid,
            cells: {
              number: (
                <Stack gap={0}>
                  <Text fontWeight="medium" whiteSpace="nowrap">
                    {numberOf(view)}
                  </Text>
                  {view.reason && (
                    <Text fontSize="sm" color="fg.muted" lineClamp="1">
                      {view.reason}
                    </Text>
                  )}
                </Stack>
              ),
              date: dateBr(view.authorization?.authorized_at ?? view.created_at),
              operation: (
                <Stack gap={0}>
                  <Text lineClamp="1">{view.operation.name}</Text>
                  {view.partner.uuid !== source?.partner.uuid && (
                    <Text fontSize="sm" color="fg.muted" lineClamp="1">
                      {view.partner.name}
                    </Text>
                  )}
                </Stack>
              ),
              total: money(view.totals.total),
              status: <StatusTag size="sm" label={RT.statuses[view.status]} color={NFE_STATUS_COLOR[view.status]} />,
              actions: (
                <Flex justify="flex-end" gap={1} wrap="wrap">
                  {view.uuid !== returnUuid && (
                    <Button
                      title={RT.open}
                      aria-label={fill(RT.openAria, { document: numberOf(view) })}
                      variant="ghost"
                      size="sm"
                      type="button"
                      onClick={() => navigate(returnPath(kind, sourceUuid, view.uuid))}
                    />
                  )}
                  {canCancel && view.status === 'authorized' && (
                    <Button
                      title={RT.cancel}
                      aria-label={fill(RT.cancelAria, { document: numberOf(view) })}
                      variant="ghost"
                      size="sm"
                      type="button"
                      onClick={() => {
                        setCancelReason('');
                        setCancelError(undefined);
                        setCancelTarget(view);
                      }}
                    />
                  )}
                </Flex>
              ),
            },
          }))}
        />
      )}
    </FormSection>
  );

  const blockText = block ? R.blocks[block] : null;
  /** O aviso da devolução aberta: em digitação, autorizada ou cancelada. */
  const recordNotice = !record
    ? null
    : record.status === 'draft'
      ? { tone: 'info' as const, title: R.draft.title, reason: R.draft.description }
      : record.status === 'authorized'
        ? { tone: 'ok' as const, reason: fill(R.draft.authorized, { document: numberOf(record) }) }
        : record.status === 'cancelled'
          ? { tone: 'info' as const, reason: fill(R.draft.cancelled, { document: numberOf(record) }) }
          : null;

  // ---- ficha: abas (só as que têm conteúdo) e erros por aba ----
  const shownProblems = editable
    ? (attempted ? check.problems : check.problems.filter((problem) => LIVE_PROBLEMS.includes(problem.code))).filter(
        (problem) => problem.code !== 'source'
      )
    : [];
  const errorsOf = (value: ReturnTab) => shownProblems.filter((problem) => problemTab(problem) === value).length;
  const tabs: RecordTab[] = [
    { value: 'items', label: R.tabs.items, errorCount: errorsOf('items') },
    ...(editable ? [{ value: 'invoice', label: R.tabs.invoice, errorCount: errorsOf('invoice') }] : []),
    ...(data.returns.length > 0 ? [{ value: 'returns', label: R.tabs.returns }] : []),
    { value: 'source', label: R.tabs.source },
  ];
  const activeTab = tabs.some((candidate) => candidate.value === tab) ? tab : 'items';
  const lastReturn = [...data.returns].sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null;
  const problemNotice = editable && problemText && visibleProblem && problemTab(visibleProblem) === activeTab && (
    <Box id="return-check">
      <BlockNotice
        mt={0}
        reason={problemText.reason}
        nextStep={problemText.nextStep}
        action={
          visibleProblem.code === 'noOperation' || visibleProblem.code === 'operation'
            ? {
                label: R.fields.operation,
                onClick: () =>
                  document.getElementById('return-field-operation')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
              }
            : undefined
        }
      />
    </Box>
  );

  return (
    <FormContainer title={R.pageTitle} fullBleed footer={footer}>
      <Box h="100%" overflowY="auto" px={5} pb={8} data-testid="return-record">
        <Tabs.Root value={activeTab} onValueChange={(details: { value: string }) => setTab(details.value as ReturnTab)} variant="outline">
          <RecordHeader
            eyebrow={R.kinds[kind]}
            title={title}
            status={
              record ? (
                <StatusTag size="sm" label={RT.statuses[record.status]} color={NFE_STATUS_COLOR[record.status]} />
              ) : (
                source && (
                  <StatusTag size="sm" label={R.header.sourceStates[source.state]} color={SOURCE_STATE_COLOR[source.state]} />
                )
              )
            }
            items={[
              { key: 'partner', label: partnerLabel, value: (record ?? source)?.partner.name ?? '—' },
              { key: 'issuedAt', label: R.fields.issuedAt, value: dateBr(source?.issued_at) || '—' },
              ...(editable || record
                ? [{ key: 'operation', label: R.fields.operation, value: record?.operation.name ?? selectedOperation?.name ?? '—' }]
                : []),
              {
                key: 'total',
                label: editable || record ? R.header.returnTotal : R.fields.value,
                value: (
                  <Text css={{ fontVariantNumeric: 'tabular-nums' }}>
                    {money(editable || record ? totals.total : source?.value)}
                  </Text>
                ),
              },
            ]}
            aside={
              lastReturn && (
                <Stack gap={1}>
                  <Text fontSize="xs" color="fg.muted">
                    {R.header.lastReturn}
                  </Text>
                  <LastChange at={lastReturn.created_at} by={lastReturn.created_by} />
                </Stack>
              )
            }
          >
            <RecordTabList
              tabs={tabs}
              errorLabel={(count) => countLabel(count, kit.record.tabErrorsOne, kit.record.tabErrorsMany)}
            />
          </RecordHeader>

          <Box pt={4}>
            <EnvironmentBanner environment={editable ? (data.issuer?.environment ?? null) : null} />
            {blockText && (
              <BlockNotice
                mt={0}
                reason={blockText.reason}
                nextStep={blockText.nextStep}
                action={{ label: R.actions.openSource, to: sourcePath }}
              />
            )}
            {!blockText && recordNotice && <BlockNotice mt={0} {...recordNotice} />}
          </Box>
          <Tabs.Content value="items">
            <Stack gap={2}>
              {operationSection}
              {itemsSection}
              {taxesSection}
              {effectsSection}
              {problemNotice}
            </Stack>
          </Tabs.Content>
          {editable && (
            <Tabs.Content value="invoice">
              <Stack gap={2}>
                {transportSection}
                {problemNotice}
              </Stack>
            </Tabs.Content>
          )}
          {data.returns.length > 0 && <Tabs.Content value="returns">{returnsSection}</Tabs.Content>}
          <Tabs.Content value="source">{sourceSection}</Tabs.Content>
        </Tabs.Root>
      </Box>

      <NfeEmitDialog
        isOpen={emitOpen}
        onClose={() => setEmitOpen(false)}
        phase={emitPhase}
        totals={{
          products: totals.products,
          icms: totals.icms,
          pis: totals.pis,
          cofins: totals.cofins,
          total: totals.total,
        }}
        ipi={totals.ipi}
        reference={source?.label}
        environment={data.issuer?.environment ?? null}
        warnings={[]}
        onTransmit={() => void transmit()}
        transmitting={transmitting}
      />

      <ProportionalConfirmDialog
        isOpen={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={confirmCancel}
        action="cancel_invoice"
        title={R.actions.cancel}
        description={
          <Stack gap={4}>
            <Text>{E.cancel.description}</Text>
            <Textarea
              name="cancel.reason"
              label={E.cancel.reasonLabel}
              isRequired
              maxLength={NFE_CANCEL_MOTIVO_MAX}
              value={cancelReason}
              onChange={(event) => {
                setCancelReason(event.target.value);
                if (cancelError) setCancelError(undefined);
              }}
              helperText={fill(E.counter, { count: cancelReason.trim().length, max: NFE_CANCEL_MOTIVO_MAX })}
              error={cancelError}
            />
          </Stack>
        }
        summary={
          cancelTarget
            ? [
                fill(R.cancel.summaryReturn, {
                  number: cancelTarget.number,
                  partner: cancelTarget.partner.name,
                  total: money(cancelTarget.totals.total),
                }),
                R.cancel.summaryBalance,
                ...cancelEffectLines(cancelTarget.effects, R.cancel, money),
                E.cancel.summaryIrreversible,
              ]
            : []
        }
        confirmLabel={R.actions.cancel}
        destructive
        loading={cancelling}
      />
    </FormContainer>
  );
}
