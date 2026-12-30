// Parcelas da Ordem (29/12/2026, novidades do front oficial): gerador, % × valor, completar a diferença e recusas.
import { describe, expect, it } from 'vitest';

import {
  applyPercents,
  completeInstallments,
  completeMode,
  followTopPaymentMethod,
  generateInstallments,
  type InstallmentRow,
  installmentPaymentStatus,
  installmentsDiff,
  installmentsProblem,
  installmentsProblemText,
  payableInstallments,
  percentFromValue,
  scaleInstallments,
  validateInstallmentGenerator,
  valueFromPercent,
  visibleInstallmentErrors,
  withEqualPercents,
  withPercents,
} from './orderInstallments';

const row = (value: number | null, due_date: string | null = '2027-01-28', payment_method: number | null = null): InstallmentRow => ({
  due_date,
  value,
  payment_method,
});
const values = (rows: InstallmentRow[]) => rows.map((item) => item.value);
const sum = (rows: { value: number | null }[]) => Math.round(rows.reduce((total, item) => total + (item.value ?? 0), 0) * 100) / 100;

describe('gerador de parcelas', () => {
  it('divide o total sem perder centavo e soma o intervalo a partir da 1ª', () => {
    const rows = generateInstallments(100, 3, '2026-12-01', 30, 3);
    expect(sum(rows)).toBe(100);
    expect(rows.map((item) => item.due_date)).toEqual(['2026-12-01', '2026-12-31', '2027-01-30']);
    expect(rows.every((item) => item.payment_method === 3)).toBe(true);
  });

  it('pede quantidade, vencimento e intervalo; centavo por parcela é o mínimo', () => {
    const texts = {
      countRequired: 'count',
      countMax: 'max {max}',
      firstDateRequired: 'date',
      intervalRequired: 'interval',
      intervalMax: 'imax {max}',
      totalRequired: 'total',
      shareTooSmall: 'small',
    };
    expect(validateInstallmentGenerator({ count: null, firstDate: null, intervalDays: null, total: 0 }, texts)).toEqual({
      count: 'count',
      firstDate: 'date',
      intervalDays: 'interval',
      total: 'total',
    });
    expect(validateInstallmentGenerator({ count: 3, firstDate: '2027-01-01', intervalDays: 30, total: 0.02 }, texts)).toEqual({
      total: 'small',
    });
    expect(validateInstallmentGenerator({ count: 3, firstDate: '2027-01-01', intervalDays: 30, total: 90 }, texts)).toEqual({});
  });
});

describe('percentual e valor ligados', () => {
  it('um calcula o outro', () => {
    expect(valueFromPercent(890, 25)).toBe(222.5);
    expect(percentFromValue(890, 222.5)).toBe(25);
    expect(percentFromValue(0, 10)).toBeNull();
    expect(withPercents([row(50), row(150)], 200).map((item) => item.percent)).toEqual([25, 75]);
  });

  it('o total mudou: os valores acompanham e continuam fechando', () => {
    const rows = withEqualPercents(generateInstallments(100, 3, '2026-12-01', 30));
    expect(sum(applyPercents(rows, 250.01))).toBe(250.01);
  });
});

describe('soma × total a pagar', () => {
  it('completa as em branco, a última ou divide de novo, sem mexer no que foi digitado', () => {
    expect(completeMode([row(60), row(null)], 100)).toBe('blank');
    expect(values(completeInstallments([row(60), row(null)], 100))).toEqual([60, 40]);
    expect(completeMode([row(60), row(20)], 100)).toBe('last');
    expect(values(completeInstallments([row(60), row(20)], 100))).toEqual([60, 40]);
    expect(completeMode([row(120), row(10)], 100)).toBe('all');
    expect(sum(completeInstallments([row(120), row(10)], 100))).toBe(100);
    expect(completeMode([row(60), row(40)], 100)).toBeNull();
  });

  it('um centavo de arredondamento não é diferença', () => {
    expect(installmentsDiff([row(33.33), row(33.33), row(33.33)], 100)).toBe(0);
    expect(installmentsDiff([row(50)], 100)).toBe(50);
  });

  it('recusas: sem valor a pagar, obrigatórias, incompleta, antes da ordem e soma', () => {
    const date = '2026-12-29';
    expect(installmentsProblem([row(10)], 0, date)).toEqual({ kind: 'noPayable' });
    expect(installmentsProblem([row(null, null)], 0, date)).toBeNull();
    expect(installmentsProblem([], 100, date)).toEqual({ kind: 'required' });
    expect(installmentsProblem([row(100, null)], 100, date)).toEqual({ kind: 'incomplete' });
    expect(installmentsProblem([row(50), row(50, '2026-12-28')], 100, date)).toEqual({ kind: 'beforeOrder', n: 2 });
    expect(installmentsProblem([row(90)], 100, date)).toEqual({ kind: 'sum', sum: 90, total: 100 });
    expect(installmentsProblem([row(100, date)], 100, date)).toBeNull();
    const texts = {
      installmentsNoPayable: 'np',
      installmentsRequired: 'rq',
      installmentsBeforeOrder: 'parcela {n}',
      installmentsSum: '{sum} x {total}',
    };
    expect(installmentsProblemText({ kind: 'beforeOrder', n: 2 }, texts, String)).toBe('parcela 2');
    expect(installmentsProblemText({ kind: 'sum', sum: 90, total: 100 }, texts, String)).toBe('90 x 100');
  });

  it('sem valor a pagar as parcelas não vão no envio', () => {
    expect(payableInstallments([row(10)], 0)).toEqual([]);
    expect(payableInstallments([row(10)], 10)).toHaveLength(1);
  });
});

describe('forma por parcela, ajuste proporcional e situação', () => {
  it('trocar a forma do topo só muda as parcelas que a seguiam', () => {
    expect(followTopPaymentMethod([row(1, null, 1), row(1, null, 3), row(1)], 1, 0).map((item) => item.payment_method)).toEqual([0, 3, 0]);
  });

  it('saldo cancelado ou imposto recalculado: parcelas na mesma proporção, fechando com o total', () => {
    const scaled = scaleInstallments([{ value: 100 }, { value: 200 }], 100);
    expect(sum(scaled)).toBe(100);
    expect(scaled[0].value).toBe(33.33);
    expect(scaleInstallments([{ value: 100 }], 0)).toEqual([]);
  });

  it('linha em branco não mostra erro; a começada mostra o que falta', () => {
    const texts = { dueDateRequired: 'd', valueRequired: 'v' };
    expect(visibleInstallmentErrors([row(null, null), row(10, null)], texts)).toEqual({ 'installments.1.due_date': 'd' });
  });

  it('parcela do título: paga, em parte, vencida ou em aberto', () => {
    const base = { value: 100, due_date: '2026-12-20' };
    expect(installmentPaymentStatus({ ...base, balance: 0 }, '2026-12-29')).toBe('paid');
    expect(installmentPaymentStatus({ ...base, balance: 40 }, '2026-12-29')).toBe('partial');
    expect(installmentPaymentStatus({ ...base, balance: 100 }, '2026-12-29')).toBe('overdue');
    expect(installmentPaymentStatus({ ...base, balance: 100 }, '2026-12-20')).toBe('open');
  });
});
