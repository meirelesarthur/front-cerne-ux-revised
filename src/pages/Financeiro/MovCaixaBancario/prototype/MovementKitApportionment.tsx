// src/pages/Financeiro/MovCaixaBancario/prototype/MovementKitApportionment.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F2, 02/12/2026; não portar) — rateio do Mov. Caixa / Bancário com a peça única (C-18,
// ESP-30), no formulário completo e na tela "Editar rateio". Com `FISCAL_PROTOTYPE`, substitui
// `MovementAllocationEditor` e grava no MESMO campo (`allocations`: categoria, centro e valor), que segue com o
// envio de hoje; o percentual sai do valor do movimento. Entrada usa categorias de receita; saída, de despesa.
// A conta vem da categoria (D-19); a safra da linha fica como estava.
// -----------------------------------------------------------------------------

import { percentFromValue } from '@/utils/apportionmentRules';

import type { MovementAllocationItemForm } from '@/@types/v2/Movements';

import { FinancialApportionment, type FormApportionmentRow } from '@/pages/Financeiro/prototype/FinancialApportionment';

export function MovementKitApportionment({
  allocations,
  onChange,
  total,
  kind,
  disabled,
  error,
}: {
  allocations: MovementAllocationItemForm[];
  onChange: (allocations: MovementAllocationItemForm[]) => void;
  total: number;
  kind: 'expense' | 'income';
  disabled: boolean;
  error?: string;
}) {
  const rows: FormApportionmentRow[] = allocations.map((row) => {
    const value = Number(row.value) || 0;
    return {
      category: row.category_uuid ? { uuid: row.category_uuid.value, name: row.category_uuid.label } : null,
      center: row.center_uuid ? { uuid: row.center_uuid.value, name: row.center_uuid.label } : null,
      value,
      percent: percentFromValue(total, value),
    };
  });

  return (
    <FinancialApportionment
      kind={kind}
      name="movement-apportionment"
      total={total}
      rows={rows}
      disabled={disabled}
      error={error}
      onChange={(next) =>
        onChange(
          next.map((row, index) => ({
            category_uuid: row.category ? { label: row.category.name ?? row.category.uuid, value: row.category.uuid } : null,
            center_uuid: row.center ? { label: row.center.name ?? row.center.uuid, value: row.center.uuid } : null,
            plan_account_uuid: null,
            harvest_uuid: allocations[index]?.harvest_uuid ?? null,
            value: row.value,
          }))
        )
      }
    />
  );
}
