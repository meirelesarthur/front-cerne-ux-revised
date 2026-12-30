import { describe, expect, it } from 'vitest';

import {
  applyPercentChange,
  distributeValues,
  percentOf,
  round2,
  valueFromPercent,
} from './saleAdvanceAllocationMath';

const sum = (values: number[]) => round2(values.reduce((a, b) => a + b, 0));

describe('saleAdvanceAllocationMath', () => {
  it('arredonda a 2 casas', () => {
    expect(round2(1.0051)).toBe(1.01);
    expect(valueFromPercent(33.33, 1700)).toBe(566.61);
    expect(percentOf(850, 1700)).toBe(50);
    expect(percentOf(10, 0)).toBe(0);
  });

  it('percentuais que somam 100 fecham o título exato', () => {
    expect(sum(distributeValues(100, [33.33, 33.33, 33.34]))).toBe(100);
    expect(sum(distributeValues(0.1, [33.33, 33.33, 33.34]))).toBe(0.1);
    expect(sum(distributeValues(1000.01, [50, 25, 25]))).toBe(1000.01);
  });

  it('só a linha digitada muda quando a soma não é 100%', () => {
    const { values, distributed } = applyPercentChange([null, null], 0, 25, 1700);
    expect(distributed).toBe(false);
    expect(values).toEqual([425, 0]);
  });

  it('ao fechar 100%, redistribui todas as linhas e a soma é o título', () => {
    const { values, distributed } = applyPercentChange([566.61, 566.61, null], 2, 33.34, 1700);
    expect(distributed).toBe(true);
    expect(sum(values)).toBe(1700);
  });

  it('sem valor do título, a linha fica zerada', () => {
    expect(applyPercentChange([null], 0, 50, 0).values).toEqual([0]);
  });
});
