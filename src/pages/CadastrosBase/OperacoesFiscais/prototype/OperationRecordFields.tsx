// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationRecordFields.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026; não portar enquanto a API não existir) — os campos da ficha da Operação (igual à do
// front oficial) descritos UMA vez e desenhados em leitura (`DetailGrid`) ou em edição (`ToggleRow`, `Select`,
// `FiscalCodeSelect`, `PercentInput`). Assim leitura e edição têm os mesmos campos, nomes e posição.
// Campo que o Cerne ainda não usa leva a frase só na dica (`notUsed`).
// -----------------------------------------------------------------------------

import { Box, SimpleGrid, type SimpleGridProps } from '@chakra-ui/react';

import { DetailGrid } from '@/components/Form/DetailGrid';
import { PercentInput } from '@/components/Form/PercentInput';
import { Select } from '@/components/Form/Select';
import { FiscalCodeSelect } from '@/components/ui/FiscalCodeSelect';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';

import type { FiscalCodeContext, FiscalCodeEntry, FiscalCodeKind } from '@/utils/fiscalCodeRules';

import type { Option } from '@/@types/option';

import { codeText } from './OperationDetailView';

interface BaseField {
  key: string;
  label: string;
  hint?: string;
  /** O Cerne guarda, mas ainda não usa: a frase entra na dica. */
  notUsed?: boolean;
  error?: string;
}

export type RecordField = BaseField &
  (
    | { kind: 'toggle'; value: boolean; onChange?: (value: boolean) => void }
    | {
        kind: 'option';
        value: string | null;
        options: Option[];
        onChange?: (value: string | null) => void;
        placeholder?: string;
        /** Pode ficar vazio. */
        clearable?: boolean;
        required?: boolean;
        disabled?: boolean;
        loading?: boolean;
      }
    | {
        kind: 'code';
        codeKind: FiscalCodeKind;
        value: string | null;
        onChange?: (value: string | null) => void;
        context?: FiscalCodeContext;
        required?: boolean;
        unavailableCodes?: readonly string[];
        /** Em leitura, quando o campo está vazio (ex.: "Vale 6107"). */
        emptyText?: string;
      }
    | { kind: 'percent'; value: number | null; onChange?: (value: number | null) => void }
  );

export interface RecordFieldGridProps {
  editing: boolean;
  fields: RecordField[];
  entries: FiscalCodeEntry[];
  entriesLoading?: boolean;
  columns?: SimpleGridProps['columns'];
}

const DEFAULT_COLUMNS = { base: 1, md: 2, lg: 4 } as const;

export function RecordFieldGrid({ editing, fields, entries, entriesLoading, columns = DEFAULT_COLUMNS }: RecordFieldGridProps) {
  const { languageGB } = useLanguage();
  const shared = languageGB.operationFiscal;
  const none = languageGB.operationFiscalDetail.empty.value;
  const T = languageGB.operationRecord;
  const hintOf = (field: RecordField) => [field.hint, field.notUsed ? T.notUsed : undefined].filter(Boolean).join(' ') || undefined;

  const readable = (field: RecordField): string => {
    if (field.kind === 'toggle') return field.value ? shared.historyValues.yes : shared.historyValues.no;
    if (field.kind === 'percent') return field.value === null ? none : `${String(field.value).replace('.', ',')}%`;
    if (field.kind === 'code') return codeText(entries, field.codeKind, field.value, field.emptyText ?? none);
    return field.options.find((option) => String(option.value) === String(field.value ?? ''))?.label ?? field.placeholder ?? none;
  };

  if (!editing) {
    return (
      <DetailGrid
        columns={columns}
        items={fields.map((field) => ({ itemKey: field.key, label: field.label, hint: hintOf(field), value: readable(field) }))}
      />
    );
  }

  return (
    <SimpleGrid columns={columns} gap={4} alignItems="start">
      {fields.map((field) => {
        if (field.kind === 'toggle') {
          // Alinha o interruptor com a caixa dos campos ao lado (que têm o rótulo em cima).
          return (
            <Box key={field.key} alignSelf="end">
              <ToggleRow label={field.label} hint={hintOf(field)} checked={field.value} onChange={(value) => field.onChange?.(value)} />
            </Box>
          );
        }
        if (field.kind === 'percent') {
          return (
            <PercentInput
              key={field.key}
              name={field.key}
              label={field.label}
              tooltip={hintOf(field)}
              maxValue={100}
              value={field.value}
              onValueChange={(value) => field.onChange?.(value)}
              onClear={() => field.onChange?.(null)}
              error={field.error}
            />
          );
        }
        if (field.kind === 'code') {
          return (
            <FiscalCodeSelect
              key={field.key}
              name={field.key}
              label={field.label}
              hint={hintOf(field)}
              kind={field.codeKind}
              entries={entries}
              context={field.context}
              value={field.value}
              onChange={(code) => field.onChange?.(code)}
              error={field.error}
              isRequired={field.required}
              loading={entriesLoading}
              unavailableCodes={field.unavailableCodes}
              unavailableLabel={shared.unsupported.badge}
            />
          );
        }
        return (
          <Select
            key={field.key}
            name={field.key}
            label={field.label}
            ariaLabel={field.label}
            tooltip={hintOf(field)}
            placeholder={field.placeholder ?? T.placeholders.choose}
            options={field.options}
            value={field.options.find((option) => String(option.value) === String(field.value ?? '')) ?? null}
            onChange={(selected: Option | null) => field.onChange?.(selected ? String(selected.value) : null)}
            noClearable={!field.clearable}
            isRequired={field.required}
            isDisabled={field.disabled}
            loading={field.loading}
            error={field.error}
          />
        );
      })}
    </SimpleGrid>
  );
}

/** Uma lista de códigos traduzidos (`{codigo: rótulo}`) como opções, na ordem dada. */
export const optionsOf = (codes: readonly (string | number)[], labels: Record<string, string>): Option[] =>
  codes.map((code) => ({ value: String(code), label: labels[String(code)] ?? String(code) }));
