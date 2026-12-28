// src/pages/CadastrosBase/TiposOcorrencia/occurrenceTypeRules.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (28/12/2026; não portar enquanto a API não tiver o cadastro) — regras PURAS do Tipo de ocorrência.
// O tipo diz o que a ocorrência do Apontamento faz: interromper a execução, pedir os itens em falta, permitir a
// solicitação de compra e pedir diagnóstico (a ocorrência fitossanitária de sempre).
// -----------------------------------------------------------------------------

import type { AppropriationOccurrenceTypeRef } from '@/@types/v2/Appropriations';

/** Mesmos limites do Tipo de serviço: Nome 30, Descrição 50. */
export const OCCURRENCE_TYPE_LIMITS = { name: 30, description: 50 } as const;

export type OccurrenceTypeParams = Omit<AppropriationOccurrenceTypeRef, 'uuid' | 'name'>;

export const DEFAULT_OCCURRENCE_TYPE_PARAMS: OccurrenceTypeParams = {
  interrupts_execution: false,
  asks_items: false,
  allows_purchase_request: false,
  requires_diagnosis: false,
};

/** Sem itens não há o que comprar: desligar "Pede os itens" desliga "Permite solicitar compra". */
export function normalizeOccurrenceTypeParams(params: OccurrenceTypeParams): OccurrenceTypeParams {
  return params.asks_items ? params : { ...params, allows_purchase_request: false };
}
