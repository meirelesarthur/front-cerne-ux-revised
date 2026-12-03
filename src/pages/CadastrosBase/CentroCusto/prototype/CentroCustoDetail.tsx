// src/pages/CadastrosBase/CentroCusto/prototype/CentroCustoDetail.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F2, 02/12/2026; não portar enquanto a API não existir) — DETALHE do centro de custo
// (T-29, ESP-33). Rotas: /cadastros-base/centros-custo/:costCenterId/detalhe (leitura),
// /cadastros-base/centros-custo/:costCenterId (abre editando, para quem pode) e
// /cadastros-base/centros-custo/novo/:parentUuid (novo descendente de um nível do catálogo). Só com
// `FISCAL_PROTOTYPE`; sem a flag, as telas de produção.
//
// Campos com efeito declarado na ajuda (regra 1): tipo (Produtivo ou Rateado), fazendas, "Recebe apontamento";
// sai "Condição" (Q-21). Rateado: a distribuição para destinos analíticos, ativos e diferentes da origem,
// somando 100% (regra 2), com a mesma regra do simulador. Categorias vinculadas só em leitura (regra 5; ESP-31,
// aceite 4). Nível do catálogo "Padrão Cerne" sem "Editar" (regra 3). Onde é usado e Histórico (C-04). Salvar
// passa pelo diálogo com impacto (C-03), vigência (C-15) e motivo.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, Grid, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link as RouterLink, useLocation, useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { Input } from '@/components/Form/Input';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { Badge } from '@/components/ui/Badge';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import { GlossaryLink } from '@/components/ui/GlossaryLink';
import { HintIcon } from '@/components/ui/HintIcon';
import type { ImpactItem } from '@/components/ui/ImpactPanel';
import { RemainingBalance } from '@/components/ui/RemainingBalance';
import { RepeaterList } from '@/components/ui/RepeaterList';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import {
  canEditCenter,
  type CenterFacts,
  centerProblemMessage,
  centerProblems,
  checkDistribution,
  type CostCenterKind,
  type DistributionShare,
  distributionTargets,
} from '@/utils/costCenterRules';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import {
  CATEGORIES_ROUTE,
  type CenterDetail,
  type CenterSavePayload,
  COST_CENTERS_ROUTE,
  createCenter,
  getCenter,
  managementQueryKey,
  updateCenter,
  useManagementReference,
} from '@/pages/Fiscal/prototype/managementStructureService';
import { RecordHistory } from '@/pages/Fiscal/prototype/RecordHistory';

type Tab = 'data' | 'distribution' | 'categories' | 'usage' | 'history';

interface Draft {
  name: string;
  kind: CostCenterKind;
  farm_uuids: string[];
  receives_appointment: boolean;
  distribution: DistributionShare[];
}

const draftOf = (detail: CenterDetail): Draft => ({
  name: detail.name,
  kind: detail.kind,
  farm_uuids: detail.farms.map((f) => f.uuid),
  receives_appointment: detail.receives_appointment,
  distribution: detail.distribution.map((d) => ({ cost_center_uuid: d.cost_center.uuid, percent: d.percent })),
});

const percentText = (value: number) => `${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

export default function CentroCustoDetail() {
  const { costCenterId, parentUuid } = useParams<{ costCenterId?: string; parentUuid?: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const { languageGB } = useLanguage();
  const ms = languageGB.managementStructure;
  const text = ms.costCenters;
  const common = ms.common;
  const F = text.fields;

  const isNew = !!parentUuid;
  const canEdit = can('costcenters_edit');
  const canCreate = can('costcenters_create');
  const reference = useManagementReference();
  const ref = reference.data;

  const detailQuery = useQuery({
    queryKey: [managementQueryKey.center, costCenterId],
    queryFn: () => getCenter(costCenterId as string),
    enabled: !isNew && !!costCenterId,
    refetchOnWindowFocus: false,
  });
  const detail = detailQuery.data;
  const parentRef = isNew ? ref?.centers.find((c) => c.uuid === parentUuid) : null;

  // `/:id` (sem `/detalhe`) abre editando para quem pode; `/:id/detalhe` abre em leitura.
  const wantsEdit = !isNew && !location.pathname.endsWith('/detalhe');
  const [mode, setMode] = useState<'view' | 'edit'>(isNew ? 'edit' : 'view');
  const [tab, setTab] = useState<Tab>('data');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);

  useEffect(() => {
    if (detail) {
      setDraft(draftOf(detail));
      if (wantsEdit && canEdit && canEditCenter(detail)) setMode('edit');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail]);
  useEffect(() => {
    if (isNew && !draft) setDraft({ name: '', kind: 'productive', farm_uuids: [], receives_appointment: false, distribution: [] });
  }, [isNew, draft]);

  const editable = isNew || (!!detail && canEditCenter(detail));
  const editing = mode === 'edit' && !!draft && editable;
  const set = (patch: Partial<Draft>) => setDraft((current) => (current ? { ...current, ...patch } : current));

  const allFacts: CenterFacts[] = (ref?.centers ?? []).map((c) => ({
    uuid: c.uuid,
    name: c.name,
    parent_uuid: c.parent_uuid,
    analytic: c.analytic,
    catalog: !c.analytic,
    active: c.active,
    kind: 'productive',
    farm_uuids: c.farm_uuids,
  }));
  const originUuid = isNew ? null : (detail?.uuid ?? null);
  const targets = distributionTargets(originUuid, allFacts);
  const targetOptions = targets.map((c) => ({ label: c.name, value: c.uuid }));
  const farmOptions = (ref?.farms ?? []).map((f) => ({ label: f.name, value: f.uuid }));
  const kindOptions = (['productive', 'apportioned'] as CostCenterKind[]).map((k) => ({ label: F.kinds[k], value: k }));

  const usage = detail?.usage;
  const impact: ImpactItem[] = usage
    ? [
        { key: 'categories', label: text.impact.categories.replace('{count}', String(usage.categories.length)), count: usage.categories.length },
        { key: 'splits', label: text.impact.splits.replace('{count}', String(usage.default_splits.length)), count: usage.default_splits.length },
        { key: 'distributions', label: text.impact.distributions.replace('{count}', String(usage.distributions.length)), count: usage.distributions.length },
        { key: 'documents', label: text.impact.documents.replace('{count}', String(usage.documents)), count: usage.documents },
      ]
    : [];

  function check(d: Draft): string | null {
    return centerProblemMessage(
      centerProblems(
        {
          uuid: originUuid,
          name: d.name,
          parent_uuid: isNew ? (parentUuid ?? null) : (detail?.parent_uuid ?? null),
          kind: d.kind,
          farm_uuids: d.farm_uuids,
          distribution: d.distribution,
        },
        allFacts
      ),
      { ...text.errors, distribution: text.errors.distribution }
    );
  }

  function startSave() {
    if (!draft) return;
    const message = check(draft);
    setProblem(message);
    if (!message) setSaveOpen(true);
  }

  async function save(input: { reason: string | null; effective_from: string }): Promise<string | null> {
    if (!draft) return null;
    const payload: CenterSavePayload = {
      ...(isNew ? { parent_uuid: parentUuid } : {}),
      name: draft.name,
      kind: draft.kind,
      farm_uuids: draft.farm_uuids,
      receives_appointment: draft.receives_appointment,
      distribution: draft.kind === 'apportioned' ? draft.distribution : [],
      ...input,
    };
    try {
      const saved = isNew ? await createCenter(payload) : await updateCenter(detail!.uuid, payload);
      await queryClient.invalidateQueries({ queryKey: [managementQueryKey.centers] });
      await queryClient.invalidateQueries({ queryKey: [managementQueryKey.center] });
      await queryClient.invalidateQueries({ queryKey: [managementQueryKey.reference] });
      await queryClient.invalidateQueries({ queryKey: ['prototype-change-log'] });
      toaster.success({ title: isNew ? common.createdToast : common.savedToast });
      setSaveOpen(false);
      setMode('view');
      navigate(`${COST_CENTERS_ROUTE}/${saved.uuid}/detalhe`, { replace: true });
      return null;
    } catch (err) {
      return extractApiErrorMessage(err) ?? common.save;
    }
  }

  function cancel() {
    if (isNew) {
      navigate(COST_CENTERS_ROUTE);
      return;
    }
    if (detail) setDraft(draftOf(detail));
    setProblem(null);
    setMode('view');
  }

  const record = detail ?? null;
  const apportioned = (editing ? draft?.kind : record?.kind) === 'apportioned';
  const analytic = isNew || !!record?.analytic;
  const tabs: { key: Tab; label: string }[] = [
    { key: 'data', label: common.tabs.data },
    ...(analytic && apportioned ? [{ key: 'distribution' as Tab, label: text.tabs.distribution }] : []),
    ...(!isNew && analytic ? [{ key: 'categories' as Tab, label: text.tabs.categories }] : []),
    ...(!isNew
      ? [
          { key: 'usage' as Tab, label: text.tabs.usage },
          { key: 'history' as Tab, label: common.tabs.history },
        ]
      : []),
  ];

  const loading = (!isNew && detailQuery.isLoading) || reference.isLoading || !draft;
  const parentLabel = isNew ? (parentRef ? `${parentRef.code} · ${parentRef.name}` : '—') : record?.parent ? `${record.parent.code} · ${record.parent.name}` : '—';
  const title = isNew ? text.newTitle : (record?.name ?? text.pageTitle);

  const header = record ? (
    <Flex align="center" gap="6px">
      {record.catalog ? (
        <>
          <Badge label={common.catalogBadge} variant="neutral" />
          <HintIcon label={text.catalogHint} size={14} />
        </>
      ) : null}
      <StatusTag size="sm" label={record.active ? text.list.active : text.list.inactive} color={record.active ? 'green.600' : 'semanticNeutral.400'} />
    </Flex>
  ) : null;

  const distributionCheck = draft ? checkDistribution(originUuid, draft.distribution, allFacts) : null;

  return (
    <FormContainer
      title={title}
      headerActions={
        <Flex align="center" gap={3}>
          {header}
          <GlossaryLink />
          {mode === 'view' && !isNew && canEdit && editable && <Button title={common.edit} type="button" onClick={() => setMode('edit')} />}
        </Flex>
      }
      footer={
        editing ? (
          <Flex gap={3}>
            <Button title={common.cancel} variant="secondary" type="button" onClick={cancel} />
            <Button title={common.save} type="button" onClick={startSave} disabled={isNew && !canCreate} />
          </Flex>
        ) : (
          <Button title={common.back} variant="secondary" type="button" onClick={() => navigate(COST_CENTERS_ROUTE)} />
        )
      }
    >
      {loading && !detailQuery.isError && (
        <Flex justify="center" py={16}>
          <Spinner />
        </Flex>
      )}
      {detailQuery.isError && <QueryErrorState error={detailQuery.error} onRetry={() => detailQuery.refetch()} isRetrying={detailQuery.isFetching} />}
      {!loading && draft && (record || isNew) && (
        <Tabs.Root value={tab} onValueChange={(details: { value: string }) => setTab(details.value as Tab)} variant="outline">
          <Tabs.List>
            {tabs.map((t) => (
              <Tabs.Trigger key={t.key} value={t.key}>
                {t.label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>

          <Tabs.Content value="data">
            <Box pt={4}>
              {editing ? (
                <FormSection title={common.tabs.data}>
                  <DetailGrid columns={{ base: 1, md: 2 }} items={[{ label: F.parent, value: parentLabel }]} />
                  <Grid templateColumns={{ base: '1fr', md: 'repeat(2, minmax(0, 1fr))' }} gap={5} mt={4}>
                    <Input name="name" label={F.name} value={draft.name} onChange={(e) => set({ name: e.target.value })} isRequired />
                    <Select
                      name="kind"
                      label={F.kind}
                      tooltip={F.kindHint}
                      options={kindOptions}
                      value={kindOptions.find((o) => o.value === draft.kind) ?? null}
                      onChange={(o) => set({ kind: (o?.value ?? 'productive') as CostCenterKind })}
                      noClearable
                      isRequired
                    />
                    <Select
                      name="farms"
                      label={F.farms}
                      tooltip={F.farmsHint}
                      options={farmOptions}
                      multiple
                      value={farmOptions.filter((o) => draft.farm_uuids.includes(o.value))}
                      onChange={(options: { value: string }[] | null) => set({ farm_uuids: (options ?? []).map((o) => o.value) })}
                      isRequired
                    />
                    <Box gridColumn="1 / -1">
                      <ToggleRow
                        label={F.receivesAppointment}
                        hint={F.receivesAppointmentHint}
                        checked={draft.receives_appointment}
                        onChange={(value) => set({ receives_appointment: value })}
                      />
                    </Box>
                  </Grid>
                </FormSection>
              ) : (
                record && (
                  <DetailGrid
                    columns={{ base: 1, md: 2, lg: 3 }}
                    items={[
                      { label: F.code, value: record.code },
                      { label: F.name, value: record.name },
                      { label: F.parent, value: parentLabel },
                      ...(record.analytic
                        ? [
                            { label: F.kind, hint: F.kindHint, value: F.kinds[record.kind] },
                            { label: F.farms, hint: F.farmsHint, value: record.farms.map((f) => f.name).join(', ') },
                            {
                              label: F.receivesAppointment,
                              hint: F.receivesAppointmentHint,
                              value: record.receives_appointment ? common.yes : common.no,
                            },
                          ]
                        : []),
                      ...(record.farm_default_of.length
                        ? [{ label: text.farmDefault, hint: text.farmDefaultHint, value: record.farm_default_of.map((f) => f.name).join(', ') }]
                        : []),
                    ]}
                  />
                )
              )}
            </Box>
          </Tabs.Content>

          {analytic && apportioned && (
            <Tabs.Content value="distribution">
              <Stack gap={4} pt={4}>
                <Flex align="center" gap="6px">
                  <Text fontWeight="semibold" color="strongText">
                    {text.tabs.distribution}
                  </Text>
                  <HintIcon label={text.distribution.hint} size={14} />
                </Flex>
                {editing ? (
                  <>
                    <RepeaterList
                      count={draft.distribution.length}
                      rowKey={(index) => `distribution-${index}`}
                      onAdd={() =>
                        set({ distribution: [...draft.distribution, { cost_center_uuid: '', percent: Math.max(0, distributionCheck?.diff ?? 0) }] })
                      }
                      onRemove={(index) => set({ distribution: draft.distribution.filter((_, i) => i !== index) })}
                      addLabel={text.distribution.add}
                      removeLabel={text.distribution.remove}
                      emptyText={text.distribution.empty}
                      align="start"
                      renderRow={(index) => {
                        const share = draft.distribution[index];
                        const patch = (next: Partial<DistributionShare>) =>
                          set({ distribution: draft.distribution.map((s, i) => (i === index ? { ...s, ...next } : s)) });
                        return (
                          <Grid templateColumns={{ base: '1fr', md: 'minmax(0, 3fr) minmax(0, 1fr)' }} gap={4}>
                            <Select
                              name={`distribution_center_${index}`}
                              label={text.distribution.center}
                              options={targetOptions}
                              value={targetOptions.find((o) => o.value === share.cost_center_uuid) ?? null}
                              onChange={(o) => patch({ cost_center_uuid: o?.value ?? '' })}
                              isRequired
                            />
                            <MaskedInput
                              kind="percent"
                              name={`distribution_percent_${index}`}
                              label={text.distribution.percent}
                              value={share.percent || null}
                              onValueChange={(value) => patch({ percent: value ?? 0 })}
                              min={0}
                              max={100}
                            />
                          </Grid>
                        );
                      }}
                    />
                    {draft.distribution.length > 0 && (
                      <RemainingBalance total={100} allocated={distributionCheck?.total ?? 0} format={percentText} labels={text.distribution.balance} />
                    )}
                  </>
                ) : record && record.distribution.length ? (
                  <SimpleTable
                    ariaLabel={text.tabs.distribution}
                    columns={[
                      { key: 'center', header: text.distribution.center, minWidth: '240px' },
                      { key: 'percent', header: text.distribution.percent, align: 'right' },
                    ]}
                    rows={record.distribution.map((d) => ({ key: d.cost_center.uuid, cells: { center: d.cost_center.name, percent: percentText(d.percent) } }))}
                  />
                ) : (
                  <Text fontSize="sm" color="fg.muted">
                    {text.distribution.empty}
                  </Text>
                )}
              </Stack>
            </Tabs.Content>
          )}

          {!isNew && record?.analytic && (
            <Tabs.Content value="categories">
              <Stack gap={4} pt={4}>
                <Flex align="center" gap="6px">
                  <Text fontWeight="semibold" color="strongText">
                    {text.tabs.categories}
                  </Text>
                  <HintIcon label={text.categories.hint} size={14} />
                </Flex>
                {record.categories.length ? (
                  <SimpleTable
                    ariaLabel={text.tabs.categories}
                    columns={[
                      { key: 'code', header: text.categories.table.code },
                      { key: 'name', header: text.categories.table.name, minWidth: '240px' },
                    ]}
                    rows={record.categories.map((c) => ({
                      key: c.uuid,
                      cells: {
                        code: c.code,
                        name: (
                          <RouterLink to={`${CATEGORIES_ROUTE}/${c.uuid}?aba=centros`}>
                            <Text as="span" color="primaryMain" textDecoration="underline">
                              {c.name}
                            </Text>
                          </RouterLink>
                        ),
                      },
                    }))}
                  />
                ) : (
                  <Text fontSize="sm" color="fg.muted">
                    {text.categories.empty}
                  </Text>
                )}
              </Stack>
            </Tabs.Content>
          )}

          {!isNew && record && (
            <Tabs.Content value="usage">
              <CenterUsage usage={record.usage} />
            </Tabs.Content>
          )}

          {!isNew && record && (
            <Tabs.Content value="history">
              <Box pt={4}>
                <RecordHistory area="cost_center" recordUuid={record.uuid} fieldLabels={text.historyFields} />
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
        area="cost_center"
        title={common.confirmSaveTitle}
        confirmLabel={common.confirmSave}
        cancelLabel={common.cancel}
        impact={impact}
        onConfirm={save}
      />
    </FormContainer>
  );
}

function CenterUsage({ usage }: { usage: CenterDetail['usage'] }) {
  const { languageGB } = useLanguage();
  const text = languageGB.managementStructure.costCenters.usage;
  const groups = [
    { key: 'categories', title: text.categories, value: usage.categories.map((c) => c.name).join(', ') },
    {
      key: 'splits',
      title: text.defaultSplits,
      value: usage.default_splits.map((s) => `${s.category.name} (${s.farm.name}, ${percentText(s.percent)})`).join(', '),
    },
    { key: 'distributions', title: text.distributions, value: usage.distributions.map((c) => c.name).join(', ') },
    { key: 'products', title: text.products, value: usage.products.map((p) => p.name).join(', ') },
  ].filter((g) => g.value);
  if (groups.length === 0 && usage.documents === 0) {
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
          <Text fontSize="sm">{g.value}</Text>
        </Box>
      ))}
      {usage.documents > 0 && <Text fontSize="sm">{text.documentsCount.replace('{count}', String(usage.documents))}</Text>}
    </Stack>
  );
}
