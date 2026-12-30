// src/pages/Administrativo/Cotacoes/prototype/FilterSideQuotations.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, front oficial) — filtro lateral da lista de Cotações:
// Fazenda, Operação, Comprador e período da data da cotação. As opções são as que
// existem nas cotações carregadas. Só vale ao aplicar; Cancelar volta ao que
// estava aplicado. Mesmo desenho do filtro da lista de Ordens.
// -----------------------------------------------------------------------------

import { type FormEvent, useEffect, useMemo, useState } from 'react';

import { Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { DateInput } from '@/components/DateInput';
import { FilterSide } from '@/components/FilterSide';
import { Form } from '@/components/Form';
import { Select } from '@/components/Form/Select';

import { useLanguage } from '@/hooks/useLanguage';

import type { QuotationEntitySummary } from './quotationEntity';
import { countQuotationFilters, type QuotationListFilters } from './quotationEntityRules';

type Option = { label: string; value: string };

/** Opções únicas, em ordem alfabética. */
function uniqueOptions(entries: (Option | null)[]): Option[] {
  const byValue = new Map(entries.filter((entry): entry is Option => !!entry).map((entry) => [entry.value, entry]));
  return [...byValue.values()].sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
}

interface FilterSideQuotationsProps {
  isOpen: boolean;
  onClose: () => void;
  quotations: QuotationEntitySummary[];
  filters: QuotationListFilters;
  onApply: (filters: QuotationListFilters) => void;
}

export function FilterSideQuotations({ isOpen, onClose, quotations, filters, onApply }: FilterSideQuotationsProps) {
  const { languageGB } = useLanguage();
  const prototype = languageGB.requestPurchases.requestPurchase.form.prototype;
  const text = prototype.quotationFlow.list;
  const columns = prototype.quotationEntity.columns;
  const [draft, setDraft] = useState<QuotationListFilters>(filters);

  // Ao abrir, volta ao que está aplicado (reagir a `filters` apagaria o que a pessoa está escolhendo).
  useEffect(() => {
    if (isOpen) setDraft(filters);
  }, [isOpen]);

  const options = useMemo(
    () => ({
      farm: uniqueOptions(quotations.map((row) => ({ label: row.farm.description, value: row.farm.uuid }))),
      operation: uniqueOptions(
        quotations.map((row) => (row.operation ? { label: row.operation.name, value: row.operation.uuid } : null))
      ),
      buyer: uniqueOptions(
        quotations.map((row) => (row.buyer ? { label: row.buyer.name, value: row.buyer.uuid } : null))
      ),
    }),
    [quotations]
  );

  const selects: { key: keyof typeof options; label: string }[] = [
    { key: 'farm', label: text.filterFarm },
    { key: 'operation', label: columns.operation },
    { key: 'buyer', label: columns.buyer },
  ];

  return (
    <FilterSide isOpen={isOpen} onClose={onClose} languageGB={languageGB} filtersApplied={countQuotationFilters(filters)}>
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
            {prototype.quotationEntity.listTitle}
          </Text>
          {selects.map(({ key, label }) => (
            <Select
              key={key}
              name={`quotation_filter_${key}`}
              label={label}
              placeholder={text.all}
              options={options[key]}
              value={options[key].find((option) => option.value === draft[key]) ?? null}
              onChange={(option) => setDraft((current) => ({ ...current, [key]: option?.value ?? null }))}
            />
          ))}
          <DateInput
            label={text.filterFrom}
            value={draft.from ?? null}
            onChange={(from) => setDraft((current) => ({ ...current, from: from ?? undefined }))}
          />
          <DateInput
            label={text.filterTo}
            value={draft.to ?? null}
            onChange={(to) => setDraft((current) => ({ ...current, to: to ?? undefined }))}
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
