// src/pages/Administrativo/Adiantamento/prototype/AdvanceKitApportionment.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F2, 02/12/2026; não portar) — "Rateio por Categoria" do Adiantamento com a peça única
// (C-18, ESP-30). Com `FISCAL_PROTOTYPE`, substitui `FinancialApportionmentFieldArray` e grava no MESMO campo
// do formulário (`financial.categories`: categoria, centro, valor e percentual), que segue com o envio de hoje.
// O total é o valor do adiantamento; os nomes das linhas já gravadas vêm dos rótulos que a tela guarda.
// -----------------------------------------------------------------------------

import type { Option } from '@/@types/option';
import type { AdvanceForm } from '@/@types/v2/Advances';

import { FinancialApportionment, type FormApportionmentRow } from '@/pages/Financeiro/prototype/FinancialApportionment';

import type { FieldErrors, UseFormSetValue, UseFormWatch } from 'react-hook-form';

export function AdvanceKitApportionment({
  watch,
  setValue,
  errors,
  disabled,
  pickedCategoryOptions,
  pickedCenterOptions,
}: {
  watch: UseFormWatch<AdvanceForm>;
  setValue: UseFormSetValue<AdvanceForm>;
  errors: FieldErrors<AdvanceForm>;
  disabled: boolean;
  pickedCategoryOptions: Record<string, Option>;
  pickedCenterOptions: Record<string, Option>;
}) {
  const current = watch('financial.categories') ?? [];
  const total = Number(watch('amount')) || 0;

  const rows: FormApportionmentRow[] = current.map((row) => ({
    category: row.category_uuid ? { uuid: row.category_uuid, name: pickedCategoryOptions[row.category_uuid]?.label ?? null } : null,
    center: row.center_uuid ? { uuid: row.center_uuid, name: pickedCenterOptions[row.center_uuid]?.label ?? null } : null,
    value: Number(row.value) || 0,
    percent: Number(row.percent) || 0,
  }));

  const arrayError = (errors.financial?.categories as { message?: string } | undefined)?.message;

  return (
    <FinancialApportionment
      kind="expense"
      name="advance-apportionment"
      total={total}
      rows={rows}
      disabled={disabled}
      error={arrayError}
      onChange={(next) =>
        setValue(
          'financial.categories',
          next.map((row) => ({
            category_uuid: row.category?.uuid ?? '',
            center_uuid: row.center?.uuid ?? '',
            value: row.value,
            percent: row.percent,
          })),
          { shouldDirty: true, shouldValidate: true }
        )
      }
    />
  );
}
