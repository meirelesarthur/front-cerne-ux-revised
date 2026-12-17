// -----------------------------------------------------------------------------
// DEV AUTH BYPASS — SOMENTE para trabalho de UX local, sem backend.
//
// Ativação: `VITE_DEV_AUTH_BYPASS=true` no `.env` E build de desenvolvimento
// (`import.meta.env.DEV`). Em `vite build` o `DEV` é `false` e todo este módulo
// é eliminado por tree-shaking — não existe caminho para produção/homologação.
//
// Efeito: login/me/logout (auth-service.ts) respondem localmente, com um usuário
// fictício, TODAS as permissões do catálogo e uma fazenda ativa fictícia.
// Chamadas a outros endpoints continuam indo à API real (e falham sem backend):
// telas que dependem de dados ficam em estado de erro/vazio.
//
// A tela de login continua visível: a "sessão" só existe após o submit do login
// (flag em localStorage) e some no logout.
//
// Exceção do deploy de revisão (`DEMO_MODE`, decisão do dono em 17/12/2026): quem
// abre um link direto de tela entra sem passar pelo login, com o usuário de
// demonstração padrão. Quem clicou em Sair volta a ver o login até entrar de novo.
// -----------------------------------------------------------------------------

import { DEMO_MODE } from '@/config/demoMode';
import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';
import permissionsCatalog from '@/config/v2/permissionsCatalog.json';

import { demoProfileByEmail, demoProfileByKey, permissionsForProfile } from './dev-demo-profiles';

export const DEV_AUTH_BYPASS =
  (import.meta.env.DEV && import.meta.env.VITE_DEV_AUTH_BYPASS === 'true') ||
  // Build de demonstração sem backend (deploy de revisão) — ver `config/demoMode.ts`.
  DEMO_MODE;

const SESSION_KEY = 'dev-auth-bypass-session';
// Marca de quem saiu de propósito: no `DEMO_MODE` impede a entrada automática.
const LOGGED_OUT_KEY = 'dev-auth-bypass-logged-out';
const DEV_FARM_UUID = '00000000-0000-4000-8000-000000000001';

// Papéis do usuário de dev: `Administrador` por padrão. Para testar fluxos de outro papel (ex.:
// `Gestor_Plataf` libera "criar centro de custo de topo" mas esconde "Nova fazenda"), rode no console
// `localStorage.setItem('dev-auth-roles', 'Administrador,Gestor_Plataf')` e recarregue.
function devRoles(): string[] {
  try {
    const raw = localStorage.getItem('dev-auth-roles');
    if (raw) return raw.split(',').map((r) => r.trim()).filter(Boolean);
  } catch {
    // sem localStorage: usa o padrão
  }
  return ['Administrador'];
}

// Onda F1 da fila fiscal (02/12/2026, com `FISCAL_PROTOTYPE`): o e-mail do login escolhe um usuário de
// demonstração por perfil (`dev-demo-profiles.ts`: Responsável fiscal, Faturista, Contador em consulta). O
// perfil fica guardado junto da sessão; outro e-mail = o usuário de dev de sempre.
const PROFILE_KEY = 'dev-auth-demo-profile';
const PROFILE_UUID_SUFFIX = { responsavel_fiscal: 'a1', faturista: 'b1', contador: 'c1', gestor_plataforma: 'd1', implantacao: 'e1', gerente: 'f1' } as const;

// Onda F9 (03/12/2026): o perfil com contratante próprio (`implantacao@cerne-demo.test`) grava o contratante dos
// dados de demonstração (a mesma chave da F3) e liga os Primeiros passos dele. Ao sair, ou ao entrar com outro
// e-mail, a chave só sai se foi o login que a gravou (quem a gravou à mão no console continua com ela).
const TENANT_KEY = 'dev-demo-tenant';
const tourKey = (uuid: string) => `cerne-tour:v1:${uuid}`;
const userUuid = (suffix: string) => `00000000-0000-4000-8000-0000000000${suffix}`;

function leaveProfileTenant() {
  const previous = storedProfile();
  if (previous?.tenant) localStorage.removeItem(TENANT_KEY);
}

function enterProfile(profile: NonNullable<ReturnType<typeof demoProfileByEmail>>) {
  if (profile.tenant) localStorage.setItem(TENANT_KEY, profile.tenant);
  if (!profile.tour) return;
  const key = tourKey(profile.uuid ?? userUuid(PROFILE_UUID_SUFFIX[profile.key]));
  try {
    const current = JSON.parse(localStorage.getItem(key) ?? 'null') as Record<string, unknown> | null;
    localStorage.setItem(key, JSON.stringify({ flows: {}, autoStart: null, ...(current ?? {}), enabled: true }));
  } catch {
    localStorage.setItem(key, JSON.stringify({ flows: {}, autoStart: null, enabled: true }));
  }
}

function storedProfile() {
  if (!FISCAL_PROTOTYPE) return null;
  try {
    return demoProfileByKey(localStorage.getItem(PROFILE_KEY));
  } catch {
    return null;
  }
}

function devUser() {
  const profile = storedProfile();
  const catalog = permissionsCatalog as string[];
  return {
    // Onda F10: a pessoa que já existe nos dados de demonstração entra com o uuid dela (ex.: aprovadora).
    uuid: profile?.uuid ?? userUuid(profile ? PROFILE_UUID_SUFFIX[profile.key] : 'aa'),
    user_id: 0,
    name: profile?.name ?? 'Rodrigo Albuquerque',
    username: profile?.name ?? 'Rodrigo Albuquerque',
    email: profile?.email ?? 'ux.dev@local.test',
    photo: null,
    photo_url: null,
    lang: 'pt-BR',
    roles: profile ? [profile.role] : devRoles(),
    permissions: profile ? permissionsForProfile(profile.key, catalog) : catalog,
    farm_scoped_permissions: [] as string[],
  };
}

const ok = <T,>(data: T) => ({ data: { success: true, message: 'dev-bypass', data, errors: null, meta: null } });

export const devHasSession = () => localStorage.getItem(SESSION_KEY) === '1';

export function devLogin(email?: string) {
  localStorage.setItem(SESSION_KEY, '1');
  localStorage.removeItem(LOGGED_OUT_KEY);
  const profile = FISCAL_PROTOTYPE ? demoProfileByEmail(email) : null;
  leaveProfileTenant();
  if (profile) {
    localStorage.setItem(PROFILE_KEY, profile.key);
    enterProfile(profile);
  } else localStorage.removeItem(PROFILE_KEY);
  const user = devUser();
  return ok({
    user: { uuid: user.uuid, name: user.name, email: user.email },
    farms: [{ uuid: DEV_FARM_UUID, name: 'Fazenda Santa Rita' }],
    active_farm_uuid: DEV_FARM_UUID,
    token: 'dev-bypass-token',
  });
}

export function devProfile() {
  // Deploy de revisão: link direto abre a tela, sem login (ver cabeçalho).
  if (DEMO_MODE && !devHasSession() && localStorage.getItem(LOGGED_OUT_KEY) !== '1') {
    devLogin();
  }
  if (!devHasSession()) {
    // Mesmo contrato de "sem sessão": o AuthContext trata como deslogado.
    return Promise.reject(Object.assign(new Error('Unauthenticated (dev-bypass)'), { response: { status: 401 } }));
  }
  localStorage.setItem('app-active-farm', DEV_FARM_UUID);
  return Promise.resolve(ok(devUser()));
}

export function devLogout() {
  leaveProfileTenant();
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(PROFILE_KEY);
  localStorage.setItem(LOGGED_OUT_KEY, '1');
}
