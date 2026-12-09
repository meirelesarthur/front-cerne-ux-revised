// src/hooks/useBrandLogo.ts
// Logo horizontal "GB CERNE" conforme o tema: `Logo.svg` tem o texto em #111827 (some no escuro);
// `Logo-white.svg` tem o texto branco. Páginas públicas (cadastro, confirmação, e-mail) usam este hook
// (D-05 do E2E de precificação). Tolera a ausência do `ThemeProvider` (testes) e assume o tema claro.
import { useContext } from 'react';

import { ThemeContext } from '@/contexts/ThemeContext';

import logoDark from '@/assets/Logo-white.svg';
import logoLight from '@/assets/Logo.svg';

// Com marca do cliente (white-label, protótipo de 08/12/2026), usa os logos que ele enviou e cai no da
// Cerne só quando falta o arquivo daquele fundo.
export function useBrandLogo(): string {
  const ctx = useContext(ThemeContext);
  const logos = ctx?.brand?.logos;
  if (ctx?.theme === 'dark') return logos?.fullDark ?? logos?.full ?? logoDark;
  return logos?.full ?? logoLight;
}
