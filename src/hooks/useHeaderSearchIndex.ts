// src/hooks/useHeaderSearchIndex.ts
// Índice de busca do Header — monta um array PLANO de itens navegáveis a
// partir do menu já filtrado por permissão (`useMenuModules()`, NUNCA
// reimplementar a poda aqui) e traduzido para o idioma ativo
// (`useLanguage().languageGB.sidebar.navigation`).
//
// Hook puro (sem chamada de API): índice em memória, síncrono, recalculado
// via `useMemo` só quando a árvore podada ou o idioma mudam. Consumido por
// `HeaderSearchResults`/`HeaderSearch` (TASK-FE-902/903).
//
// Referência UX: `GB.Cerne.UX/src/components/SearchBar.tsx` (`buildIndex`) —
// mesma forma de item (id/label/moduleId/moduleLabel/groupLabel/path), sem
// `moduleIcon` (Gate 4 do plano: ícone genérico único por linha, decidido em
// TASK-FE-902, não ícone por módulo).

import { useMemo } from "react";

import { buildMenuSearchIndex, type SearchItem } from "@/components/HeaderSearch/menuSearch";
import { useLanguage } from "@/hooks/useLanguage";
import { useMenuModules } from "@/hooks/useMenuModules";

export type { SearchItem };

// A montagem do índice (telas e grupos, apelidos, dashboards e relatórios por último) é pura e vive em
// `components/HeaderSearch/menuSearch.ts`, junto da regra de ordenação e do teste.
export function useHeaderSearchIndex(): SearchItem[] {
  const modules = useMenuModules();
  const { languageGB } = useLanguage();

  return useMemo(
    () => buildMenuSearchIndex(modules, languageGB.sidebar.navigation, languageGB.sidebar.aliases),
    [modules, languageGB]
  );
}

export default useHeaderSearchIndex;
