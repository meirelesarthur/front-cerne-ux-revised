// src/pages/CadastrosBase/OperacoesFiscais/operationRules.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (01/12/2026, não portar) — regras puras de Operações e Tipos de operação.
//
// Reunião de Suprimentos (01/12): a Operação é só o nome que a pessoa lê (a antiga natureza de
// operação); a regra mora no Tipo de operação: direção, produto ou serviço, finalidade e o que gera
// (financeiro, estoque, fiscal, contábil). A mesma Operação serve à ordem de compra, às notas de
// entrada, saída e serviço, ao frete e ao RPA.
// -----------------------------------------------------------------------------

export type OperationDirection = 'entrada' | 'saida';
export type OperationItemKind = 'produto' | 'servico' | 'ambos';
export type OperationPurpose = 'consumo' | 'insumo' | 'imobilizado' | 'bonificacao' | 'frete' | 'venda' | 'outros';

export const OPERATION_DIRECTIONS: OperationDirection[] = ['entrada', 'saida'];
export const OPERATION_ITEM_KINDS: OperationItemKind[] = ['produto', 'servico', 'ambos'];
export const OPERATION_PURPOSES: OperationPurpose[] = [
  'consumo',
  'insumo',
  'imobilizado',
  'bonificacao',
  'frete',
  'venda',
  'outros',
];

export interface OperationTypeEffects {
  generates_financial: boolean;
  moves_stock: boolean;
  generates_fiscal: boolean;
  generates_accounting: boolean;
}

export type OperationEffectKey = keyof OperationTypeEffects;

/** Ordem fixa em que os efeitos aparecem (interruptores, etiquetas e resumo). */
export const OPERATION_EFFECT_KEYS: OperationEffectKey[] = [
  'generates_financial',
  'moves_stock',
  'generates_fiscal',
  'generates_accounting',
];

export interface OperationTypeRule extends OperationTypeEffects {
  direction: OperationDirection;
  item_kind: OperationItemKind;
  purpose: OperationPurpose;
}

/**
 * Efeitos sugeridos pela finalidade, usados quando a pessoa troca a finalidade num tipo novo.
 * Bonificação não gera financeiro; consumo, imobilizado e frete não movimentam estoque.
 */
export function suggestedEffects(purpose: OperationPurpose): OperationTypeEffects {
  return {
    generates_financial: purpose !== 'bonificacao',
    moves_stock: purpose === 'insumo' || purpose === 'bonificacao' || purpose === 'venda',
    generates_fiscal: true,
    generates_accounting: true,
  };
}

/** Efeitos ligados, na ordem fixa. */
export function activeEffects(effects: OperationTypeEffects): OperationEffectKey[] {
  return OPERATION_EFFECT_KEYS.filter((key) => effects[key]);
}

/** Chave do texto i18n (`options.effects.*`) de cada efeito. */
export const EFFECT_LABEL_KEY: Record<OperationEffectKey, 'generatesFinancial' | 'movesStock' | 'generatesFiscal' | 'generatesAccounting'> = {
  generates_financial: 'generatesFinancial',
  moves_stock: 'movesStock',
  generates_fiscal: 'generatesFiscal',
  generates_accounting: 'generatesAccounting',
};
