// src/utils/access-state.ts
// -----------------------------------------------------------------------------
// Situação de acesso devolvida no login (`data.accessState`, UT-000899 / S6b da API,
// ARQUITETURA-cadastro-publico.md §5.3): `active` (sempre) ou `expired` (titular do
// cadastro público com o teste/assinatura vencido — entra SEM fazendas e só alcança
// assinatura e contratação, via `farm.context.billing`).
//
// Guardada em `localStorage['app-access-state']` SÓ quando `expired` (ausente =
// `active`) e limpa no `clearAuthStorage()`. As chamadas de assinatura/solicitações
// leem `isAccessExpired()` para OMITIR o header `X-Farm-Id` (`skipFarmHeader`) — o
// contratante é resolvido no servidor pelo vínculo do titular, nunca por fazenda.
// Isto é UX/transporte; a autorização real é do backend.
// -----------------------------------------------------------------------------

export const ACCESS_STATE_STORAGE_KEY = 'app-access-state';

export type AccessState = 'active' | 'expired';

/** Grava o `accessState` do login (só `expired` é persistido; o resto limpa). */
export function saveAccessState(value: unknown): void {
  try {
    if (value === 'expired') localStorage.setItem(ACCESS_STATE_STORAGE_KEY, 'expired');
    else localStorage.removeItem(ACCESS_STATE_STORAGE_KEY);
  } catch {
    // storage indisponível: segue como `active` (comportamento padrão)
  }
}

export function clearAccessState(): void {
  saveAccessState(undefined);
}

export function getAccessState(): AccessState {
  try {
    return localStorage.getItem(ACCESS_STATE_STORAGE_KEY) === 'expired' ? 'expired' : 'active';
  } catch {
    return 'active';
  }
}

export function isAccessExpired(): boolean {
  return getAccessState() === 'expired';
}
