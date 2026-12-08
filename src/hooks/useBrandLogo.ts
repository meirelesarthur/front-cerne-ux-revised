// src/hooks/useBrandLogo.ts
// Logo horizontal "GB CERNE" conforme o tema: `Logo.svg` tem o texto em #111827 (some no escuro);
// `Logo-white.svg` tem o texto branco. Páginas públicas (cadastro, confirmação, e-mail) usam este hook
// (D-05 do E2E de precificação). Tolera a ausência do `ThemeProvider` (testes) e assume o tema claro.
import { useContext } from 'react';

import { ThemeContext } from '@/contexts/ThemeContext';

import logoDark from '@/assets/Logo-white.svg';
import logoLight from '@/assets/Logo.svg';

export function useBrandLogo(): string {
  const theme = useContext(ThemeContext)?.theme;
  return theme === 'dark' ? logoDark : logoLight;
}
