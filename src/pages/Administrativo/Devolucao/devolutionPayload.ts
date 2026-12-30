// src/pages/Administrativo/Devolucao/devolutionPayload.ts
// -----------------------------------------------------------------------------
// Regra pura do envio da devolução interna ao estoque (29/12/2026, front oficial):
//   - o vínculo com a requisição é POR ITEM (`items[].origin_requisition_uuid`, a
//     linha da requisição), só quando escolhido ("sem origem" = ausente);
//   - na edição (linha única) o campo vai no topo: ausente preserva, `null` remove;
//   - a API não manda `label` para a requisição: a tela monta com código, data e
//     centro de custo (e o saldo a devolver, nas opções).
// -----------------------------------------------------------------------------

import formatDate from '@/utils/formatDate';

import type { Option } from '@/@types/option';
import type {
  CreateDevolutionPayload,
  DevolutionCreateForm,
  DevolutionItemForm,
  DevolutionOriginRequisitionRef,
  DevolutionRequisitionOption,
  DevolutionUpdateForm,
  UpdateDevolutionPayload,
} from '@/@types/v2/Devolutions';

/** Linha em branco: a do botão "Adicionar" e a primeira da criação (o grupo é obrigatório). */
export function emptyDevolutionItem(): DevolutionItemForm {
  return {
    stock_id: null,
    measurement: '',
    stock_quantity: 0,
    quantity: '',
    value: 0,
    amount: 0,
    warehouse_id: null,
    cost_center_id: null,
    product_uuid: null,
    origin_requisition: null,
  };
}

export function buildCreateDevolutionPayload(data: DevolutionCreateForm): CreateDevolutionPayload {
  return {
    date: data.date,
    requester: data.requester!.value,
    items: data.items.map((item) => ({
      stock_uuid: item.stock_id!.value,
      quantity: Number(item.quantity),
      amount: Number(item.amount),
      cost_center_uuid: item.cost_center_id!.value,
      ...(item.origin_requisition?.value ? { origin_requisition_uuid: item.origin_requisition.value } : {}),
    })),
  };
}

export function buildUpdateDevolutionPatch(
  data: DevolutionUpdateForm,
  dirtyFields: Partial<Record<keyof DevolutionUpdateForm, unknown>>
): UpdateDevolutionPayload {
  const patch: UpdateDevolutionPayload = {};
  if (dirtyFields.date) patch.date = data.date;
  if (dirtyFields.requester && data.requester) patch.requester = data.requester.value;
  if (dirtyFields.cost_center_id && data.cost_center_id) patch.cost_center_uuid = data.cost_center_id.value;
  if (dirtyFields.quantity) patch.quantity = Number(data.quantity);
  if (dirtyFields.amount) patch.amount = Number(data.amount);
  if (dirtyFields.stock_id && data.stock_id) patch.stock_uuid = data.stock_id.value;
  if (dirtyFields.origin_requisition) patch.origin_requisition_uuid = data.origin_requisition?.value ?? null;
  return patch;
}

/** "0042 · 10/12/2026 · Centro X" (partes ausentes saem). */
function baseLabel(ref: Pick<DevolutionOriginRequisitionRef, 'code' | 'date' | 'cost_center'>): string {
  return [ref.code, ref.date ? formatDate(ref.date, 'dd/MM/yyyy') : '', ref.cost_center?.description ?? '']
    .filter(Boolean)
    .join(' · ');
}

/** Rótulo da opção; com o modelo do saldo (ex.: "saldo a devolver: {available}"), o saldo entra entre parênteses. */
export function requisitionOptionLabel(item: DevolutionRequisitionOption, availableTemplate?: string): string {
  const base = baseLabel(item);
  if (!availableTemplate) return base;
  return `${base} (${availableTemplate.replace('{available}', String(item.available))})`;
}

export function requisitionToOption(item: DevolutionRequisitionOption, availableTemplate?: string): Option {
  return { label: requisitionOptionLabel(item, availableTemplate), value: item.uuid };
}

/** Opção do campo a partir do detalhe; sem origem, `null`. */
export function originRequisitionOption(ref: DevolutionOriginRequisitionRef | null | undefined): Option | null {
  return ref?.uuid ? { label: baseLabel(ref), value: ref.uuid } : null;
}
