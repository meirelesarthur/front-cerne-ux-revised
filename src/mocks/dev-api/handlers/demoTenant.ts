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
// Pessoas e documentos fictícios (dígito válido, inventados).
// -----------------------------------------------------------------------------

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

const PROFILE_USERS: Record<string, { name: string; role: string }> = {
  responsavel_fiscal: { name: 'Helena Prado', role: 'Responsável fiscal' },
  faturista: { name: 'Caio Nunes', role: 'Faturista' },
  contador: { name: 'Sérgio Bastos', role: 'Contador' },
  gestor_plataforma: { name: 'Renata Lobo', role: 'Gestor_Plataf' },
  implantacao: { name: DEMO_NEW_TENANT_HOLDER.name, role: 'Administrador' },
};

/** Quem está usando (o perfil do login de demonstração; outro e-mail = o usuário de dev, administrador). */
export function currentDemoUser(): { name: string; is_admin: boolean } {
  let key: string | null = null;
  try {
    key = storage()?.getItem(PROFILE_KEY) ?? null;
  } catch {
    key = null;
  }
  const profile = key ? PROFILE_USERS[key] : undefined;
  if (profile) return { name: profile.name, is_admin: profile.role === 'Administrador' };
  let roles = ['Administrador'];
  try {
    const raw = storage()?.getItem('dev-auth-roles');
    if (raw) roles = raw.split(',').map((r) => r.trim());
  } catch {
    // sem localStorage: o padrão
  }
  return { name: 'Usuário UX (dev)', is_admin: roles.includes('Administrador') };
}
