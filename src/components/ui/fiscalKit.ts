// src/components/ui/fiscalKit.ts
// -----------------------------------------------------------------------------
// Regras PURAS das peças fiscais do kit (ESP-01; onda F1 da fila fiscal, 02/12/2026). Portável. Cada peça tem
// um único comportamento (ESP-01, regra 1); de uma tela para outra muda só o conteúdo.
//   - C-01 origem do valor: só as seis etiquetas da ESP-01, regra 5 (`VALUE_ORIGINS`);
//   - C-05 confirmação proporcional: a reforçada só nas ações da ESP-01, regra 4 (`confirmationLevel`);
//   - C-10 completude: "Pronto para nota" ou "Faltam N informações" (`completenessOf`);
//   - C-03 impacto: sem nada afetado, uma linha só (`impactIsEmpty`; Doc. 2, §7.6).
// -----------------------------------------------------------------------------

/** C-01: de onde veio o valor fiscal (ESP-01, regra 5). */
export type FiscalValueOrigin =
  | 'package'
  | 'operation'
  | 'group'
  | 'product'
  | 'exception'
  | 'document'
  | 'changed'
  // Ajustes fiscais de 18 a 21/12/2026 (front oficial): a alíquota de PIS/COFINS vem do emissor ("Do emissor") e, na
  // NF-e de devolução, o CST vem da Operação de devolução ("Da Operação de devolução").
  | 'issuer'
  | 'return_operation'
  // 29/12/2026 (front oficial): a condição do emissor perante o IBS/CBS e as regras de 2027 (PIS/COFINS zerados).
  | 'issuer_condition'
  | 'reform_2027';

/**
 * C-01 no rateio (C-18; onda F2, premissa PF2-1): a ESP-30, regra 5, pede a origem por linha com o Serviço, o
 * fornecedor e o rateio padrão da categoria, que não estão na lista da ESP-01, regra 5; "Ajustado" diz que
 * alguém mudou a linha na etapa (quem e quando na dica). "Da Operação", "Do produto" e "Do documento" são os
 * mesmos da lista fiscal.
 */
export type ApportionmentValueOrigin = 'service' | 'provider' | 'category' | 'adjusted';

/**
 * C-01 nos cadastros (04/12/2026, premissa PG-1): o tipo de produto fiscal vem do Grupo de produto (decisão do dono);
 * "Do grupo" diz que o produto segue o grupo. Desde 07/12/2026 (decisão do dono) é origem oficial da ESP-01,
 * regra 5: faz parte de `FiscalValueOrigin` e de `VALUE_ORIGINS`.
 */
export type RegistrationValueOrigin = 'group';

export type ValueOriginKind = FiscalValueOrigin | ApportionmentValueOrigin;

/** Do mais geral ao mais específico (pacote, Operação, grupo, produto, exceção); depois o documento e a pessoa. */
export const VALUE_ORIGINS: readonly FiscalValueOrigin[] = [
  'reform_2027',
  'package',
  'issuer',
  'issuer_condition',
  'operation',
  'return_operation',
  'group',
  'product',
  'exception',
  'document',
  'changed',
];

/** Etiquetas que só o rateio usa (C-18). */
export const APPORTIONMENT_VALUE_ORIGINS: readonly ApportionmentValueOrigin[] = ['service', 'provider', 'category', 'adjusted'];

/**
 * C-05: ações críticas que pedem confirmação REFORÇADA (resumo + ciência explícita). ESP-01, regra 4; a
 * importação do plano de contas que exclui contas entrou na onda F3 (ESP-32, regra 18 e aceite 8; premissa
 * PF3-7 em `docs/ux/funcionalidades/plano-de-contas.md`).
 */
export type ReinforcedAction =
  | 'cancel_invoice'
  | 'void_numbering'
  | 'activate_production'
  | 'change_regime'
  | 'change_environment'
  | 'clear_product_classification'
  | 'import_deleting_accounts';

export const REINFORCED_ACTIONS: readonly ReinforcedAction[] = [
  'cancel_invoice',
  'void_numbering',
  'activate_production',
  'change_regime',
  'change_environment',
  'clear_product_classification',
  'import_deleting_accounts',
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

/** C-10 (07/12/2026): o que falta barra a nota ("Falta para emitir") ou é só indicado ("Recomendado"). */
export type CompletenessLevel = 'blocking' | 'recommended';

/**
 * C-03 (07/12/2026): os dois números da frase padrão do impacto, iguais em toda tela ("Afeta X notas em digitação
 * e Y cadastros; notas emitidas não mudam"). A linha de chave `drafts` (ou `kind: 'draft'`) conta notas em
 * digitação; as demais contam cadastros (produtos, Operações, exceções).
 */
export function impactTotals(items: readonly { key: string; count: number; kind?: 'draft' | 'record' }[]): { drafts: number; records: number } {
  let drafts = 0;
  let records = 0;
  for (const item of items) {
    if (item.count <= 0) continue;
    if ((item.kind ?? (item.key === 'drafts' ? 'draft' : 'record')) === 'draft') drafts += item.count;
    else records += item.count;
  }
  return { drafts, records };
}

/** C-03: nenhuma linha com contagem acima de zero e ninguém a avisar = "Sem documentos afetados". */
export function impactIsEmpty(items: readonly { count: number }[], notify: readonly string[] = []): boolean {
  return items.every((item) => item.count <= 0) && notify.length === 0;
}
