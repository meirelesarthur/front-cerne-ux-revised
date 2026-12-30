// src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessageDetail.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — detalhe e criação da MENSAGEM DA
// NOTA (T-08, ESP-09, ESP-04 na mensagem). Rotas /cadastros-base/mensagens-da-nota/novo e /:messageUuid, só com
// `FISCAL_PROTOTYPE`.
//   - abre em leitura; "Editar" só com `additional-info_edit` e "Excluir" só com `additional-info_delete`;
//   - 29/12/2026 (front oficial): abas Dados e Histórico. Dados, na ordem do oficial: Origem, Texto, Destino no XML e
//     produtos, Onde esta mensagem sai e Pré-visualização. Aviso fixo do texto com fundamento legal no topo;
//   - a criação parte de um modelo ou de "Em branco" e aceita `?operacao=<uuid>`, que já traz a Operação ligada;
//   - salvar passa pelo `ChangeSaveDialog`: impacto (C-03) e motivo obrigatório. A data do texto novo é o campo "Texto
//     vale a partir de" da edição, e não mais uma pergunta do diálogo;
//   - ficha no padrão do kit: `RecordHeader` + `RecordTabList` e ações no rodapé (`ActionFooter`).
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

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
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { todayYmd } from '@/utils/fiscalCodeRules';
import { emptyMessageLink } from '@/utils/noteMessageLinks';
import { NOTE_MESSAGE_TEXT_MAX } from '@/utils/noteMessages';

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

import { NoteMessageDeleteDialog } from './NoteMessageDeleteDialog';
import { NoteMessageEditFields } from './NoteMessageEditFields';
import {
  BLANK_TEMPLATE,
  countNoteMessageErrors,
  hasNoteMessageFormErrors,
  type NoteMessageFormErrors,
  noteMessageFormErrors,
} from './noteMessageFormCheck';
import { NoteMessageLinksTable } from './NoteMessageLinksTable';
import { NoteMessagePreviewPanel } from './NoteMessagePreviewPanel';
import { NoteMessagesLegalNotice, originLabel, productsLabel, VariableText, ymdToBr } from './noteMessageView';

type Tab = 'data' | 'history';

const EMPTY: NoteMessageEditable = {
  title: '',
  text: '',
  xml_target: 'taxpayer',
  product_uuids: [],
  links: [],
  is_enabled: true,
  text_valid_from: null,
};

/** Com texto agendado, a edição abre com ele e com a data dele. */
const editableOf = (detail: NoteMessageDetailView): NoteMessageEditable => ({
  title: detail.title,
  text: detail.scheduled?.text ?? detail.text,
  xml_target: detail.xml_target,
  product_uuids: [...detail.product_uuids],
  links: detail.links.map((link) => ({ ...link, ufs: [...link.ufs] })),
  is_enabled: detail.is_enabled,
  text_valid_from: detail.scheduled?.effective_from ?? null,
});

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
  const tabErrorLabel = useTabErrorLabel();

  const canEdit = can('additional-info_edit');
  const canCreate = can('additional-info_create');
  const canDelete = can('additional-info_delete');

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
  const [draft, setDraft] = useState<NoteMessageEditable | null>(() => {
    if (!isNew) return null;
    const operation = searchParams.get('operacao');
    return { ...EMPTY, links: operation ? [emptyMessageLink({ operation_uuid: operation })] : [] };
  });
  const [template, setTemplate] = useState<NoteMessageTemplate | null>(null);
  /** "Em branco" escolhido no lugar de um modelo (07/12/2026). */
  const [blank, setBlank] = useState(false);
  const templateChoice = blank ? BLANK_TEMPLATE : (template?.uuid ?? null);
  const [errors, setErrors] = useState<NoteMessageFormErrors>({});
  const [saveOpen, setSaveOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);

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
    patch({ title: keepTitle ? draft.title : next.title, text: next.text });
  }

  const otherTitles = useMemo(
    () => (titlesQuery.data?.data?.items ?? []).filter((row) => row.uuid !== messageUuid).map((row) => row.title),
    [titlesQuery.data, messageUuid]
  );

  function startSave() {
    if (!draft) return;
    const found = noteMessageFormErrors(draft, { otherTitles, today: todayYmd(), creating: isNew ? { template_uuid: templateChoice } : undefined }, text.errors);
    if (hasNoteMessageFormErrors(found)) {
      setErrors(found);
      setTab('data');
      toaster.error({ title: isNew ? text.save.createTitle : text.save.title, description: text.errors.fixBefore });
      return;
    }
    if (detail && JSON.stringify(editableOf(detail)) === JSON.stringify(draft)) {
      setMode('view');
      return;
    }
    setSaveOpen(true);
  }

  async function refresh() {
    for (const key of [noteMessageQueryKey.list, noteMessageQueryKey.detail, noteMessageQueryKey.templates, noteMessageQueryKey.preview, 'prototype-change-log']) {
      await queryClient.invalidateQueries({ queryKey: [key] });
    }
  }

  async function save(input: { reason: string | null }): Promise<string | null> {
    if (!draft) return null;
    try {
      if (isNew) {
        const created = await createNoteMessage({ template_uuid: templateChoice ?? '', message: draft, reason: input.reason });
        await refresh();
        toaster.success({ title: text.save.createdToast });
        setSaveOpen(false);
        navigate(`${NOTE_MESSAGES_ROUTE}/${created.uuid}`, { replace: true });
        return null;
      }
      if (!detail) return null;
      await saveNoteMessage(detail.uuid, { message: draft, reason: input.reason });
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
  const linked = [...new Set([...(detail?.links ?? []), ...(draft?.links ?? [])].map((link) => link.operation_uuid).filter(Boolean))];
  const drafts = linked.reduce((sum, uuid) => sum + (options?.operations.find((o) => o.uuid === uuid)?.draft_invoices ?? 0), 0);
  const impact: ImpactItem[] = [
    { key: 'operations', label: countLabel(linked.length, text.save.operationsOne, text.save.operationsMany), count: linked.length },
    ...(drafts ? [{ key: 'drafts', label: countLabel(drafts, text.save.draftsOne, text.save.draftsMany), count: drafts }] : []),
  ];
  const scheduling = !!draft?.text_valid_from && draft.text_valid_from > todayYmd();
  const saveWarning =
    detail?.scheduled && draft && (draft.text !== detail.scheduled.text || draft.text_valid_from !== detail.scheduled.effective_from)
      ? text.save.scheduledWarning.replace('{date}', ymdToBr(detail.scheduled.effective_from))
      : linked.length === 0
        ? text.save.noOperations
        : undefined;
  const effectNote = scheduling ? text.save.scheduledImpact.replace('{date}', ymdToBr(draft?.text_valid_from)) : text.save.nowImpact;

  // ---- leitura ----
  const dataView = detail && (
    <Stack gap={6}>
      <FormSection title={S.template} hint={detail.template ? H.template : H.blank}>
        <Flex align="center" gap={2} wrap="wrap">
          <Text fontSize="md" fontWeight="medium" data-testid="note-message-origin">
            {originLabel(text, detail.template)}
          </Text>
          {detail.template && <Text fontSize="md">{detail.template.name}</Text>}
        </Flex>
        {detail.template?.validated_by && (
          <Text fontSize="sm" color="fg.muted">
            {text.templates.validatedBy.replace('{name}', detail.template.validated_by.name).replace('{date}', ymdToBr(detail.template.validated_by.at))}
          </Text>
        )}
      </FormSection>

      <FormSection title={S.text}>
        <DetailGrid
          columns={{ base: 1 }}
          items={[
            { label: F.text, value: <VariableText value={detail.text} ariaLabel={text.detail.textWithVariables} /> },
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

      <FormSection title={S.target}>
        <DetailGrid
          columns={{ base: 1, md: 3 }}
          items={[
            { label: F.xmlTarget, hint: H.xmlTarget, value: text.xmlTarget[detail.xml_target] },
            { label: F.products, hint: H.products, value: detail.products.map((p) => p.name).join(', ') || text.allProducts },
            { label: F.status, value: detail.is_enabled ? text.status.active : text.status.inactive },
          ]}
        />
      </FormSection>

      <FormSection title={S.operations} hint={text.links.hint}>
        <NoteMessageLinksTable links={detail.links} options={options} />
      </FormSection>

      <NoteMessagePreviewPanel message={detail} options={options} />
    </Stack>
  );

  // ---- cabeçalho com abas (padrão de ficha do kit, 07/12/2026) ----
  // Na leitura, o cabeçalho mostra o gravado; na edição e na criação, o rascunho.
  const shown = (editing ? draft : detail) ?? draft ?? null;
  const shownProducts = (options?.products ?? []).filter((p) => shown?.product_uuids.includes(p.uuid));
  const shownOperations = new Set((shown?.links ?? []).map((link) => link.operation_uuid).filter(Boolean)).size;
  const tabs: RecordTab[] = [
    { value: 'data', label: text.detail.tabs.data, errorCount: editing ? countNoteMessageErrors(errors) : 0 },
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
        { key: 'target', label: F.xmlTarget, value: shown ? text.xmlTarget[shown.xml_target] : text.detail.none },
        { key: 'products', label: F.products, value: productsLabel(text, shownProducts) },
        {
          key: 'origin',
          label: F.template,
          value: detail ? originLabel(text, detail.template) : templateChoice ? originLabel(text, template) : text.detail.none,
        },
        {
          key: 'operations',
          label: text.list.table.operations,
          value: shownOperations ? countLabel(shownOperations, text.save.operationsOne, text.save.operationsMany) : text.list.noOperations,
        },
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
    (isNew || detail) && draft && (editing || canEdit || canDelete) ? (
      <ActionFooter>
        {editing ? (
          <>
            <Button title={text.actions.cancel} variant="secondary" type="button" onClick={cancel} />
            <Button title={isNew ? text.actions.create : text.actions.save} type="button" onClick={startSave} />
          </>
        ) : (
          <>
            {canDelete && <Button title={text.actions.remove} variant="secondary" type="button" onClick={() => setRemoveOpen(true)} />}
            {canEdit && <Button title={text.actions.edit} type="button" onClick={() => setMode('edit')} />}
          </>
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
              <Stack gap={6} pt={4}>
                <NoteMessagesLegalNotice />
                {editing ? (
                  <NoteMessageEditFields
                    draft={draft}
                    onChange={patch}
                    errors={errors}
                    options={options}
                    detail={detail}
                    creating={isNew ? { templates: templatesQuery.data ?? [], templateUuid: templateChoice, onTemplate: chooseTemplate } : undefined}
                  />
                ) : (
                  dataView
                )}
              </Stack>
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
        effectiveDate={false}
        title={isNew ? text.save.createTitle : text.save.title}
        confirmLabel={isNew ? text.save.createConfirm : text.save.confirm}
        cancelLabel={text.actions.cancel}
        impact={impact}
        impactLoading={optionsQuery.isLoading}
        impactFootnote={effectNote}
        warning={saveWarning}
        onConfirm={save}
      />

      <NoteMessageDeleteDialog
        message={removeOpen && detail ? detail : null}
        onClose={() => setRemoveOpen(false)}
        onDeleted={() => navigate(NOTE_MESSAGES_ROUTE, { replace: true })}
      />
    </FormContainer>
  );
}
