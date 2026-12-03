// src/pages/CadastrosBase/Perfil/prototype/ProfilesListPage.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F10, 03/12/2026; não portar enquanto a API não existir) — PERFIS DE ACESSO por função
// (ESP-05, T-19). Rota /cadastros-base/perfil (Cadastros Base › Pessoas), só com `FISCAL_PROTOTYPE`:
//   - os 9 modelos "Padrão Cerne" (o cliente não altera: cria uma cópia) e os perfis da empresa, com o modelo de
//     origem, quantas pessoas usam e o que o perfil pode, em linguagem simples (regra 3);
//   - "Novo perfil": escolhe o modelo mais parecido (regra 1) e ajusta as tarefas no detalhe;
//   - "Comparar perfis": tarefa a tarefa, com "Só as diferenças".
// Dados: `mocks/dev-api/handlers/rolesDemo.ts`.
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { ContainerGrid } from '@/components/ContainerGrid';
import { CustomDialog } from '@/components/CustomDialog';
import { QueryErrorState } from '@/components/QueryErrorState';
import { ChoiceCardGroup } from '@/components/ui/ChoiceCardGroup';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { SimpleTable } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import {
  PROFILE_TEMPLATE_KEYS,
  type ProfileTemplateKey,
  profileSummary,
} from '@/utils/profileTasks';

import { ProfileCompareDialog } from './ProfileCompareDialog';
import {
  type AccessProfile,
  getPermissionCatalog,
  listProfiles,
  NEW_PROFILE_PATH,
  profilePath,
  profilesQueryKey,
} from './profilesService';
import { areaLabel, taskLabel } from './profilesView';

export default function ProfilesListPage() {
  const { languageGB } = useLanguage();
  const T = languageGB.governance.profiles;
  const navigate = useNavigate();
  const { can } = usePermissions();
  const canCreate = can('roles_tenant_create');

  const listQuery = useQuery({
    queryKey: [profilesQueryKey.list],
    queryFn: listProfiles,
    refetchOnWindowFocus: false,
  });
  const catalogQuery = useQuery({
    queryKey: [profilesQueryKey.catalog],
    queryFn: getPermissionCatalog,
    staleTime: Infinity,
  });
  const catalog = catalogQuery.data ?? [];

  const [search, setSearch] = useState('');
  const [choosing, setChoosing] = useState(false);
  const [template, setTemplate] = useState<ProfileTemplateKey>('faturista');
  const [comparing, setComparing] = useState(false);

  const profiles = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (listQuery.data ?? []).filter((p) => !term || p.name.toLowerCase().includes(term));
  }, [listQuery.data, search]);

  const originText = (profile: AccessProfile) =>
    profile.standard
      ? T.standard
      : profile.template
        ? T.templates[profile.template].name
        : T.custom;

  /** Linguagem simples (regra 3): o que pode, por área, sem a consulta (que vem junto). */
  const summaryText = (profile: AccessProfile) => {
    if (catalog.length === 0) return '—';
    const summary = profileSummary(profile.permissions, catalog);
    const acts = summary.can.filter((t) => t.level !== 'view');
    if (acts.length === 0) {
      const areas = [...new Set(summary.can.map((t) => areaLabel(T, t.area)))];
      return areas.length ? `${T.levels.view}: ${areas.join(', ')}` : T.summary.none;
    }
    return acts.map((t) => taskLabel(T, t)).join('; ');
  };

  return (
    <ContainerGrid>
      <Box mb={1}>
        <PageHeader
          title={T.pageTitle}
          description={T.pageSubtitle}
          count={listQuery.data ? profiles.length : undefined}
        />
      </Box>

      <Box overflowY="auto" mt={2}>
        <Stack gap={4}>
          <ListToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder={T.searchPlaceholder}
            actions={
              <Flex gap={2}>
                <Button
                  title={T.compare}
                  variant="secondary"
                  size="sm"
                  type="button"
                  onClick={() => setComparing(true)}
                />
                {canCreate && (
                  <Button
                    title={T.newProfile}
                    size="sm"
                    type="button"
                    onClick={() => setChoosing(true)}
                  />
                )}
              </Flex>
            }
          />
          {listQuery.isError ? (
            <QueryErrorState
              error={listQuery.error}
              onRetry={() => listQuery.refetch()}
              isRetrying={listQuery.isFetching}
            />
          ) : listQuery.isLoading ? (
            <Flex justify="center" py={10}>
              <Spinner />
            </Flex>
          ) : profiles.length === 0 ? (
            <Text color="fg.muted" textAlign="center" py={10}>
              {T.empty}
            </Text>
          ) : (
            <SimpleTable
              ariaLabel={T.pageTitle}
              columns={[
                { key: 'name', header: T.columns.name, minWidth: '220px' },
                { key: 'template', header: T.columns.template, minWidth: '160px' },
                { key: 'users', header: T.columns.users, align: 'right' },
                { key: 'summary', header: T.columns.summary, minWidth: '320px' },
              ]}
              rows={profiles.map((profile) => ({
                key: profile.uuid,
                cells: {
                  name: <Text fontWeight="medium">{profile.name}</Text>,
                  template: originText(profile),
                  users: profile.users_count,
                  // Até duas linhas na lista (o texto inteiro no título do campo e no detalhe do perfil).
                  summary: (
                    <Text color="fg.muted" lineClamp="2" title={summaryText(profile)}>
                      {summaryText(profile)}
                    </Text>
                  ),
                },
              }))}
              onRowClick={(uuid) => navigate(profilePath(uuid))}
            />
          )}
        </Stack>
      </Box>

      <CustomDialog
        isOpen={choosing}
        onClose={() => setChoosing(false)}
        title={T.chooseTemplate.title}
        subtitle={T.chooseTemplate.subtitle}
        size="lg"
        footer={
          <Flex gap={3}>
            <Button
              title={T.chooseTemplate.cancel}
              variant="secondary"
              type="button"
              onClick={() => setChoosing(false)}
            />
            <Button
              title={T.chooseTemplate.confirm}
              type="button"
              onClick={() => navigate(`${NEW_PROFILE_PATH}?modelo=${template}`)}
            />
          </Flex>
        }
      >
        <ChoiceCardGroup
          ariaLabel={T.chooseTemplate.title}
          value={template}
          onChange={(key) => setTemplate(key as ProfileTemplateKey)}
          options={PROFILE_TEMPLATE_KEYS.map((key) => ({
            key,
            title: T.templates[key].name,
            value: T.templates[key].description,
          }))}
        />
      </CustomDialog>

      <ProfileCompareDialog
        isOpen={comparing}
        onClose={() => setComparing(false)}
        profiles={listQuery.data ?? []}
        catalog={catalog}
      />
    </ContainerGrid>
  );
}
