// src/pages/Administrativo/Solicitacao/requestPurchasePayload.ts
// -----------------------------------------------------------------------------
// Montagem PURA do payload de POST/PUT da Solicitação de Compra, a partir do
// form. Extraída de `CreateOrUpdateSolicitacao.tsx` para ser testável sem render.
//
// `parent_uuid` e `nfe` NÃO fazem parte do payload — nem como `null`, nem vazios: a
// API preserva esses dados quando a chave é omitida no PUT.
//
// 29/12/2026 (front oficial): a Operação (`operation_uuid`) é o tipo da
// Solicitação, IMUTÁVEL no update: ali vale a PERSISTIDA, nunca o campo do form.
// O tipo legado (`type`) segue no envio só porque a API atual o pede: na criação
// sai do "Produto ou serviço" da Operação; no update, o que já estava gravado.
// A safra (`harvest_uuid`) vai sempre (uuid ou `null`, que tira a gravada) e cada
// item leva a sua Operação (`null` = a mesma da solicitação). Os campos legados de
// item (valor, nome, CPF, telefone, diárias, descrição do serviço) não vão mais.
// -----------------------------------------------------------------------------

import { requestPurchaseType } from '@/constants/RequestPurchases/request-purchase-type';

import type {
  RequestAttachmentPayload,
  RequestItemPayload,
  RequestPurchaseForm,
  RequestPurchasePayload,
} from '@/@types/v2/RequestPurchases';

import { dropEmptyAttachmentRows } from './itemRowGuards';
import { legacyTypeOfOperationKind } from './prototype/requestItemKind';

export interface BuildRequestPurchasePayloadOptions {
  isEditing: boolean;
  /** `requestPurchaseData.type` carregado do servidor (usado só no update). */
  persistedType?: string | null;
  /** `requestPurchaseData.operation.uuid` carregado do servidor (usado só no update). */
  persistedOperationUuid?: string | null;
}

export function buildRequestPurchasePayload(
  form: RequestPurchaseForm,
  { isEditing, persistedType, persistedOperationUuid }: BuildRequestPurchasePayloadOptions
): RequestPurchasePayload {
  const legacyType = legacyTypeOfOperationKind(form.operation?.item_kind) ?? requestPurchaseType.produto;
  const formOperation = form.operation?.value ?? null;

  return {
    type: isEditing ? (persistedType ?? legacyType) : legacyType,
    operation_uuid: isEditing ? (persistedOperationUuid ?? formOperation) : formOperation,
    request_date: form.request_date!,
    justification: form.justification.trim(),
    description: form.description.trim(),
    priority: form.priority?.value ?? null,
    authorizer_uuid: form.authorizer_uuid?.value ?? null,
    observation: form.observation?.trim() || null,
    harvest_uuid: typeof form.harvest_uuid === 'string' && form.harvest_uuid ? form.harvest_uuid : null,
    items: form.items.map((row): RequestItemPayload => ({
      item_uuid: row.item_uuid ?? null,
      product_uuid: row.product_uuid?.value ?? null,
      operation_uuid: row.operation?.value ?? null,
      quantity: row.quantity ?? null,
      description: row.description?.trim() || null,
      brand: row.brand?.trim() || null,
      observation: row.observation?.trim() || null,
      delivery_date: row.delivery_date || null,
    })),
    attachments: dropEmptyAttachmentRows(form.attachments ?? []).map(
      (row): RequestAttachmentPayload => ({
        attachment_uuid: row.attachment_uuid ?? null,
        name: row.name?.trim() || null,
        file: row.file ?? null,
      })
    ),
  };
}
