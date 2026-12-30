// src/pages/BaseRegistrations/TaxReform/shared/useTaxReform.ts
// -----------------------------------------------------------------------------
// Tabelas da reforma (porte do front oficial, ajustes fiscais 18-21/12/2026) — leitura e gravação com TanStack Query.
// Chaves estáveis (`queryKey.taxReform.*`); toda gravação invalida lista, resumo, histórico e comparação (o filtro "O
// padrão mudou (n)" e as contagens vêm de lá). O histórico (de uma linha ou da tabela) é paginado: "Carregar mais".
// -----------------------------------------------------------------------------

import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKey } from '@/constants/query-key';

import {
  adoptAllTaxReformDefaults,
  adoptTaxReformDefault,
  checkTaxReformRow,
  createTaxReformRow,
  getTaxReformDiff,
  getTaxReformSummary,
  linkTaxReformClassCst,
  listTaxReformHistory,
  listTaxReformRowHistory,
  listTaxReformRows,
  restoreTaxReformChange,
  setTaxReformRowStatus,
  unlinkTaxReformClassCst,
  updateTaxReformRow,
} from '@/services/v2/TaxReform/tax-reform-service';

import type { TaxReformListParams, TaxReformPayload, TaxReformResource, TaxReformStatus } from '@/@types/v2/TaxReform';

export function useTaxReformList(resource: TaxReformResource, params: TaxReformListParams, enabled = true) {
  return useQuery({
    queryKey: [queryKey.taxReform.list, resource, params],
    queryFn: () => listTaxReformRows(resource, params),
    enabled,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });
}

export function useTaxReformSummary(enabled = true) {
  return useQuery({
    queryKey: [queryKey.taxReform.summary],
    queryFn: getTaxReformSummary,
    enabled,
    refetchOnWindowFocus: false,
  });
}

export function useTaxReformDiff(resource: TaxReformResource, uuid: string | null) {
  return useQuery({
    queryKey: [queryKey.taxReform.diff, resource, uuid],
    queryFn: () => getTaxReformDiff(resource, uuid as string),
    enabled: !!uuid,
    refetchOnWindowFocus: false,
  });
}

// Histórico paginado: de uma linha (`rowUuid`) ou da tabela inteira.
export function useTaxReformHistory(resource: TaxReformResource, rowUuid: string | null = null) {
  return useInfiniteQuery({
    queryKey: [queryKey.taxReform.history, resource, rowUuid],
    queryFn: ({ pageParam }) =>
      rowUuid ? listTaxReformRowHistory(resource, rowUuid, pageParam) : listTaxReformHistory({ resource, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last, all) => (all.length < last.lastPage ? all.length + 1 : undefined),
    refetchOnWindowFocus: false,
  });
}

// Confere sem gravar (avisos de dado da lei, empate, alcance).
export function useTaxReformCheck(resource: TaxReformResource) {
  return useMutation({
    mutationFn: (variables: { payload: TaxReformPayload; uuid?: string }) =>
      checkTaxReformRow(resource, variables.payload, variables.uuid),
  });
}

export function useTaxReformMutations(resource: TaxReformResource) {
  const queryClient = useQueryClient();

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: [queryKey.taxReform.list] }),
      queryClient.invalidateQueries({ queryKey: [queryKey.taxReform.summary] }),
      queryClient.invalidateQueries({ queryKey: [queryKey.taxReform.history] }),
      queryClient.invalidateQueries({ queryKey: [queryKey.taxReform.diff] }),
    ]);
  };

  const create = useMutation({
    mutationFn: (payload: TaxReformPayload) => createTaxReformRow(resource, payload),
    onSuccess: refresh,
  });
  const update = useMutation({
    mutationFn: (variables: { uuid: string; payload: TaxReformPayload }) =>
      updateTaxReformRow(resource, variables.uuid, variables.payload),
    onSuccess: refresh,
  });
  const setStatus = useMutation({
    mutationFn: (variables: { uuid: string; status: TaxReformStatus; reason: string }) =>
      setTaxReformRowStatus(resource, variables.uuid, { status: variables.status, reason: variables.reason }),
    onSuccess: refresh,
  });
  const adoptOne = useMutation({
    mutationFn: (variables: { uuid: string; reason: string }) => adoptTaxReformDefault(resource, variables.uuid, variables.reason),
    onSuccess: refresh,
  });
  const adoptAll = useMutation({
    mutationFn: (variables: { reason: string; uuids?: string[] }) =>
      adoptAllTaxReformDefaults(resource, variables.reason, variables.uuids),
    onSuccess: refresh,
  });
  const linkCst = useMutation({
    mutationFn: (variables: { classUuid: string; cst_code: string; valid_from: string; reason: string }) =>
      linkTaxReformClassCst(variables.classUuid, {
        cst_code: variables.cst_code,
        valid_from: variables.valid_from,
        reason: variables.reason,
      }),
    onSuccess: refresh,
  });
  // Decisão do dono 19/12 ("A") + ajuste 21/12: desligar exclui as regras do par criadas pela empresa e inativa as que
  // vieram do padrão da GB (só se o par não estiver em uso).
  const unlinkCst = useMutation({
    mutationFn: (variables: { classUuid: string; cst_code: string; reason: string }) =>
      unlinkTaxReformClassCst(variables.classUuid, variables.cst_code, variables.reason),
    onSuccess: refresh,
  });

  const restore = useMutation({
    mutationFn: (variables: { changeUuid: string; reason: string }) =>
      restoreTaxReformChange(variables.changeUuid, variables.reason),
    onSuccess: refresh,
  });

  return { create, update, setStatus, adoptOne, adoptAll, linkCst, unlinkCst, restore };
}
