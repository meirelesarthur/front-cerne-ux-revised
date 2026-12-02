// src/@types/v2/ServiceTypes/index.d.ts
// -----------------------------------------------------------------------------
// Tipos de serviço (ex-Operações) — contrato da API oficial (`GET /service-types`,
// `ServiceTypeResource`, esteira 115 de 25-26/11/2026). Escopo mínimo: só o que o
// Apontamento lê (lista para o seletor "Tipo de serviço"). O cadastro deste repo ainda é
// protótipo (`src/pages/CadastrosBase/TiposServico/**`) e estende estes campos com os
// parâmetros do Apontamento, que a API ainda não tem.
// -----------------------------------------------------------------------------

/** Item de `GET /service-types` (`ServiceTypeResource`). */
export interface ServiceTypeListItem {
  id: number;
  uuid: string;
  name: string;
  description: string | null;
  is_enabled: boolean;
  order: number;
  grouper_id: number | null;
  grouper_uuid?: string | null;
  grouper_name?: string | null;
}

/** Envelope paginado de `GET /service-types` (`ApiResponse::paginated()`). */
export interface ServiceTypesListEnvelope {
  success: boolean;
  message: string;
  data: ServiceTypeListItem[];
  errors?: Record<string, string[]> | null;
  meta?: {
    current_page?: number;
    last_page?: number;
    per_page?: number;
    total?: number;
  } | null;
}

/** Filtros aceitos por `GET /service-types` (`ServiceTypeFilterData`). */
export interface ServiceTypeFilterForm {
  search?: string;
  is_enabled?: 'true' | 'false';
  grouper_uuid?: string;
}
