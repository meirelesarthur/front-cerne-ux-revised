// src/@types/v2/Operations/operation-options.d.ts
// -----------------------------------------------------------------------------
// Lookup das Operações fiscais (`GET /fiscal-operations/options`), no contrato do front oficial (ajustes fiscais de
// 18–21/12/2026, decisão "A"). Arquivo próprio para não misturar com `index.d.ts` (as Operações agrícolas
// `/operations` deste front). Só o que o Orçamento e o CT-e usam:
//   - Orçamento: `direction=saida&is_active=true` (o seletor filtra serviço ↔ produto por `operation_type.is_service`);
//   - CT-e: `document=cte&is_active=true` (só Operações cujo Tipo é de frete).
// -----------------------------------------------------------------------------

export type OperationOptionDirection = 'entrada' | 'saida';

/** Documento que restringe as Operações usáveis (`document`; só as telas de documento mandam). */
export type OperationOptionDocument = 'cte' | 'nfe_in' | 'nfse' | 'nfe_out';

export interface OperationOption {
  uuid: string;
  /** Número da Operação (como no ERP); `null` quando a Operação não tem número. */
  code: number | null;
  name: string;
  direction: OperationOptionDirection | null;
  is_active: boolean;
  operation_type: {
    uuid: string;
    name: string;
    /** Tipo de serviço (característica "Serviço"). */
    is_service: boolean;
    /** Tipo de frete (característica "Frete"). */
    is_freight: boolean;
  } | null;
}

export interface OperationOptionsFilterForm {
  direction?: OperationOptionDirection;
  search?: string;
  is_active?: boolean;
  document?: OperationOptionDocument;
  limit?: number;
}
