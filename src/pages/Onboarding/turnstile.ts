// src/pages/Onboarding/turnstile.ts
// -----------------------------------------------------------------------------
// Cloudflare Turnstile (CAPTCHA do cadastro público, UT-000899 §6.4). O script oficial é injetado
// DINAMICAMENTE, uma única vez, e SÓ quando `legal.captcha.enabled` é true e a tela de Conta
// monta o widget — desligado, nada é carregado. Sem dependência npm.
// -----------------------------------------------------------------------------

export const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
export const TURNSTILE_SCRIPT_ID = 'cf-turnstile-script';

export interface TurnstileRenderOptions {
  sitekey: string;
  callback: (token: string) => void;
  'expired-callback'?: () => void;
  'error-callback'?: () => void;
  theme?: 'auto' | 'light' | 'dark';
}

export interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let loading: Promise<TurnstileApi> | null = null;

/** Carrega o script uma vez (reaproveita a Promise e o `<script>` existente). */
export function loadTurnstile(): Promise<TurnstileApi> {
  if (typeof window === 'undefined') return Promise.reject(new Error('turnstile: sem window'));
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (loading) return loading;

  loading = new Promise<TurnstileApi>((resolve, reject) => {
    const existing = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null;
    const script = existing ?? document.createElement('script');

    const onLoad = () =>
      window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile: indisponível'));
    const onError = () => {
      loading = null;
      script.remove();
      reject(new Error('turnstile: falha ao carregar'));
    };

    script.addEventListener('load', onLoad);
    script.addEventListener('error', onError);

    if (!existing) {
      script.id = TURNSTILE_SCRIPT_ID;
      script.src = TURNSTILE_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  });

  return loading;
}

/** Só para teste: zera o cache do carregamento. */
export function __resetTurnstileForTests(): void {
  loading = null;
}
