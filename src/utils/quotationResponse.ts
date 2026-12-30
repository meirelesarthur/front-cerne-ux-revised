// src/utils/quotationResponse.ts
// -----------------------------------------------------------------------------
// Resposta da cotação (29/12/2026, front oficial): a mesma conferência na tela, no link público e nos dados de
// demonstração, com a mesma frase. Regras puras, com teste.
//   - Frete não pode ser negativo; prazo de entrega em dias inteiros, a partir de 0.
//   - Prazo máximo: 32767 dias no link público (o fornecedor) e 365 na resposta digitada pelo comprador.
//   - No link público, o total da proposta precisa ser maior que zero.
//   - Condição de pagamento em texto, para o mapa e a Ordem: "30/60/90 dias (Boleto)" ou "À vista (Pix)".
// -----------------------------------------------------------------------------

/** Prazo máximo no link público do fornecedor. */
export const PUBLIC_DELIVERY_DAYS_MAX = 32767;
/** Prazo máximo na resposta que o comprador digita. */
export const MANUAL_DELIVERY_DAYS_MAX = 365;

export interface QuotationResponseMessages {
  freightMin: string;
  deliveryDaysInvalid: string;
  /** Só na resposta digitada: a frase do prazo acima do máximo é outra. */
  deliveryDaysMax?: string;
  totalValueMin?: string;
}

export type QuotationResponseField = 'freight_value' | 'delivery_days' | 'items';

/** O primeiro problema da resposta, com o campo e a frase; `null` quando está certa. */
export function quotationResponseProblem(
  response: { freight?: number | null; deliveryDays?: number | null; total?: number },
  messages: QuotationResponseMessages,
  maxDays: number = PUBLIC_DELIVERY_DAYS_MAX
): { field: QuotationResponseField; message: string } | null {
  if ((response.freight ?? 0) < 0) return { field: 'freight_value', message: messages.freightMin };
  const days = response.deliveryDays;
  if (days !== null && days !== undefined) {
    if (!Number.isInteger(days) || days < 0) {
      return { field: 'delivery_days', message: messages.deliveryDaysInvalid };
    }
    if (days > maxDays) {
      return { field: 'delivery_days', message: messages.deliveryDaysMax ?? messages.deliveryDaysInvalid };
    }
  }
  if (response.total !== undefined && response.total <= 0) {
    return { field: 'items', message: messages.totalValueMin ?? '' };
  }
  return null;
}

/** Forma de pagamento da API (`requestQuotationPaymentMethod`): 0 à vista, 1 boleto, 2 cartão, 3 Pix, 4 cheque. */
const METHOD_NAME: Record<number, string> = { 1: 'Boleto', 2: 'Cartão', 3: 'Pix', 4: 'Cheque' };

/** Condição de pagamento em texto. Intervalo 0 = à vista; os dias são os vencimentos ("30/60 dias"). */
export function paymentConditionText(payment: {
  payment_method: number;
  installments: number;
  interval: number;
}): string {
  const method = METHOD_NAME[payment.payment_method];
  const suffix = method ? ` (${method})` : '';
  if (payment.interval <= 0) return `À vista${suffix}`;
  const count = Math.max(1, Math.trunc(payment.installments));
  const days = Array.from({ length: count }, (_, index) => (index + 1) * payment.interval);
  return `${days.join('/')} dias${suffix}`;
}
