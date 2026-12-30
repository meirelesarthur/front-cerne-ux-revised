// src/pages/BaseRegistrations/IbsCbsDefaults/useIbsCbsPairs.ts
// -----------------------------------------------------------------------------
// UT-001065 (R-A4, C-02) — pares CST × classe tributária com regra `active` vigente hoje, para o `PairCodeSelect`
// da tela "IBS/CBS padrão". O CST lista os códigos que têm ao menos um par; a classe lista só as que formam par
// com o CST escolhido (o PUT recusa par inexistente com `ibs_cbs_default.pair_not_found`, no campo da classe).
// Esteira 116, decisão 1: os pares são os da CÓPIA da empresa pela rota dos seletores (`listActiveIbsCbsPairs`, só os que
// valem hoje), e não mais os do catálogo global. Muda pouco: cache longo.
// -----------------------------------------------------------------------------

import { useCallback, useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { queryKey } from '@/constants/query-key';

import { listActiveIbsCbsPairs } from '@/services/v2/IbsCbsDefaults/ibs-cbs-default-service';

import type { PairCodeEntry } from './PairCodeSelect';

const LONG_STALE = 30 * 60 * 1000;

export function useIbsCbsPairs(enabled = true) {
  const pairsQuery = useQuery({
    queryKey: [queryKey.ibsCbsDefaults.pairs],
    queryFn: listActiveIbsCbsPairs,
    enabled,
    staleTime: LONG_STALE,
    refetchOnWindowFocus: false,
  });

  const pairs = useMemo(() => pairsQuery.data?.items ?? [], [pairsQuery.data]);
  const copyNotReady = pairsQuery.data?.copyReady === false;

  const cstEntries = useMemo<PairCodeEntry[]>(() => {
    const seen = new Set<string>();
    return pairs
      .filter((pair) => {
        if (seen.has(pair.cst.uuid)) return false;
        seen.add(pair.cst.uuid);
        return true;
      })
      .map((pair) => ({
        value: pair.cst.uuid,
        code: pair.cst.code,
        description: pair.cst.description ?? '',
      }))
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [pairs]);

  const classificationEntries = useCallback(
    (cstUuid: string | null): PairCodeEntry[] => {
      if (!cstUuid) return [];
      return pairs
        .filter((pair) => pair.cst.uuid === cstUuid)
        .map((pair) => ({
          value: pair.classification.uuid,
          code: pair.classification.code,
          description: pair.classification.description ?? '',
        }))
        .sort((a, b) => a.code.localeCompare(b.code));
    },
    [pairs]
  );

  const hasPair = useCallback(
    (cstUuid: string | null, classificationUuid: string | null) =>
      !!cstUuid &&
      !!classificationUuid &&
      pairs.some(
        (pair) => pair.cst.uuid === cstUuid && pair.classification.uuid === classificationUuid
      ),
    [pairs]
  );

  return {
    cstEntries,
    classificationEntries,
    hasPair,
    loading: pairsQuery.isLoading,
    isError: pairsQuery.isError,
    refetch: pairsQuery.refetch,
    /** Cópia da empresa ainda não pronta (`meta.copy_ready=false`): mensagem própria, no lugar de "sem pares". */
    copyNotReady,
    empty: pairsQuery.isSuccess && pairs.length === 0 && !copyNotReady,
  };
}
