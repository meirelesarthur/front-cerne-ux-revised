// src/pages/CadastrosBase/ServicosAgricolas/serviceRules.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (02/12/2026, não portar) — regras PURAS do cadastro de Serviço (o antigo cadastro de
// Atividades), alinhadas à API oficial (`ServiceRequest`, esteira 115):
//   - um Tipo de serviço por Serviço (`service_type_uuid` único e obrigatório; um Tipo tem N Serviços);
//   - Valor/Hectare obrigatório e >= 0 (`vl_hectare`);
//   - Tipo de custo obrigatório: Custeio, Investimento ou À Definir (`type`, padrão À Definir);
//   - Nome obrigatório até 50 caracteres; Descrição até 50.
// Decisão do dono de 02/12/2026: Valor/Hectare e Tipo de custo voltam ao Serviço (tinham saído em 27/11).
// -----------------------------------------------------------------------------

import type { ServiceCostTypeSlug } from '@/@types/v2/Services';

/** Limites da API oficial (`ServiceRequest`): Nome 50, Descrição 50. */
export const SERVICE_LIMITS = { name: 50, description: 50 } as const;

export const SERVICE_COST_TYPES: ServiceCostTypeSlug[] = ['custeio', 'investimento', 'a_definir'];

/** Padrão do cadastro (default físico da coluna na API: À Definir). */
export const DEFAULT_SERVICE_COST_TYPE: ServiceCostTypeSlug = 'a_definir';

export function isServiceCostType(value: unknown): value is ServiceCostTypeSlug {
  return SERVICE_COST_TYPES.includes(value as ServiceCostTypeSlug);
}

export interface ServiceFormInput {
  name: string;
  description: string;
  vl_hectare: number | null;
  type: ServiceCostTypeSlug | '' | null;
  service_type_uuid: string | null;
}

export type ServiceFormError =
  | 'nameRequired'
  | 'nameMaxLength'
  | 'descriptionMaxLength'
  | 'serviceTypeRequired'
  | 'vlHectareRequired'
  | 'vlHectareNegative'
  | 'typeRequired';

/** Valida o Serviço como a API oficial; devolve os erros por campo (vazio = pode salvar). */
export function validateService(input: ServiceFormInput): Partial<Record<keyof ServiceFormInput, ServiceFormError>> {
  const errors: Partial<Record<keyof ServiceFormInput, ServiceFormError>> = {};
  const name = input.name.trim();
  if (!name) errors.name = 'nameRequired';
  else if (name.length > SERVICE_LIMITS.name) errors.name = 'nameMaxLength';
  if (input.description.trim().length > SERVICE_LIMITS.description) errors.description = 'descriptionMaxLength';
  if (!input.service_type_uuid) errors.service_type_uuid = 'serviceTypeRequired';
  if (input.vl_hectare === null || Number.isNaN(input.vl_hectare)) errors.vl_hectare = 'vlHectareRequired';
  else if (input.vl_hectare < 0) errors.vl_hectare = 'vlHectareNegative';
  if (!isServiceCostType(input.type)) errors.type = 'typeRequired';
  return errors;
}
