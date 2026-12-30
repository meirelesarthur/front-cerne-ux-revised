// src/pages/Fiscal/Complementar/ComplementaryFromNfePage.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026, front oficial; não portar enquanto a API não existir) — nota complementar a partir da
// NF-e autorizada. Rota /fiscal/nfe-emitidas/:nfeId/complementar, só com `FISCAL_PROTOTYPE` e sem item de menu (entra
// por "Emitir complementar" da nota de origem):
//   - três modos (preço, quantidade, só imposto); cada um abre só o campo que corrige, e a complementar só aumenta valor;
//   - origem cancelada, não autorizada ou já complementar → C-16, sem formulário;
//   - avisos que não impedem: prazo do reajuste de preço e período; no ES, a cooperativa credenciada pede "Li e confirmo";
//   - "Salvar e conferir" confere no servidor, grava em digitação e abre o resumo da emissão (o da NF-e);
//   - `?nota=<uuid>` abre a complementar gravada em leitura; em digitação ou rejeitada, "Conferir e emitir" continua;
//   - a lista das complementares da nota.
// Regras em `complementaryRules.ts` (as mesmas do simulador). Autorizada, a complementar abre na tela da NF-e.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { NumberInput } from '@/components/Form/NumberInput';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { Checkbox } from '@/components/ui/checkbox';
import { ChoiceCardGroup } from '@/components/ui/ChoiceCardGroup';
import { EnvironmentBanner } from '@/components/ui/EnvironmentBanner';
import { RecordHeader } from '@/components/ui/RecordHeader';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import type {
  ComplementaryField,
  ComplementaryLineInput,
  ComplementaryMode,
} from '@/@types/v2/ComplementaryNfe';

import { NfeEmitDialog, type NfeEmitPhase } from '@/pages/Fiscal/NfeEmitidas/prototype/NfeEmitDialog';
import { fill, money, NfeStatusTag, useNfeAuthor } from '@/pages/Fiscal/NfeEmitidas/prototype/nfeView';
import { getNfe, NFE_ROUTE, type NfeDetail, nfeQueryKey, transmitNfe } from '@/pages/Fiscal/prototype/nfeService';

import {
  blockedTextKey,
  canStart,
  COMPLEMENTARY_MODES,
  complementaryPath,
  type ComplementaryRefusal,
  cooperativeWarning,
  editableFields,
  lineDifference,
  readComplementaryRefusals,
  toPayload,
  toRefusal,
  validateLine,
  withCooperativeAck,
} from './complementaryRules';
import {
  checkComplementary,
  complementaryQueryKey,
  createComplementary,
  getComplementary,
  getComplementarySource,
} from './complementaryService';

/** O que "Salvar e conferir" leva para a tela remontada em leitura. */
interface EmitState {
  emit?: boolean;
  /** Avisos de prazo da conferência (não impedem). */
  warnings?: string[];
}

const FIELD_LABEL_KEY = {
  new_unit_price: 'newPrice',
  quantity: 'extraQuantity',
  icms_base: 'icmsBase',
  icms_amount: 'extraIcms',
  ipi_base: 'ipiBase',
  ipi_amount: 'extraIpi',
} as const satisfies Record<ComplementaryField, string>;

/** Preço em 4 casas (como o unitário da nota), quantidade em 3, valores em 2. */
const FIELD_DECIMALS: Record<ComplementaryField, number> = {
  new_unit_price: 4,
  quantity: 3,
  icms_base: 2,
  icms_amount: 2,
  ipi_base: 2,
  ipi_amount: 2,
};

const quantityText = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

export default function ComplementaryFromNfePage() {
  const { nfeId = '' } = useParams<{ nfeId: string }>();
  const [searchParams] = useSearchParams();
  const draftUuid = searchParams.get('nota');
  return <ComplementaryEditor key={`${nfeId}-${draftUuid ?? 'new'}`} nfeUuid={nfeId} draftUuid={draftUuid} />;
}

interface ComplementaryEditorProps {
  nfeUuid: string;
  /** Complementar já gravada (`?nota=`), em leitura. */
  draftUuid: string | null;
}

function ComplementaryEditor({ nfeUuid, draftUuid }: ComplementaryEditorProps) {
  const { languageGB } = useLanguage();
  const C = languageGB.fiscalReturn.complementary;
  const R = languageGB.fiscalReturn;
  const nfeText = languageGB.nfeEmission;
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const author = useNfeAuthor();
  const { can } = usePermissions();

  // ---- dados ----
  const sourceQuery = useQuery({
    queryKey: [complementaryQueryKey.source, nfeUuid],
    queryFn: () => getComplementarySource(nfeUuid),
    refetchOnWindowFocus: false,
    retry: false,
  });
  const savedQuery = useQuery({
    queryKey: [complementaryQueryKey.saved, draftUuid],
    queryFn: () => getComplementary(draftUuid as string),
    enabled: !!draftUuid,
    refetchOnWindowFocus: false,
    retry: false,
  });
  // A nota gravada, para os totais do resumo e o envio (consulta até a resposta da SEFAZ).
  const noteQuery = useQuery({
    queryKey: [nfeQueryKey.detail, draftUuid],
    queryFn: () => getNfe(draftUuid as string),
    enabled: !!draftUuid,
    refetchOnWindowFocus: false,
    retry: false,
    refetchInterval: (query) => ((query.state.data as NfeDetail | undefined)?.status === 'processing' ? 400 : false),
  });
  const source = sourceQuery.data ?? null;
  const saved = savedQuery.data ?? null;
  const note = noteQuery.data ?? null;
  const readOnly = !!draftUuid;

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: [complementaryQueryKey.source] });
    await queryClient.invalidateQueries({ queryKey: [complementaryQueryKey.saved] });
    await queryClient.invalidateQueries({ queryKey: [nfeQueryKey.list] });
  };

  // ---- digitação ----
  const [mode, setMode] = useState<ComplementaryMode | null>(null);
  const [lines, setLines] = useState<Record<string, ComplementaryLineInput>>({});
  const [refusals, setRefusals] = useState<ComplementaryRefusal[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cooperativeAck, setCooperativeAck] = useState(false);
  const [saving, setSaving] = useState(false);

  // ---- emissão (mesmo fluxo da NF-e) ----
  const [fromSave] = useState(() => (location.state as EmitState | null) ?? null);
  const [emitOpen, setEmitOpen] = useState(!!fromSave?.emit);
  const [transmitting, setTransmitting] = useState(false);
  const [awaiting, setAwaiting] = useState(false);
  useEffect(() => {
    // O `state` já foi usado: recarregar a página não reabre o resumo.
    if (fromSave?.emit) navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Resposta da SEFAZ: fecha o resumo e mostra o resultado.
  useEffect(() => {
    if (!awaiting || !note || note.status === 'processing') return;
    setAwaiting(false);
    setEmitOpen(false);
    if (note.status === 'authorized') {
      toaster.success({
        title: nfeText.emission.authorizedToast,
        description: fill(nfeText.list.numberSeries, { number: note.number, series: note.series ?? '—' }),
      });
    } else {
      toaster.error({
        title: nfeText.status[note.status],
        description: note.rejection?.text ?? note.unavailable?.text,
      });
    }
    void invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [awaiting, note?.status]);

  const sourceLines = useMemo(() => source?.lines ?? [], [source?.lines]);
  const total = useMemo(
    () => (mode ? sourceLines.reduce((sum, line) => sum + lineDifference(mode, line, lines[line.uuid]), 0) : 0),
    [sourceLines, lines, mode]
  );

  const sourcePath = `${NFE_ROUTE}/${nfeUuid}`;

  if (!source || (readOnly && (!saved || !note))) {
    const failed = [sourceQuery, savedQuery, noteQuery].find((query) => query.isError);
    return (
      <FormContainer title={C.title}>
        {failed ? (
          <QueryErrorState error={failed.error} onRetry={() => void failed.refetch()} isRetrying={failed.isFetching} />
        ) : (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        )}
      </FormContainer>
    );
  }

  const blocked = !canStart(source);
  const blockedKey = blockedTextKey(source.block);
  const editable = !readOnly && !blocked && can('nfe_create');
  const cooperative = cooperativeWarning(source);
  const needsAck = !!cooperative && editable;
  // Em digitação ou rejeitada, a complementar gravada ainda é emitida; autorizada, não.
  const canEmit = readOnly && can('nfe_create') && (note?.status === 'draft' || note?.status === 'rejected');

  const clearErrors = () => {
    setRefusals([]);
    setSubmitError(null);
  };

  const setField = (uuid: string, field: ComplementaryField, value: number | null) => {
    setLines((prev) => ({ ...prev, [uuid]: { ...prev[uuid], [field]: value } }));
    clearErrors();
  };

  const refusalText = (refusal: ComplementaryRefusal): string => {
    if (refusal.key === 'cooperative') return C.cooperative.required;
    if (refusal.key === 'unknown') return refusal.message ?? '';
    return C.errors[refusal.key];
  };

  /** Erro do campo: a regra enquanto digita; senão, a recusa da linha (no primeiro campo do modo). */
  const fieldError = (uuid: string, field: ComplementaryField): string | undefined => {
    if (!mode) return undefined;
    const line = sourceLines.find((candidate) => candidate.uuid === uuid);
    const local = line ? validateLine(mode, line, lines[uuid])[field] : undefined;
    if (local) return C.errors[local];
    const refused = refusals.find(
      (refusal) => refusal.sourceLineUuid === uuid && editableFields(mode)[0] === field
    );
    return refused ? refusalText(refused) : undefined;
  };

  /** Recusa com linha cai no campo; sem linha vira o aviso acima dos itens; bloqueio da origem recarrega a origem. */
  const showRefusals = (found: ComplementaryRefusal[]) => {
    setRefusals(found);
    if (found.some((refusal) => ['ofComplementary', 'notAuthorized', 'cancelled'].includes(refusal.key)))
      void invalidate();
    const top = found.find((refusal) => !refusal.sourceLineUuid);
    if (top) setSubmitError(refusalText(top));
  };

  const submit = async () => {
    if (!mode) return;
    clearErrors();
    const problem = sourceLines
      .flatMap((line) => Object.values(validateLine(mode, line, lines[line.uuid])))
      .find(Boolean);
    if (problem) {
      setSubmitError(C.errors[problem]);
      return;
    }
    const payload = withCooperativeAck(toPayload(nfeUuid, mode, sourceLines, lines), needsAck, cooperativeAck);
    if (payload.lines.length === 0) {
      setSubmitError(C.errors.nothing);
      return;
    }
    if (needsAck && !cooperativeAck) {
      setSubmitError(C.cooperative.required);
      return;
    }
    setSaving(true);
    try {
      const checked = await checkComplementary(payload);
      if (checked.blocked) {
        showRefusals(checked.problems.map(toRefusal));
        return;
      }
      const created = await createComplementary(payload, author);
      toaster.success({ title: C.created });
      await invalidate();
      navigate(complementaryPath(nfeUuid, created.nfe_uuid), {
        replace: true,
        state: {
          emit: true,
          // O aviso da cooperativa já foi confirmado; ficam os de prazo.
          warnings: checked.warnings
            .filter((warning) => !warning.requires_acknowledgement)
            .map((warning) => warning.message),
        } satisfies EmitState,
      });
    } catch (error) {
      const found = readComplementaryRefusals(error);
      if (found.length > 0) showRefusals(found);
      else toaster.error({ title: C.saveAndCheck, description: extractApiErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  const transmit = async () => {
    if (!note) return;
    setTransmitting(true);
    try {
      const sent = await transmitNfe(note.uuid, note.draft, author);
      setAwaiting(true);
      queryClient.setQueryData([nfeQueryKey.detail, note.uuid], sent);
    } catch (error) {
      setEmitOpen(false);
      toaster.error({ title: nfeText.emission.title, description: extractApiErrorMessage(error) });
    } finally {
      setTransmitting(false);
    }
  };

  const emitPhase: NfeEmitPhase =
    note?.status === 'processing' ? (note.transmission === 'waiting' ? 'waiting' : 'sending') : 'summary';

  // ---- seções ----
  const warnings = fromSave?.warnings ?? [];
  const notices = (
    <Stack gap={2} pt={4}>
      <EnvironmentBanner environment={blocked ? null : (source.issuer?.environment ?? null)} />
      {blocked && !readOnly && source.block && (
        <BlockNotice
          mt={0}
          reason={blockedKey ? C.errors[blockedKey] : source.block.message}
          action={{ label: R.actions.openSource, to: sourcePath }}
        />
      )}
      {cooperative && editable && (
        <BlockNotice tone="warn" mt={0} title={C.cooperative.title} reason={C.cooperative.body}>
          <Checkbox
            checked={cooperativeAck}
            onCheckedChange={(details: { checked: boolean | 'indeterminate' }) => {
              setCooperativeAck(details.checked === true);
              setSubmitError(null);
            }}
          >
            {C.cooperative.acknowledge}
          </Checkbox>
        </BlockNotice>
      )}
      {editable && <BlockNotice tone="info" mt={0} reason={C.deadline} />}
      {warnings.length > 0 && (
        <BlockNotice
          tone="warn"
          mt={0}
          reason={warnings[0]}
          items={warnings.slice(1).map((text) => ({ key: text, text }))}
        />
      )}
    </Stack>
  );

  const fields = mode ? editableFields(mode) : [];
  const editor = editable && (
    <>
      <FormSection title={C.modes.title} columns={1}>
        <ChoiceCardGroup
          ariaLabel={C.modes.title}
          value={mode ?? ''}
          onChange={(key) => {
            setMode(key as ComplementaryMode);
            setLines({});
            clearErrors();
          }}
          options={COMPLEMENTARY_MODES.map((key) => ({
            key,
            title: C.modes[key].label,
            value: C.modes[key].when,
          }))}
        />
      </FormSection>
      {mode && (
        <FormSection title={R.tabs.items} hint={C.sameCfop} columns={1}>
          <Stack gap={3}>
            {submitError && <BlockNotice mt={0} reason={submitError} />}
            <SimpleTable
              ariaLabel={R.tabs.items}
              columns={[
                { key: 'item', header: C.columns.item, minWidth: '200px' },
                { key: 'original', header: C.columns.original, align: 'right', minWidth: '170px' },
                ...fields.map((field) => ({
                  key: field,
                  header: C.columns[FIELD_LABEL_KEY[field]],
                  align: 'right' as const,
                  minWidth: '150px',
                })),
                { key: 'difference', header: C.columns.difference, align: 'right', minWidth: '120px' },
              ]}
              rows={[
                ...sourceLines.map((line) => {
                  const name = line.product?.name ?? '—';
                  return {
                    key: line.uuid,
                    cells: {
                      item: name,
                      original: fill(C.originalLine, {
                        quantity: quantityText(line.quantity),
                        unit: line.unit,
                        price: money(line.unit_price),
                      }),
                      difference: money(lineDifference(mode, line, lines[line.uuid])),
                      ...Object.fromEntries(
                        fields.map((field) => [
                          field,
                          <Flex key={field} justify="flex-end">
                            <NumberInput
                              name={`${field}.${line.uuid}`}
                              aria-label={fill(C.fieldAria, {
                                field: C.columns[FIELD_LABEL_KEY[field]],
                                item: name,
                              })}
                              allowDot
                              decimalPlaces={FIELD_DECIMALS[field]}
                              maxW="150px"
                              textAlign="right"
                              value={lines[line.uuid]?.[field] ?? null}
                              error={fieldError(line.uuid, field)}
                              onValueChange={(value) => setField(line.uuid, field, value)}
                            />
                          </Flex>,
                        ])
                      ),
                    },
                  };
                }),
                {
                  key: 'total',
                  kind: 'total' as const,
                  cells: { item: C.columns.difference, difference: money(total) },
                },
              ]}
            />
          </Stack>
        </FormSection>
      )}
    </>
  );

  const savedSection = saved && (
    <FormSection title={C.modes[saved.mode].label} hint={C.sameCfop} columns={1}>
      <SimpleTable
        ariaLabel={C.title}
        columns={[
          { key: 'item', header: C.columns.item, minWidth: '200px' },
          { key: 'quantity', header: C.columns.extraQuantity, align: 'right' },
          { key: 'value', header: C.columns.difference, align: 'right' },
          { key: 'icms', header: C.columns.extraIcms, align: 'right' },
          { key: 'ipi', header: C.columns.extraIpi, align: 'right' },
        ]}
        rows={[
          ...saved.lines.map((line) => ({
            key: line.item_uuid,
            cells: {
              item: line.product?.name ?? '—',
              quantity: line.quantity > 0 ? quantityText(line.quantity) : '—',
              value: money(line.value),
              icms: line.icms_amount === null ? '—' : money(line.icms_amount),
              ipi: line.ipi_amount === null ? '—' : money(line.ipi_amount),
            },
          })),
          {
            key: 'total',
            kind: 'total' as const,
            cells: {
              item: nfeText.emission.total,
              value: money(saved.totals.total),
              icms: money(saved.totals.icms),
              ipi: money(saved.totals.ipi),
            },
          },
        ]}
      />
    </FormSection>
  );

  const issuedSection = (
    <FormSection title={C.issued} columns={1}>
      {source.complements.length === 0 ? (
        <Text color="fg.muted">—</Text>
      ) : (
        <SimpleTable
          ariaLabel={C.issued}
          columns={[
            { key: 'number', header: C.issuedColumns.number },
            { key: 'mode', header: C.issuedColumns.mode },
            { key: 'status', header: C.issuedColumns.status },
          ]}
          rows={source.complements.map((issued) => ({
            key: issued.uuid,
            cells: {
              number: issued.number ?? C.draftNumber,
              mode: issued.mode ? C.modes[issued.mode].label : '—',
              status: <NfeStatusTag status={issued.state} text={nfeText} />,
            },
          }))}
        />
      )}
    </FormSection>
  );

  const footer =
    editable || canEmit ? (
      <ActionFooter>
        {editable ? (
          <Button
            title={C.saveAndCheck}
            type="button"
            onClick={() => void submit()}
            loading={saving}
            disabled={saving || !mode || (needsAck && !cooperativeAck)}
          />
        ) : (
          <Button title={R.actions.check} type="button" onClick={() => setEmitOpen(true)} disabled={transmitting} />
        )}
      </ActionFooter>
    ) : undefined;

  return (
    <FormContainer title={C.title} fullBleed footer={footer}>
      <Box h="100%" overflowY="auto" px={5} pb={8} data-testid="complementary-record">
        <RecordHeader
          eyebrow={fill(C.eyebrow, {
            number: source.source.number ?? '—',
            series: source.source.series ?? '—',
          })}
          title={C.title}
          status={note && <NfeStatusTag status={note.status} text={nfeText} />}
          items={[
            { key: 'recipient', label: C.source.recipient, value: source.partner.name ?? '—' },
            { key: 'operation', label: C.source.operation, value: source.operation?.name ?? '—' },
            { key: 'issuer', label: C.source.issuer, value: source.issuer?.name ?? '—' },
            {
              key: 'total',
              label: C.columns.difference,
              value: (
                <Text css={{ fontVariantNumeric: 'tabular-nums' }}>{money(saved ? saved.totals.total : total)}</Text>
              ),
            },
          ]}
        />
        {notices}
        <Stack gap={2} pt={2}>
          {editor}
          {savedSection}
          {issuedSection}
        </Stack>
      </Box>

      {note && (
        <NfeEmitDialog
          isOpen={emitOpen}
          onClose={() => setEmitOpen(false)}
          phase={emitPhase}
          totals={note.resolved.totals}
          reference={fill(nfeText.list.numberSeries, {
            number: source.source.number ?? '—',
            series: source.source.series ?? '—',
          })}
          environment={source.issuer?.environment ?? null}
          warnings={[]}
          onTransmit={() => void transmit()}
          transmitting={transmitting}
        />
      )}
    </FormContainer>
  );
}
