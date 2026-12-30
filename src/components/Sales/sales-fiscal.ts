// src/components/Sales/sales-fiscal.ts
// -----------------------------------------------------------------------------
// Regras PURAS (sem React) comuns ao orçamento e ao Pedido de venda (UT-001228/UT-001229, Leva 2):
//   - `hasDirtyLeaf`: o `dirtyFields` do react-hook-form tem alguma folha `true` (o `replace` de um `useFieldArray`
//     deixa árvores inteiras de folhas `false`, que não contam como alteração);
//   - `salesFiscalDirty`: houve mudança FISCAL desde a última gravação (itens: produto, quantidade, valor, desconto,
//     Operação; cabeçalho: data, cliente, Operação, frete). É o que faz a API recalcular os tributos;
//   - `taxReasonRequired`: o motivo do recálculo (`tax_reason`) só é pedido depois do marco da foto fiscal
//     (DEC-534, `TaxSheetPolicy`): orçamento ENVIADO (status 2) ou Pedido já criado com foto fiscal em algum item, e
//     só com mudança fiscal (P7).
// -----------------------------------------------------------------------------

import { isAxiosError } from 'axios';

/** Status "Enviado" do orçamento (`App\Enums\BudgetStatus::Enviado`): o marco da foto fiscal no orçamento. */
export const BUDGET_SENT_STATUS = 2;

/** Campos do item que mudam o cálculo dos tributos. */
export const SALES_FISCAL_ITEM_KEYS = [
  'product',
  'quantity',
  'amount',
  'price',
  'discount',
  'operation',
] as const;

/** Campos do cabeçalho que mudam o cálculo dos tributos. */
export const SALES_FISCAL_HEADER_KEYS = ['date', 'client', 'operation', 'freight'] as const;

/**
 * O produto é de tipo fiscal `servico`? `null` = sem tipo fiscal informado na resposta.
 * @param {object|null|undefined} product - produto do item, com `fiscal_product_type`.
 * @return {boolean|null} `true` para serviço, `false` para os demais, `null` sem tipo fiscal.
 */
export function isServiceProduct(
  product: { fiscal_product_type?: { code?: string | null } | null } | null | undefined
): boolean | null {
  if (!product || product.fiscal_product_type === undefined) return null;
  return product.fiscal_product_type?.code === 'servico';
}

/**
 * Alguma folha `true` na árvore de `dirtyFields`.
 * @param {unknown} dirty - nó de `formState.dirtyFields`.
 * @return {boolean} `true` quando há alteração real.
 */
export function hasDirtyLeaf(dirty: unknown): boolean {
  if (dirty === true) return true;
  if (Array.isArray(dirty)) return dirty.some(hasDirtyLeaf);
  if (dirty && typeof dirty === 'object') return Object.values(dirty).some(hasDirtyLeaf);
  return false;
}

/**
 * Houve mudança fiscal desde a última gravação? Item removido conta (o array `items` fica mais curto que o
 * original: o RHF marca a posição como suja).
 * @param {Record<string, unknown>} dirtyFields - `formState.dirtyFields` do formulário.
 * @return {boolean} `true` quando algum campo fiscal mudou.
 */
export function salesFiscalDirty(dirtyFields: Record<string, unknown> | undefined | null): boolean {
  if (!dirtyFields) return false;
  if (SALES_FISCAL_HEADER_KEYS.some((key) => hasDirtyLeaf(dirtyFields[key]))) return true;
  const items = dirtyFields.items;
  if (!Array.isArray(items)) return hasDirtyLeaf(items);
  return items.some((item) => {
    if (item === true) return true;
    if (!item || typeof item !== 'object') return false;
    const row = item as Record<string, unknown>;
    return SALES_FISCAL_ITEM_KEYS.some((key) => hasDirtyLeaf(row[key]));
  });
}

/** Onde está o documento em relação ao marco da foto fiscal. */
export type TaxReasonContext =
  | { kind: 'budget'; status: number | null | undefined }
  | { kind: 'order'; isEditing: boolean; hasTaxSheet: boolean };

/**
 * Algum item gravado já tem foto fiscal (`tax_sheet.version` ≥ 1)? Pedido antigo, de antes da foto, não tem.
 * @param {Array} items - itens gravados.
 * @return {boolean} `true` quando há foto fiscal em algum item.
 */
export function hasTaxSheet(
  items: ReadonlyArray<{ tax_sheet?: { version?: number | null } | null }> | null | undefined
): boolean {
  return (items ?? []).some((item) => Number(item?.tax_sheet?.version ?? 0) >= 1);
}

/**
 * O motivo do recálculo dos tributos é obrigatório? Orçamento: só ENVIADO e com mudança fiscal. Pedido: pedido já
 * criado, com mudança fiscal E com foto fiscal em algum item (o marco do Pedido é a criação, P8 do PLANO-VENDAS;
 * pedido antigo sem foto edita como antes, sem motivo — decisão conservadora a confirmar com o dono).
 * @param {TaxReasonContext} context - documento e a sua situação.
 * @param {boolean} fiscalDirty - houve mudança fiscal desde a última gravação.
 * @return {boolean} `true` quando o campo aparece e é obrigatório.
 */
export function taxReasonRequired(context: TaxReasonContext, fiscalDirty: boolean): boolean {
  if (!fiscalDirty) return false;
  if (context.kind === 'budget') return context.status === BUDGET_SENT_STATUS;
  return context.isEditing && context.hasTaxSheet;
}

/**
 * Leva para o campo a recusa 422 em `tax_reason` (a API volta a exigir o motivo depois do deploy do front).
 * @param {unknown} error - erro do axios.
 * @param {Function} mark - recebe a frase da API.
 * @return {boolean} `true` quando havia erro em `tax_reason`.
 */
export function applyTaxReasonError(error: unknown, mark: (message: string) => void): boolean {
  if (!isAxiosError(error) || error.response?.status !== 422) return false;
  const messages = (error.response.data?.errors ?? {}).tax_reason as unknown;
  const message = Array.isArray(messages) ? messages.find((m) => typeof m === 'string') : messages;
  if (typeof message !== 'string') return false;
  mark(message);
  return true;
}
