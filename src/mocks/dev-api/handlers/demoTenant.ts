// src/mocks/dev-api/handlers/demoTenant.ts
// -----------------------------------------------------------------------------
// DEV ONLY (não portar) — PROTÓTIPO FISCAL, onda F9 (03/12/2026): o contratante de quem entra no login de
// demonstração. Sem dependência de outro mock (os mocks importam daqui, sem ciclo).
//
//   - `dev-demo-tenant` (localStorage, a mesma chave da F3 no plano de contas) = o contratante; sem a chave, Santa
//     Rita (os dados de sempre). O login `implantacao@cerne-demo.test` grava `nova-esperanca`: a Fazenda Nova Esperança,
//     contratante novo, sem emissor, sem Operação e sem mensagem (o assistente de implantação começa do zero);
//   - registro com `tenant` só aparece para aquele contratante; registro sem `tenant` é de Santa Rita. As listas
//     filtram; a busca por uuid continua valendo para todos (as notas antigas continuam legíveis);
//   - quem está usando (nome e papel), para "começado por" e para a permissão de "não se aplica" no simulador.
//     Onda F10 (03/12/2026): também o uuid e as permissões do login (`currentDemoActor`), do mesmo jeito que o
//     login de demonstração calcula (`services/v2/Auth/dev-demo-profiles.ts`): avisos do sino, segunda checagem
//     e perfis recusam aqui o mesmo que a tela.
// Pessoas e documentos fictícios (dígito válido, inventados).
// -----------------------------------------------------------------------------

import permissionsCatalog from '@/config/v2/permissionsCatalog.json';
import {
  type DemoProfileKey,
  demoProfileByKey,
  permissionsForProfile,
} from '@/services/v2/Auth/dev-demo-profiles';

/** A chave do contratante de demonstração (a mesma do plano de contas, F3). */
export const DEMO_TENANT_STORAGE_KEY = 'dev-demo-tenant';

/** O contratante de sempre (Fazenda Santa Rita e Agropecuária Boa Vista). */
export const DEMO_DEFAULT_TENANT = 'santa-rita';

/** Contratante novo, sem emissor (assistente de implantação, F9). */
export const DEMO_NEW_TENANT = 'nova-esperanca';

/** O titular do contratante novo (produtor rural pessoa física, MT). CPF inventado, com dígito válido. */
export const DEMO_NEW_TENANT_HOLDER = {
  name: 'Antônio Carlos Mendes',
  trade_name: 'Fazenda Nova Esperança',
  document: '315.842.796-64',
  uf: 'MT',
  city: 'Sorriso',
} as const;

const storage = (): Storage | null => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

/** O contratante de quem entra (Santa Rita sem a chave). */
export function currentDemoTenant(): string {
  try {
    return storage()?.getItem(DEMO_TENANT_STORAGE_KEY) || DEMO_DEFAULT_TENANT;
  } catch {
    return DEMO_DEFAULT_TENANT;
  }
}

/** O registro é do contratante de quem entra (sem `tenant` = Santa Rita). */
export const inCurrentDemoTenant = (record: { tenant?: string | null }): boolean =>
  (record.tenant || DEMO_DEFAULT_TENANT) === currentDemoTenant();

/** A marca para o registro criado agora (vazia para Santa Rita, que é o padrão). */
export function demoTenantTag(): { tenant?: string } {
  const tenant = currentDemoTenant();
  return tenant === DEMO_DEFAULT_TENANT ? {} : { tenant };
}

/** A chave do perfil do login de demonstração (`dev-auth-bypass.ts`). */
const PROFILE_KEY = 'dev-auth-demo-profile';

/** O sufixo do uuid de cada perfil (o mesmo de `dev-auth-bypass.ts`). */
const PROFILE_UUID_SUFFIX: Record<DemoProfileKey, string> = {
  responsavel_fiscal: 'a1',
  faturista: 'b1',
  contador: 'c1',
  gestor_plataforma: 'd1',
  implantacao: 'e1',
  gerente: 'f1',
};

/** O usuário de dev de sempre (outro e-mail no login). */
export const DEMO_DEV_USER_UUID = '00000000-0000-4000-8000-0000000000aa';

/** Quem está usando, com uuid e permissões (onda F10: avisos, segunda checagem, perfis). */
export interface DemoActor {
  uuid: string;
  name: string;
  role: string;
  is_admin: boolean;
  /** Logado por um perfil de demonstração (sem = o usuário de dev de sempre). */
  profile: DemoProfileKey | null;
  permissions: readonly string[];
}

function storedProfileKey(): string | null {
  try {
    return storage()?.getItem(PROFILE_KEY) ?? null;
  } catch {
    return null;
  }
}

/** O uuid do usuário de um perfil de demonstração (o mesmo do login). */
export function demoProfileUuid(key: DemoProfileKey): string {
  return (
    demoProfileByKey(key)?.uuid ?? `00000000-0000-4000-8000-0000000000${PROFILE_UUID_SUFFIX[key]}`
  );
}

/** Quem está usando: o perfil do login de demonstração; outro e-mail = o usuário de dev, com todas as permissões. */
export function currentDemoActor(): DemoActor {
  const catalog = permissionsCatalog as string[];
  const profile = demoProfileByKey(storedProfileKey());
  if (profile) {
    return {
      uuid: demoProfileUuid(profile.key),
      name: profile.name,
      role: profile.role,
      is_admin: profile.role === 'Administrador',
      profile: profile.key,
      permissions: permissionsForProfile(profile.key, catalog),
    };
  }
  let roles = ['Administrador'];
  try {
    const raw = storage()?.getItem('dev-auth-roles');
    if (raw) roles = raw.split(',').map((r) => r.trim());
  } catch {
    // sem localStorage: o padrão
  }
  return {
    uuid: DEMO_DEV_USER_UUID,
    name: 'Rodrigo Albuquerque',
    role: roles[0] ?? 'Administrador',
    is_admin: roles.includes('Administrador'),
    profile: null,
    permissions: catalog,
  };
}

/** Quem está usando (o perfil do login de demonstração; outro e-mail = o usuário de dev, administrador). */
export function currentDemoUser(): { name: string; is_admin: boolean } {
  const actor = currentDemoActor();
  return { name: actor.name, is_admin: actor.is_admin };
}
