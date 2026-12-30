// Total a receber da NF-e (29/12/2026, front oficial): quando aparece, qual total as parcelas fecham e a
// redistribuição em centavos, com os vencimentos mantidos.
import { describe, expect, it } from 'vitest';

import {
  installmentsSumMatches,
  installmentsTarget,
  payableDiffers,
  redistributeInstallments,
} from './nfePayable';

describe('nfePayable', () => {
  it('o total a receber só aparece quando difere do total da nota', () => {
    expect(payableDiffers(1000, 1000)).toBe(false);
    expect(payableDiffers(1000, 1000.004)).toBe(false);
    expect(payableDiffers(1000, 1089)).toBe(true);
    expect(payableDiffers(1000, null)).toBe(false);
  });

  it('as parcelas fecham com o total a receber quando ele difere; senão, com o total da nota', () => {
    expect(installmentsTarget(1000, 1089)).toBe(1089);
    expect(installmentsTarget(1000, 1000)).toBe(1000);
    expect(installmentsTarget(1000, undefined)).toBe(1000);
  });

  it('a soma tolera 0,01 por parcela', () => {
    expect(installmentsSumMatches(999.98, 2, 1000)).toBe(true);
    expect(installmentsSumMatches(999.97, 2, 1000)).toBe(false);
  });

  it('redistribui em centavos, mantém os vencimentos e põe a sobra na última', () => {
    const rows = [
      { due_date: '2027-01-10', value: 1 },
      { due_date: '2027-02-10', value: 2 },
      { due_date: '2027-03-10', value: 3 },
    ];
    const next = redistributeInstallments(rows, 100);
    expect(next.map((r) => r.value)).toEqual([33.33, 33.33, 33.34]);
    expect(next.map((r) => r.due_date)).toEqual(rows.map((r) => r.due_date));
    expect(redistributeInstallments([], 100)).toEqual([]);
  });
});
