// src/pages/CadastrosBase/OperacoesFiscais/productFilterText.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (onda F1 da fila fiscal, 02/12/2026; não portar enquanto a API não existir) — as mensagens da busca
// de itens pelo tipo de produto (ESP-03, aceite 3; ESP-08, aceite 11), montadas num lugar só: a tela usa no
// idioma da pessoa e o simulador usa em PT-BR, para recusar "com a mesma mensagem" (critério geral 11 do
// Doc. 2, §6.4). Puro: recebe os textos (`fiscalOperations.options` e `.productFilter`).
// -----------------------------------------------------------------------------

import type { ModuleFiscalOperations } from '@/@types/language/module-fiscal-operations';

import type { FiscalProductType } from './operationRules';

export type ProductFilterTexts = Pick<ModuleFiscalOperations, 'options' | 'productFilter'>;

/** Troca `{chave}` pelo valor; marcador sem valor fica como está. */
export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (marker, key: string) => (key in values ? String(values[key]) : marker));
}

/** "Insumo, Uso e consumo" — os tipos de produto aceitos, no idioma. */
export function acceptedTypesText(texts: ProductFilterTexts, types: FiscalProductType[]): string {
  return types.map((t) => texts.options.productType[t]).join(', ');
}

interface RuleContext {
  operation: string;
  type: string;
  acceptedTypes: FiscalProductType[];
}

/** Recusa ao gravar: "X" não é aceito pela Operação "Y": o tipo "Z" aceita só …. */
export function productNotAcceptedText(texts: ProductFilterTexts, input: RuleContext & { product: string }): string {
  return fillTemplate(texts.productFilter.notAccepted, {
    product: input.product,
    operation: input.operation,
    type: input.type,
    accepted: acceptedTypesText(texts, input.acceptedTypes),
  });
}

/** Mensagem de bloqueio (C-16) da busca: o que foi digitado e ficou de fora, e por quê. */
export function hiddenProductsText(
  texts: ProductFilterTexts,
  input: RuleContext & { products: string[]; search: string }
): string {
  const accepted = acceptedTypesText(texts, input.acceptedTypes);
  return input.products.length === 1
    ? fillTemplate(texts.productFilter.hiddenOne, {
        products: input.products[0],
        operation: input.operation,
        type: input.type,
        accepted,
      })
    : fillTemplate(texts.productFilter.hiddenMany, {
        count: input.products.length,
        search: input.search.trim(),
        operation: input.operation,
        type: input.type,
        accepted,
      });
}
