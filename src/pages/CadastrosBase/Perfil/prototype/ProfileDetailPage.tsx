// src/pages/CadastrosBase/Perfil/prototype/ProfileDetailPage.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F10, 03/12/2026; não portar enquanto a API não existir) — um PERFIL DE ACESSO (ESP-05,
// T-19). Rotas /cadastros-base/perfil/novo (`?modelo=<modelo>` ou `?copia=<perfil>`) e /cadastros-base/perfil/:id:
//   - Tarefas: por área, cada tarefa com o nível (ver, operar, configurar, aprovar); marcar a tarefa marca o conjunto
//     de permissões dela (regra 2); o resumo em linguagem simples ao lado (regra 3); "Modo avançado" mostra a árvore
//     de permissões técnicas (`PermissionTreeSelector`) para ajuste fino ("Em parte" na tarefa);
//   - modelo "Padrão Cerne": só leitura, com "Criar cópia" (regra 1);
//   - Pessoas: quem usa o perfil e "Trocar perfil" (o último administrador ativo não sai; regra 6);
//   - Histórico: a peça C-04 com as gravações do perfil (área "Perfil de acesso" do histórico geral);
//   - quem concede não dá o que não tem (regra 6): a tela recusa com a mesma frase do simulador.
// Ficha com cabeçalho e abas (o cabeçalho rola com a página; 07/12/2026; `RecordHeader` + `RecordTabList`, o padrão do Produto; substitui o
// `QueueTabs`, que é peça de fila): no cabeçalho o nome, a origem ("Padrão Cerne" × "Perfil da empresa" e o modelo),
// o número de pessoas e de tarefas marcadas, com as ações; a aba Tarefas mostra o contador de erros. Só aparece
// aba com conteúdo: Pessoas quando alguém usa o perfil; Histórico nos perfis da empresa (o modelo não é alterado).
// Salvar mostra quantas pessoas a mudança atinge (C-03) e o motivo (opcional); perfil vale agora (premissa PF10-8).
// Dados: `mocks/dev-api/handlers/rolesDemo.ts`.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Grid, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import { Checkbox } from '@/components/ui/checkbox';
import { RecordHeader } from '@/components/ui/RecordHeader';
import { type RecordTab, RecordTabList } from '@/components/ui/RecordTabList';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { SummaryGroup, SummaryNote, SummaryPanel } from '@/components/ui/SummaryPanel';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import {
  grantMissing,
  PROFILE_AREAS,
  PROFILE_TASKS,
  PROFILE_TEMPLATE_KEYS,
  type ProfileTemplateKey,
  profileSummary,
  setTask,
  taskState,
  templatePermissions,
} from '@/utils/profileTasks';

import type { Option } from '@/@types/option';

import { fill } from '@/pages/Fiscal/NfeEmitidas/prototype/nfeView';
import { changeLogQueryKey } from '@/pages/Fiscal/prototype/changeLogService';
import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import { RecordHistory } from '@/pages/Fiscal/prototype/RecordHistory';

import { PermissionTreeSelector } from '../PermissionTreeSelector';

import { ProfileCompareDialog } from './ProfileCompareDialog';
import {
  type AccessProfileUser,
  changeUserProfile,
  createProfile,
  getPermissionCatalog,
  getProfile,
  listProfiles,
  NEW_PROFILE_PATH,
  profilePath,
  profilesQueryKey,
  PROFILES_ROUTE,
  updateProfile,
} from './profilesService';
import {
  areaLabel,
  grantRefusalText,
  profileHistoryLabels,
  profileTaskTree,
  taskLabel,
} from './profilesView';

type Tab = 'tasks' | 'users' | 'history';

const fold = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

export default function ProfileDetailPage() {
  const { languageGB } = useLanguage();
  const G = languageGB.governance;
  const T = G.profiles;
  const F = T.form;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { roleId } = useParams<{ roleId: string }>();
  const [searchParams] = useSearchParams();
  const { can, permissions: myPermissions } = usePermissions();
  const isNew = !roleId;

  const catalogQuery = useQuery({
    queryKey: [profilesQueryKey.catalog],
    queryFn: getPermissionCatalog,
    staleTime: Infinity,
  });
  const listQuery = useQuery({
    queryKey: [profilesQueryKey.list],
    queryFn: listProfiles,
    refetchOnWindowFocus: false,
  });
  const detailQuery = useQuery({
    queryKey: [profilesQueryKey.detail, roleId],
    queryFn: () => getProfile(roleId as string),
    enabled: !isNew,
    refetchOnWindowFocus: false,
  });
  const catalog = useMemo(() => catalogQuery.data ?? [], [catalogQuery.data]);
  const profiles = listQuery.data ?? [];
  const detail = detailQuery.data;

  // ---- origem do novo perfil: um modelo (`?modelo=`) ou outro perfil (`?copia=`) ----
  const templateParam = searchParams.get('modelo');
  const copyParam = searchParams.get('copia');
  const copySource = copyParam ? (profiles.find((p) => p.uuid === copyParam) ?? null) : null;
  const newTemplate: ProfileTemplateKey | null = copySource
    ? copySource.template
    : PROFILE_TEMPLATE_KEYS.includes(templateParam as ProfileTemplateKey)
      ? (templateParam as ProfileTemplateKey)
      : null;

  const [name, setName] = useState('');
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [tab, setTab] = useState<Tab>('tasks');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [comparing, setComparing] = useState(false);

  // Carrega o que vem do servidor (ou do modelo) uma vez por registro.
  useEffect(() => {
    setLoaded(false);
    setError(null);
    setTab('tasks');
  }, [roleId, templateParam, copyParam]);
  useEffect(() => {
    if (loaded || catalog.length === 0) return;
    if (!isNew) {
      if (!detail) return;
      setName(detail.name);
      setPermissions(detail.permissions);
      setLoaded(true);
      return;
    }
    if (copyParam) {
      if (!copySource) return;
      setName(fill(F.copyName, { name: copySource.name }));
      setPermissions(copySource.permissions);
    } else {
      setName('');
      setPermissions(newTemplate ? templatePermissions(newTemplate, catalog) : []);
    }
    setLoaded(true);
  }, [loaded, catalog, isNew, detail, copyParam, copySource, newTemplate, F.copyName]);

  const standard = !!detail?.standard;
  const canEdit = isNew ? can('roles_tenant_create') : !standard && can('roles_tenant_edit');
  const canCreate = can('roles_tenant_create');
  const permissionSet = useMemo(() => new Set(permissions), [permissions]);
  const summary = useMemo(() => profileSummary(permissions, catalog), [permissions, catalog]);
  const tree = useMemo(() => profileTaskTree(catalog, T), [catalog, T]);

  // ---- conferência antes de gravar (a mesma do simulador) ----
  const problem = (): string | null => {
    const trimmed = name.trim();
    if (!trimmed) return T.errors.name;
    if (profiles.some((p) => p.uuid !== roleId && fold(p.name) === fold(trimmed)))
      return T.errors.nameTaken;
    if (permissions.length === 0) return T.errors.none;
    const added = isNew
      ? permissions
      : permissions.filter((p) => !(detail?.permissions ?? []).includes(p));
    const missing = grantMissing(added, myPermissions);
    if (missing.length > 0) return grantRefusalText(missing, catalog, T);
    return null;
  };

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: [profilesQueryKey.list] }),
      queryClient.invalidateQueries({ queryKey: [profilesQueryKey.detail] }),
      queryClient.invalidateQueries({ queryKey: [changeLogQueryKey.list] }),
    ]);

  const save = async () => {
    const found = problem();
    setError(found);
    if (found) {
      // O nome e as tarefas ficam na aba Tarefas: abre nela para a pessoa ver o erro.
      setTab('tasks');
      return;
    }
    if (!isNew) {
      setSaving(true);
      return;
    }
    setBusy(true);
    try {
      const created = await createProfile({
        name: name.trim(),
        template: newTemplate,
        permissions,
      });
      toaster.success({ title: F.createdToast });
      await refresh();
      navigate(profilePath(created.uuid), { replace: true });
    } catch (err) {
      setError(extractApiErrorMessage(err) ?? T.errors.missing);
    } finally {
      setBusy(false);
    }
  };

  const confirmSave = async ({ reason }: { reason: string | null }) => {
    if (!roleId) return null;
    try {
      await updateProfile(roleId, { name: name.trim(), permissions, reason });
      toaster.success({ title: F.savedToast });
      setSaving(false);
      setLoaded(false);
      await refresh();
      return null;
    } catch (err) {
      return extractApiErrorMessage(err) ?? T.errors.missing;
    }
  };

  // ---- trocar o perfil de uma pessoa ----
  const [moving, setMoving] = useState<AccessProfileUser | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [movingBusy, setMovingBusy] = useState(false);
  const targetOptions: Option[] = profiles
    .filter((p) => p.uuid !== roleId)
    .map((p) => ({ value: p.uuid, label: p.name }));

  const confirmMove = async () => {
    if (!moving || !target) return;
    const next = profiles.find((p) => p.uuid === target);
    const missing = grantMissing(
      (next?.permissions ?? []).filter((p) => !permissionSet.has(p)),
      myPermissions
    );
    if (missing.length > 0) {
      setMoveError(grantRefusalText(missing, catalog, T));
      return;
    }
    setMovingBusy(true);
    try {
      await changeUserProfile(moving.uuid, target);
      toaster.success({ title: T.users.changedToast });
      setMoving(null);
      await refresh();
    } catch (err) {
      setMoveError(extractApiErrorMessage(err) ?? T.errors.missing);
    } finally {
      setMovingBusy(false);
    }
  };

  // ---- partes ----
  if (detailQuery.isError) {
    return (
      <QueryErrorState
        error={detailQuery.error}
        onRetry={() => detailQuery.refetch()}
        isRetrying={detailQuery.isFetching}
      />
    );
  }
  if (!loaded) {
    return (
      <Flex justify="center" py={16}>
        <Spinner />
      </Flex>
    );
  }

  const origin = standard
    ? T.standard
    : newTemplate || detail?.template
      ? T.templates[(detail?.template ?? newTemplate) as ProfileTemplateKey].name
      : T.custom;
  const usersCount = detail?.users.length ?? 0;

  const taskRows = PROFILE_AREAS.map((area) => (
    <FormSection key={area} title={areaLabel(T, area)} columns={1}>
      <Stack gap={2}>
        {PROFILE_TASKS.filter((t) => t.area === area).map((t) => {
          const state = taskState(t, permissionSet, catalog);
          return (
            <Flex key={t.key} justify="space-between" align="center" gap={3}>
              <Checkbox
                size="sm"
                colorPalette="green"
                checked={state === 'on' ? true : state === 'partial' ? 'indeterminate' : false}
                disabled={!canEdit}
                onCheckedChange={() =>
                  setPermissions((current) => setTask(current, t.key, state !== 'on', catalog))
                }
              >
                <Text fontSize="md">{taskLabel(T, t)}</Text>
              </Checkbox>
              <Flex gap={2} align="center" flexShrink={0}>
                {state === 'partial' && (
                  <StatusTag size="sm" label={F.partial} color="feedBack.warnMain" />
                )}
                <Text fontSize="sm" color="fg.muted">
                  {T.levels[t.level]}
                </Text>
              </Flex>
            </Flex>
          );
        })}
      </Stack>
    </FormSection>
  ));

  const summaryPanel = (
    <SummaryPanel title={T.summary.title} icon="shield">
      {[
        { key: 'can', title: T.summary.can, items: summary.can.map((t) => taskLabel(T, t)) },
        {
          key: 'partial',
          title: T.summary.partial,
          items: summary.partial.map((t) => taskLabel(T, t)),
        },
        {
          key: 'cannot',
          title: T.summary.cannot,
          items: summary.cannot.map((t) => taskLabel(T, t)),
        },
        {
          key: 'hidden',
          title: T.summary.hidden,
          items: summary.hiddenAreas.map((area) => areaLabel(T, area)),
        },
      ]
        .filter((group) => group.key === 'can' || group.items.length > 0)
        .map((group) => (
          <SummaryGroup key={group.key} title={group.title}>
            {group.items.length === 0 ? (
              <SummaryNote>{T.summary.none}</SummaryNote>
            ) : (
              group.items.map((item) => <SummaryNote key={item}>{item}</SummaryNote>)
            )}
          </SummaryGroup>
        ))}
    </SummaryPanel>
  );

  const tasksTab = (
    <Grid templateColumns={{ base: '1fr', lg: 'minmax(0, 1fr) 340px' }} gap={6} alignItems="start">
      <Stack gap={4} minW={0}>
        {error && <BlockNotice mt={0} reason={error} />}
        <Box maxW="640px">
          <Input
            name="name"
            label={F.name}
            placeholder={F.namePlaceholder}
            value={name}
            isRequired
            disabled={!canEdit}
            onChange={(event) => setName(event.target.value)}
          />
        </Box>
        {taskRows}
        <Box maxW="640px">
          <ToggleRow
            label={F.advanced}
            hint={F.advancedHint}
            checked={advanced}
            onChange={setAdvanced}
          />
        </Box>
        {advanced && (
          <PermissionTreeSelector
            tree={tree}
            isLoading={catalogQuery.isLoading}
            selected={permissionSet}
            onChange={(next) => setPermissions(catalog.filter((p) => next.has(p)))}
            readOnly={!canEdit}
            canAssign={canEdit ? (permission) => myPermissions.includes(permission) : undefined}
            languageGB={languageGB}
          />
        )}
      </Stack>
      {summaryPanel}
    </Grid>
  );

  const usersTab = detail && (
    <FormSection title={F.tabs.users} columns={1}>
      {detail.users.length === 0 ? (
        <Text color="fg.muted">{T.users.empty}</Text>
      ) : (
        <SimpleTable
          ariaLabel={F.tabs.users}
          columns={[
            { key: 'name', header: T.users.columns.name, minWidth: '200px' },
            { key: 'email', header: T.users.columns.email, minWidth: '220px' },
            { key: 'status', header: T.users.columns.status },
            // Sem permissão de trocar o perfil, a coluna de ações nem aparece (não fica um cabeçalho vazio).
            ...(can('users_edit')
              ? [{ key: 'actions', header: T.users.columns.actions, align: 'right' as const }]
              : []),
          ]}
          rows={detail.users.map((user) => ({
            key: user.uuid,
            cells: {
              name: <Text fontWeight="medium">{user.name}</Text>,
              email: user.email,
              status: (
                <StatusTag
                  size="sm"
                  label={user.active ? T.users.active : T.users.inactive}
                  color={user.active ? 'green.600' : 'semanticNeutral.400'}
                />
              ),
              actions: can('users_edit') ? (
                <Button
                  title={T.users.changeProfile}
                  variant="secondary"
                  size="sm"
                  type="button"
                  onClick={() => {
                    setMoving(user);
                    setTarget(null);
                    setMoveError(null);
                  }}
                />
              ) : null,
            },
          }))}
        />
      )}
    </FormSection>
  );

  const historyTab = detail && (
    <FormSection title={F.tabs.history} columns={1}>
      <RecordHistory
        area="profile"
        recordUuid={detail.uuid}
        fieldLabels={profileHistoryLabels(G)}
      />
    </FormSection>
  );

  // ---- ficha: abas (só as que têm conteúdo) e erros por aba ----
  const showUsers = !isNew && usersCount > 0;
  const showHistory = !isNew && !standard;
  const tabs: RecordTab[] = [
    { value: 'tasks', label: F.tabs.tasks, errorCount: error ? 1 : 0 },
    ...(showUsers ? [{ value: 'users', label: F.tabs.users }] : []),
    ...(showHistory ? [{ value: 'history', label: F.tabs.history }] : []),
  ];
  const activeTab: Tab = tabs.some((candidate) => candidate.value === tab) ? tab : 'tasks';
  const tasksOn = summary.can.length + summary.partial.length;

  return (
    <FormContainer title={T.pageTitle} fullBleed>
      <Box h="100%" overflowY="auto" px={5} pb={8} data-testid="profile-record">
        <Tabs.Root
          value={activeTab}
          onValueChange={(details: { value: string }) => setTab(details.value as Tab)}
          variant="outline"
        >
          <RecordHeader
            title={name.trim() || F.newTitle}
            status={
              <StatusTag
                size="sm"
                label={standard ? T.standard : T.custom}
                color={standard ? 'semanticNeutral.500' : 'green.600'}
              />
            }
            items={[
              { key: 'origin', label: F.template, value: origin },
              ...(isNew ? [] : [{ key: 'users', label: T.columns.users, value: String(usersCount) }]),
              {
                key: 'tasks',
                label: F.tabs.tasks,
                value: `${tasksOn} / ${PROFILE_TASKS.length}`,
              },
            ]}
            actions={
              <>
                {!isNew && (
                  <Button
                    title={T.compare}
                    variant="secondary"
                    type="button"
                    onClick={() => setComparing(true)}
                  />
                )}
                {!isNew && canCreate && (
                  <Button
                    title={F.copy}
                    variant="secondary"
                    type="button"
                    onClick={() =>
                      navigate(`${NEW_PROFILE_PATH}?copia=${encodeURIComponent(roleId as string)}`)
                    }
                  />
                )}
                <Button
                  title={canEdit ? F.cancel : F.back}
                  variant="secondary"
                  type="button"
                  onClick={() => navigate(PROFILES_ROUTE)}
                />
                {canEdit && (
                  <Button
                    title={isNew ? F.create : F.save}
                    type="button"
                    onClick={save}
                    loading={busy}
                    disabled={busy}
                  />
                )}
              </>
            }
          >
            <RecordTabList
              tabs={tabs}
              errorLabel={(count) =>
                countLabel(
                  count,
                  languageGB.fiscalKit.record.tabErrorsOne,
                  languageGB.fiscalKit.record.tabErrorsMany
                )
              }
            />
          </RecordHeader>

          <Tabs.Content value="tasks">
            <Box pt={4}>{tasksTab}</Box>
          </Tabs.Content>
          {showUsers && (
            <Tabs.Content value="users">
              <Box pt={4}>{usersTab}</Box>
            </Tabs.Content>
          )}
          {showHistory && (
            <Tabs.Content value="history">
              <Box pt={4}>{historyTab}</Box>
            </Tabs.Content>
          )}
        </Tabs.Root>
      </Box>

      {!isNew && (
        <ChangeSaveDialog
          isOpen={saving}
          onClose={() => setSaving(false)}
          area="profile"
          title={F.saveTitle}
          confirmLabel={F.save}
          cancelLabel={F.cancel}
          effectiveDate={false}
          impact={
            usersCount > 0
              ? [
                  {
                    key: 'users',
                    label:
                      usersCount === 1
                        ? F.impactUsersOne
                        : fill(F.impactUsersMany, { count: usersCount }),
                    count: usersCount,
                  },
                ]
              : []
          }
          onConfirm={confirmSave}
        />
      )}

      <CustomDialog
        isOpen={!!moving}
        onClose={() => setMoving(null)}
        title={moving ? fill(T.users.changeTitle, { name: moving.name }) : ''}
        size="sm"
        footer={
          <Flex gap={3}>
            <Button
              title={T.users.cancel}
              variant="secondary"
              type="button"
              onClick={() => setMoving(null)}
              disabled={movingBusy}
            />
            <Button
              title={T.users.confirm}
              type="button"
              onClick={confirmMove}
              loading={movingBusy}
              disabled={!target || movingBusy}
            />
          </Flex>
        }
      >
        <Stack gap={3}>
          <Select
            name="new_profile"
            label={T.users.newProfile}
            options={targetOptions}
            value={targetOptions.find((o) => o.value === target) ?? null}
            onChange={(selected) => {
              setTarget((selected as Option | null)?.value ?? null);
              setMoveError(null);
            }}
            noClearable
          />
          {moveError && (
            <Text fontSize="sm" color="fg.error" role="alert">
              {moveError}
            </Text>
          )}
        </Stack>
      </CustomDialog>

      <ProfileCompareDialog
        isOpen={comparing}
        onClose={() => setComparing(false)}
        profiles={profiles}
        catalog={catalog}
        initialFirst={roleId}
      />
    </FormContainer>
  );
}
