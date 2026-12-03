// src/pages/Incomes/prototype/IncomeKitApportionment.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F2, 02/12/2026; não portar) — aba "Rateio" do Contas a Receber com a peça única (C-18,
// ESP-30). Com `FISCAL_PROTOTYPE`, substitui `IncomeApportionmentTab` e grava no MESMO campo do formulário
// (`categories`: categoria, centro e percentual), que segue com o envio de hoje; o valor de cada linha sai do
// total do título. Categorias de receita da estrutura gerencial; a conta vem da categoria (D-19). Título
// bloqueado: a peça fica em leitura.
// -----------------------------------------------------------------------------

import { Box } from '@chakra-ui/react';

import { valueFromPercent } from '@/utils/apportionmentRules';

import type { IncomeDetail, IncomeForm } from '@/@types/v2/Incomes';

import { FinancialApportionment, type FormApportionmentRow } from '@/pages/Financeiro/prototype/FinancialApportionment';

import type { FieldErrors, UseFormSetValue, UseFormWatch } from 'react-hook-form';

export function IncomeKitApportionment({
  watch,
  setValue,
  errors,
  disabled,
  isLocked,
  totalAmount,
  incomeData,
}: {
  watch: UseFormWatch<IncomeForm>;
  setValue: UseFormSetValue<IncomeForm>;
  errors: FieldErrors<IncomeForm>;
  disabled: boolean;
  isLocked: boolean;
  totalAmount: number;
  incomeData?: IncomeDetail;
}) {
  const current = watch('categories') ?? [];
  const total = Number(totalAmount) || 0;
  const loaded = incomeData?.categories ?? [];

  const rows: FormApportionmentRow[] = current.map((row) => {
    const known = loaded.find((c) => c.category_uuid === row.category_uuid && (c.center_uuid ?? null) === (row.center_uuid ?? null));
    const percent = Number(row.percentage) || 0;
    return {
      category: row.category_uuid ? { uuid: row.category_uuid, name: known?.description ?? null } : null,
      center: row.center_uuid ? { uuid: row.center_uuid, name: known?.center_description ?? null } : null,
      value: valueFromPercent(total, percent),
      percent,
    };
  });

  const arrayError = (errors.categories as { message?: string } | undefined)?.message;

  return (
    <Box pt={4}>
      <FinancialApportionment
        kind="income"
        name="income-apportionment"
        total={total}
        rows={rows}
        readOnly={isLocked}
        disabled={disabled}
        error={arrayError}
        onChange={(next) =>
          setValue(
            'categories',
            next.map((row) => ({
              category_uuid: row.category?.uuid ?? null,
              center_uuid: row.center?.uuid ?? null,
              // D-19: a conta vem da categoria (a API deriva).
              plan_account_uuid: null,
              percentage: row.percent,
            })),
            { shouldDirty: true, shouldValidate: true }
          )
        }
      />
    </Box>
  );
}
