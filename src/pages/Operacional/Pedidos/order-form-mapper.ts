// Hidratação de `installment_details` no formulário do Pedido (front oficial UT-000833; 29/12/2026), pura para ser
// testável. `has_input` e `fiscal_document` voltam como booleanos reais; sem entrada, data e valor ficam vazios.

import type { OrderInstallmentDetails, OrderInstallmentDetailsForm } from '@/@types/v2/Orders';

export function mapInstallmentDetailsToForm(
  details: OrderInstallmentDetails | null | undefined
): OrderInstallmentDetailsForm | null {
  if (!details) return null;

  return {
    has_input: details.has_input === true,
    input_date: details.has_input ? (details.input_date ?? null) : null,
    input_value: details.has_input ? (details.input_value ?? null) : null,
    qtt_installments: details.qtt_installments,
    first_installment: details.first_installment,
    installment_interval: details.installment_interval,
    fiscal_document: details.fiscal_document === true,
    installments: (details.installments ?? []).map((entry) => ({
      date: entry.date_installment,
      value: entry.value_installment,
    })),
  };
}
