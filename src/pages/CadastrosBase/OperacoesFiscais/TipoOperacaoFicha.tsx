// src/pages/CadastrosBase/OperacoesFiscais/TipoOperacaoFicha.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (02/12/2026, revisto em 04/12/2026; não portar) — ficha de um Tipo de operação. Rotas:
// /cadastros-base/tipos-de-operacao/:uuid e, com `FISCAL_PROTOTYPE`, /novo (em branco) e /novo?modelo=<uuid> (cópia).
//
// ~~Decisão do dono de 02/12/2026 (ESP-03, T-26): lista fixa da plataforma, o cliente só consulta.~~ Substituída em
// 04/12/2026 (decisão do dono), com `FISCAL_PROTOTYPE`: a etiqueta "Padrão Cerne" fica e a empresa EDITA o que o Cerne
// enviou (vira "Personalizado" e guarda o modelo) ou CADASTRA o dela (em branco: "Próprio"; ou a partir de um modelo,
// fluxo de cópia). O Cerne publica versões novas dos modelos: o "Padrão Cerne" segue sozinho; o "Personalizado"
// recebe o aviso "Modelo atualizado" e a pessoa escolhe se passa a usar o modelo ("Comparar com o modelo" → "Usar o
// modelo"). Regras puras em `utils/operationTypeModels.ts`. Sem a flag, como em 02/12 (só leitura).
//   - abre em LEITURA; "Editar" só com `natop_edit`; "Excluir" só com `natop_delete`, no tipo criado pela empresa e
//     sem uso; criar só com `natop_create`;
//   - abas Dados, Histórico (C-04, área `operation_type`) e, desde 21/12/2026, Relacionados (`OperationTypeRelated`;
//     decisão 19 = A do dono, relação informativa entre tipos da empresa);
//   - salvar e "Usar o modelo" passam pelo `ChangeSaveDialog` (impacto: Operações deste tipo; vigência; motivo). No
//     "Padrão Cerne", o diálogo avisa que o tipo vira "Personalizado". A criação grava direto.
// Ajustes fiscais de 18–21/12/2026 (como o front oficial): a leitura mostra "O que o tipo faz" (uso da compra e
// "Estoque: informado em cada Operação"), as 14 características com Sim/Não (e os avisos de combinação gravados) e os
// vínculos; sem Direção, "Produto ou serviço", "Tipos de produto aceitos" e "Gera financeiro". Na edição, a seção
// "O que o tipo faz" só aparece no tipo criado do zero, com "Estoque sugerido às Operações novas".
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
import { Badge } from '@/components/ui/Badge';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import { HintIcon } from '@/components/ui/HintIcon';
import type { ImpactItem } from '@/components/ui/ImpactPanel';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { toaster } from '@/components/ui/toaster';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import {
  BLANK_CHARACTERISTICS,
  characteristicsOf,
  characteristicWarnings,
  hasOperationTypeProblems,
  type OperationTypeOrigin,
  operationTypeProblems,
  type OperationTypeValues,
  sanitizeTypeValues,
} from '@/utils/operationTypeModels';

import { changeLogQueryKey } from '@/pages/Fiscal/prototype/changeLogService';
import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import { RecordHistory } from '@/pages/Fiscal/prototype/RecordHistory';

import { OperationLink, OperationTypeCharacteristicsFacts, OperationTypeRuleFacts } from './OperationTypeFacts';
import { linkLines } from './operationRules';
import {
  adoptOperationTypeModel,
  createOperationType,
  deleteOperationType,
  getOperationType,
  listOperationTypeModels,
  OPERATION_TYPES_ROUTE,
  type OperationTypeItem,
  operationTypeQueryKey,
  updateOperationType,
} from './operationService';
import { serverFieldErrors, ymdToBr } from './prototype/OperationDetailView';
import { OperationTypeCompareDialog } from './prototype/OperationTypeCompareDialog';
import { type OperationTypeFormErrors, OperationTypeFormFields } from './prototype/OperationTypeFormFields';
import { OperationTypeRelated } from './prototype/OperationTypeRelated';

type Tab = 'data' | 'history' | 'related';
type Mode = 'read' | 'edit';

const ORIGIN_VARIANT: Record<OperationTypeOrigin, 'neutral' | 'purple' | 'info'> = {
  standard: 'neutral',
  customized: 'purple',
  own: 'info',
};

const BLANK: OperationTypeValues = {
  name: '',
  description: null,
  purchase_use: null,
  moves_stock: false,
  characteristics: { ...BLANK_CHARACTERISTICS },
};

/** O que a pessoa edita (sem a natureza nem o estoque com terceiro, que vêm do modelo). */
const valuesOf = (item: Omit<OperationTypeValues, 'characteristics'> & Pick<OperationTypeItem, 'characteristics'>): OperationTypeValues => ({
  name: item.name,
  description: item.description,
  purchase_use: item.purchase_use,
  moves_stock: item.moves_stock,
  characteristics: characteristicsOf(item),
});

/** No histórico, a inclusão e a exclusão de relacionado viram uma linha "Tipo relacionado incluído: 12 – Nome". */
const RELATION_HISTORY_FIELDS = ['related_added', 'related_removed'];

/** Chaves que a gravação invalida (lista, ficha, opções e histórico). */
const REFRESH_KEYS = new Set<string>([
  operationTypeQueryKey.list,
  operationTypeQueryKey.detail,
  operationTypeQueryKey.options,
  changeLogQueryKey.list,
]);

export default function TipoOperacaoFicha() {
  const { uuid } = useParams<{ uuid: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const { languageGB } = useLanguage();
  const fiscal = languageGB.fiscalOperations;
  const text = fiscal.operationType;
  const D = text.detail;

  const isNew = FISCAL_PROTOTYPE && !uuid;
  const modelParam = isNew ? searchParams.get('modelo') : null;
  const canEdit = FISCAL_PROTOTYPE && can('natop_edit');

  const [tab, setTab] = useState<Tab>('data');
  const [mode, setMode] = useState<Mode>(isNew ? 'edit' : 'read');
  const [draft, setDraft] = useState<OperationTypeValues>(BLANK);
  const [errors, setErrors] = useState<OperationTypeFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState<'save' | 'useModel' | 'compare' | 'delete' | null>(null);

  const detailQuery = useQuery({
    queryKey: [operationTypeQueryKey.detail, uuid],
    queryFn: async () => (await getOperationType(uuid as string)).data,
    enabled: !!uuid,
    refetchOnWindowFocus: false,
  });
  const modelsQuery = useQuery({
    queryKey: [operationTypeQueryKey.models],
    queryFn: listOperationTypeModels,
    enabled: !!modelParam,
    refetchOnWindowFocus: false,
  });
  const type = detailQuery.data;
  const copyFrom = useMemo(() => (modelsQuery.data ?? []).find((m) => m.uuid === modelParam) ?? null, [modelsQuery.data, modelParam]);

  // A criação e a ficha usam o mesmo componente: ao trocar de tipo (ex.: depois de criar), volta à leitura na aba Dados.
  useEffect(() => {
    setMode(isNew ? 'edit' : 'read');
    setTab('data');
    setErrors({});
  }, [uuid, isNew]);

  // Criação: em branco, ou com os valores do modelo (fluxo de cópia; o nome ganha o sufixo, não pode repetir).
  useEffect(() => {
    if (!isNew) return;
    setDraft(copyFrom ? { ...valuesOf(copyFrom), name: `${copyFrom.name}${text.create.copySuffix}` } : BLANK);
    setErrors({});
  }, [isNew, copyFrom]);

  const lines = linkLines(type?.links ?? []);
  const savedWarnings = type ? characteristicWarnings(type) : [];
  const operations = type?.operations ?? [];
  const origin: OperationTypeOrigin = type?.origin ?? 'standard';
  const template = type?.template ?? null;

  function startEdit(item: OperationTypeItem) {
    setDraft(valuesOf(item));
    setErrors({});
    setMode('edit');
  }

  function cancelEdit() {
    if (isNew) {
      navigate(OPERATION_TYPES_ROUTE);
      return;
    }
    setErrors({});
    setMode('read');
  }

  /** A conferência da tela (a mesma do simulador; o nome repetido só o servidor sabe). */
  function check(): boolean {
    const problems = operationTypeProblems(sanitizeTypeValues(draft), []);
    const next: OperationTypeFormErrors = {};
    if (problems.name) next.name = text.errors[problems.name];
    if (problems.description) next.description = text.errors[problems.description];
    setErrors(next);
    return !hasOperationTypeProblems(problems);
  }

  async function refresh() {
    await queryClient.invalidateQueries({ predicate: (query) => REFRESH_KEYS.has(String(query.queryKey[0])) });
  }

  async function create() {
    if (!check()) return;
    setSaving(true);
    try {
      const created = await createOperationType({ ...sanitizeTypeValues(draft), template_uuid: copyFrom?.uuid ?? null });
      toaster.success({ title: D.created });
      await refresh();
      navigate(`${OPERATION_TYPES_ROUTE}/${created.uuid}`, { replace: true });
    } catch (err) {
      const fields = serverFieldErrors(err);
      setErrors(fields);
      if (!Object.keys(fields).length) toaster.error({ title: extractApiErrorMessage(err) ?? D.actions.create });
    } finally {
      setSaving(false);
    }
  }

  function save() {
    if (isNew) {
      create();
      return;
    }
    if (check()) setDialog('save');
  }

  async function confirmSave(input: { reason: string | null; effective_from: string }): Promise<string | null> {
    if (!type) return null;
    try {
      await updateOperationType(type.uuid, { ...sanitizeTypeValues(draft), ...input });
      toaster.success({ title: text.save.done });
      await refresh();
      setMode('read');
      setDialog(null);
      return null;
    } catch (err) {
      const fields = serverFieldErrors(err);
      if (Object.keys(fields).length) setErrors(fields);
      return extractApiErrorMessage(err) ?? text.save.title;
    }
  }

  async function confirmUseModel(input: { reason: string | null; effective_from: string }): Promise<string | null> {
    if (!type) return null;
    try {
      await adoptOperationTypeModel(type.uuid, input);
      toaster.success({ title: text.useModel.done });
      setDialog(null);
      await refresh();
      return null;
    } catch (err) {
      return extractApiErrorMessage(err) ?? text.useModel.title;
    }
  }

  async function confirmDelete() {
    if (!type) return;
    try {
      await deleteOperationType(type.uuid);
      toaster.success({ title: text.remove.done });
      await refresh();
      navigate(OPERATION_TYPES_ROUTE);
    } catch (err) {
      toaster.error({ title: extractApiErrorMessage(err) ?? text.remove.title });
    } finally {
      setDialog(null);
    }
  }

  const impact: ImpactItem[] = [
    {
      key: 'operations',
      label: countLabel(operations.length, text.save.impactOne, text.save.impactMany),
      count: operations.length,
    },
  ];

  // ---- Cabeçalho: etiqueta de origem (e "Modelo atualizado") -------------------------------------------------
  const headerActions =
    isNew ? undefined : (
      <Flex align="center" gap="6px">
        <Badge label={text.origin[origin]} variant={FISCAL_PROTOTYPE ? ORIGIN_VARIANT[origin] : 'neutral'} />
        <HintIcon label={text.originHint[origin]} size={14} />
        {type?.model_update_pending && <Badge label={text.modelUpdated} variant="warning" />}
      </Flex>
    );

  // ---- Rodapé -----------------------------------------------------------------------------------------------
  const footer =
    mode === 'edit' ? (
      <Flex gap={3} justify="flex-end" w="full">
        <Button title={D.actions.cancel} variant="secondary" type="button" onClick={cancelEdit} disabled={saving} />
        <Button title={isNew ? D.actions.create : D.actions.save} type="button" onClick={save} loading={saving} />
      </Flex>
    ) : (
      <Flex gap={3} justify="flex-end" w="full" wrap="wrap">
        <Button title={D.back} variant="secondary" type="button" onClick={() => navigate(OPERATION_TYPES_ROUTE)} />
        {FISCAL_PROTOTYPE && type?.can_delete && can('natop_delete') && (
          <Button title={D.actions.delete} variant="secondary" type="button" onClick={() => setDialog('delete')} />
        )}
        {FISCAL_PROTOTYPE && template && origin === 'customized' && (
          <Button title={D.actions.compare} variant="secondary" type="button" onClick={() => setDialog('compare')} />
        )}
        {canEdit && type && <Button title={D.actions.edit} type="button" onClick={() => startEdit(type)} />}
      </Flex>
    );

  // ---- Leitura ----------------------------------------------------------------------------------------------
  const readSections = type && (
    <>
      {type.description && (
        <Text color="fg.muted" mb={6}>
          {type.description}
        </Text>
      )}

      {FISCAL_PROTOTYPE && type.model_update_pending && template && (
        <Box mb={6}>
          <BlockNotice
            mt={0}
            reason={D.updateNotice.reason
              .replace('{version}', String(template.version))
              .replace('{model}', template.name)
              .replace('{date}', ymdToBr(template.published_at))}
            nextStep={template.change_note ?? undefined}
            action={{ label: D.updateNotice.action, onClick: () => setDialog('compare') }}
          />
        </Box>
      )}

      {FISCAL_PROTOTYPE && (
        <FormSection title={D.sections.model}>
          <DetailGrid
            items={[
              { label: D.fields.model, value: template ? template.name : D.fields.noModel },
              ...(template && type.template_version
                ? [{ label: D.fields.modelVersion, value: D.modelVersionShort.replace('{version}', String(type.template_version)) }]
                : []),
            ]}
          />
        </FormSection>
      )}

      {/* 02/12 (alta fidelidade): ~~subtítulos explicativos das seções~~; "só informativo" dos vínculos
          vai no hint do título. */}
      <FormSection title={D.sections.rule}>
        <OperationTypeRuleFacts type={type} />
      </FormSection>

      <FormSection title={D.sections.characteristics}>
        <Stack gap={4}>
          <OperationTypeCharacteristicsFacts type={type} />
          {savedWarnings.length > 0 && (
            <BlockNotice
              mt={0}
              tone="warn"
              reason={D.warnings.readTitle}
              items={savedWarnings.map((warning) => ({ key: warning, text: D.warnings.items[warning] }))}
            />
          )}
        </Stack>
      </FormSection>

      <FormSection title={D.sections.links} hint={D.sections.linksHint}>
        {lines.length ? (
          <Flex direction="column" gap={2}>
            {lines.map((line) => (
              <Text key={line.kind}>
                <Text as="span" color="fg.muted">
                  {fiscal.options.linkKind[line.kind]}:{' '}
                </Text>
                {line.names.join(', ')}
              </Text>
            ))}
          </Flex>
        ) : (
          <Text color="fg.muted">{D.noLinks}</Text>
        )}
      </FormSection>

      <FormSection title={D.sections.operations}>
        {operations.length ? (
          <Flex direction="column" gap={2}>
            {operations.map((operation) => (
              <Text key={operation.uuid}>
                <OperationLink uuid={operation.uuid} name={operation.name} />
                {!operation.is_enabled && (
                  <Text as="span" color="fg.muted">
                    {' '}
                    {D.inactive}
                  </Text>
                )}
              </Text>
            ))}
          </Flex>
        ) : (
          <Text color="fg.muted">{D.noOperations}</Text>
        )}
      </FormSection>
    </>
  );

  const title = isNew ? text.create.title : (mode === 'edit' ? draft.name || type?.name : type?.name) ?? text.singularLabel;

  return (
    <FormContainer title={title} headerActions={headerActions} footer={footer}>
      {detailQuery.isLoading && (
        <Flex justify="center" py={16}>
          <Spinner />
        </Flex>
      )}
      {detailQuery.isError && (
        <QueryErrorState error={detailQuery.error} onRetry={() => detailQuery.refetch()} isRetrying={detailQuery.isFetching} />
      )}

      {mode === 'edit' && (isNew || type) && (
        <OperationTypeFormFields
          draft={draft}
          onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
          errors={errors}
          suggestStock={isNew && !modelParam}
        />
      )}

      {mode === 'read' && type && FISCAL_PROTOTYPE && (
        <Tabs.Root value={tab} onValueChange={(details: { value: string }) => setTab(details.value as Tab)} variant="outline">
          <Tabs.List>
            <Tabs.Trigger value="data">{D.tabs.data}</Tabs.Trigger>
            <Tabs.Trigger value="history">{D.tabs.history}</Tabs.Trigger>
            <Tabs.Trigger value="related">{D.tabs.related}</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="data">
            <Box pt={4}>{readSections}</Box>
          </Tabs.Content>
          <Tabs.Content value="history">
            {tab === 'history' && (
              <Box pt={4}>
                <RecordHistory
                  area="operation_type"
                  recordUuid={type.uuid}
                  fieldLabels={{ ...text.historyFields, ...D.characteristicLabels }}
                  eventFields={RELATION_HISTORY_FIELDS}
                />
              </Box>
            )}
          </Tabs.Content>
          <Tabs.Content value="related">
            {tab === 'related' && (
              // `minW={0}`: a tabela larga rola dentro da aba, sem alargar a ficha.
              <Box pt={4} minW={0} maxW="full">
                <OperationTypeRelated operationTypeUuid={type.uuid} typeCanEdit={type.can_edit !== false} />
              </Box>
            )}
          </Tabs.Content>
        </Tabs.Root>
      )}
      {mode === 'read' && type && !FISCAL_PROTOTYPE && readSections}

      {type && template && (
        <OperationTypeCompareDialog
          isOpen={dialog === 'compare'}
          onClose={() => setDialog(null)}
          current={type}
          model={template}
          canUse={canEdit}
          onUse={() => setDialog('useModel')}
        />
      )}

      <ChangeSaveDialog
        isOpen={dialog === 'save'}
        onClose={() => setDialog(null)}
        area="operation_type"
        title={text.save.title}
        confirmLabel={text.save.confirm}
        cancelLabel={text.save.cancel}
        impact={impact}
        warning={origin === 'standard' ? text.save.leavesStandard : undefined}
        onConfirm={confirmSave}
      />

      <ChangeSaveDialog
        isOpen={dialog === 'useModel'}
        onClose={() => setDialog(null)}
        area="operation_type"
        title={text.useModel.title}
        confirmLabel={text.useModel.confirm}
        cancelLabel={text.useModel.cancel}
        impact={impact}
        warning={template ? text.useModel.warning.replace('{version}', String(template.version)) : undefined}
        onConfirm={confirmUseModel}
      />

      <ProportionalConfirmDialog
        isOpen={dialog === 'delete'}
        onClose={() => setDialog(null)}
        onConfirm={confirmDelete}
        action="delete_operation_type"
        title={text.remove.title}
        description={type ? text.remove.description.replace('{name}', type.name) : undefined}
        confirmLabel={text.remove.confirm}
        destructive
      />
    </FormContainer>
  );
}
