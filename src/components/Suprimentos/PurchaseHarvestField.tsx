// src/components/Suprimentos/PurchaseHarvestField.tsx
// -----------------------------------------------------------------------------
// Safra da compra (29/12/2026, front oficial), opcional. Lista só as safras ativas
// cujo período inclui a data da compra (`harvestsForDate`, a mesma regra do
// simulador). Se a data muda e a safra escolhida deixa de valer, o campo se limpa.
// -----------------------------------------------------------------------------

import { useEffect, useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { Select } from '@/components/Form/Select';

import {
  fetchStandaloneOrderOptions,
  purchaseOrderEntityQueryKey,
} from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderEntity';
import { harvestsForDate } from '@/pages/Administrativo/OrdensCompra/prototype/purchaseHarvest';

import { useLanguage } from '@/hooks/useLanguage';

import type { Option } from '@/@types/option';

/** `yyyy-MM-dd` → `dd/MM/yyyy`, sem passar por fuso. */
function brDate(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

interface PurchaseHarvestFieldProps {
  /** Data da compra (`yyyy-MM-dd`): na Solicitação, a Data do Pedido. */
  purchaseDate: string | null;
  value: string | null;
  onChange: (uuid: string | null) => void;
  error?: string;
  name?: string;
  /** Só leitura: mostra a gravada e nunca limpa sozinho. */
  isDisabled?: boolean;
  /** Nome da safra gravada, para mostrar mesmo fora da lista (safra inativada). */
  selectedLabel?: string | null;
  isLoading?: boolean;
}

export function PurchaseHarvestField({
  purchaseDate,
  value,
  onChange,
  error,
  name = 'harvest_uuid',
  isDisabled = false,
  selectedLabel = null,
  isLoading = false,
}: PurchaseHarvestFieldProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.orderFlow.harvest;
  const query = useQuery({
    queryKey: [...purchaseOrderEntityQueryKey.list, 'options'],
    queryFn: fetchStandaloneOrderOptions,
  });

  const options = useMemo<Option<string>[]>(
    () =>
      harvestsForDate(query.data?.harvests ?? [], purchaseDate).map((harvest) => ({
        value: harvest.uuid,
        label: `${harvest.description} (${text.period
          .replace('{start}', brDate(harvest.start_date))
          .replace('{end}', brDate(harvest.end_date))})`,
      })),
    [query.data, purchaseDate, text.period]
  );

  // A data mudou e a safra escolhida não cobre mais a compra: limpa (só depois de a lista chegar).
  useEffect(() => {
    if (isDisabled) return;
    if (value && query.isSuccess && !options.some((option) => option.value === value)) onChange(null);
  }, [value, options, query.isSuccess, onChange, isDisabled]);

  const selected =
    options.find((option) => option.value === value) ??
    (value && selectedLabel ? { value, label: selectedLabel } : null);
  const isEmpty = !isDisabled && query.isSuccess && options.length === 0;

  return (
    <Select
      name={name}
      label={text.label}
      ariaLabel={text.label}
      tooltip={text.hint}
      placeholder={text.placeholder}
      options={options}
      value={selected}
      onChange={(option: Option<string> | null) => onChange(option?.value ?? null)}
      loading={isLoading || query.isLoading}
      isDisabled={isDisabled || !purchaseDate}
      helperText={isEmpty && purchaseDate ? text.noneForDate.replace('{date}', brDate(purchaseDate)) : undefined}
      error={error}
    />
  );
}
