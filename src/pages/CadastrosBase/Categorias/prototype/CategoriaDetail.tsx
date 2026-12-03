// src/pages/CadastrosBase/Categorias/prototype/CategoriaDetail.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F2, 02/12/2026; não portar enquanto a API não existir) — DETALHE da categoria
// financeira (T-28, ESP-31). Rotas: /cadastros-base/categorias/:uuid (abre em leitura; `?aba=rateio` abre o
// "Rateio padrão") e /cadastros-base/categorias/novo?parentUuid= (nova descendente de uma sintética). Só com
// `FISCAL_PROTOTYPE`; sem a flag, o formulário de produção.
//
// Abas: Dados (tipo, "Custeio / Investimento", linha da DRE ou "Fora do resultado", linha do Custo de
// Produção, conta contábil padrão), Centros vinculados e Rateio padrão (só analítica), Onde é usada e
// Histórico (C-04). Abre em leitura; "Editar" só para quem pode (o Contador só consulta). Categoria "Padrão
// Cerne" não muda a definição (ESP-31, regra 6): só centros, conta e rateio padrão, que são do contratante
// (premissa PF2-2). Sai "Gera obrigação ou direito" (Q-21). Salvar confere com a mesma regra do simulador e
// passa pelo diálogo com impacto (C-03), vigência (C-15) e motivo (ESP-04, aceites 2 a 4).
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, Grid, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { Badge } from '@/components/ui/Badge';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import { GlossaryLink } from '@/components/ui/GlossaryLink';
import { HintIcon } from '@/components/ui/HintIcon';
import type { ImpactItem } from '@/components/ui/ImpactPanel';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import {
  canEditDefinition,
  type CategoryClassification,
  type CategoryKind,
  categoryProblemMessage,
  categoryProblems,
  inheritFromParent,
} from '@/utils/financialCategoryRules';

import {
  CATEGORIES_ROUTE,
  type CategoryDetail,
  categoryFactsFromRows,
  type CategorySavePayload,
  createCategory,
  DEFAULT_SPLIT_TAB,
  getCategory,
  listCategories,
  managementQueryKey,
  updateCategory,
  useManagementReference,
} from '@/pages/Fiscal/prototype/managementStructureService';
import { RecordHistory } from '@/pages/Fiscal/prototype/RecordHistory';

import { DefaultSplitEditor, defaultSplitProblem, DefaultSplitView, type FarmSplitDraft } from './DefaultSplitTab';

type Tab = 'data' | 'centers' | 'split' | 'usage' | 'history';

interface Draft {
  name: string;
  kind: CategoryKind;
  classification: CategoryClassification | null;
  dre_line_uuid: string | null;
  out_of_result: boolean;
  cost_line_uuid: string | null;
  account_code: string | null;
  cost_center_uuids: string[];
  default_split: FarmSplitDraft[];
}

const draftOf = (detail: CategoryDetail): Draft => ({
  name: detail.name,
  kind: detail.kind,
  classification: detail.classification,
  dre_line_uuid: detail.own_dre_line?.uuid ?? null,
  out_of_result: detail.own_out_of_result,
  cost_line_uuid: detail.own_cost_line?.uuid ?? null,
  account_code: detail.account?.code ?? null,
  cost_center_uuids: detail.cost_centers.map((c) => c.uuid),
  default_split: detail.default_split.map((s) => ({
    farm_uuid: s.farm.uuid,
    shares: s.shares.map((share) => ({ cost_center_uuid: share.cost_center.uuid, hectares: share.hectares, percent: share.percent })),
  })),
});

export default function CategoriaDetail() {
  const { financialCategoryUuid } = useParams<{ financialCategoryUuid: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const { languageGB } = useLanguage();
  const ms = languageGB.managementStructure;
  const text = ms.categories;
  const common = ms.common;
  const F = text.fields;

  const isNew = !financialCategoryUuid || financialCategoryUuid === 'novo';
  const parentUuid = searchParams.get('parentUuid');
  const canEdit = can('financialcategories_edit');
  const canCreate = can('financialcategories_create');

  const reference = useManagementReference();
  const detailQuery = useQuery({
    queryKey: [managementQueryKey.category, isNew ? parentUuid : financialCategoryUuid],
    queryFn: () => getCategory((isNew ? parentUuid : financialCategoryUuid) as string),
    enabled: isNew ? !!parentUuid : !!financialCategoryUuid,
    refetchOnWindowFocus: false,
  });
  // Todas as categorias: a tela confere a descrição única e a linha da DRE com a mesma regra do simulador.
  const allQuery = useQuery({
    queryKey: [managementQueryKey.categories, 'all'],
    queryFn: () => listCategories({ page: 1, per_page: 500 }),
    refetchOnWindowFocus: false,
  });

  const detail = isNew ? null : detailQuery.data;
  const parent = isNew ? detailQuery.data : null;

  const [mode, setMode] = useState<'view' | 'edit'>(isNew ? 'edit' : 'view');
  const tabParam = searchParams.get('aba');
  const initialTab: Tab = tabParam === DEFAULT_SPLIT_TAB ? 'split' : tabParam === 'centros' ? 'centers' : 'data';
  const [tab, setTab] = useState<Tab>(initialTab);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);

  useEffect(() => {
    if (detail) setDraft(draftOf(detail));
  }, [detail]);
  useEffect(() => {
    if (parent && isNew) {
      const inherited = inheritFromParent({
        uuid: parent.uuid,
        name: parent.name,
        parent_uuid: parent.parent_uuid,
        analytic: parent.analytic,
        catalog: parent.catalog,
        active: parent.active,
        kind: parent.kind,
        classification: parent.classification,
        dre_line: null,
        out_of_result: false,
        cost_line: null,
        cost_center_uuids: parent.cost_centers.map((c) => c.uuid),
      });
      setDraft({
        name: '',
        kind: inherited.kind,
        classification: inherited.classification,
        dre_line_uuid: null,
        out_of_result: false,
        cost_line_uuid: null,
        account_code: null,
        cost_center_uuids: inherited.cost_center_uuids,
        default_split: [],
      });
    }
  }, [parent, isNew]);

  const analytic = isNew ? true : !!detail?.analytic;
  const definitionEditable = isNew || (!!detail && canEditDefinition(detail));
  const canOpenEdit = !isNew && !!detail && canEdit && (detail.analytic || definitionEditable);
  const editing = mode === 'edit' && !!draft;

  const ref = reference.data;
  const dreOptions = (ref?.dre_lines ?? []).map((l) => ({ label: l.name, value: l.uuid }));
  const costOptions = (ref?.cost_lines ?? []).map((l) => ({ label: l.name, value: l.uuid }));
  const accountOptions = (ref?.accounts ?? []).map((a) => ({ label: `${a.code} · ${a.name}`, value: a.code }));
  const centerOptions = (ref?.centers ?? []).filter((c) => c.analytic && c.active).map((c) => ({ label: `${c.code} · ${c.name}`, value: c.uuid }));
  const kindOptions = (['expense', 'income', 'both'] as CategoryKind[]).map((k) => ({ label: F.kinds[k], value: k }));
  const classificationOptions = (['custeio', 'investimento'] as CategoryClassification[]).map((k) => ({ label: F.classifications[k], value: k }));

  const set = (patch: Partial<Draft>) => setDraft((current) => (current ? { ...current, ...patch } : current));

  // ---- leitura ----
  const dreValue = (row: CategoryDetail) => {
    if (row.attention) return <Badge label={text.list.missingDre} variant="warning" />;
    const value = row.dre.status === 'out_of_result' ? text.list.outOfResult : (row.dre.line?.name ?? '—');
    return row.dre.inherited_from ? <Inherited value={value} from={F.inheritedFrom.replace('{name}', row.dre.inherited_from.name)} /> : value;
  };
  const costValue = (row: CategoryDetail) =>
    row.cost_line.line ? (
      row.cost_line.inherited_from ? (
        <Inherited value={row.cost_line.line.name} from={F.inheritedFrom.replace('{name}', row.cost_line.inherited_from.name)} />
      ) : (
        row.cost_line.line.name
      )
    ) : null;

  const usage = detail?.usage;
  const impact: ImpactItem[] = usage
    ? [
        { key: 'operations', label: text.impact.operations.replace('{count}', String(usage.operations.length)), count: usage.operations.length, to: '/cadastros-base/operacoes' },
        { key: 'services', label: text.impact.services.replace('{count}', String(usage.services.length)), count: usage.services.length, to: '/cadastros-base/servicos' },
        { key: 'products', label: text.impact.products.replace('{count}', String(usage.products.length)), count: usage.products.length },
        { key: 'documents', label: text.impact.documents.replace('{count}', String(usage.documents)), count: usage.documents },
      ]
    : [];

  // ---- gravação ----
  function payloadOf(d: Draft): Omit<CategorySavePayload, 'reason' | 'effective_from'> {
    const definition = definitionEditable
      ? {
          name: d.name,
          kind: d.kind,
          classification: d.kind === 'income' ? null : d.classification,
          dre_line_uuid: d.out_of_result ? null : d.dre_line_uuid,
          out_of_result: d.out_of_result,
          cost_line_uuid: d.cost_line_uuid,
        }
      : {};
    const links = analytic
      ? {
          account_code: d.account_code,
          cost_center_uuids: d.cost_center_uuids,
          default_split: d.default_split.filter((s) => s.shares.length > 0),
        }
      : {};
    return { ...(isNew ? { parent_uuid: parentUuid } : {}), ...definition, ...links };
  }

  function check(d: Draft): string | null {
    if (definitionEditable) {
      const facts = categoryFactsFromRows(allQuery.data?.data?.items ?? []);
      const message = categoryProblemMessage(
        categoryProblems(
          {
            uuid: isNew ? null : (detail?.uuid ?? null),
            name: d.name,
            parent_uuid: isNew ? parentUuid : (detail?.parent_uuid ?? null),
            analytic,
            kind: d.kind,
            classification: d.kind === 'income' ? null : d.classification,
            dre_line: d.out_of_result ? null : (ref?.dre_lines.find((l) => l.uuid === d.dre_line_uuid) ?? null),
            out_of_result: d.out_of_result,
            cost_line: ref?.cost_lines.find((l) => l.uuid === d.cost_line_uuid) ?? null,
          },
          facts
        ),
        text.errors
      );
      if (message) return message;
    }
    if (analytic) return defaultSplitProblem(d.default_split, ref, text.defaultSplit.errors);
    return null;
  }

  function startSave() {
    if (!draft) return;
    const message = check(draft);
    setProblem(message);
    if (!message) setSaveOpen(true);
  }

  async function save(input: { reason: string | null; effective_from: string }): Promise<string | null> {
    if (!draft) return null;
    try {
      const payload = { ...payloadOf(draft), ...input };
      const saved = isNew ? await createCategory(payload) : await updateCategory(detail!.uuid, payload);
      await queryClient.invalidateQueries({ queryKey: [managementQueryKey.categories] });
      await queryClient.invalidateQueries({ queryKey: [managementQueryKey.category] });
      await queryClient.invalidateQueries({ queryKey: ['prototype-change-log'] });
      toaster.success({ title: isNew ? common.createdToast : common.savedToast });
      setSaveOpen(false);
      setMode('view');
      if (isNew) navigate(`${CATEGORIES_ROUTE}/${saved.uuid}`, { replace: true });
      return null;
    } catch (err) {
      return extractApiErrorMessage(err) ?? common.save;
    }
  }

  function cancel() {
    if (isNew) {
      navigate(CATEGORIES_ROUTE);
      return;
    }
    if (detail) setDraft(draftOf(detail));
    setProblem(null);
    setMode('view');
  }

  // ---- cabeçalho ----
  const record = detail ?? null;
  const title = isNew ? text.newTitle : (record?.name ?? text.pageTitle);
  const badge = record ? (
    <Flex align="center" gap="6px">
      <Badge label={record.catalog ? common.catalogBadge : common.customBadge} variant={record.catalog ? 'neutral' : 'info'} />
      <HintIcon label={record.catalog ? text.catalogHint : text.customHint} size={14} />
      <StatusTag size="sm" label={record.active ? text.list.active : text.list.inactive} color={record.active ? 'green.600' : 'semanticNeutral.400'} />
    </Flex>
  ) : null;

  const tabs: { key: Tab; label: string }[] = [
    { key: 'data', label: common.tabs.data },
    ...(analytic
      ? ([
          { key: 'centers', label: text.tabs.centers },
          { key: 'split', label: text.tabs.defaultSplit },
        ] as { key: Tab; label: string }[])
      : []),
    ...(isNew
      ? []
      : ([
          { key: 'usage', label: common.tabs.usage },
          { key: 'history', label: common.tabs.history },
        ] as { key: Tab; label: string }[])),
  ];

  const loading = detailQuery.isLoading || reference.isLoading || (isNew && !draft);
  const parentLabel = isNew ? (parent ? `${parent.code} · ${parent.name}` : '—') : record?.parent ? `${record.parent.code} · ${record.parent.name}` : '—';

  const dataView = record && (
    <DetailGrid
      columns={{ base: 1, md: 2, lg: 3 }}
      items={[
        { label: F.code, value: record.code },
        { label: F.name, value: record.name },
        { label: F.parent, value: parentLabel },
        { label: F.level, value: record.analytic ? common.analytic : common.synthetic },
        { label: F.kind, hint: F.kindHint, value: F.kinds[record.kind] },
        { label: F.classification, hint: F.classificationHint, value: record.classification ? F.classifications[record.classification] : null },
        { label: F.dreLine, hint: F.dreHint, value: dreValue(record) },
        { label: F.costLine, hint: F.costLineHint, value: costValue(record) },
        ...(record.analytic
          ? [{ label: F.account, hint: F.accountHint, value: record.account ? `${record.account.code} · ${record.account.name}` : F.noAccount }]
          : []),
      ]}
    />
  );

  const definitionEdit = draft && (
    <Grid templateColumns={{ base: '1fr', md: 'repeat(2, minmax(0, 1fr))' }} gap={5}>
      <Input name="name" label={F.name} value={draft.name} onChange={(e) => set({ name: e.target.value })} isRequired />
      <Select name="kind" label={F.kind} tooltip={F.kindHint} options={kindOptions} value={kindOptions.find((o) => o.value === draft.kind) ?? null} onChange={(o) => set({ kind: (o?.value ?? 'expense') as CategoryKind })} noClearable isRequired />
      {draft.kind !== 'income' && (
        <Select
          name="classification"
          label={F.classification}
          tooltip={F.classificationHint}
          options={classificationOptions}
          value={classificationOptions.find((o) => o.value === draft.classification) ?? null}
          onChange={(o) => set({ classification: (o?.value ?? null) as CategoryClassification | null })}
          isRequired
        />
      )}
      <Select
        name="cost_line"
        label={F.costLine}
        tooltip={F.costLineHint}
        options={costOptions}
        value={costOptions.find((o) => o.value === draft.cost_line_uuid) ?? null}
        onChange={(o) => set({ cost_line_uuid: o?.value ?? null })}
      />
      <Box gridColumn="1 / -1">
        <ToggleRow label={F.outOfResult} hint={F.outOfResultHint} checked={draft.out_of_result} onChange={(value) => set({ out_of_result: value })} />
      </Box>
      {!draft.out_of_result && (
        <Select
          name="dre_line"
          label={F.dreLine}
          tooltip={F.dreHint}
          options={dreOptions}
          value={dreOptions.find((o) => o.value === draft.dre_line_uuid) ?? null}
          onChange={(o) => set({ dre_line_uuid: o?.value ?? null })}
        />
      )}
    </Grid>
  );

  const accountEdit = draft && analytic && (
    <Select
      name="account"
      label={F.account}
      tooltip={F.accountHint}
      options={accountOptions}
      value={accountOptions.find((o) => o.value === draft.account_code) ?? null}
      onChange={(o) => set({ account_code: o?.value ?? null })}
      placeholder={F.noAccount}
    />
  );

  return (
    <FormContainer
      title={title}
      headerActions={
        <Flex align="center" gap={3}>
          {badge}
          <GlossaryLink />
          {mode === 'view' && canOpenEdit && <Button title={common.edit} type="button" onClick={() => setMode('edit')} />}
        </Flex>
      }
      footer={
        editing ? (
          <Flex gap={3}>
            <Button title={common.cancel} variant="secondary" type="button" onClick={cancel} />
            <Button title={common.save} type="button" onClick={startSave} disabled={isNew && !canCreate} />
          </Flex>
        ) : (
          <Button title={common.back} variant="secondary" type="button" onClick={() => navigate(CATEGORIES_ROUTE)} />
        )
      }
    >
      {loading && (
        <Flex justify="center" py={16}>
          <Spinner />
        </Flex>
      )}
      {detailQuery.isError && <QueryErrorState error={detailQuery.error} onRetry={() => detailQuery.refetch()} isRetrying={detailQuery.isFetching} />}
      {!loading && (record || isNew) && draft && (
        <Tabs.Root value={tab} onValueChange={(details: { value: string }) => setTab(details.value as Tab)} variant="outline">
          <Tabs.List>
            {tabs.map((t) => (
              <Tabs.Trigger key={t.key} value={t.key}>
                {t.label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>

          <Tabs.Content value="data">
            <Stack gap={6} pt={4}>
              {editing && definitionEditable ? (
                <FormSection title={common.tabs.data}>
                  {isNew && <DetailGrid columns={{ base: 1, md: 2 }} items={[{ label: F.parent, value: parentLabel }]} />}
                  {definitionEdit}
                </FormSection>
              ) : (
                dataView
              )}
              {editing && analytic && <Box maxW={{ base: 'full', md: '50%' }}>{accountEdit}</Box>}
            </Stack>
          </Tabs.Content>

          {analytic && (
            <Tabs.Content value="centers">
              <Stack gap={4} pt={4}>
                <Flex align="center" gap="6px">
                  <Text fontWeight="semibold" color="strongText">
                    {text.centers.title}
                  </Text>
                  <HintIcon label={text.centers.hint} size={14} />
                </Flex>
                {editing ? (
                  <Select
                    name="cost_centers"
                    label={text.centers.label}
                    options={centerOptions}
                    multiple
                    value={centerOptions.filter((o) => draft.cost_center_uuids.includes(o.value))}
                    onChange={(options: { value: string }[] | null) => set({ cost_center_uuids: (options ?? []).map((o) => o.value) })}
                  />
                ) : record && record.cost_centers.length ? (
                  <SimpleTable
                    ariaLabel={text.centers.title}
                    columns={[
                      { key: 'code', header: text.centers.table.code },
                      { key: 'name', header: text.centers.table.name, minWidth: '220px' },
                      { key: 'farms', header: text.centers.table.farms },
                    ]}
                    rows={record.cost_centers.map((c) => ({
                      key: c.uuid,
                      cells: { code: c.code, name: c.name, farms: c.farms.map((f) => f.name).join(', ') || '—' },
                    }))}
                  />
                ) : (
                  <Text fontSize="sm" color="fg.muted">
                    {text.centers.empty}
                  </Text>
                )}
              </Stack>
            </Tabs.Content>
          )}

          {analytic && (
            <Tabs.Content value="split">
              <Stack gap={4} pt={4}>
                <Flex align="center" gap="6px">
                  <Text fontWeight="semibold" color="strongText">
                    {text.tabs.defaultSplit}
                  </Text>
                  <HintIcon label={text.defaultSplit.hint} size={14} />
                </Flex>
                {editing ? (
                  <DefaultSplitEditor drafts={draft.default_split} onChange={(next) => set({ default_split: next })} reference={ref} />
                ) : (
                  <DefaultSplitView splits={record?.default_split ?? []} />
                )}
              </Stack>
            </Tabs.Content>
          )}

          {!isNew && record && (
            <Tabs.Content value="usage">
              <UsageView usage={record.usage} />
            </Tabs.Content>
          )}

          {!isNew && record && (
            <Tabs.Content value="history">
              <Box pt={4}>
                <RecordHistory area="financial_category" recordUuid={record.uuid} fieldLabels={text.historyFields} />
              </Box>
            </Tabs.Content>
          )}
        </Tabs.Root>
      )}

      {problem && editing && (
        <Text mt={4} fontSize="sm" color="fg.error" role="alert">
          {problem}
        </Text>
      )}

      <ChangeSaveDialog
        isOpen={saveOpen}
        onClose={() => setSaveOpen(false)}
        area="financial_category"
        title={common.confirmSaveTitle}
        confirmLabel={common.confirmSave}
        cancelLabel={common.cancel}
        impact={impact}
        onConfirm={save}
      />
    </FormContainer>
  );
}

/** Valor herdado da categoria-mãe (dentro do `ViewField`, que já é um parágrafo: só `span`). */
function Inherited({ value, from }: { value: string; from: string }) {
  return (
    <>
      <Text as="span" display="block" fontSize="inherit">
        {value}
      </Text>
      <Text as="span" display="block" fontSize="xs" color="fg.muted">
        {from}
      </Text>
    </>
  );
}

function UsageView({ usage }: { usage: CategoryDetail['usage'] }) {
  const { languageGB } = useLanguage();
  const text = languageGB.managementStructure.categories.usage;
  const groups = [
    { key: 'operations', title: text.operations, items: usage.operations },
    { key: 'services', title: text.services, items: usage.services },
    { key: 'products', title: text.products, items: usage.products },
  ].filter((g) => g.items.length > 0);
  const empty = groups.length === 0 && usage.documents === 0;
  if (empty) {
    return (
      <Text pt={4} fontSize="sm" color="fg.muted">
        {text.none}
      </Text>
    );
  }
  return (
    <Stack gap={5} pt={4}>
      {groups.map((g) => (
        <Box key={g.key}>
          <Text fontWeight="semibold" color="strongText" mb={1}>
            {g.title}
          </Text>
          <Text fontSize="sm" color="fg.default">
            {g.items.map((i) => i.name).join(', ')}
          </Text>
        </Box>
      ))}
      {usage.documents > 0 && (
        <Box>
          <Text fontWeight="semibold" color="strongText" mb={1}>
            {text.documents}
          </Text>
          <Text fontSize="sm">{text.documentsCount.replace('{count}', String(usage.documents))}</Text>
        </Box>
      )}
    </Stack>
  );
}
