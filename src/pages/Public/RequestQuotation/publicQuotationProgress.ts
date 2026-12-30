// src/pages/Public/RequestQuotation/publicQuotationProgress.ts
// -----------------------------------------------------------------------------
// Lógica pura de APRESENTAÇÃO do formulário público do fornecedor: contagem de
// itens com preço informado (faixa "N de M itens preenchidos"), regra que
// libera o botão Enviar e formatação do valor em reais. Não altera nenhuma
// regra de validação nem de cálculo (isso continua em `publicQuotationTotals`).
// -----------------------------------------------------------------------------

type ItemLike = {
  unitary_value: number | null | undefined;
  /** "Não cotar" (29/12/2026, front oficial): o item foi RESPONDIDO, só não será ofertado. */
  not_quoted?: boolean;
};

// Item "com preço" = não marcado "Não cotar" e com preço unitário maior que zero.
// (O campo de dinheiro devolve 0 quando o fornecedor apaga o valor, então 0 vale "vazio".)
export function isItemPriced(item: ItemLike | undefined): boolean {
  if (item?.not_quoted === true) return false;
  const value = item?.unitary_value;
  return typeof value === 'number' && !Number.isNaN(value) && value > 0;
}

/** Item não cotado: o fornecedor avisou que não fornece (não impede a cotação do resto). */
export function isItemNotQuoted(item: ItemLike | undefined): boolean {
  return item?.not_quoted === true;
}

/** Item RESPONDIDO = com preço ou marcado "Não cotar". */
export function isItemAnswered(item: ItemLike | undefined): boolean {
  return isItemPriced(item) || isItemNotQuoted(item);
}

export function countNotQuotedItems(items: readonly ItemLike[]): number {
  return items.filter(isItemNotQuoted).length;
}

export function countAnsweredItems(items: readonly ItemLike[]): number {
  return items.filter(isItemAnswered).length;
}

export function countPricedItems(items: readonly ItemLike[]): number {
  return items.filter(isItemPriced).length;
}

// O envio só é liberado quando todos os itens foram respondidos (preço ou "Não
// cotar") E ao menos um tem preço (sem nada a ofertar não há cotação).
export function canSubmitQuotation(items: readonly ItemLike[]): boolean {
  return (
    items.length > 0 &&
    countAnsweredItems(items) === items.length &&
    countPricedItems(items) > 0
  );
}

const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function formatCurrency(value: number): string {
  return currencyFormatter.format(Number.isFinite(value) ? value : 0);
}
