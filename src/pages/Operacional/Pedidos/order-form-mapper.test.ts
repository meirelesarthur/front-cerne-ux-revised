import { describe, expect, it } from 'vitest';

import { mapInstallmentDetailsToForm } from './order-form-mapper';

describe('mapInstallmentDetailsToForm', () => {
  it('traz de volta a entrada e o "Dedutível" gravados', () => {
    const form = mapInstallmentDetailsToForm({
      has_input: true,
      input_date: '2026-10-25',
      input_value: 200,
      qtt_installments: 3,
      first_installment: '2026-11-01',
      installment_interval: 30,
      fiscal_document: false,
      installments: [{ date_installment: '2026-10-25', value_installment: 200 }],
    });
    expect(form).toMatchObject({
      has_input: true,
      input_date: '2026-10-25',
      input_value: 200,
      fiscal_document: false,
    });
    expect(form?.installments).toEqual([{ date: '2026-10-25', value: 200 }]);
  });

  it('sem entrada, limpa data e valor e preserva o "Dedutível"', () => {
    const form = mapInstallmentDetailsToForm({
      has_input: false,
      input_date: '2026-10-25',
      input_value: 10,
      qtt_installments: 1,
      first_installment: '2026-11-01',
      installment_interval: 0,
      fiscal_document: true,
      installments: [],
    });
    expect(form).toMatchObject({ has_input: false, input_date: null, input_value: null });
    expect(form?.fiscal_document).toBe(true);
  });

  it('sem detalhes gravados devolve null', () => {
    expect(mapInstallmentDetailsToForm(null)).toBeNull();
  });
});
