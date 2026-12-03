// src/pages/CadastrosBase/PlanAccount/prototype/PlanoContaDetail.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F3, 02/12/2026; não portar enquanto a API não existir) — DETALHE da conta do plano do
// contratante (T-30, ESP-32). Rotas: /cadastros-base/plano-de-contas/:uuid (abre em leitura, regra 17) e
// /cadastros-base/plano-de-contas/novo/:parentUuid (conta nova debaixo de um grupo; `?aviso=` vem do aviso do
// catálogo e preenche nome e natureza). Só com `FISCAL_PROTOTYPE`; sem a flag, o formulário de produção.
//
// Abas: Dados, Categorias ligadas (só analítica: a categoria escolhe a conta e o vínculo se muda nela), Onde é
// usada e Histórico (C-04; a atualização vinda do catálogo aparece com o autor "Catálogo do Cerne"). Código,
// classe e grupo vêm do sistema (regra 19): a pessoa só escreve nome e natureza. Abre em leitura; "Editar" só
// para quem pode (o Contador só consulta, aceite 9). Salvar passa pelo diálogo com impacto, vigência e motivo
// (C-03, C-15; ESP-04) e, na conta "Padrão Cerne", avisa antes que ela deixa de receber as atualizações do
// catálogo (regra 5). "Voltar ao padrão" (regra 9) mostra a diferença e confirma.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { DetailGrid, type DetailItem } from '@/components/Form/DetailGrid';
import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import { GlossaryLink } from '@/components/ui/GlossaryLink';
import { HintIcon } from '@/components/ui/HintIcon';
import type { ImpactItem } from '@/components/ui/ImpactPanel';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { ACCOUNT_NATURES, type AccountNature } from '@/utils/chartOfAccountsSync';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import {
  type AccountDetail,
  chartQueryKey,
  createAccount,
  getAccount,
  nextAccountCode,
  PLAN_ACCOUNTS_ROUTE,
  updateAccount,
} from '@/pages/Fiscal/prototype/chartOfAccountsService';
import { CATEGORIES_ROUTE } from '@/pages/Fiscal/prototype/managementStructureService';
import { RecordHistory } from '@/pages/Fiscal/prototype/RecordHistory';

import { OriginBadge, RevertAccountDialog } from './accountView';

type Tab = 'data' | 'categories' | 'usage' | 'history';

interface Draft {
  name: string;
  nature: AccountNature | null;
}

export default function PlanoContaDetail() {
  const { planAccountId, parentUuid } = useParams<{ planAccountId?: string; parentUuid?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const { languageGB } = useLanguage();
  const text = languageGB.chartOfAccounts.plan;
  const common = languageGB.chartOfAccounts.common;
  const F = text.fields;

  const isNew = !!parentUuid;
  const noticeUuid = isNew ? searchParams.get('aviso') : null;
  const canEdit = can('plan-accounts_edit');
  const canCreate = can('plan-accounts_create');

  const detailQuery = useQuery({
    queryKey: [chartQueryKey.account, planAccountId],
    queryFn: () => getAccount(planAccountId as string),
    enabled: !isNew && !!planAccountId,
    refetchOnWindowFocus: false,
  });
  const nextQuery = useQuery({
    queryKey: [chartQueryKey.nextCode, parentUuid, noticeUuid],
    queryFn: () => nextAccountCode(parentUuid as string, noticeUuid),
    enabled: isNew,
    refetchOnWindowFocus: false,
    retry: false,
  });

  const detail = isNew ? null : (detailQuery.data ?? null);
  const next = isNew ? (nextQuery.data ?? null) : null;

  const [mode, setMode] = useState<'view' | 'edit'>(isNew ? 'edit' : 'view');
  const [tab, setTab] = useState<Tab>('data');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [reverting, setReverting] = useState(false);

  useEffect(() => {
    if (detail) setDraft({ name: detail.name, nature: detail.nature });
  }, [detail]);
  useEffect(() => {
    if (next) setDraft({ name: next.notice?.name ?? '', nature: next.notice?.nature ?? null });
  }, [next]);

  const editing = mode === 'edit' && !!draft;
  const analytic = isNew ? next?.class === 'analytic' : detail?.class === 'analytic';
  const natureOptions = ACCOUNT_NATURES.map((n) => ({ label: common.natures[n], value: n }));
  const set = (patch: Partial<Draft>) => setDraft((current) => (current ? { ...current, ...patch } : current));

  const usage = detail?.usage;
  const impact: ImpactItem[] = usage
    ? [
        { key: 'categories', label: text.impact.categories.replace('{count}', String(usage.categories.length)), count: usage.categories.length },
        { key: 'entries', label: text.impact.entries.replace('{count}', String(usage.entries)), count: usage.entries },
      ]
    : [];

  function startSave() {
    if (!draft) return;
    const message = !draft.name.trim() ? text.errors.nameRequired : !draft.nature ? text.errors.natureRequired : null;
    setProblem(message);
    if (!message) setSaveOpen(true);
  }

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: [chartQueryKey.accounts] });
    await queryClient.invalidateQueries({ queryKey: [chartQueryKey.account] });
    await queryClient.invalidateQueries({ queryKey: [chartQueryKey.notices] });
    await queryClient.invalidateQueries({ queryKey: ['prototype-change-log'] });
  }

  async function save(input: { reason: string | null; effective_from: string }): Promise<string | null> {
    if (!draft) return null;
    try {
      const saved = isNew
        ? await createAccount({ parent_uuid: parentUuid as string, name: draft.name, nature: draft.nature, from_notice: noticeUuid, ...input })
        : await updateAccount(detail!.uuid, { name: draft.name, nature: draft.nature ?? undefined, ...input });
      await refresh();
      toaster.success({ title: isNew ? common.createdToast : common.savedToast });
      setSaveOpen(false);
      setMode('view');
      if (isNew) navigate(`${PLAN_ACCOUNTS_ROUTE}/${saved.uuid}`, { replace: true });
      return null;
    } catch (err) {
      return extractApiErrorMessage(err) ?? common.save;
    }
  }

  function cancel() {
    if (isNew) {
      navigate(PLAN_ACCOUNTS_ROUTE);
      return;
    }
    if (detail) setDraft({ name: detail.name, nature: detail.nature });
    setProblem(null);
    setMode('view');
  }

  // ---- cabeçalho ----
  const title = isNew ? text.newTitle : (detail?.name ?? text.pageTitle);
  const canRevert = !!detail && canEdit && detail.origin === 'customized' && !detail.revert_problem;
  const headerActions = (
    <Flex align="center" gap={3}>
      {detail && (
        <Flex align="center" gap="6px">
          <OriginBadge origin={detail.origin} withHint />
          <StatusTag size="sm" label={detail.active ? common.active : common.inactive} color={detail.active ? 'green.600' : 'semanticNeutral.400'} />
        </Flex>
      )}
      <GlossaryLink />
      {mode === 'view' && detail && canEdit && <Button title={common.edit} type="button" onClick={() => setMode('edit')} />}
    </Flex>
  );

  // ---- dados ----
  const originLabel = (row: AccountDetail) =>
    row.origin === 'catalog' ? F.originCatalog : row.origin === 'customized' ? F.originCustomized : F.originOwn;
  const withCatalog = (value: string, catalogValue: string | null) =>
    catalogValue && catalogValue !== value ? (
      <>
        <Text as="span" display="block" fontSize="inherit">
          {value}
        </Text>
        <Text as="span" display="block" fontSize="xs" color="fg.muted">
          {F.catalogValue.replace('{value}', catalogValue)}
        </Text>
      </>
    ) : (
      value
    );

  const systemItems = (code: string, klass: 'analytic' | 'synthetic', parent: string): DetailItem[] => [
    { label: F.code, hint: F.codeHint, value: code },
    { label: F.parent, value: parent },
    { label: F.class, hint: F.classHint, value: klass === 'analytic' ? common.analytic : common.synthetic },
  ];
  const parentLabel = (p: { code: string; name: string } | null | undefined) => (p ? `${p.code} · ${p.name}` : '—');

  const dataView = detail && (
    <DetailGrid
      columns={{ base: 1, md: 2, lg: 3 }}
      items={[
        ...systemItems(detail.code, detail.class, parentLabel(detail.parent)),
        { label: F.name, value: withCatalog(detail.name, detail.catalog_values?.name ?? null) },
        {
          label: F.nature,
          hint: F.natureHint,
          value: withCatalog(common.natures[detail.nature], detail.catalog_values ? common.natures[detail.catalog_values.nature] : null),
        },
        { label: F.status, value: detail.active ? common.active : common.inactive },
        { label: F.origin, value: originLabel(detail) },
        ...(detail.class === 'synthetic' ? [{ label: F.children, value: String(detail.children_count) }] : []),
      ]}
    />
  );

  const fieldsEdit = draft && (
    <Stack gap={5}>
      <DetailGrid
        columns={{ base: 1, md: 3 }}
        items={
          isNew
            ? next
              ? systemItems(next.code, next.class, parentLabel(next.parent))
              : []
            : detail
              ? systemItems(detail.code, detail.class, parentLabel(detail.parent))
              : []
        }
      />
      <FormSection title={text.tabs.data}>
        <Flex gap={5} direction={{ base: 'column', md: 'row' }}>
          <Box flex="2">
            <Input name="name" label={F.name} value={draft.name} onChange={(e) => set({ name: e.target.value })} isRequired />
          </Box>
          <Box flex="1">
            <Select
              name="nature"
              label={F.nature}
              tooltip={F.natureHint}
              options={natureOptions}
              value={natureOptions.find((o) => o.value === draft.nature) ?? null}
              onChange={(o) => set({ nature: (o?.value ?? null) as AccountNature | null })}
              noClearable
              isRequired
            />
          </Box>
        </Flex>
      </FormSection>
    </Stack>
  );

  const tabs: { key: Tab; label: string }[] = isNew
    ? [{ key: 'data', label: text.tabs.data }]
    : [
        { key: 'data', label: text.tabs.data },
        ...(analytic ? [{ key: 'categories' as Tab, label: text.tabs.categories }] : []),
        { key: 'usage', label: text.tabs.usage },
        { key: 'history', label: text.tabs.history },
      ];

  const activeQuery = isNew ? nextQuery : detailQuery;
  const loading = activeQuery.isLoading || (!activeQuery.isError && !draft);

  return (
    <FormContainer
      title={title}
      subtitle={detail?.code ?? next?.code}
      headerActions={headerActions}
      footer={
        editing ? (
          <Flex gap={3}>
            <Button title={common.cancel} variant="secondary" type="button" onClick={cancel} />
            <Button title={common.save} type="button" onClick={startSave} disabled={isNew ? !canCreate : !canEdit} />
          </Flex>
        ) : (
          <Flex gap={3}>
            <Button title={common.back} variant="secondary" type="button" onClick={() => navigate(PLAN_ACCOUNTS_ROUTE)} />
            {canRevert && <Button title={text.revert.action} variant="secondary" type="button" onClick={() => setReverting(true)} />}
          </Flex>
        )
      }
    >
      {loading && (
        <Flex justify="center" py={16}>
          <Spinner />
        </Flex>
      )}
      {activeQuery.isError && <QueryErrorState error={activeQuery.error} onRetry={() => activeQuery.refetch()} isRetrying={activeQuery.isFetching} />}
      {!loading && draft && (detail || next) && (
        <Tabs.Root value={tab} onValueChange={(details: { value: string }) => setTab(details.value as Tab)} variant="outline">
          <Tabs.List>
            {tabs.map((t) => (
              <Tabs.Trigger key={t.key} value={t.key}>
                {t.label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>

          <Tabs.Content value="data">
            <Box pt={4}>{editing ? fieldsEdit : dataView}</Box>
          </Tabs.Content>

          {detail && analytic && (
            <Tabs.Content value="categories">
              <Stack gap={4} pt={4}>
                <Flex align="center" gap="6px">
                  <Text fontWeight="semibold" color="strongText">
                    {text.tabs.categories}
                  </Text>
                  <HintIcon label={text.categories.hint} size={14} />
                </Flex>
                {detail.categories.length ? (
                  <SimpleTable
                    ariaLabel={text.tabs.categories}
                    columns={[
                      { key: 'code', header: text.categories.table.code },
                      { key: 'name', header: text.categories.table.name, minWidth: '240px' },
                    ]}
                    rows={detail.categories.map((c) => ({ key: c.uuid, cells: { code: c.code, name: c.name } }))}
                    onRowClick={(uuid) => navigate(`${CATEGORIES_ROUTE}/${uuid}`)}
                  />
                ) : (
                  <Text fontSize="sm" color="fg.muted">
                    {text.categories.empty}
                  </Text>
                )}
              </Stack>
            </Tabs.Content>
          )}

          {detail && (
            <Tabs.Content value="usage">
              <UsageView detail={detail} />
            </Tabs.Content>
          )}

          {detail && (
            <Tabs.Content value="history">
              <Box pt={4}>
                <RecordHistory area="chart_of_accounts" recordUuid={detail.uuid} fieldLabels={text.historyFields} />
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
        area="chart_of_accounts"
        title={isNew ? text.newTitle : common.confirmSaveTitle}
        confirmLabel={common.confirmSave}
        cancelLabel={common.cancel}
        impact={impact}
        warning={!isNew && detail?.origin === 'catalog' ? text.leavesCatalogWarning : undefined}
        onConfirm={save}
      />
      <RevertAccountDialog
        account={reverting ? detail : null}
        onClose={() => setReverting(false)}
        onDone={() => {
          setReverting(false);
          void refresh();
        }}
      />
    </FormContainer>
  );
}

function UsageView({ detail }: { detail: AccountDetail }) {
  const { languageGB } = useLanguage();
  const text = languageGB.chartOfAccounts.plan.usage;
  const { categories, entries, children } = detail.usage;
  if (categories.length === 0 && entries === 0 && children === 0) {
    return (
      <Text pt={4} fontSize="sm" color="fg.muted">
        {text.none}
      </Text>
    );
  }
  const groups = [
    categories.length > 0 && {
      key: 'categories',
      title: text.categories,
      body: `${text.categoriesCount.replace('{count}', String(categories.length))} · ${categories.map((c) => c.name).join(', ')}`,
    },
    entries > 0 && { key: 'entries', title: text.entries, body: text.entriesCount.replace('{count}', String(entries)) },
    children > 0 && { key: 'children', title: text.children, body: text.childrenCount.replace('{count}', String(children)) },
  ].filter(Boolean) as { key: string; title: string; body: string }[];
  return (
    <Stack gap={5} pt={4}>
      {groups.map((g) => (
        <Box key={g.key}>
          <Text fontWeight="semibold" color="strongText" mb={1}>
            {g.title}
          </Text>
          <Text fontSize="sm">{g.body}</Text>
        </Box>
      ))}
    </Stack>
  );
}
