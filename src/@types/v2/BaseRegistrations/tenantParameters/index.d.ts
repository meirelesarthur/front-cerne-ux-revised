// src/@types/v2/BaseRegistrations/tenantParameters/index.d.ts
// -----------------------------------------------------------------------------
// Parametrizações do Tenant (TenantParameter — Cadastros Base / Gerais).
// Settings-form de registro único (D3/D5 do contrato) — SEM `uuid`, SEM
// listagem, SEM `/novo`/`/:id`. O "registro" é o CONJUNTO de parâmetros do
// tenant corrente (escopo real por `tenant_id`, gate de acesso por farm ativa
// — D1 do contrato).
//
// Hoje 1 campo (`calc_icms_desonerado`). Adicionar 1 campo novo = 1
// propriedade aqui + 1 no form + 1 no schema de validação
// (tenantParameters-schema.ts) + i18n.
// -----------------------------------------------------------------------------

import type { Option } from '@/@types/option';

/** Operação de referência (leitura) — `{uuid, code, description}` da API. */
export interface TenantParameterOperationRef {
  uuid: string;
  code: number | string | null;
  description: string | null;
}

// Objeto TIPADO de settings (D3 do contrato) — não key-value genérico.
export interface TenantParameterData {
  calc_icms_desonerado: boolean;
  /** Decisão "A" do dono (19/12/2026): Operação padrão do orçamento de venda (só leitura); `null` = sem padrão
   *  (ou a gravada deixou de ser de saída ativa). Opcional para tolerar a API anterior. */
  budget_default_operation?: TenantParameterOperationRef | null;
}

// Payload do PUT — `sometimes` por campo no backend. `budget_default_operation_uuid`: `null` limpa o padrão.
// UT-001227 (V-1): a tela "Parâmetros comerciais" envia SÓ `budget_default_operation_uuid` (o resto não muda).
export interface TenantParameterPayload {
  calc_icms_desonerado?: boolean;
  budget_default_operation_uuid?: string | null;
}

// Form (react-hook-form) — booleano representado como string 'true'/'false'
// para alimentar o Select Sim/Não, mesmo padrão de ProductGroupFormType.is_enabled.
export interface TenantParameterForm {
  calc_icms_desonerado: 'true' | 'false';
}
