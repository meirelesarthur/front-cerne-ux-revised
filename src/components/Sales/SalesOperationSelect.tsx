// src/components/Sales/SalesOperationSelect.tsx
// -----------------------------------------------------------------------------
// Seletor de Operação dos documentos de venda (orçamento e Pedido; cabeçalho e item). Nasceu como
// `BudgetOperationSelect` (decisão "A" do dono, 19/12/2026) e passou para cá em 29/12/2026, como no front oficial.
// Wrapper fino sobre `SelectAsyncPaginate`, com o filtro FIXO de saída e ativas (`BUDGET_OPERATION_FILTER`,
// `GET /fiscal-operations/options`). No item, `productIsService` deixa só as Operações compatíveis com o produto
// (Tipo de serviço ↔ produto de tipo fiscal `servico`). Rótulo `"{code} - {name}"`; valor = `uuid`.
// -----------------------------------------------------------------------------

import { useCallback } from 'react';

import {
  BUDGET_OPERATION_FILTER,
  type BudgetOperationOption,
  mapBudgetOperationOption,
  operationFitsProduct,
} from '@/pages/Operacional/Budget/budget-operation';

import { SelectAsyncPaginate } from '@/components/Form/SelectAsyncPaginate';

import { listOperationOptionsPaginated } from '@/services/v2/Operations/operation-options-service';

import type { PaginationQueryParams } from '@/@types/pagination';

export interface SalesOperationSelectProps {
  name: string;
  /** Sem rótulo visível (célula da tabela de itens): só `ariaLabel`. */
  label?: string;
  ariaLabel: string;
  value: BudgetOperationOption | null | undefined;
  onChange: (option: BudgetOperationOption | null) => void;
  error?: string;
  disabled?: boolean;
  isRequired?: boolean;
  isClearable?: boolean;
  placeholder?: string;
  tooltip?: string;
  /** Produto do item é de serviço (`null`/ausente = não filtra). */
  productIsService?: boolean | null;
}

export function SalesOperationSelect({
  name,
  label,
  ariaLabel,
  value,
  onChange,
  error,
  disabled,
  isRequired,
  isClearable,
  placeholder,
  tooltip,
  productIsService,
}: SalesOperationSelectProps) {
  // Lista de saída/ativas, só as compatíveis com o produto do item.
  const service = useCallback(
    async (params: PaginationQueryParams) => {
      const response = await listOperationOptionsPaginated(params);
      const items = response.data.items.filter((item) =>
        operationFitsProduct(!!item.operation_type?.is_service, productIsService)
      );
      return {
        ...response,
        data: {
          items,
          pagination: { ...response.data.pagination, total: items.length, count: items.length },
        },
      };
    },
    [productIsService]
  );

  return (
    <SelectAsyncPaginate
      name={name}
      label={label}
      aria-label={ariaLabel}
      placeholder={placeholder}
      service={service}
      pageSize={1000}
      findParams={(search: string | { search: string }) => ({
        ...BUDGET_OPERATION_FILTER,
        search: typeof search === 'string' ? search : search.search,
      })}
      mapOptions={mapBudgetOperationOption}
      value={(value ?? null) as never}
      onChange={(option: unknown) => onChange((option as BudgetOperationOption | null) ?? null)}
      error={error}
      isRequired={isRequired}
      isDisabled={disabled}
      isClearable={isClearable ?? false}
      tooltip={tooltip}
      cacheUniqs={[productIsService ?? 'all']}
      menuPortalTarget={document.body}
      menuPosition="fixed"
    />
  );
}

export default SalesOperationSelect;
