// src/pages/BaseRegistrations/IbsCbsDefaults/PairCodeSelect.tsx
// Seletor do CST e da classe tributária nos Parâmetros IBS/CBS (29/12/2026). A tela grava o uuid da cópia da empresa,
// e não o código; por isso não usa o `FiscalCodeSelect`, que grava o código. Mesma apresentação: "código — descrição",
// com busca. O valor já gravado que saiu da lista continua legível (`fallbackLabel`).
// Composição: `SelectCombobox` do formulário.

import { useMemo } from 'react';

import { SelectCombobox } from '@/components/Form/SelectCombobox';

import { useLanguage } from '@/hooks/useLanguage';

import { fiscalCodeLabel } from '@/utils/fiscalCodeRules';

import type { Option } from '@/@types/option';

export interface PairCodeEntry {
  value: string;
  code: string;
  description: string;
}

interface PairCodeSelectProps {
  name: string;
  label: string;
  entries: PairCodeEntry[];
  value: string | null;
  onChange: (uuid: string | null) => void;
  error?: string;
  hint?: string;
  isRequired?: boolean;
  disabled?: boolean;
  loading?: boolean;
  fallbackLabel?: string | null;
}

export function PairCodeSelect({ name, label, entries, value, onChange, error, hint, isRequired, disabled, loading, fallbackLabel }: PairCodeSelectProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.codeSelect;
  const options = useMemo<Option<string>[]>(
    () => entries.map((entry) => ({ value: entry.value, label: fiscalCodeLabel(entry) })),
    [entries]
  );
  const selected = value ? (options.find((option) => option.value === value) ?? { value, label: fallbackLabel ?? value }) : null;

  return (
    <SelectCombobox<string>
      name={name}
      label={label}
      options={options}
      value={selected}
      onChange={(option) => onChange(option?.value ?? null)}
      placeholder={text.placeholder}
      emptyLabel={text.empty}
      error={error}
      tooltip={hint}
      isRequired={isRequired}
      disabled={disabled}
      loading={loading}
    />
  );
}
