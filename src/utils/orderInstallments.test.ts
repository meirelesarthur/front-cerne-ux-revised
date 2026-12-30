import { describe, expect, it } from 'vitest';

import { calcOrderInstallments } from './orderInstallments';

const base = {
  total: 1000,
  hasInput: false,
  inputDate: null,
  inputValue: null,
  qtdInstallments: 3,
  firstInstallment: '2026-11-01',
  intervalDays: 30,
};

const sum = (rows: { value: number }[]) =>
  Math.round(rows.reduce((acc, row) => acc + row.value, 0) * 100) / 100;

describe('calcOrderInstallments', () => {
  it('sem entrada, divide o total com os centavos na última parcela', () => {
    const rows = calcOrderInstallments(base);
    expect(rows).toEqual([
      { date: '2026-11-01', value: 333.33 },
      { date: '2026-12-01', value: 333.33 },
      { date: '2026-12-31', value: 333.34 },
    ]);
    expect(sum(rows)).toBe(1000);
  });

  it('com entrada (valor e data), a 1ª linha é a entrada e as demais dividem o restante', () => {
    const rows = calcOrderInstallments({
      ...base,
      hasInput: true,
      inputDate: '2026-10-25',
      inputValue: 200,
    });
    expect(rows).toEqual([
      { date: '2026-10-25', value: 200 },
      { date: '2026-11-01', value: 266.67 },
      { date: '2026-12-01', value: 266.67 },
      { date: '2026-12-31', value: 266.66 },
    ]);
    expect(sum(rows)).toBe(1000);
  });

  it('entrada sem data ou sem valor não gera linha nem abate do total', () => {
    const noDate = calcOrderInstallments({ ...base, hasInput: true, inputValue: 200 });
    expect(noDate).toHaveLength(3);
    expect(sum(noDate)).toBe(1000);
    const noValue = calcOrderInstallments({ ...base, hasInput: true, inputDate: '2026-10-25' });
    expect(noValue).toHaveLength(3);
  });

  it('"Possui entrada" = Não ignora a entrada preenchida', () => {
    const rows = calcOrderInstallments({ ...base, inputDate: '2026-10-25', inputValue: 200 });
    expect(rows).toHaveLength(3);
  });
});
