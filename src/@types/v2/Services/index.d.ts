// src/@types/v2/Services/index.d.ts
// -----------------------------------------------------------------------------
// Serviços (ex-Atividades) — contrato da API oficial (`GET /services`, `ServiceResource`,
// esteira 115 de 25-26/11/2026). Cada Serviço tem UM Tipo de serviço (`service_type_uuid`,
// obrigatório; relação 1:N, UT-001008). Escopo mínimo: só o que o Apontamento lê (lista para
// o seletor "Serviço", filtrada pelo Tipo de serviço escolhido).
// -----------------------------------------------------------------------------

/** Tipo de custo do Serviço (`ServiceCostType::slug()`): Custeio, Investimento ou À Definir. */
export type ServiceCostTypeSlug = 'custeio' | 'investimento' | 'a_definir';

/** Tipo de serviço resumido, embutido no Serviço. */
export interface ServiceTypeSummary {
  uuid: string;
  name: string;
}

/** Item de `GET /services` (`ServiceResource`). */
export interface ServiceListItem {
  uuid: string;
  name: string;
  description: string | null;
  is_enabled: boolean;
  vl_hectare: number;
  type: ServiceCostTypeSlug;
  type_label: string;
  service_type_uuid: string | null;
  service_type: ServiceTypeSummary | null;
  created_at?: string | null;
  updated_at?: string | null;
}

/** Envelope paginado de `GET /services` (`ApiResponse::paginated()`). */
export interface ServicesListEnvelope {
  success: boolean;
  message: string;
  data: ServiceListItem[];
  errors?: Record<string, string[]> | null;
  meta?: {
    current_page?: number;
    last_page?: number;
    per_page?: number;
    total?: number;
  } | null;
}

/** Filtros aceitos por `GET /services` (`ServiceFilterData`). */
export interface ServiceFilterForm {
  search?: string;
  type?: ServiceCostTypeSlug;
  is_enabled?: 'true' | 'false';
  service_type_uuid?: string;
}
