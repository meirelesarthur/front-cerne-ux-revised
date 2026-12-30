// src/pages/Administrativo/Solicitacao/prototype/duplicateOrder.ts
// -----------------------------------------------------------------------------
// "Duplicar solicitação": monta os valores do formulário de CRIAÇÃO a partir de uma
// Solicitação salva, só com os itens marcados. 29/12/2026 (front oficial): copia
// Operação (a de Dados Gerais e a de cada item), descrição, justificativa,
// observação, encarregado e itens (sem `item_uuid`: são itens novos). NÃO copia
// código, situação, anexos, cotações, histórico, safra, NF nem prioridade; a data
// do pedido é a de hoje. Nada é gravado aqui: a nova nasce no "Salvar", pelo POST
// de sempre. Regra pura, testada.
// -----------------------------------------------------------------------------

import type { RequestItemRow, RequestPurchaseData, RequestPurchaseForm } from '@/@types/v2/RequestPurchases';

import { operationOption, ownOperation } from '../itemOperation';
import { buildAuthorizerOption } from '../requestPurchaseLabels';

import type { PurchaseOrderPrototypeFields } from './prototypeFields';

type DuplicableRequest = RequestPurchaseData & Pick<PurchaseOrderPrototypeFields, 'operation'>;

/** Estado de navegação que o formulário de criação lê para vir preenchido. */
export interface DuplicateOrderState {
  duplicateOf: { code: string | null };
  values: Partial<RequestPurchaseForm>;
}

/** Itens que o diálogo oferece: os não cancelados. */
export function duplicableItems(data: Pick<RequestPurchaseData, 'items'>): RequestItemRow[] {
  return (data.items ?? []).filter((item) => item.status !== 'C' && !(item as { cancelled?: boolean }).cancelled);
}

export function buildDuplicateState(
  data: DuplicableRequest,
  selectedItemUuids: string[],
  today: string
): DuplicateOrderState {
  const selected = new Set(selectedItemUuids);
  return {
    duplicateOf: { code: data.code ?? null },
    values: {
      operation: operationOption(data.operation),
      request_date: today,
      justification: data.justification ?? '',
      description: data.description ?? '',
      authorizer_uuid: buildAuthorizerOption(data),
      observation: data.observation ?? '',
      items: duplicableItems(data)
        .filter((row) => selected.has(row.uuid))
        .map((row) => ({
          item_uuid: null,
          product_uuid: row.product ? { label: row.product.description, value: row.product.uuid } : null,
          operation: operationOption(ownOperation(row, data.operation?.uuid)),
          quantity: row.quantity ?? null,
          description: row.description ?? null,
          brand: row.brand ?? null,
          observation: row.observation ?? null,
          delivery_date: null,
        })),
      attachments: [],
    },
  };
}

export function isDuplicateOrderState(state: unknown): state is DuplicateOrderState {
  return !!state && typeof state === 'object' && 'duplicateOf' in state && 'values' in state;
}
