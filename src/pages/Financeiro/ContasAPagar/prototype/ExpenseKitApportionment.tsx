// src/pages/Financeiro/ContasAPagar/prototype/ExpenseKitApportionment.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F2, 02/12/2026; não portar) — aba "Rateio" do Contas a Pagar com a peça única (C-18,
// ESP-30). Com `FISCAL_PROTOTYPE`, substitui `ExpenseApportionmentTab` e grava no MESMO campo do formulário
// (`categories`), que segue com o envio de hoje; a conta contábil sai do envio (vem da categoria, D-19). Título
// com baixa: a peça fica em leitura (ESP-30, regra 8: a correção depois do título é do Financeiro, com
// histórico). Área e safra por linha seguem como estavam (não aparecem na C-18).
// -----------------------------------------------------------------------------

import { Box } from '@chakra-ui/react';

import type { ExpenseForm } from '@/@types/v2/Financeiro/expense';

import { FinancialApportionment, type FormApportionmentRow } from '@/pages/Financeiro/prototype/FinancialApportionment';

import type { FieldErrors, UseFormSetValue, UseFormWatch } from 'react-hook-form';

export function ExpenseKitApportionment({
  watch,
  setValue,
  errors,
  disabled,
  hasMoved,
}: {
  watch: UseFormWatch<ExpenseForm>;
  setValue: UseFormSetValue<ExpenseForm>;
  errors: FieldErrors<ExpenseForm>;
  disabled: boolean;
  hasMoved: boolean;
}) {
  const current = watch('categories') ?? [];
  const total = Number(watch('amount')) || 0;

  const rows: FormApportionmentRow[] = current.map((row) => ({
    category: row.category_uuid ? { uuid: row.category_uuid.value, name: row.category_uuid.label } : null,
    center: row.center_uuid ? { uuid: row.center_uuid.value, name: row.center_uuid.label } : null,
    value: Number(row.value) || 0,
    percent: Number(row.percent) || 0,
  }));

  const arrayError = (errors.categories as { message?: string } | undefined)?.message;

  return (
    <Box pt={4}>
      <FinancialApportionment
        kind="expense"
        name="expense-apportionment"
        total={total}
        rows={rows}
        readOnly={hasMoved}
        disabled={disabled}
        error={arrayError}
        onChange={(next) =>
          setValue(
            'categories',
            next.map((row, index) => ({
              category_uuid: row.category ? { label: row.category.name ?? row.category.uuid, value: row.category.uuid } : null,
              center_uuid: row.center ? { label: row.center.name ?? row.center.uuid, value: row.center.uuid } : null,
              value: row.value,
              percent: row.percent,
              // D-19: a conta vem da categoria (a API deriva); área e safra da linha ficam como estavam.
              plan_account_uuid: null,
              area_uuid: current[index]?.area_uuid ?? null,
              harvest_uuid: current[index]?.harvest_uuid ?? null,
            })),
            { shouldDirty: true, shouldValidate: true }
          )
        }
      />
    </Box>
  );
}
