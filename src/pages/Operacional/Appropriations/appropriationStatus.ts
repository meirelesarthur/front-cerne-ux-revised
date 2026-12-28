// src/pages/Operacional/Appropriations/appropriationStatus.ts
// -----------------------------------------------------------------------------
// Dicionário ÚNICO de status→cor/transição de Apontamento (Appropriation) —
// TASK-FE-2706. Fonte única de verdade consumida por Listagem (legenda +
// badge de linha), Form (badge do cabeçalho em modo edição), Ocorrências
// (visibilidade dos botões de transição, `TASK-FE-2710`) e Visualização
// (`TASK-FE-2712`).
//
// `AppropriationStatus` no backend expõe hex cru (`status_color`,
// `#ff4136`/`#1cc872`/`#0074d9`) — o front NÃO consome esse hex direto
// (proibição "hex fixo fora dos tokens" do Passo UX). Mapeamento por
// `Record<AppropriationStatusValue, ...>`, mirror `STATUS_BADGE_VARIANT` de
// `Financeiro/MercadoPago/index.tsx`, mas com tokens de cor (não Badge
// `colorPalette`) porque o componente real de status na SPA é `Status.tsx`
// (dot + label), não `Badge.tsx` do Storybook.
//
// PROTÓTIPO (07/12/2026, decisões do dono D1–D8 "pela recomendação"; não portar enquanto a API não tiver as
// situações): `E` (Executado no app, aguardando validação), `C` (Correção pedida, volta ao app) e `R` (Recusado,
// encerra sem efeito no estoque). Nenhuma das três tem "Voltar status" nem é editável no web: `E` sai pela
// validação (`appropriationValidation.ts`), `C` espera o reenvio do app e `R` é final.
// -----------------------------------------------------------------------------

import type { AppropriationStatusValue } from '@/@types/v2/Appropriations';

export interface AppropriationStatusMeta {
  /** Token de cor Chakra para o dot do `Status.tsx` — NUNCA hex cru. */
  badgeColor: string;
  /** Próximo status ao clicar "Voltar Status" a partir deste — `null` no
   *  piso da máquina (`O`, Aberto, não tem "Voltar Status") e em E/C/R. */
  nextStatusOnRevert: AppropriationStatusValue | null;
}

export const APPROPRIATION_STATUS_META: Record<AppropriationStatusValue, AppropriationStatusMeta> =
  {
    O: { badgeColor: 'red.500', nextStatusOnRevert: null },
    F: { badgeColor: 'green.500', nextStatusOnRevert: 'O' },
    A: { badgeColor: 'blue.500', nextStatusOnRevert: 'F' },
    // Protótipo (07/12/2026): tokens da paleta já usados em outras telas do tema.
    E: { badgeColor: 'orange.600', nextStatusOnRevert: null },
    C: { badgeColor: 'yellow.500', nextStatusOnRevert: null },
    R: { badgeColor: 'gray.500', nextStatusOnRevert: null },
    // 28/12/2026: execução parada por ocorrência; sai quando o campo retoma.
    I: { badgeColor: 'purple.500', nextStatusOnRevert: null },
  };

type StatusLegendKey =
  | 'opened'
  | 'finished'
  | 'appropriated'
  | 'executed'
  | 'correctionRequested'
  | 'rejected'
  | 'interrupted';

/**
 * Label de legenda/badge por status — ordem do caminho: Aberto → Interrompido → Executado → Correção pedida → Finalizado
 * (validado) → Apropriado, e Recusado por último.
 * @param {object} languageGB - Pacote de idioma ativo (só a fração usada aqui).
 * @return {Array<{status: AppropriationStatusValue, label: string}>} Legenda ordenada.
 */
export function getAppropriationStatusLegend(languageGB: {
  appropriations: {
    appropriation: {
      list: { statusLegend: Record<StatusLegendKey, string> };
    };
  };
}) {
  const legend = languageGB.appropriations.appropriation.list.statusLegend;
  return [
    { status: 'O' as AppropriationStatusValue, label: legend.opened },
    { status: 'I' as AppropriationStatusValue, label: legend.interrupted },
    { status: 'E' as AppropriationStatusValue, label: legend.executed },
    { status: 'C' as AppropriationStatusValue, label: legend.correctionRequested },
    { status: 'F' as AppropriationStatusValue, label: legend.finished },
    { status: 'A' as AppropriationStatusValue, label: legend.appropriated },
    { status: 'R' as AppropriationStatusValue, label: legend.rejected },
  ];
}

/**
 * Regra de edição do Apontamento (fidelidade ao legado, decisão 096): só o status
 * Aberto (`O`) é editável. Finalizado/Apropriado exigem "Voltar Status" antes.
 * E/C/R (protótipo) nunca são editáveis no web.
 * @param {AppropriationStatusValue | null | undefined} status - Status atual do apontamento.
 * @return {boolean} `true` quando o apontamento pode ser editado.
 */
export function isAppropriationEditable(
  status: AppropriationStatusValue | null | undefined
): boolean {
  return status === 'O';
}
