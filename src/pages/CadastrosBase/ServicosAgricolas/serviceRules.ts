// src/pages/CadastrosBase/ServicosAgricolas/serviceRules.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (02/12/2026, não portar) — regras PURAS do cadastro de Serviço (o antigo cadastro de
// Atividades), alinhadas à API oficial (`ServiceRequest`, esteira 115):
//   - um Tipo de serviço por Serviço (`service_type_uuid` único e obrigatório; um Tipo tem N Serviços);
//   - Valor/Hectare obrigatório e >= 0 (`vl_hectare`);
//   - Nome obrigatório até 50 caracteres; Descrição até 50.
// Decisão do dono de 02/12/2026 (D-21, uma fonte só): ~~Tipo de custo (Custeio, Investimento, À Definir)~~
// sai do Serviço e entra a "Categoria financeira padrão" (obrigatória); a classificação Custeio ou
// Investimento é HERDADA da categoria. Para a API de hoje, o `type` do payload é derivado dela
// (`serviceCostTypeFromClassification`); proposta: `services.type` só leitura e depois removido.
// -----------------------------------------------------------------------------

import type { ServiceCostTypeSlug } from '@/@types/v2/Services';

import type { FinancialClassification } from '../OperacoesFiscais/financialCategories';

/** Limites da API oficial (`ServiceRequest`): Nome 50, Descrição 50. */
export const SERVICE_LIMITS = { name: 50, description: 50 } as const;

/** Valor físico de `services.type` na API (`ServiceCostType`): 1 Custeio, 2 Investimento, 3 À Definir. */
export const SERVICE_COST_TYPE_CODE: Record<ServiceCostTypeSlug, 1 | 2 | 3> = {
  custeio: 1,
  investimento: 2,
  a_definir: 3,
};

/**
 * `type` do Serviço derivado da classificação da categoria (D-21): Custeio → `custeio` (1), Investimento →
 * `investimento` (2). Sem categoria (só dado antigo) → `a_definir` (3), que a tela mostra como "Não
 * classificado". A API recebe o slug (`ServiceRequest` valida por `ServiceCostType::slug()`).
 */
export function serviceCostTypeFromClassification(
  classification: FinancialClassification | null | undefined
): ServiceCostTypeSlug {
  if (classification === 'custeio') return 'custeio';
  if (classification === 'investimento') return 'investimento';
  return 'a_definir';
}

export interface ServiceFormInput {
  name: string;
  description: string;
  vl_hectare: number | null;
  /** Categoria financeira padrão (obrigatória; D-21). */
  financial_category_uuid: string | null;
  service_type_uuid: string | null;
}

export type ServiceFormError =
  | 'nameRequired'
  | 'nameMaxLength'
  | 'descriptionMaxLength'
  | 'serviceTypeRequired'
  | 'vlHectareRequired'
  | 'vlHectareNegative'
  | 'financialCategoryRequired';

/** Valida o Serviço como a API oficial (mais a categoria); devolve os erros por campo (vazio = pode salvar). */
export function validateService(input: ServiceFormInput): Partial<Record<keyof ServiceFormInput, ServiceFormError>> {
  const errors: Partial<Record<keyof ServiceFormInput, ServiceFormError>> = {};
  const name = input.name.trim();
  if (!name) errors.name = 'nameRequired';
  else if (name.length > SERVICE_LIMITS.name) errors.name = 'nameMaxLength';
  if (input.description.trim().length > SERVICE_LIMITS.description) errors.description = 'descriptionMaxLength';
  if (!input.service_type_uuid) errors.service_type_uuid = 'serviceTypeRequired';
  if (input.vl_hectare === null || Number.isNaN(input.vl_hectare)) errors.vl_hectare = 'vlHectareRequired';
  else if (input.vl_hectare < 0) errors.vl_hectare = 'vlHectareNegative';
  if (!input.financial_category_uuid) errors.financial_category_uuid = 'financialCategoryRequired';
  return errors;
}
