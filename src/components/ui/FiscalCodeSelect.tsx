// src/components/ui/FiscalCodeSelect.tsx
// C-02 — Seletor de código fiscal (ESP-01 e ESP-02; onda F1 da fila fiscal, 02/12/2026). Escolhe CFOP,
// situação tributária, NCM, CEST, origem, finalidade da NF-e ou UF sem decorar código: busca pelo código ou
// pela descrição e mostra só o que vale para o contexto (direção e destino no CFOP, regime do emissor na
// situação tributária) e está em vigência. Código nunca aparece sem descrição; nunca há texto livre (ESP-02,
// regras 2 a 4). Um código já gravado que saiu de vigência continua legível, com descrição, e o campo diz por
// que precisa ser trocado. Portável: a lista chega pronta (`entries`, da fonte única de catálogos).
//
// Composição: `SelectCombobox` do formulário (busca no cliente sobre a lista carregada).
// Estados: normal, foco, erro (do formulário ou do próprio código), desabilitado, carregando, sem resultado.

import { useMemo } from 'react';

import { SelectCombobox } from '@/components/Form/SelectCombobox';

import { useLanguage } from '@/hooks/useLanguage';

import {
  describeFiscalCode,
  type FiscalCodeContext,
  type FiscalCodeEntry,
  type FiscalCodeKind,
  fiscalCodeLabel,
  fiscalCodeProblem,
  selectableFiscalCodes,
  todayYmd,
} from '@/utils/fiscalCodeRules';

import type { Option } from '@/@types/option';

export interface FiscalCodeSelectProps {
  name: string;
  label?: string;
  kind: FiscalCodeKind;
  /** A lista oficial (fonte única); o seletor filtra pelo contexto e pela vigência. */
  entries: FiscalCodeEntry[];
  context?: FiscalCodeContext;
  /** Código gravado (ou `null`). */
  value: string | null;
  onChange: (code: string | null) => void;
  /** Erro do formulário; sem ele, o próprio seletor acusa código fora da lista, de vigência ou do contexto. */
  error?: string;
  /** Ajuda do campo (C-07): o que é, quando usar e o que acontece se mudar. */
  hint?: string;
  isRequired?: boolean;
  disabled?: boolean;
  loading?: boolean;
  /**
   * Onda F5 (03/12/2026, aditivo): códigos de cenário que o sistema não emite (ex.: substituição tributária). Continuam
   * na lista, com o selo (`unavailableLabel`) ao lado da descrição, e, escolhidos, o campo mostra `unavailableError`
   * — a tela explica e bloqueia (C-16; nunca só um item que some). Sem a prop, como antes.
   */
  unavailableCodes?: readonly string[];
  unavailableLabel?: string;
  unavailableError?: string;
}

/** AAAA-MM-DD → DD/MM/AAAA. */
const ymdToBr = (ymd: string | null | undefined) => (ymd ? ymd.split('-').reverse().join('/') : '');

export function FiscalCodeSelect({
  name,
  label,
  kind,
  entries,
  context = {},
  value,
  onChange,
  error,
  hint,
  isRequired,
  disabled,
  loading,
  unavailableCodes,
  unavailableLabel,
  unavailableError,
}: FiscalCodeSelectProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.codeSelect;
  const on = context.on ?? todayYmd();
  const { direction, scope, regime } = context;
  const unavailableKey = (unavailableCodes ?? []).join('|');

  const options: Option<string>[] = useMemo(() => {
    const unavailable = new Set(unavailableKey ? unavailableKey.split('|') : []);
    return selectableFiscalCodes(entries, kind, { direction, scope, regime, on }).map((entry) => ({
      value: entry.code,
      label:
        unavailable.has(entry.code) && unavailableLabel ? `${fiscalCodeLabel(entry)} · ${unavailableLabel}` : fiscalCodeLabel(entry),
    }));
  }, [entries, kind, direction, scope, regime, on, unavailableKey, unavailableLabel]);

  const current = describeFiscalCode(entries, kind, value, on);
  const isUnavailable = !!value && (unavailableCodes ?? []).includes(value);
  const selected: Option<string> | null = value
    ? {
        value,
        label: current
          ? isUnavailable && unavailableLabel
            ? `${fiscalCodeLabel(current.entry)} · ${unavailableLabel}`
            : fiscalCodeLabel(current.entry)
          : value,
      }
    : null;
  const problem = value && !loading ? fiscalCodeProblem(current?.entry, { direction, scope, regime, on }) : null;
  const problemText = problem
    ? text.problems[problem].replace('{date}', ymdToBr(current?.entry.valid_until))
    : isUnavailable
      ? unavailableError
      : undefined;

  return (
    <SelectCombobox<string>
      name={name}
      label={label}
      options={options}
      value={selected}
      onChange={(option) => onChange(option?.value ?? null)}
      placeholder={text.placeholder}
      emptyLabel={text.empty}
      error={error ?? problemText}
      tooltip={hint}
      isRequired={isRequired}
      disabled={disabled}
      loading={loading}
    />
  );
}

export default FiscalCodeSelect;
