// src/components/ui/fitColumns.ts
// -----------------------------------------------------------------------------
// Grade de colunas que cabe no espaço da própria peça (rodada final fiscal, 03/12/2026). Fonte única do ajuste para
// tela estreita: `DetailGrid` e as grades de campos usam esta conta, em vez de repetir CSS em cada tela.
//
// `fitColumns(n)` devolve o `grid-template-columns` de no MÁXIMO `n` colunas iguais, cada uma com pelo menos
// `minWidth`. Com espaço sobrando (o desktop de sempre), são as mesmas `n` colunas de antes; quando a peça não comporta
// a largura mínima (janela de 768 px com os dois menus abertos, cartão estreito), a grade passa a ter menos colunas
// em vez de espremer os campos. Uma coluna nunca passa da largura da peça.
// -----------------------------------------------------------------------------

export interface FitColumnsOptions {
  /** Largura mínima de cada coluna (padrão `8rem`). */
  minWidth?: string;
  /** Espaço entre colunas: token inteiro de espaçamento (o mesmo `gap` da grade; padrão 6). */
  gap?: number;
}

/** `grid-template-columns` de no máximo `count` colunas iguais, que diminui quando a peça é estreita. */
export function fitColumns(count: number, { minWidth = '8rem', gap = 6 }: FitColumnsOptions = {}): string {
  if (!Number.isFinite(count) || count <= 1) return 'minmax(0, 1fr)';
  const gapLength = Number.isInteger(gap) && gap >= 0 ? `var(--chakra-spacing-${gap})` : 'var(--chakra-spacing-6)';
  // O `- 0.1px` evita que o arredondamento do navegador derrube uma coluna quando a conta fecha exata.
  const share = `calc((100% - ${count - 1} * ${gapLength}) / ${count} - 0.1px)`;
  return `repeat(auto-fill, minmax(min(100%, max(${minWidth}, ${share})), 1fr))`;
}
