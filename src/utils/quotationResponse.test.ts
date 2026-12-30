import { describe, expect, it } from 'vitest';

import { MANUAL_DELIVERY_DAYS_MAX, paymentConditionText, quotationResponseProblem } from './quotationResponse';

const messages = {
  freightMin: 'frete',
  deliveryDaysInvalid: 'prazo',
  deliveryDaysMax: 'prazo máximo',
  totalValueMin: 'total',
};

describe('quotationResponseProblem', () => {
  it('resposta certa não tem problema (frete e prazo são opcionais)', () => {
    expect(quotationResponseProblem({ freight: 0, deliveryDays: 0, total: 1 }, messages)).toBeNull();
    expect(quotationResponseProblem({ freight: null, deliveryDays: null }, messages)).toBeNull();
  });

  it('frete negativo, prazo quebrado ou negativo e total zerado, cada um com a sua frase', () => {
    expect(quotationResponseProblem({ freight: -1 }, messages)).toEqual({ field: 'freight_value', message: 'frete' });
    expect(quotationResponseProblem({ deliveryDays: 1.5 }, messages)?.message).toBe('prazo');
    expect(quotationResponseProblem({ deliveryDays: -1 }, messages)?.field).toBe('delivery_days');
    expect(quotationResponseProblem({ total: 0 }, messages)).toEqual({ field: 'items', message: 'total' });
  });

  it('a resposta digitada vai até 365 dias; o link público aceita mais', () => {
    expect(quotationResponseProblem({ deliveryDays: 366 }, messages, MANUAL_DELIVERY_DAYS_MAX)?.message).toBe('prazo máximo');
    expect(quotationResponseProblem({ deliveryDays: 365 }, messages, MANUAL_DELIVERY_DAYS_MAX)).toBeNull();
    expect(quotationResponseProblem({ deliveryDays: 366 }, messages)).toBeNull();
  });
});

describe('paymentConditionText', () => {
  it('parcelas viram os dias de vencimento, com a forma', () => {
    expect(paymentConditionText({ payment_method: 1, installments: 3, interval: 30 })).toBe('30/60/90 dias (Boleto)');
  });

  it('intervalo zero é à vista', () => {
    expect(paymentConditionText({ payment_method: 3, installments: 1, interval: 0 })).toBe('À vista (Pix)');
    expect(paymentConditionText({ payment_method: 0, installments: 1, interval: 0 })).toBe('À vista');
  });
});
