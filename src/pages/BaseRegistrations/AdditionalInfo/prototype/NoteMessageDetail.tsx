// src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessageDetail.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — detalhe e criação da MENSAGEM DA
// NOTA (T-08, ESP-09, ESP-04 na mensagem). Rotas /cadastros-base/mensagens-da-nota/novo e /:messageUuid, só com
// `FISCAL_PROTOTYPE`.
//   - abre em leitura (modelo de origem com "Padrão Cerne" e quem validou; texto com as variáveis em destaque e a
//     origem do valor, C-01; texto agendado; onde vale; Operações ligadas com link; pré-visualização) e "Editar" só
//     com `additional-info_edit` (Contador e Faturista ficam em leitura);
//   - a criação parte de um modelo (regra 1) e aceita `?operacao=<uuid>`, que já traz a Operação ligada (o mesmo
//     vínculo aparece na Operação; regra 4, aceite 6);
//   - salvar passa pelo `ChangeSaveDialog`: impacto (C-03: Operações ligadas e notas em digitação), vigência (C-15)
//     e motivo obrigatório (ESP-04, regras 2 a 5); texto novo com data futura fica agendado;
//   - aba "Histórico" (C-04) com antes, depois, autor, vigência e motivo.
//   - 07/12/2026 (decisões do dono): ficha no padrão do kit — cabeçalho com abas (`RecordHeader` + `RecordTabList`):
//     título, situação, onde vale, origem (modelo Padrão Cerne × criada em branco), texto agendado e última
//     alteração (ações no rodapé fixo desde 08/12/2026, `ActionFooter`); abas Dados · Operações ligadas · Pré-visualização · Histórico, com contador de erros
//     (a aba Operações ligadas some na leitura quando não há Operação ligada). A criação aceita "Em branco" além dos
//     modelos (`BLANK_TEMPLATE`). A vigência futura continua agendando de verdade o texto novo.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { Badge } from '@/components/ui/Badge';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import type { ImpactItem } from '@/components/ui/ImpactPanel';
import { RecordHeader } from '@/components/ui/RecordHeader';
import { type RecordTab, RecordTabList } from '@/components/ui/RecordTabList';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';
import { ValueOrigin } from '@/components/ui/ValueOrigin';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { OPERATIONS_ROUTE } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  createNoteMessage,
  getNoteMessage,
  getNoteMessageOptions,
  listNoteMessageRows,
  listNoteMessageTemplates,
  type NoteMessageDetail as NoteMessageDetailView,
  type NoteMessageEditable,
  noteMessageQueryKey,
  type NoteMessageTemplate,
  NOTE_MESSAGES_ROUTE,
  saveNoteMessage,
} from '@/pages/Fiscal/prototype/noteMessageService';
import { RecordHistory } from '@/pages/Fiscal/prototype/RecordHistory';
import { RecordLastChange, useTabErrorLabel } from '@/pages/Fiscal/prototype/recordSheet';

import { NoteMessageEditFields } from './NoteMessageEditFields';
import { BLANK_TEMPLATE, hasNoteMessageFormErrors, type NoteMessageFormErrors, noteMessageFormErrors } from './noteMessageFormCheck';
import { NoteMessagePreviewPanel } from './NoteMessagePreviewPanel';
import { appliesToLabel, scopeLabel, VariableText, ymdToBr } from './noteMessageView';

type Tab = 'data' | 'operations' | 'preview' | 'history';

const EMPTY: NoteMessageEditable = {
  title: '',
  text: '',
  uf: null,
  destination: 'ambos',
  product_uuid: null,
  operation_uuids: [],
  scope_kind: 'cliente',
  scope_uuid: null,
  is_enabled: true,
};

function editableOf(detail: NoteMessageDetailView): NoteMessageEditable {
  return {
    title: detail.title,
    text: detail.text,
    uf: detail.uf,
    destination: detail.destination,
    product_uuid: detail.product_uuid,
    operation_uuids: [...detail.operation_uuids],
    scope_kind: detail.scope_kind,
    scope_uuid: detail.scope_uuid,
    is_enabled: detail.is_enabled,
  };
}

const sameEditable = (a: NoteMessageEditable, b: NoteMessageEditable) =>
  JSON.stringify({ ...a, operation_uuids: [...a.operation_uuids].sort() }) === JSON.stringify({ ...b, operation_uuids: [...b.operation_uuids].sort() });

export default function NoteMessageDetail() {
  const { messageUuid } = useParams<{ messageUuid: string }>();
  const isNew = !messageUuid;
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const { languageGB } = useLanguage();
  const text = languageGB.noteMessages;
  const S = text.detail.sections;
  const F = text.detail.fields;
  const H = text.detail.hints;
  const kit = languageGB.fiscalKit;
  const tabErrorLabel = useTabErrorLabel();

  const canEdit = can('additional-info_edit');
  const canCreate = can('additional-info_create');

  const detailQuery = useQuery({
    queryKey: [noteMessageQueryKey.detail, messageUuid],
    queryFn: () => getNoteMessage(messageUuid as string),
    enabled: !isNew,
    refetchOnWindowFocus: false,
  });
  const optionsQuery = useQuery({
    queryKey: [noteMessageQueryKey.options],
    queryFn: getNoteMessageOptions,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const templatesQuery = useQuery({
    queryKey: [noteMessageQueryKey.templates],
    queryFn: listNoteMessageTemplates,
    enabled: isNew && canCreate,
    refetchOnWindowFocus: false,
  });
  // Títulos das outras mensagens: a tela recusa o título repetido com a mesma frase do servidor.
  const titlesQuery = useQuery({
    queryKey: [noteMessageQueryKey.list, 'titles'],
    queryFn: () => listNoteMessageRows({ page: 1, per_page: 500 }),
    refetchOnWindowFocus: false,
  });

  const detail = detailQuery.data ?? null;
  const options = optionsQuery.data;

  const [mode, setMode] = useState<'view' | 'edit'>(isNew || (searchParams.get('editar') === '1' && canEdit) ? 'edit' : 'view');
  const [tab, setTab] = useState<Tab>('data');
  const [draft, setDraft] = useState<NoteMessageEditable | null>(
    isNew ? { ...EMPTY, operation_uuids: searchParams.get('operacao') ? [searchParams.get('operacao') as string] : [] } : null
  );
  const [template, setTemplate] = useState<NoteMessageTemplate | null>(null);
  /** "Em branco" escolhido no lugar de um modelo (07/12/2026). */
  const [blank, setBlank] = useState(false);
  const templateChoice = blank ? BLANK_TEMPLATE : (template?.uuid ?? null);
  const [errors, setErrors] = useState<NoteMessageFormErrors>({});
  const [saveOpen, setSaveOpen] = useState(false);

  useEffect(() => {
    if (detail) setDraft(editableOf(detail));
  }, [detail]);

  const editing = mode === 'edit' && !!draft;

  const patch = (change: Partial<NoteMessageEditable>) => {
    setDraft((current) => (current ? { ...current, ...change } : current));
    if (hasNoteMessageFormErrors(errors)) setErrors({});
  };

  function chooseTemplate(next: NoteMessageTemplate | null, isBlank = false) {
    setTemplate(next);
    setBlank(isBlank);
    if (isBlank && draft) {
      // Em branco: sai o texto-base e o título que vieram do modelo; o que a pessoa já escreveu fica.
      patch({
        title: draft.title === template?.title ? '' : draft.title,
        text: draft.text === template?.text ? '' : draft.text,
      });
      return;
    }
    if (!next || !draft) return;
    const keepTitle = draft.title.trim() && draft.title !== template?.title;
    patch({ title: keepTitle ? draft.title : next.title, text: next.text, destination: next.destination });
  }

  const otherTitles = useMemo(
    () => (titlesQuery.data?.data?.items ?? []).filter((row) => row.uuid !== messageUuid).map((row) => row.title),
    [titlesQuery.data, messageUuid]
  );
  const issuerUf = (uuid: string) => options?.issuers.find((i) => i.uuid === uuid)?.uf ?? null;

  function startSave() {
    if (!draft) return;
    const found = noteMessageFormErrors(draft, { otherTitles, issuerUf, creating: isNew ? { template_uuid: templateChoice } : undefined }, text.errors);
    if (hasNoteMessageFormErrors(found)) {
      setErrors(found);
      setTab('data');
      toaster.error({ title: isNew ? text.save.createTitle : text.save.title, description: text.errors.fixBefore });
      return;
    }
    if (detail && sameEditable(editableOf(detail), draft)) {
      setMode('view');
      return;
    }
    setSaveOpen(true);
  }

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: [noteMessageQueryKey.list] });
    await queryClient.invalidateQueries({ queryKey: [noteMessageQueryKey.detail] });
    await queryClient.invalidateQueries({ queryKey: [noteMessageQueryKey.templates] });
    await queryClient.invalidateQueries({ queryKey: [noteMessageQueryKey.preview] });
    await queryClient.invalidateQueries({ queryKey: ['prototype-change-log'] });
  }

  async function save(input: { reason: string | null; effective_from: string }): Promise<string | null> {
    if (!draft) return null;
    try {
      if (isNew) {
        const created = await createNoteMessage({ template_uuid: templateChoice ?? '', message: draft, reason: input.reason, effective_from: input.effective_from });
        await refresh();
        toaster.success({ title: text.save.createdToast });
        setSaveOpen(false);
        navigate(`${NOTE_MESSAGES_ROUTE}/${created.uuid}`, { replace: true });
        return null;
      }
      if (!detail) return null;
      await saveNoteMessage(detail.uuid, { message: draft, reason: input.reason, effective_from: input.effective_from });
      await refresh();
      toaster.success({ title: text.save.savedToast });
      setSaveOpen(false);
      setMode('view');
      return null;
    } catch (err) {
      return extractApiErrorMessage(err) ?? text.errors.fixBefore;
    }
  }

  function cancel() {
    if (isNew) {
      navigate(NOTE_MESSAGES_ROUTE);
      return;
    }
    if (detail) setDraft(editableOf(detail));
    setErrors({});
    setMode('view');
  }

  // ---- impacto (C-03): Operações ligadas (antes e depois) e as notas em digitação delas ----
  const linked = [...new Set([...(detail?.operation_uuids ?? []), ...(draft?.operation_uuids ?? [])])];
  const drafts = linked.reduce((sum, uuid) => sum + (options?.operations.find((o) => o.uuid === uuid)?.draft_invoices ?? 0), 0);
  const impact: ImpactItem[] = [
    { key: 'operations', label: countLabel(linked.length, text.save.operationsOne, text.save.operationsMany), count: linked.length },
    ...(drafts ? [{ key: 'drafts', label: countLabel(drafts, text.save.draftsOne, text.save.draftsMany), count: drafts }] : []),
  ];
  const scheduledWarning =
    detail?.scheduled && draft && draft.text !== detail.text
      ? text.save.scheduledWarning.replace('{date}', ymdToBr(detail.scheduled.effective_from))
      : undefined;

  // ---- leitura ----
  const operationRows = (detail?.operations ?? []).map((op) => {
    const option = options?.operations.find((o) => o.uuid === op.uuid);
    return {
      key: op.uuid,
      cells: {
        operation: (
          <Link to={`${OPERATIONS_ROUTE}/${op.uuid}`}>
            <Text as="span" fontSize="inherit" color="primaryMain" textDecoration="underline">
              {op.name}
            </Text>
          </Link>
        ),
        direction: option?.direction ? text.detail.direction[option.direction] : text.detail.none,
        status: option?.is_enabled === false ? text.detail.operationStatus.inactive : text.detail.operationStatus.active,
      },
    };
  });

  const dataView = detail && (
    <Stack gap={6}>
      {detail.template && (
        <FormSection title={S.template} hint={H.template}>
          <Stack gap={1}>
            <Flex align="center" gap={2} wrap="wrap">
              <Text fontSize="md" fontWeight="medium">
                {detail.template.name}
              </Text>
              <Badge label={text.detail.standard} variant="info" />
            </Flex>
            {detail.template.validated_by && (
              <Text fontSize="sm" color="fg.muted">
                {text.templates.validatedBy.replace('{name}', detail.template.validated_by.name).replace('{date}', ymdToBr(detail.template.validated_by.at))}
              </Text>
            )}
          </Stack>
        </FormSection>
      )}

      <FormSection title={S.text}>
        <DetailGrid
          columns={{ base: 1 }}
          items={[
            {
              label: F.text,
              hint: H.text,
              value: (
                <Stack gap={2} align="flex-start">
                  <VariableText value={detail.text} ariaLabel={text.detail.textWithVariables} />
                  <ValueOrigin origin={detail.text_origin} changedBy={detail.text_changed_by} />
                </Stack>
              ),
            },
            ...(detail.scheduled
              ? [
                  {
                    label: `${F.scheduledText} · ${text.detail.scheduledFrom.replace('{date}', ymdToBr(detail.scheduled.effective_from))}`,
                    value: <VariableText value={detail.scheduled.text} />,
                  },
                ]
              : []),
          ]}
        />
      </FormSection>

      <FormSection title={S.where}>
        <DetailGrid
          columns={{ base: 1, md: 2, lg: 4 }}
          items={[
            { label: F.uf, hint: H.uf, value: detail.uf ?? text.allUfs },
            { label: F.destination, hint: H.destination, value: text.destination[detail.destination] },
            { label: F.product, hint: H.product, value: detail.product?.name ?? text.allProducts },
            { label: F.scopeKind, hint: H.scope, value: scopeLabel(text, detail.scope_kind, detail.scope_name) },
          ]}
        />
      </FormSection>
    </Stack>
  );

  const operationsView = (
    <FormSection title={S.operations} hint={H.operations}>
      <SimpleTable
        ariaLabel={S.operations}
        columns={[
          { key: 'operation', header: text.detail.operationsTable.operation },
          { key: 'direction', header: text.detail.operationsTable.direction },
          { key: 'status', header: text.detail.operationsTable.status },
        ]}
        rows={operationRows}
      />
    </FormSection>
  );

  const editView = (part: 'data' | 'operations') =>
    draft && (
      <NoteMessageEditFields
        part={part}
        draft={draft}
        onChange={patch}
        errors={errors}
        options={options}
        creating={isNew ? { templates: templatesQuery.data ?? [], templateUuid: templateChoice, onTemplate: chooseTemplate } : undefined}
      />
    );

  // ---- cabeçalho com abas (padrão de ficha do kit, 07/12/2026) ----
  // Na leitura, o cabeçalho mostra o gravado; na edição e na criação, o rascunho.
  const shown = (editing ? draft : detail) ?? draft ?? null;
  // Na leitura, a aba das Operações ligadas só aparece quando há Operação ligada (nenhuma aba vazia).
  const showOperations = editing || operationRows.length > 0;
  const tabs: RecordTab[] = [
    { value: 'data', label: text.detail.tabs.data, errorCount: editing ? Object.values(errors).filter(Boolean).length : 0 },
    ...(showOperations ? [{ value: 'operations', label: S.operations }] : []),
    { value: 'preview', label: S.preview },
    ...(detail ? [{ value: 'history', label: text.detail.tabs.history }] : []),
  ];
  const activeTab: Tab = tabs.some((t) => t.value === tab) ? tab : 'data';
  const header = (
    <RecordHeader
      title={shown?.title.trim() || text.detail.newTitle}
      status={
        detail && (
          <StatusTag
            size="sm"
            label={detail.is_enabled ? text.status.active : text.status.inactive}
            color={detail.is_enabled ? 'green.600' : 'semanticNeutral.400'}
          />
        )
      }
      items={[
        { key: 'where', label: S.where, value: shown ? appliesToLabel(text, shown.uf, shown.destination) : text.detail.none },
        {
          key: 'origin',
          label: kit.record.origin,
          value: detail ? (
            detail.template ? (
              <Flex align="center" gap={2} wrap="wrap">
                <Text>{detail.template.name}</Text>
                <Badge label={text.detail.standard} variant="info" />
              </Flex>
            ) : (
              text.templates.blank
            )
          ) : blank ? (
            text.templates.blank
          ) : (
            (template?.title ?? text.detail.none)
          ),
        },
        { key: 'operations', label: S.operations, value: countLabel(shown?.operation_uuids.length ?? 0, text.save.operationsOne, text.save.operationsMany) },
        ...(detail?.scheduled
          ? [
              {
                key: 'scheduled',
                label: F.scheduledText,
                value: <Badge label={text.list.scheduledBadge.replace('{date}', ymdToBr(detail.scheduled.effective_from))} variant="info" />,
              },
            ]
          : []),
      ]}
      aside={detail ? <RecordLastChange area="note_message" recordUuid={detail.uuid} /> : undefined}
    >
      <RecordTabList tabs={tabs} errorLabel={tabErrorLabel} />
    </RecordHeader>
  );

  // Rodapé fixo (08/12/2026, dono): ações da ficha no rodapé, juntas à direita, a principal na ponta. "Voltar" é o
  // X do `FormContainer`.
  const footer =
    (isNew || detail) && draft && (editing || (detail && canEdit)) ? (
      <ActionFooter>
        {editing ? (
          <>
            <Button title={text.actions.cancel} variant="secondary" type="button" onClick={cancel} />
            <Button title={isNew ? text.actions.create : text.actions.save} type="button" onClick={startSave} />
          </>
        ) : (
          <Button title={text.actions.edit} type="button" onClick={() => setMode('edit')} />
        )}
      </ActionFooter>
    ) : undefined;

  // Criação sem permissão (o link direto para /novo): o motivo e o caminho certo (C-16).
  if (isNew && !canCreate) {
    return (
      <FormContainer
        title={text.detail.newTitle}
        footer={<Button title={text.actions.back} variant="secondary" type="button" onClick={() => navigate(NOTE_MESSAGES_ROUTE)} />}
      >
        <BlockNotice reason={text.list.readOnlyHint} action={{ label: text.pageTitle, onClick: () => navigate(NOTE_MESSAGES_ROUTE) }} />
      </FormContainer>
    );
  }

  return (
    <FormContainer title={text.pageTitle} fullBleed footer={footer}>
      <Box h="100%" overflowY="auto" px={5} pb={8} data-testid="note-message-record">
        {!isNew && detailQuery.isLoading && (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        )}
        {!isNew && detailQuery.isError && (
          <Box pt={4}>
            <QueryErrorState error={detailQuery.error} onRetry={() => detailQuery.refetch()} isRetrying={detailQuery.isFetching} />
          </Box>
        )}

        {(isNew || detail) && draft && (
          <Tabs.Root value={activeTab} onValueChange={(details: { value: string }) => setTab(details.value as Tab)} variant="outline">
            {header}
            <Tabs.Content value="data">
              <Box pt={4}>{editing ? editView('data') : dataView}</Box>
            </Tabs.Content>
            {showOperations && (
              <Tabs.Content value="operations">
                <Box pt={4}>{editing ? editView('operations') : operationsView}</Box>
              </Tabs.Content>
            )}
            <Tabs.Content value="preview">
              <Box pt={4}>
                <NoteMessagePreviewPanel message={editing || !detail ? draft : editableOf(detail)} messageUuid={detail?.uuid ?? null} options={options} />
              </Box>
            </Tabs.Content>
            {detail && (
              <Tabs.Content value="history">
                <Box pt={4}>
                  <RecordHistory area="note_message" recordUuid={detail.uuid} fieldLabels={text.historyFields as unknown as Record<string, string>} />
                </Box>
              </Tabs.Content>
            )}
          </Tabs.Root>
        )}
      </Box>

      <ChangeSaveDialog
        isOpen={saveOpen}
        onClose={() => setSaveOpen(false)}
        area="note_message"
        title={isNew ? text.save.createTitle : text.save.title}
        confirmLabel={isNew ? text.save.createConfirm : text.save.confirm}
        cancelLabel={text.actions.cancel}
        impact={impact}
        impactLoading={optionsQuery.isLoading}
        warning={scheduledWarning}
        onConfirm={save}
      />
    </FormContainer>
  );
}
