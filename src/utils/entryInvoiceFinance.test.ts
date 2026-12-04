import { describe, expect, it } from 'vitest';

import { checkApportionment } from './apportionmentRules';
import {
  inheritInstallments,
  installmentsProblem,
  mergeApportionmentShares,
  respreadInstallments,
} from './entryInvoiceFinance';

const COMB = { uuid: 'cat-comb', name: 'Combustíveis', classification: 'custeio' as const };
const MANUT = { uuid: 'cat-man', name: 'Manutenção', classification: 'custeio' as const };
const OFICINA = { uuid: 'cc-oficina', name: 'Oficina' };
const LAVOURA = { uuid: 'cc-lavoura', name: 'Lavoura' };

describe('parcelas herdadas da ordem (ESP-19, regra 8)', () => {
  it('as parcelas em aberto, na mesma proporção, fecham o valor da nota', () => {
    const list = inheritInstallments(
      [
        { seq: 1, due_date: '2026-11-30', value: 1000, status: 'paid' },
        { seq: 2, due_date: '2026-12-30', value: 2000, status: 'open' },
        { seq: 3, due_date: '2027-01-30', value: 1000, status: 'open' },
      ],
      1000,
      '2026-12-31'
    );
    expect(list).toEqual([
      { seq: 1, due_date: '2026-12-30', value: 666.67 },
      { seq: 2, due_date: '2027-01-30', value: 333.33 },
    ]);
    expect(installmentsProblem(list, 1000)).toBeNull();
  });

  it('sem parcela em aberto, uma parcela no vencimento padrão; sem vencimento padrão, uma parcela em branco', () => {
    expect(inheritInstallments([], 20766, '2027-01-02')).toEqual([{ seq: 1, due_date: '2027-01-02', value: 20766 }]);
    // Nota de entrada sem ordem e sem duplicata (04/12/2026, presunção 18): data e valor vazios, e a gravação recusa.
    const blank = inheritInstallments([], 20766, null);
    expect(blank).toEqual([{ seq: 1, due_date: '', value: 0 }]);
    expect(installmentsProblem(blank, 20766)).toBe('date');
    expect(installmentsProblem([{ ...blank[0], due_date: '2027-01-02' }], 20766)).toBe('value');
  });

  it('o valor mudou: reparte de novo; a soma tem de fechar', () => {
    const list = respreadInstallments([{ seq: 1, due_date: '2026-12-30', value: 100 }], 80);
    expect(list).toEqual([{ seq: 1, due_date: '2026-12-30', value: 80 }]);
    expect(installmentsProblem([{ seq: 1, due_date: '2026-12-30', value: 70 }], 80)).toBe('sum');
    expect(installmentsProblem([{ seq: 1, due_date: '', value: 80 }], 80)).toBe('date');
    expect(installmentsProblem([], 80)).toBe('empty');
  });
});

describe('rateio da nota somando as partes dos itens (ESP-30, regra 6; ESP-34, regra 3)', () => {
  it('60/40 da ordem chega igual à nota, sem redigitação (ESP-30, aceite 2)', () => {
    const lines = mergeApportionmentShares([
      {
        value: 1000,
        shares: [
          { category: COMB, cost_center: OFICINA, percent: 60, origin: 'document' },
          { category: COMB, cost_center: LAVOURA, percent: 40, origin: 'document' },
        ],
      },
    ]);
    expect(lines.map((line) => [line.cost_center?.uuid, line.value, line.percent])).toEqual([
      ['cc-oficina', 600, 60],
      ['cc-lavoura', 400, 40],
    ]);
    expect(checkApportionment(lines, 1000).error).toBeNull();
  });

  it('itens com a mesma categoria e centro somam; percentuais fecham 100%', () => {
    const lines = mergeApportionmentShares([
      { value: 18810, shares: [{ category: COMB, cost_center: OFICINA, percent: 100, origin: 'document' }] },
      { value: 100, shares: [{ category: COMB, cost_center: OFICINA, percent: 100, origin: 'product' }] },
      { value: 33.33, shares: [{ category: MANUT, cost_center: OFICINA, percent: 100, origin: 'operation' }] },
      { value: 0, shares: [{ category: MANUT, cost_center: LAVOURA, percent: 100, origin: 'operation' }] },
    ]);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({ value: 18910, origin: 'document' });
    expect(checkApportionment(lines, 18943.33).error).toBeNull();
  });
});
