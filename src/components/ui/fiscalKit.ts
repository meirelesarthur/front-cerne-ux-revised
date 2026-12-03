// src/components/ui/fiscalKit.ts
// -----------------------------------------------------------------------------
// Regras PURAS das peças fiscais do kit (ESP-01; onda F1 da fila fiscal, 02/12/2026). Portável. Cada peça tem
// um único comportamento (ESP-01, regra 1); de uma tela para outra muda só o conteúdo.
//   - C-01 origem do valor: só as seis etiquetas da ESP-01, regra 5 (`VALUE_ORIGINS`);
//   - C-05 confirmação proporcional: a reforçada só nas ações da ESP-01, regra 4 (`confirmationLevel`);
//   - C-10 completude: "Pronto para nota" ou "Faltam N informações" (`completenessOf`);
//   - C-03 impacto: sem nada afetado, uma linha só (`impactIsEmpty`; Doc. 2, §7.6).
// -----------------------------------------------------------------------------

/** C-01: de onde veio o valor (ESP-01, regra 5). Nenhuma outra etiqueta existe. */
export type ValueOriginKind = 'package' | 'operation' | 'product' | 'exception' | 'document' | 'changed';

export const VALUE_ORIGINS: readonly ValueOriginKind[] = ['package', 'operation', 'product', 'exception', 'document', 'changed'];

/** C-05: ações críticas que pedem confirmação REFORÇADA (resumo + ciência explícita). ESP-01, regra 4. */
export type ReinforcedAction =
  | 'cancel_invoice'
  | 'void_numbering'
  | 'activate_production'
  | 'change_regime'
  | 'change_environment'
  | 'clear_product_classification';

export const REINFORCED_ACTIONS: readonly ReinforcedAction[] = [
  'cancel_invoice',
  'void_numbering',
  'activate_production',
  'change_regime',
  'change_environment',
  'clear_product_classification',
];

export type ConfirmationLevel = 'simple' | 'reinforced';

/** Nível da confirmação de uma ação: reforçada só nas da lista; todo o resto é simples (ESP-01, aceite 4). */
export function confirmationLevel(action: string): ConfirmationLevel {
  return (REINFORCED_ACTIONS as readonly string[]).includes(action) ? 'reinforced' : 'simple';
}

/** C-10: situação de completude a partir do que falta (rótulos já traduzidos). */
export function completenessOf(missing: readonly string[]): { ready: boolean; count: number } {
  const count = missing.filter((item) => item.trim() !== '').length;
  return { ready: count === 0, count };
}

/** C-03: nenhuma linha com contagem acima de zero e ninguém a avisar = "Sem documentos afetados". */
export function impactIsEmpty(items: readonly { count: number }[], notify: readonly string[] = []): boolean {
  return items.every((item) => item.count <= 0) && notify.length === 0;
}
