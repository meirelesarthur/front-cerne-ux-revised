// src/pages/BaseRegistrations/IbsCbsDefaults/ibsCbsDefaultForm.ts
// -----------------------------------------------------------------------------
// Fatia 01-C — tradução entre a API (`IbsCbsDefault`/`IbsCbsDefaultPayload`, `FORMATO-01A.md`) e o formulário da tela
// "Parâmetros IBS/CBS". Funções puras, sem React. Regras do contrato 01 e do formato da API:
//   - cada documento é um booleano `calc_*`; `calc_rpa` nunca é enviado (a API recusa `true`);
//   - ordem de compra (contrato 3.5, FORMATO 4): `calc_purchase_order` só entra no envio quando a pessoa troca a
//     resposta; sem troca, a chave não vai e a API mantém o valor gravado;
//   - todos os documentos em "Não" é aceito, com aviso antes de salvar (`allDocumentsOff`);
//   - as chaves `legacy_*` e das Operações sempre vão (com `null` quando vazias).
// -----------------------------------------------------------------------------

import type {
  IbsCbsDefault,
  IbsCbsDefaultForm,
  IbsCbsDefaultPayload,
  IbsCbsOperationRef,
  IbsCbsOperationValue,
} from '@/@types/v2/IbsCbsDefaults';

export const EMPTY_FORM: IbsCbsDefaultForm = {
  nfe_out: false,
  nfe_in: false,
  nfe_in_own_only: false,
  cte: false,
  nfse: false,
  purchase_order: false,
  outbound_operation: null,
  inbound_operation: null,
  legacy_cst_uuid: null,
  legacy_classification_uuid: null,
  cst_uuid: null,
  classification_uuid: null,
};

export function operationValue(
  operation: IbsCbsOperationRef | null | undefined
): IbsCbsOperationValue | null {
  return operation
    ? { value: operation.uuid, label: `${operation.code} - ${operation.name}` }
    : null;
}

export function toForm(data: IbsCbsDefault | undefined): IbsCbsDefaultForm {
  if (!data) return EMPTY_FORM;
  return {
    nfe_out: !!data.calc_nfe_out,
    nfe_in: !!data.calc_nfe_in,
    nfe_in_own_only: !!data.calc_nfe_in_own_only,
    cte: !!data.calc_cte,
    nfse: !!data.calc_nfse,
    purchase_order: !!data.calc_purchase_order,
    outbound_operation: operationValue(data.outbound_operation),
    inbound_operation: operationValue(data.inbound_operation),
    legacy_cst_uuid: data.legacy_cst?.uuid ?? null,
    legacy_classification_uuid: data.legacy_classification?.uuid ?? null,
    cst_uuid: data.cst?.uuid ?? null,
    classification_uuid: data.classification?.uuid ?? null,
  };
}

// Todos os documentos em "Não" (a ordem de compra conta como documento).
export function allDocumentsOff(form: IbsCbsDefaultForm): boolean {
  return !(form.nfe_out || form.nfe_in || form.cte || form.nfse || form.purchase_order);
}

// `null` quando falta o par padrão (obrigatório; o formulário já barra antes). `loaded` é o estado lido da API: a
// ordem de compra só vai no envio se diferir dele.
export function toPayload(
  form: IbsCbsDefaultForm,
  reason: string,
  loaded: IbsCbsDefaultForm
): IbsCbsDefaultPayload | null {
  if (!form.cst_uuid || !form.classification_uuid) return null;
  const payload: IbsCbsDefaultPayload = {
    calc_nfe_out: form.nfe_out,
    calc_nfe_in: form.nfe_in,
    calc_nfe_in_own_only: form.nfe_in_own_only,
    calc_cte: form.cte,
    calc_nfse: form.nfse,
    cst_uuid: form.cst_uuid,
    classification_uuid: form.classification_uuid,
    // O par das notas antigas aceita vazio; CST sem classe é barrado no formulário e, se passar, a API recusa com a
    // mensagem no campo.
    legacy_cst_uuid: form.legacy_cst_uuid,
    legacy_classification_uuid: form.legacy_classification_uuid,
    outbound_operation_uuid: form.outbound_operation?.value ?? null,
    inbound_operation_uuid: form.inbound_operation?.value ?? null,
    reason,
  };
  if (form.purchase_order !== loaded.purchase_order) {
    payload.calc_purchase_order = form.purchase_order;
  }
  return payload;
}
