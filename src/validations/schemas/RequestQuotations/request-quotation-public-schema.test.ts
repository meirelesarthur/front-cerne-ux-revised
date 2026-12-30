import { describe, expect, it } from 'vitest';

import { languagePtBr } from '@/constants/languages/languagePtBr';

import { requestQuotationPublicSchema } from './request-quotation-public-schema';

const languageGB = languagePtBr.BR;
const schema = requestQuotationPublicSchema(languageGB, false);
const messages = languageGB.requestQuotations.requestQuotation.publicForm.validation;

const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

function base(
  unitary: number | null,
  extra: Record<string, unknown> = {},
  item: Record<string, unknown> = {}
) {
  return {
    reponsible: 'Fornecedor',
    expiration_date: tomorrow,
    // 29/12/2026 (front oficial): a previsão de entrega em data deu lugar ao prazo em dias, opcional.
    freight_value: null,
    delivery_days: null,
    accepts_partial: false,
    file: null,
    items: [
      {
        request_item_uuid: 'i-1',
        description: 'Item',
        not_quoted: false,
        quantity: 10,
        brand: 'Marca',
        unitary_value: unitary,
        observation: null,
        amount: 0,
        ...item,
      },
    ],
    payments: [
      {
        payment_method: { label: 'Boleto', value: 1 },
        installments: 2,
        interval: 30,
        total: null,
        amount: null,
      },
    ],
    ...extra,
  };
}

async function errorsOf(value: unknown) {
  try {
    await schema.validate(value, { abortEarly: false });
    return [] as string[];
  } catch (error) {
    return (error as { errors: string[] }).errors;
  }
}

describe('request-quotation-public-schema — paridade com o legado', () => {
  it('aceita preço com 4 casas e "Valor Total" da condição derivado (não digitado)', async () => {
    expect(await errorsOf(base(12.3456))).toEqual([]);
  });

  it('preço unitário continua obrigatório', async () => {
    expect(await errorsOf(base(null))).toContain(messages.unitaryValueRequired);
  });

  it('não impõe mínimo ao preço (o total geral > 0 é validado no submit)', async () => {
    expect(await errorsOf(base(0))).toEqual([]);
  });

  // 29/12/2026: os dois casos de juros saíram porque o front oficial não tem juros na cotação pública.
  it('item não cotado dispensa marca e valor; o cotado exige a marca', async () => {
    expect(await errorsOf(base(null, {}, { not_quoted: true, brand: '' }))).toEqual([]);
    expect(await errorsOf(base(10, {}, { brand: '' }))).toContain(messages.brandRequired);
  });

  it('frete é opcional e não pode ser negativo', async () => {
    expect(await errorsOf(base(10, { freight_value: 150.5 }))).toEqual([]);
    expect(await errorsOf(base(10, { freight_value: -1 }))).toContain(messages.freightMin);
  });

  it('prazo de entrega é opcional, em dias inteiros de 0 a 32767', async () => {
    expect(await errorsOf(base(10, { delivery_days: 0 }))).toEqual([]);
    expect(await errorsOf(base(10, { delivery_days: 7 }))).toEqual([]);
    for (const days of [1.5, -1, 40000]) {
      expect(await errorsOf(base(10, { delivery_days: days }))).toContain(messages.deliveryDaysInvalid);
    }
  });

  it('mensagem de total geral igual à do legado', () => {
    expect(messages.totalValueMin).toBe('O valor deve ser maior que zero');
  });
});
