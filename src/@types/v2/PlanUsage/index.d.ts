// src/@types/v2/PlanUsage/index.d.ts
// -----------------------------------------------------------------------------
// Consumo do plano do contratante (UT-000889): bloco `usage` de
// `GET /api/v1/subscription` (permissão `subscription_view`). `limit = null` =
// sem limite naquela medida. Hectares = só área de CULTURA do contratante
// inteiro; cabeças = animais ativos. Tipo próprio (leitura enxuta do `usage`);
// a tela "Minha assinatura" (F4) pode reaproveitar.
// -----------------------------------------------------------------------------

export interface PlanResourceUsage {
  limit: number | null;
  used: number;
}

export interface PlanUsage {
  ha: PlanResourceUsage;
  animals: PlanResourceUsage;
  /** Usuários ativos × limite (T889-1). Opcional: API antiga não envia. `limit = null` = sem limite. */
  seats?: PlanResourceUsage | null;
}

export interface PlanUsageEnvelope {
  success: boolean;
  message: string | null;
  data: { usage?: PlanUsage | null } | null;
}
