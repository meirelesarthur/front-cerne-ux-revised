// src/pages/CadastrosBase/OperacoesFiscais/financialCategories.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (02/12/2026, não portar) — categorias financeiras de DEMONSTRAÇÃO com a classificação
// Custeio/Investimento (D-21: a classificação nasce na categoria financeira e é herdada por quem a usa).
// Usadas como "Categoria financeira padrão" da Operação (opcional) e do Serviço (obrigatória).
//
// Só existem no simulador (`GET /prototype/financial-categories/options`, em
// `mocks/dev-api/handlers/fiscalOperationsDemo.ts`). Na API real, a categoria já tem `classification`
// (`N` não classificado, `C` CAPEX, `O` OPEX — `@/@types/v2/FinancialCategories`): Custeio = OPEX (`O`) e
// Investimento = CAPEX (`C`). Ao portar, ler de lá em vez deste caminho.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { Response } from '@/@types/response-api';

/** Classificação herdada da categoria financeira (D-21). */
export type FinancialClassification = 'custeio' | 'investimento';

export interface FinancialCategoryOption {
  uuid: string;
  name: string;
  classification: FinancialClassification;
}

export const FINANCIAL_CATEGORIES_PATH = '/prototype/financial-categories';

export const financialCategoryQueryKey = {
  options: 'prototype-financial-categories-options',
} as const;

export async function listFinancialCategoryOptions(): Promise<FinancialCategoryOption[]> {
  const { data } = await api.V2.get<Response<FinancialCategoryOption[]>>(`${FINANCIAL_CATEGORIES_PATH}/options`);
  return data.data ?? [];
}
