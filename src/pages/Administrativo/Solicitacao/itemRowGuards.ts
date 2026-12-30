// src/pages/Administrativo/Solicitacao/itemRowGuards.ts
// -----------------------------------------------------------------------------
// Regras PURAS das linhas de itens e anexos da Solicitação. Desde 29/12/2026
// (front oficial) seguem a OPERAÇÃO, não os 11 tipos antigos:
//
//   - "Adicionar item" fica BLOQUEADO enquanto a última linha estiver incompleta
//     ("Preencha todos os campos antes de adicionar novos.");
//   - sempre sobra ao menos um item; a última linha preenchida vira "Limpar";
//   - Operação de serviço nasce com quantidade 1;
//   - anexo é OPCIONAL em qualquer Operação (a lista pode ficar vazia).
//
// "Incompleta" usa a MESMA lista de obrigatórios do schema (`REQUIRED_ITEM_FIELDS`):
// produto e observação não entram.
// -----------------------------------------------------------------------------

import { resolveItemLayout } from '@/constants/RequestPurchases/purchase-operation';

import {
  isItemFieldEmpty,
  REQUIRED_ITEM_FIELDS,
} from '@/validations/schemas/RequestPurchases/request-purchase-schema';
import type { RequestItemRowShape } from '@/validations/schemas/RequestPurchases/request-purchase-schema';

import type {
  RequestAttachmentFormRow,
  RequestItemFormRow,
  RequestOperationItemKind,
} from '@/@types/v2/RequestPurchases';

type AttachmentShape = { attachment_uuid?: string | null; name?: string | null; file?: File | null };

// Linha de item vazia para o formato da Operação (serviço nasce com quantidade 1).
export function emptyItemRow(itemKind?: RequestOperationItemKind | null): RequestItemFormRow {
  return {
    item_uuid: null,
    product_uuid: null,
    operation: null,
    quantity: resolveItemLayout(itemKind) === 'servico' ? 1 : null,
    description: null,
    brand: null,
    observation: null,
    delivery_date: null,
  };
}

// Linha de anexo vazia.
export function emptyAttachmentRow(): RequestAttachmentFormRow {
  return { attachment_uuid: null, name: '', file: null };
}

// `true` quando algum campo obrigatório da linha está vazio (ou ainda não há Operação).
export function isItemRowIncomplete(
  itemKind: RequestOperationItemKind | null | undefined,
  row: RequestItemRowShape | null | undefined
): boolean {
  if (!itemKind || !row) return true;
  return REQUIRED_ITEM_FIELDS.some((field) => isItemFieldEmpty(field, row));
}

// `true` quando a linha de anexo não tem descrição ou arquivo (linha gravada
// dispensa o arquivo novo).
export function isAttachmentRowIncomplete(row: AttachmentShape | null | undefined): boolean {
  if (!row) return true;
  const hasName = !!String(row.name ?? '').trim();
  const hasFile = !!row.file || !!row.attachment_uuid;
  return !hasName || !hasFile;
}

// Só remove item quando sobrar ao menos um.
export function canRemoveItem(itemCount: number): boolean {
  return itemCount > 1;
}

// Remove linhas de anexo totalmente vazias (sem descrição, arquivo ou uuid) do
// payload — a API exige arquivo em toda linha nova.
export function dropEmptyAttachmentRows<T extends RequestAttachmentFormRow>(rows: T[]): T[] {
  return rows.filter((row) => isAttachmentRowFilled(row));
}

// -- Limpar/Remover por linha -------------------------------------------------
// Uma linha vazia: nenhum botão. Uma linha preenchida: "Limpar" (sem confirmação, a linha fica).
// Duas ou mais: "Remover" (com confirmação) em cada uma. A última linha nunca some.
export type RowAction = 'none' | 'clear' | 'remove';

export function rowActionFor(rowCount: number, isFilled: boolean): RowAction {
  if (canRemoveItem(rowCount)) return 'remove';
  return isFilled ? 'clear' : 'none';
}

// Linha de anexo com algum dado (arquivo novo, anexo salvo ou descrição).
export function isAttachmentRowFilled(row: AttachmentShape | null | undefined): boolean {
  if (!row) return false;
  return !!row.attachment_uuid || !!row.file || !!String(row.name ?? '').trim();
}

// Contador da aba Anexos: só linhas com arquivo (novo ou já salvo).
export function countAttachmentsWithFile(rows: ReadonlyArray<AttachmentShape> | null | undefined): number {
  return (rows ?? []).filter((row) => !!row.attachment_uuid || !!row.file).length;
}

// Sem anexos, a aba já abre com uma linha vazia pronta para escolher o arquivo (não vai no payload:
// `dropEmptyAttachmentRows`). Usada no valor inicial do form, então não suja o formulário.
export function withInitialAttachmentRow(
  rows: RequestAttachmentFormRow[] | null | undefined
): RequestAttachmentFormRow[] {
  return rows && rows.length > 0 ? rows : [emptyAttachmentRow()];
}

// Linha de item com algum dado além do padrão do formato (serviço nasce com quantidade 1).
export function isItemRowFilled(
  itemKind: RequestOperationItemKind | null | undefined,
  row: RequestItemFormRow | null | undefined
): boolean {
  if (!row) return false;
  const empty = emptyItemRow(itemKind);
  const hasText = (value: string | null | undefined) => !!String(value ?? '').trim();
  return (
    !!row.item_uuid ||
    !!row.product_uuid?.value ||
    !!row.operation?.value ||
    (row.quantity !== null && row.quantity !== undefined && row.quantity !== empty.quantity) ||
    hasText(row.description) ||
    hasText(row.brand) ||
    hasText(row.observation) ||
    hasText(row.delivery_date)
  );
}

// Linhas depois de trocar a Operação de Dados Gerais. O que foi digitado fica; linha vazia recomeça no
// formato novo, e a preenchida que passa a ser de serviço ganha quantidade 1 se não tinha. Linha com
// Operação própria não muda.
export function followOperation(
  items: ReadonlyArray<RequestItemFormRow> | null | undefined,
  itemKind: RequestOperationItemKind | null | undefined
): RequestItemFormRow[] {
  if (!items || items.length === 0) return [emptyItemRow(itemKind)];
  return items.map((row) => {
    if (row.operation) return row;
    const isBlank = !isItemRowFilled('produto', row) || !isItemRowFilled('servico', row);
    if (isBlank) return emptyItemRow(itemKind);
    return { ...row, quantity: row.quantity ?? emptyItemRow(itemKind).quantity };
  });
}
