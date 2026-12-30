// src/components/Suprimentos/RequestOperationSelect.tsx
// -----------------------------------------------------------------------------
// Seletor de Operação da Solicitação (29/12/2026, front oficial): o mesmo campo em
// Dados Gerais e em cada linha de item. A opção leva o `item_kind` do Tipo, que decide
// o formato do item. A Operação já gravada entra na lista mesmo quando foi inativada,
// para o registro antigo não abrir com o campo vazio.
// -----------------------------------------------------------------------------

import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { Select } from '@/components/Form/Select';

import {
  listOperationOptions,
  operationQueryKey,
  type OperationOption,
} from '@/pages/CadastrosBase/OperacoesFiscais/operationService';

import type { RequestOperationOption } from '@/@types/v2/RequestPurchases';

interface RequestOperationSelectProps {
  name: string;
  /** Nome do campo; na célula de tabela (`hideLabel`) vira só o nome acessível. */
  label: string;
  hideLabel?: boolean;
  placeholder?: string;
  tooltip?: string;
  value: RequestOperationOption | null;
  onChange: (option: RequestOperationOption | null) => void;
  isRequired?: boolean;
  isDisabled?: boolean;
  isClearable?: boolean;
  error?: string;
  /** Restringe a lista (ex.: atalho antigo do menu com `?tipo=`). */
  accepts?: (operation: OperationOption) => boolean;
}

export function RequestOperationSelect({
  name,
  label,
  hideLabel = false,
  placeholder,
  tooltip,
  value,
  onChange,
  isRequired,
  isDisabled,
  isClearable = false,
  error,
  accepts,
}: RequestOperationSelectProps) {
  const query = useQuery({
    queryKey: [operationQueryKey.options, 'entrada'],
    queryFn: () => listOperationOptions('entrada'),
    refetchOnWindowFocus: false,
  });

  const options = useMemo<RequestOperationOption[]>(() => {
    const listed = (query.data ?? [])
      .filter((operation) => !accepts || accepts(operation))
      .map((operation) => ({
        value: operation.uuid,
        label: operation.name,
        item_kind: operation.item_kind ?? null,
      }));
    return value && !listed.some((option) => option.value === value.value) ? [value, ...listed] : listed;
  }, [query.data, accepts, value]);

  return (
    <Select
      name={name}
      label={hideLabel ? undefined : label}
      ariaLabel={label}
      placeholder={placeholder}
      tooltip={tooltip}
      options={options}
      value={value}
      onChange={(option: RequestOperationOption | null) => onChange(option ?? null)}
      loading={query.isLoading && !value}
      isRequired={isRequired}
      isDisabled={isDisabled}
      noClearable={!isClearable}
      error={error}
    />
  );
}
