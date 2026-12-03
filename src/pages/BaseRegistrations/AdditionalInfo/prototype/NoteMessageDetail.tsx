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
import { Badge } from '@/components/ui/Badge';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import type { ImpactItem } from '@/components/ui/ImpactPanel';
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

import { NoteMessageEditFields } from './NoteMessageEditFields';
import { hasNoteMessageFormErrors, type NoteMessageFormErrors, noteMessageFormErrors } from './noteMessageFormCheck';
import { NoteMessagePreviewPanel } from './NoteMessagePreviewPanel';
import { appliesToLabel, scopeLabel, VariableText, ymdToBr } from './noteMessageView';

type Tab = 'data' | 'history';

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

  function chooseTemplate(next: NoteMessageTemplate | null) {
    setTemplate(next);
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
    const found = noteMessageFormErrors(draft, { otherTitles, issuerUf, creating: isNew ? { template_uuid: template?.uuid ?? null } : undefined }, text.errors);
    if (hasNoteMessageFormErrors(found)) {
      setErrors(found);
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
        const created = await createNoteMessage({ template_uuid: template?.uuid ?? '', message: draft, reason: input.reason, effective_from: input.effective_from });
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

      <FormSection title={S.operations} hint={H.operations}>
        {operationRows.length ? (
          <SimpleTable
            ariaLabel={S.operations}
            columns={[
              { key: 'operation', header: text.detail.operationsTable.operation },
              { key: 'direction', header: text.detail.operationsTable.direction },
              { key: 'status', header: text.detail.operationsTable.status },
            ]}
            rows={operationRows}
          />
        ) : (
          <Text fontSize="md" color="fg.muted">
            {text.detail.noOperations}
          </Text>
        )}
      </FormSection>

      <NoteMessagePreviewPanel message={editableOf(detail)} messageUuid={detail.uuid} options={options} />
    </Stack>
  );

  const editView = draft && (
    <Stack gap={6}>
      <NoteMessageEditFields
        draft={draft}
        onChange={patch}
        errors={errors}
        options={options}
        creating={isNew ? { templates: templatesQuery.data ?? [], templateUuid: template?.uuid ?? null, onTemplate: chooseTemplate } : undefined}
      />
      <NoteMessagePreviewPanel message={draft} messageUuid={detail?.uuid ?? null} options={options} />
    </Stack>
  );

  const headerActions = detail && (
    <Flex align="center" gap={3}>
      {detail.scheduled && <Badge label={text.list.scheduledBadge.replace('{date}', ymdToBr(detail.scheduled.effective_from))} variant="info" />}
      <StatusTag
        size="sm"
        label={detail.is_enabled ? text.status.active : text.status.inactive}
        color={detail.is_enabled ? 'green.600' : 'semanticNeutral.400'}
      />
      {mode === 'view' && canEdit && <Button title={text.actions.edit} type="button" onClick={() => setMode('edit')} />}
    </Flex>
  );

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
    <FormContainer
      title={isNew ? text.detail.newTitle : (detail?.title ?? text.pageTitle)}
      subtitle={detail ? appliesToLabel(text, detail.uf, detail.destination) : undefined}
      headerActions={headerActions}
      footer={
        editing ? (
          <Flex gap={3}>
            <Button title={text.actions.cancel} variant="secondary" type="button" onClick={cancel} />
            <Button title={isNew ? text.actions.create : text.actions.save} type="button" onClick={startSave} />
          </Flex>
        ) : (
          <Button title={text.actions.back} variant="secondary" type="button" onClick={() => navigate(NOTE_MESSAGES_ROUTE)} />
        )
      }
    >
      {!isNew && detailQuery.isLoading && (
        <Flex justify="center" py={16}>
          <Spinner />
        </Flex>
      )}
      {!isNew && detailQuery.isError && (
        <QueryErrorState error={detailQuery.error} onRetry={() => detailQuery.refetch()} isRetrying={detailQuery.isFetching} />
      )}

      {isNew && editView}

      {detail && (
        <Tabs.Root value={tab} onValueChange={(details: { value: string }) => setTab(details.value as Tab)} variant="outline">
          <Tabs.List>
            <Tabs.Trigger value="data">{text.detail.tabs.data}</Tabs.Trigger>
            <Tabs.Trigger value="history">{text.detail.tabs.history}</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="data">
            <Box pt={4}>{editing ? editView : dataView}</Box>
          </Tabs.Content>
          <Tabs.Content value="history">
            <Box pt={4}>
              <RecordHistory area="note_message" recordUuid={detail.uuid} fieldLabels={text.historyFields as unknown as Record<string, string>} />
            </Box>
          </Tabs.Content>
        </Tabs.Root>
      )}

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
