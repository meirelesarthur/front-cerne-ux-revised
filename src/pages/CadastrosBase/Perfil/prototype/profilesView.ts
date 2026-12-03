// src/pages/CadastrosBase/Perfil/prototype/profilesView.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F10, 03/12/2026; não portar enquanto a API não existir) — peças de texto e de árvore dos
// perfis de acesso (ESP-05): a árvore do modo avançado (área → tarefa → permissões técnicas, para o
// `PermissionTreeSelector` que já existe), a frase da recusa de conceder o que não tem (a mesma do simulador,
// `mocks/dev-api/handlers/rolesDemo.ts`) e os rótulos do histórico do perfil.
// -----------------------------------------------------------------------------

import {
  PROFILE_AREAS,
  PROFILE_TASKS,
  type ProfileArea,
  type ProfileTask,
  tasksOfPermissions,
  taskPermissions,
} from '@/utils/profileTasks';

import type { ModuleGovernance } from '@/@types/language/module-governance';
import type { PermissionTreeGroup } from '@/@types/v2/Roles';

type ProfilesText = ModuleGovernance['profiles'];

export const taskLabel = (text: ProfilesText, task: ProfileTask) =>
  (text.tasks as Record<string, string>)[task.key] ?? task.key;

export const areaLabel = (text: ProfilesText, area: ProfileArea) => text.areas[area];

/** Árvore do modo avançado: área → tarefa → permissões técnicas (a folha usa o nome técnico como uuid). */
export function profileTaskTree(
  catalog: readonly string[],
  text: ProfilesText
): PermissionTreeGroup[] {
  return PROFILE_AREAS.map((area) => ({
    title: areaLabel(text, area),
    items: PROFILE_TASKS.filter((t) => t.area === area).map((t) => ({
      title: `${taskLabel(text, t)} (${text.levels[t.level]})`,
      items: taskPermissions(t, catalog).map((permission) => ({
        name: permission,
        description: permission,
        uuid: permission,
      })),
    })),
  })).filter((group) => group.items.some((task) => task.items.length > 0));
}

/** "Você não pode conceder o que não tem: …" com as tarefas (a mesma frase do simulador). */
export function grantRefusalText(
  missing: readonly string[],
  catalog: readonly string[],
  text: ProfilesText
): string {
  const tasks = tasksOfPermissions(missing, catalog).map((t) => taskLabel(text, t));
  return text.errors.grant.replace('{tasks}', tasks.join('; '));
}

/** Rótulos dos campos do histórico do perfil (nome, permissões técnicas e cada tarefa). */
export function profileHistoryLabels(G: ModuleGovernance): Record<string, string> {
  const labels: Record<string, string> = {
    name: G.history.fields.profileName,
    permissions: G.history.fields.profilePermissions,
  };
  for (const t of PROFILE_TASKS) labels[`task.${t.key}`] = taskLabel(G.profiles, t);
  return labels;
}
