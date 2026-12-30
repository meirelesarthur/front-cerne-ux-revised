// src/pages/Administrativo/Devolucao/OriginRequisitionField.tsx
// -----------------------------------------------------------------------------
// Campo "Requisição de origem (opcional)" da devolução interna ao estoque
// (29/12/2026, front oficial), POR ITEM: `GET /devolutions/requisition-options`
// lista as linhas de requisição do PRODUTO com saldo a devolver, sem busca nem
// paginação. Por isso o campo só aparece com o produto escolhido e a busca é feita
// aqui, sobre o rótulo montado (código · data · centro de custo, com o saldo). Sem
// a rota (404), o campo não aparece.
// -----------------------------------------------------------------------------

import { useCallback } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type Control, Controller } from 'react-hook-form';

import { SelectAsyncPaginate } from '@/components/Form/SelectAsyncPaginate';

import { queryKey } from '@/constants/query-key';

import { listDevolutionRequisitionOptions } from '@/services/v2/Devolutions/devolution-service';

import type { ResponsePagination } from '@/@types/response-api';
import type { DevolutionRequisitionOption } from '@/@types/v2/Devolutions';

import { requisitionOptionLabel, requisitionToOption } from './devolutionPayload';

const STALE_MS = 60 * 1000;

const findParamsFromSearch = (search: string | { search: string }) => ({
  search: typeof search === 'string' ? search : search.search,
});

const isNotFoundError = (error: unknown): boolean =>
  (error as { response?: { status?: number } } | null)?.response?.status === 404;

export interface OriginRequisitionFieldProps {
  control: Control<any>;
  /** `origin_requisition` ou `items.{i}.origin_requisition`. */
  name: string;
  label: string;
  hint: string;
  /** Modelo do saldo (ex.: "saldo a devolver: {available}"). */
  availableTemplate: string;
  disabled?: boolean;
  /** Produto da linha: sem ele a API não lista, então o campo não aparece. */
  productUuid?: string | null;
}

export function OriginRequisitionField({
  control,
  name,
  label,
  hint,
  availableTemplate,
  disabled = false,
  productUuid,
}: OriginRequisitionFieldProps) {
  const queryClient = useQueryClient();

  const availability = useQuery({
    queryKey: [queryKey.devolutions.devolutions, 'requisition-options', productUuid],
    queryFn: () => listDevolutionRequisitionOptions(productUuid as string),
    enabled: !!productUuid,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: STALE_MS,
  });

  // Mesma chave da consulta acima: a lista reaproveita o resultado, sem segunda chamada.
  const service = useCallback(
    async (params: { search?: string }): Promise<ResponsePagination<DevolutionRequisitionOption[]>> => {
      const all = await queryClient.fetchQuery({
        queryKey: [queryKey.devolutions.devolutions, 'requisition-options', productUuid],
        queryFn: () => listDevolutionRequisitionOptions(productUuid as string),
        staleTime: STALE_MS,
      });
      const term = (params.search ?? '').trim().toLowerCase();
      const items = all.filter(
        (item) => !term || requisitionOptionLabel(item, availableTemplate).toLowerCase().includes(term)
      );
      return {
        success: true,
        data: {
          items,
          pagination: { total: items.length, count: items.length, per_page: items.length, current_page: 1, total_pages: 1 },
        },
      };
    },
    [productUuid, availableTemplate, queryClient]
  );

  if (!productUuid || availability.isLoading || isNotFoundError(availability.error)) return null;

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => (
        <SelectAsyncPaginate
          name={field.name}
          label={label}
          tooltip={hint}
          service={service as any}
          mapOptions={(item: DevolutionRequisitionOption) => requisitionToOption(item, availableTemplate)}
          findParams={findParamsFromSearch}
          value={field.value ?? null}
          onChange={(option: any) => field.onChange(option ?? null)}
          error={error?.message}
          cacheUniqs={[productUuid]}
          menuPortalTarget={document.body}
          menuPosition="fixed"
          isDisabled={disabled}
        />
      )}
    />
  );
}
