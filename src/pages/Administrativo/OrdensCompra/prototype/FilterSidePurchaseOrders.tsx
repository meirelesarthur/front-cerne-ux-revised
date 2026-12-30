// src/pages/Administrativo/OrdensCompra/prototype/FilterSidePurchaseOrders.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, novidades do front oficial) — filtro lateral da lista de
// Ordens: Fornecedor, Situação, Fazenda, Operação e período da data da ordem. As
// opções são as que existem nas ordens carregadas. Só vale ao aplicar; Cancelar
// volta ao que estava aplicado. Mesma casca de `FilterSideSolicitacao`.
// -----------------------------------------------------------------------------

import { type FormEvent, useEffect, useMemo, useState } from 'react';

import { Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { DateInput } from '@/components/DateInput';
import { FilterSide } from '@/components/FilterSide';
import { Form } from '@/components/Form';
import { Select } from '@/components/Form/Select';

import { useLanguage } from '@/hooks/useLanguage';

import { countPurchaseOrderFilters, type PurchaseOrderListFilter, type PurchaseOrderSummary } from './purchaseOrderEntity';

type Option = { label: string; value: string };

/** Opções únicas, em ordem alfabética. */
function uniqueOptions(entries: (Option | null)[]): Option[] {
  const byValue = new Map(entries.filter((entry): entry is Option => !!entry).map((entry) => [entry.value, entry]));
  return [...byValue.values()].sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
}

export interface FilterSidePurchaseOrdersProps {
  isOpen: boolean;
  onClose: () => void;
  orders: PurchaseOrderSummary[];
  filter: PurchaseOrderListFilter;
  onApply: (filter: PurchaseOrderListFilter) => void;
}

export function FilterSidePurchaseOrders({ isOpen, onClose, orders, filter, onApply }: FilterSidePurchaseOrdersProps) {
  const { languageGB } = useLanguage();
  const flow = languageGB.requestPurchases.requestPurchase.form.prototype.orderFlow;
  const text = flow.orderList;
  const [draft, setDraft] = useState<PurchaseOrderListFilter>(filter);

  // Ao abrir, volta ao que está aplicado (reagir a `filter` apagaria o que a pessoa está escolhendo).
  useEffect(() => {
    if (isOpen) setDraft(filter);
  }, [isOpen]);

  const options = useMemo(
    () => ({
      provider_uuid: uniqueOptions(orders.map((order) => ({ label: order.provider.name, value: order.provider.uuid }))),
      status_label: uniqueOptions(orders.map((order) => ({ label: order.status_label, value: order.status_label }))),
      farm_uuid: uniqueOptions(orders.map((order) => ({ label: order.farm.description, value: order.farm.uuid }))),
      operation_uuid: uniqueOptions(
        orders.map((order) => (order.operation ? { label: order.operation.name, value: order.operation.uuid } : null))
      ),
    }),
    [orders]
  );

  const selects: { key: keyof typeof options; label: string }[] = [
    { key: 'provider_uuid', label: text.filter.supplier },
    { key: 'status_label', label: text.filter.situation },
    { key: 'farm_uuid', label: text.filter.farm },
    { key: 'operation_uuid', label: text.filter.operation },
  ];

  return (
    <FilterSide isOpen={isOpen} onClose={onClose} languageGB={languageGB} filtersApplied={countPurchaseOrderFilters(filter)}>
      <Form
        noPadding
        formFilter
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          onApply(draft);
          onClose();
        }}
      >
        <Form.BodyFilter>
          <Text fontWeight="bold" color="brandColorText">
            {text.filterTitle}
          </Text>
          {selects.map(({ key, label }) => (
            <Select
              key={key}
              name={`order_filter_${key}`}
              label={label}
              options={options[key]}
              value={options[key].find((option) => option.value === draft[key]) ?? null}
              onChange={(option) => setDraft((current) => ({ ...current, [key]: option?.value ?? null }))}
            />
          ))}
          <DateInput
            label={flow.common.periodStart}
            value={draft.date_from ?? null}
            onChange={(date_from) => setDraft((current) => ({ ...current, date_from }))}
          />
          <DateInput
            label={flow.common.periodEnd}
            value={draft.date_to ?? null}
            onChange={(date_to) => setDraft((current) => ({ ...current, date_to }))}
          />
        </Form.BodyFilter>
        <Form.FooterFilter>
          <Button
            title={languageGB.defaltStrings.clearAllFilters}
            variant="ghost"
            p="0"
            color="semanticNeutral.900"
            height="4"
            marginTop="4"
            type="button"
            onClick={() => {
              setDraft({});
              onApply({});
            }}
          />
          <Button title={languageGB.defaltStrings.cancel} variant="secondary" type="button" onClick={onClose} />
          <Button title={languageGB.defaltStrings.applyFilters} type="submit" />
        </Form.FooterFilter>
      </Form>
    </FilterSide>
  );
}
