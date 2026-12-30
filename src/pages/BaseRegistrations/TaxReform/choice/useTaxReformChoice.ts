// src/pages/BaseRegistrations/TaxReform/choice/useTaxReformChoice.ts
// -----------------------------------------------------------------------------
// Regras de escolha (OBFI5110; porte do front oficial, ajustes fiscais 18-21/12/2026) — leitura do par (com as
// Operações de regra própria). A chave começa por `queryKey.taxReform.list`: toda gravação das tabelas invalida esse
// prefixo, então as Operações se atualizam sozinhas. E o alcance da regra por CFOP, na confirmação da gravação.
// -----------------------------------------------------------------------------

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKey } from '@/constants/query-key';

import { getTaxReformCfopReach, getTaxReformChoice } from '@/services/v2/TaxReform/tax-reform-service';

import type { ChoicePair } from './choiceConfigs';

/** CFOP completo: quatro dígitos. */
export const CFOP_PATTERN = /^\d{4}$/;

export function useTaxReformChoice(pair: ChoicePair | null, enabled = true) {
  return useQuery({
    queryKey: [queryKey.taxReform.list, 'choice', pair],
    queryFn: () =>
      getTaxReformChoice({ cst_code: (pair as ChoicePair).cst, classification_code: (pair as ChoicePair).classification }),
    enabled: !!pair && enabled,
    refetchOnWindowFocus: false,
  });
}

// Alcance da regra por CFOP, antes de gravar: só consulta com o CFOP completo.
export function useTaxReformCfopReach(pair: ChoicePair, cfop: string) {
  return useQuery({
    queryKey: [queryKey.taxReform.list, 'cfop-reach', pair, cfop],
    queryFn: () => getTaxReformCfopReach({ cst_code: pair.cst, classification_code: pair.classification, cfop }),
    enabled: CFOP_PATTERN.test(cfop),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });
}
