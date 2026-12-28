// src/pages/Operacional/Appropriations/appropriationOccurrence.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (decisão do dono de 28/12/2026; não portar enquanto a API não tiver as rotas) — ocorrência que
// INTERROMPE o Apontamento. Regras PURAS (sem React e sem API).
//
// Caminho: Em execução (app) → ocorrência de um tipo que interrompe → Interrompido (I) → o escritório abre a
// solicitação de compra (se o tipo permite) e marca como resolvida → o campo retoma a execução. O apontamento é o
// mesmo do começo ao fim; "Cancelado" continua sendo o fim sem volta.
// -----------------------------------------------------------------------------

import type { AppropriationDetail, AppropriationOccurrenceItemResponse } from '@/@types/v2/Appropriations';
import type { RequestPurchaseForm } from '@/@types/v2/RequestPurchases';

/** A ocorrência que mantém o apontamento parado (a mais antiga ainda sem solução). */
export function blockingOccurrence(
  occurrences: AppropriationOccurrenceItemResponse[] | null | undefined
): AppropriationOccurrenceItemResponse | null {
  return (occurrences ?? []).find((o) => !!o.type?.interrupts_execution && !o.resolved_at) ?? null;
}

/** Uma solicitação por ocorrência, só com itens e enquanto não resolvida. */
export function canRequestPurchase(occurrence: AppropriationOccurrenceItemResponse | null | undefined): boolean {
  return (
    !!occurrence?.uuid &&
    !!occurrence.type?.allows_purchase_request &&
    !!occurrence.items?.length &&
    !occurrence.purchase_request &&
    !occurrence.resolved_at
  );
}

/** Estado de navegação que a Nova solicitação lê para vir preenchida. */
export interface AppropriationRequestState {
  fromAppropriation: { uuid: string; code: string; occurrenceUuid: string };
  values: Partial<RequestPurchaseForm>;
}

export function isAppropriationRequestState(state: unknown): state is AppropriationRequestState {
  return !!state && typeof state === 'object' && 'fromAppropriation' in state && 'values' in state;
}

/**
 * Nova solicitação a partir da ocorrência: itens e quantidades do que faltou e a justificativa com a origem. A
 * Operação e o encarregado ficam para quem pede.
 */
export function buildAppropriationRequestState(
  appropriation: Pick<AppropriationDetail, 'uuid' | 'code' | 'area' | 'service'>,
  occurrence: AppropriationOccurrenceItemResponse,
  options: { productType: RequestPurchaseForm['type']; description: string; justification: string }
): AppropriationRequestState {
  const fill = (template: string) =>
    template
      .replace('{type}', occurrence.type?.name ?? '')
      .replace('{code}', appropriation.code)
      .replace('{service}', appropriation.service?.name ?? '—')
      .replace('{area}', appropriation.area?.description ?? '—');
  return {
    fromAppropriation: {
      uuid: appropriation.uuid,
      code: appropriation.code,
      occurrenceUuid: occurrence.uuid as string,
    },
    values: {
      type: options.productType,
      description: fill(options.description),
      justification: fill(options.justification),
      items: (occurrence.items ?? []).map((item) => ({
        item_uuid: null,
        product_uuid: { label: item.product.description, value: item.product.uuid },
        quantity: item.quantity,
        amount: null,
        name: null,
        nif: null,
        phone: null,
        description: item.product.description,
        service_description: null,
        daily_quantity: null,
        brand: null,
        observation: null,
        delivery_date: null,
      })),
    },
  };
}
