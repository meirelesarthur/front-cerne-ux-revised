// src/styles/recipes/dialog.ts
// Rodapé de TODO diálogo (`Dialog.Footer` do Chakra v3) no padrão único de botões
// (decisão do dono, 08/12/2026 — docs/ux/funcionalidades/rodape-e-botoes-de-acao.md):
// botões juntos à direita, 8px entre eles, "Cancelar" à esquerda do principal.
// É uma mudança central: os diálogos que usam `Dialog.Footer` direto herdam sem edição.
// Só o `footer` é declarado; os demais slots continuam com o padrão do Chakra.
import { defineSlotRecipe } from "@chakra-ui/react";

// Mesmos slots do diálogo padrão do Chakra v3 (a lista precisa ser a completa: ela
// substitui a do padrão ao mesclar).
const DIALOG_SLOTS = [
  "trigger",
  "backdrop",
  "positioner",
  "content",
  "title",
  "description",
  "closeTrigger",
  "header",
  "body",
  "footer",
] as const;

export const dialogSlotRecipe = defineSlotRecipe({
  className: "chakra-dialog",
  slots: DIALOG_SLOTS,
  base: {
    footer: {
      display: "flex",
      alignItems: "center",
      justifyContent: "flex-end",
      flexWrap: "wrap",
      gap: "2",
    },
  },
});
