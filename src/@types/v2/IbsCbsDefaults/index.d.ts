// src/@types/v2/IbsCbsDefaults/index.d.ts
// -----------------------------------------------------------------------------
// Alinhamento ERP, fatia 01-C (CONTRATO-01) — "Parâmetros IBS/CBS" da empresa (equivalente à OBFI5140). Formas da
// API v1 conforme `FORMATO-01A.md` (envelope ApiResponse; tenant pelo `X-Farm-Id`; identificação por `uuid`):
//   GET /ibs-cbs-defaults          → IbsCbsDefault (sem linha: `configured = false`; nunca 404)
//   PUT /ibs-cbs-defaults          → IbsCbsDefault (estado completo, payload IbsCbsDefaultPayload)
//   GET /ibs-cbs-defaults/history  → FiscalHistoryEntry[] (paginado)
// A lista `calc_documents` saiu da API: cada documento é um booleano `calc_*`.
// -----------------------------------------------------------------------------

export interface IbsCbsCodeRef {
  uuid: string;
  code: string;
  description: string | null;
}

export interface IbsCbsOperationRef {
  uuid: string;
  code: number;
  name: string;
}

export interface IbsCbsDefault {
  /** `true` quando existe a linha E o par padrão está preenchido. */
  configured: boolean;
  calc_nfe_out: boolean;
  calc_nfe_in: boolean;
  /** Só tem efeito com `calc_nfe_in = true`. */
  calc_nfe_in_own_only: boolean;
  calc_cte: boolean;
  calc_nfse: boolean;
  /** Sempre `false`: a tela mostra "Não (ainda não disponível)", sem controle. */
  calc_rpa: boolean;
  /** Valor que a empresa tem hoje; a tela só o envia quando a pessoa o troca (FORMATO-01A, seção 4). */
  calc_purchase_order: boolean;
  outbound_operation: IbsCbsOperationRef | null;
  inbound_operation: IbsCbsOperationRef | null;
  /** Par das notas antigas (410/410031 no print do ERP). */
  legacy_cst: IbsCbsCodeRef | null;
  legacy_classification: IbsCbsCodeRef | null;
  /** Par padrão (último nível da escolha). */
  cst: IbsCbsCodeRef | null;
  classification: IbsCbsCodeRef | null;
  updated_by: { name: string } | null;
  updated_at: string | null;
  /** Igual a hoje; a tela nova não usa (sem seção recolhível nem selo "Ainda não obrigatório"). */
  obligation?: { mandatory: boolean; mandatoryFrom: string | null };
}

export interface IbsCbsDefaultPayload {
  calc_nfe_out: boolean;
  calc_nfe_in: boolean;
  calc_nfe_in_own_only: boolean;
  calc_cte: boolean;
  calc_nfse: boolean;
  /** Ausente = a API mantém o valor gravado. Só entra quando a pessoa troca a resposta. */
  calc_purchase_order?: boolean;
  cst_uuid: string;
  classification_uuid: string;
  /** A chave tem de existir; os dois vêm juntos ou os dois `null`. */
  legacy_cst_uuid: string | null;
  legacy_classification_uuid: string | null;
  outbound_operation_uuid: string | null;
  inbound_operation_uuid: string | null;
  reason: string;
}

/** Par CST × classe que vale hoje na cópia da empresa (de `GET /tax-reform/options/pairs`, `current=true`). */
export interface IbsCbsActivePair {
  cst: IbsCbsCodeRef;
  classification: IbsCbsCodeRef;
}

/** Operação escolhida no formulário (valor do `SelectAsyncPaginate`). */
export interface IbsCbsOperationValue {
  value: string;
  label: string;
}

/** Estado do formulário: cada pergunta do ERP é um booleano; RPA não existe aqui (fixo em Não). */
export interface IbsCbsDefaultForm {
  nfe_out: boolean;
  nfe_in: boolean;
  nfe_in_own_only: boolean;
  cte: boolean;
  nfse: boolean;
  /** Valor atual da empresa; só vai no envio se a pessoa o trocou (contrato 3.5). */
  purchase_order: boolean;
  outbound_operation: IbsCbsOperationValue | null;
  inbound_operation: IbsCbsOperationValue | null;
  legacy_cst_uuid: string | null;
  legacy_classification_uuid: string | null;
  cst_uuid: string | null;
  classification_uuid: string | null;
}

/** Uma gravação no histórico (`GET /ibs-cbs-defaults/history`). */
export interface IbsCbsDefaultHistoryEntry {
  uuid?: string;
  changes: { field: string; before: string | number | boolean | null; after: string | number | boolean | null }[];
  author: { name: string } | null;
  reason: string | null;
  created_at: string | null;
}
