// src/pages/CadastrosBase/Perfil/prototype/profilesService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F10, 03/12/2026; não portar enquanto a API não existir) — perfis de acesso por função
// (ESP-05, T-19): listar, abrir, criar a partir de um modelo, alterar e trocar o perfil de uma pessoa. Só existe no
// simulador (`mocks/dev-api/handlers/rolesDemo.ts`), com `FISCAL_PROTOTYPE`; a API de verdade é da UT-05.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { ProfileTemplateKey } from '@/utils/profileTasks';

import type { Response } from '@/@types/response-api';

export const PROFILES_ROUTE = '/cadastros-base/perfil';
export const profilePath = (uuid: string) => `${PROFILES_ROUTE}/${encodeURIComponent(uuid)}`;
export const NEW_PROFILE_PATH = `${PROFILES_ROUTE}/novo`;

const BASE = '/prototype/profiles';

export const profilesQueryKey = {
  list: 'prototype-profiles',
  detail: 'prototype-profile',
  catalog: 'prototype-profiles-catalog',
} as const;

export interface AccessProfile {
  uuid: string;
  name: string;
  template: ProfileTemplateKey | null;
  /** Modelo "Padrão Cerne": não se altera, cria-se uma cópia. */
  standard: boolean;
  permissions: string[];
  users_count: number;
}

export interface AccessProfileUser {
  uuid: string;
  name: string;
  email: string;
  active: boolean;
}

export interface AccessProfileDetail extends AccessProfile {
  users: AccessProfileUser[];
}

export async function listProfiles(): Promise<AccessProfile[]> {
  const { data } = await api.V2.get<Response<AccessProfile[]>>(BASE);
  return data.data ?? [];
}

export async function getPermissionCatalog(): Promise<string[]> {
  const { data } = await api.V2.get<Response<{ catalog: string[] }>>(`${BASE}/catalog`);
  return data.data?.catalog ?? [];
}

export async function getProfile(uuid: string): Promise<AccessProfileDetail> {
  const { data } = await api.V2.get<Response<AccessProfileDetail>>(
    `${BASE}/${encodeURIComponent(uuid)}`
  );
  return data.data;
}

export interface CreateProfilePayload {
  name: string;
  template: ProfileTemplateKey | null;
  permissions: string[];
}

export async function createProfile(payload: CreateProfilePayload): Promise<AccessProfile> {
  const { data } = await api.V2.post<Response<AccessProfile>>(BASE, payload);
  return data.data;
}

export interface UpdateProfilePayload {
  name: string;
  permissions: string[];
  reason: string | null;
}

export async function updateProfile(
  uuid: string,
  payload: UpdateProfilePayload
): Promise<AccessProfile> {
  const { data } = await api.V2.put<Response<AccessProfile>>(
    `${BASE}/${encodeURIComponent(uuid)}`,
    payload
  );
  return data.data;
}

export async function changeUserProfile(userUuid: string, profileUuid: string): Promise<void> {
  await api.V2.put<Response<unknown>>(`${BASE}/users/${encodeURIComponent(userUuid)}`, {
    profile_uuid: profileUuid,
  });
}
