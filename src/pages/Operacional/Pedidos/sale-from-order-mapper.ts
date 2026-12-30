// Preenchimento inicial de "Gerar Venda a partir do Pedido" (front oficial UT-000832; 29/12/2026), puro para ser
// testável: vencimento, forma de pagamento, observação e frete vêm do Pedido; cada item vem com a quantidade restante
// (pedido − já vendido), o preço e o desconto do item do pedido. Os totais não são guardados: a tela calcula.
//
// O `sale-draft` da API não traz preço, desconto, vencimento, forma de pagamento nem observação; eles vêm de
// `GET /orders/{uuid}` (`order_detail`). Casamento: por produto + n-ésima ocorrência (a mesma ordem dos itens).

import type { Option } from '@/@types/option';
import type { OrderDetail } from '@/@types/v2/Orders';
import type { SaleDraft, SaleFromOrderForm, SaleFromOrderItemForm } from '@/@types/v2/Sales';

export type SaleDraftWithOrder = SaleDraft & { order_detail?: OrderDetail | null };

function roundTo2(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function normalizeMeasurement(measurement: unknown): string {
  if (typeof measurement === 'string') return measurement;
  if (measurement && typeof measurement === 'object') {
    const candidate = measurement as { name?: string; description?: string };
    return candidate.name ?? candidate.description ?? '';
  }
  return '';
}

export function buildSaleFromOrderValues(data: SaleDraftWithOrder, today: string): SaleFromOrderForm {
  const order = data.order_detail ?? null;

  const paymentMethod: Option<any> | null = order?.payment_method
    ? {
        value: order.payment_method.value,
        label:
          data.payment_methods.find((method) => method.value === order.payment_method?.value)
            ?.label ?? order.payment_method.label,
      }
    : null;

  const seen = new Map<string, number>();

  const items = data.items
    .map((item): SaleFromOrderItemForm | null => {
      const productUuid = item.product.uuid;
      const occurrence = seen.get(productUuid) ?? 0;
      seen.set(productUuid, occurrence + 1);

      if (!(item.remaining_quantity > 0)) return null;

      const orderItem =
        (order?.items ?? []).filter((candidate) => candidate.product.uuid === productUuid)[
          occurrence
        ] ?? null;

      const quantity = item.remaining_quantity;
      const price = orderItem ? Number(orderItem.price) || 0 : '';
      const gross = roundTo2(quantity * (Number(price) || 0));
      // Desconto integral do item do pedido, limitado ao bruto da linha: o total nunca fica negativo quando a
      // quantidade restante é menor que a do pedido.
      const discount = orderItem ? Math.min(roundTo2(Number(orderItem.discount) || 0), gross) : 0;

      return {
        product: { label: item.product.description, value: productUuid },
        um: normalizeMeasurement(item.product.measurement),
        ordered_quantity: item.ordered_quantity,
        remaining_quantity: item.remaining_quantity,
        warehouse: null,
        quantity,
        price,
        discount,
        note: null,
      };
    })
    .filter((row): row is SaleFromOrderItemForm => row !== null);

  return {
    dt_sale: today,
    dt_shipping: today,
    due_date: order?.due_date ?? null,
    payment_method: paymentMethod,
    transporter: null,
    proprietary: null,
    driver: null,
    note: order?.note ?? null,
    icms: 0,
    freight: order ? Number(order.freight) || 0 : 0,
    other_values: 0,
    items,
  };
}
