// src/components/ButtonIconMode.tsx
//
// Modo do ícone dos botões por região do app (decisão do dono, 08/12/2026 —
// docs/ux/funcionalidades/rodape-e-botoes-de-acao.md). O `Button` lê este contexto.
//
//  - `auto` (padrão): ícone pela ação (`action`), pelo rótulo ou pelo `icon` legado, à esquerda.
//  - `basic`: como o `auto`, mas o rótulo só resolve os dez genéricos da primeira rodada
//    ("Salvar", "Cancelar", "Voltar"…). Telas públicas de login, que ficam como estão.
//  - `legacy`: o botão como era antes do padrão — só o `icon` legado, à DIREITA do rótulo,
//    sem ícone automático. Relatórios e Dashboards, que não são alterados: o provider é
//    aplicado na rota (`src/router`), sem editar arquivo desses módulos.

import { createContext, type ReactNode, useContext } from 'react';

export type ButtonIconMode = 'auto' | 'basic' | 'legacy';

const ButtonIconModeContext = createContext<ButtonIconMode>('auto');

export function useButtonIconMode(): ButtonIconMode {
  return useContext(ButtonIconModeContext);
}

interface ButtonIconModeProviderProps {
  mode: ButtonIconMode;
  children: ReactNode;
}

export function ButtonIconModeProvider({ mode, children }: ButtonIconModeProviderProps) {
  return <ButtonIconModeContext.Provider value={mode}>{children}</ButtonIconModeContext.Provider>;
}

interface ButtonLegacyIconProviderProps {
  /** `false` devolve o padrão do app (útil quando a região depende da rota). Default: `true`. */
  legacy?: boolean;
  children: ReactNode;
}

/** Mantém, na região, o botão como era antes do padrão de 08/12/2026 (ícone legado à direita). */
export function ButtonLegacyIconProvider({ legacy = true, children }: ButtonLegacyIconProviderProps) {
  return <ButtonIconModeProvider mode={legacy ? 'legacy' : 'auto'}>{children}</ButtonIconModeProvider>;
}
