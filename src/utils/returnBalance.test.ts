import { describe, expect, it } from 'vitest';

import {
  offersReturn,
  proportionalTaxes,
  returnCheck,
  type ReturnCheckInput,
  returnItemBalance,
  returnProblemText,
  type ReturnProblemTexts,
  returnQuantityProblem,
  returnSourceBlock,
  type ReturnSourceItem,
  ZERO_TAXES,
} from './returnBalance';

// Compra de 50 galões (ESP-16, aceite 1) com ICMS, IPI, PIS e COFINS.
const item = (over: Partial<ReturnSourceItem> = {}): ReturnSourceItem => ({
  key: 'i1',
  description: 'HERBICIDA PRE-EMERGENTE GL 20L',
  unit: 'UN',
  quantity: 50,
  unit_price: 1240,
  taxes: { icms: 4340, ipi: 3100, pis: 1023, cofins: 4712 },
  returned: 0,
  returned_taxes: { ...ZERO_TAXES },
  ...over,
});

const base = (over: Partial<ReturnCheckInput> = {}): ReturnCheckInput => ({
  state: 'active',
  items: [item()],
  operation: { uuid: 'op', name: 'Devolução de insumos ao fornecedor', undoes: true },
  quantities: { i1: 10 },
  partner: { changed: false, allowed: false, reason: '' },
  reason: 'Produto entregue em excesso.',
  ...over,
});

const block = (reason: string) => ({ reason, nextStep: `${reason} → próximo` });
const TEXTS: ReturnProblemTexts = {
  cancelled: block('cancelada'),
  notLaunched: block('não lançada'),
  exhausted: block('sem saldo'),
  overBalance: block('{item}: saldo {balance} {unit}'),
  invalid: block('{item}: inválida'),
  empty: block('vazia'),
  noOperation: block('sem operação'),
  operation: block('{operation} não desfaz'),
  partnerPermission: block('sem permissão'),
  partnerReason: block('sem motivo da troca'),
  reasonLength: block('até {max}'),
};

describe('returnBalance — saldo por item (C-17)', () => {
  it('saldo = original − devolvido, nunca negativo', () => {
    expect(returnItemBalance({ quantity: 50, returned: 10 })).toBe(40);
    expect(returnItemBalance({ quantity: 50, returned: 60 })).toBe(0);
  });

  it('a origem cancelada, não lançada ou sem saldo não oferece "Devolver" (ESP-16, aceite 6)', () => {
    expect(returnSourceBlock('cancelled', [item()])).toBe('cancelled');
    expect(returnSourceBlock('notLaunched', [item()])).toBe('notLaunched');
    expect(returnSourceBlock('active', [item({ returned: 50 })])).toBe('exhausted');
    expect(offersReturn('active', [item()])).toBe(true);
    expect(offersReturn('cancelled', [item()])).toBe(false);
  });
});

describe('returnBalance — quantidade', () => {
  it('aceita fração de embalagem até 3 casas e recusa o resto', () => {
    expect(returnQuantityProblem(item(), 2.5)).toBeNull();
    expect(returnQuantityProblem(item(), 0.125)).toBeNull();
    expect(returnQuantityProblem(item(), 0.1234)).toBe('invalid');
    expect(returnQuantityProblem(item(), -1)).toBe('invalid');
    expect(returnQuantityProblem(item(), Number.NaN)).toBe('invalid');
    expect(returnQuantityProblem(item(), null)).toBeNull();
  });

  it('devolução de 10 de 50 deixa saldo 40; uma nova de 45 é bloqueada (ESP-16, aceite 1)', () => {
    const first = returnCheck(base());
    expect(first.blocked).toBe(false);
    expect(first.lines[0]).toMatchObject({ balance: 50, quantity: 10, after: 40 });
    const second = returnCheck(base({ items: [item({ returned: 10 })], quantities: { i1: 45 } }));
    expect(second.problems[0]).toEqual({ code: 'overBalance', key: 'i1', item: 'HERBICIDA PRE-EMERGENTE GL 20L', balance: 40, unit: 'UN' });
    expect(returnProblemText(second.problems[0], TEXTS).reason).toBe('HERBICIDA PRE-EMERGENTE GL 20L: saldo 40 UN');
  });
});

describe('returnBalance — impostos proporcionais (ESP-16, regra 5 e aceite 4)', () => {
  it('10 de 50 levam 10/50 de cada imposto', () => {
    expect(proportionalTaxes(item(), 10)).toEqual({ icms: 868, ipi: 620, pis: 204.6, cofins: 942.4 });
    const check = returnCheck(base());
    expect(check.totals).toEqual({ products: 12400, icms: 868, ipi: 620, pis: 204.6, cofins: 942.4, total: 13020 });
  });

  it('a devolução que zera o saldo fecha exatamente o imposto da origem', () => {
    const odd = item({ quantity: 3, unit_price: 10, taxes: { icms: 1, ipi: 1, pis: 1, cofins: 1 } });
    const first = proportionalTaxes(odd, 1);
    expect(first.icms).toBe(0.33);
    const last = proportionalTaxes({ ...odd, returned: 1, returned_taxes: first }, 2);
    expect(last.icms).toBe(0.67);
    expect(first.icms + last.icms).toBeCloseTo(1, 10);
  });

  it('sem quantidade, sem imposto', () => {
    expect(proportionalTaxes(item(), 0)).toEqual(ZERO_TAXES);
  });
});

describe('returnBalance — o que impede emitir', () => {
  it('nenhum item, Operação ausente ou que não desfaz a origem', () => {
    expect(returnCheck(base({ quantities: {} })).problems.map((p) => p.code)).toEqual(['empty']);
    expect(returnCheck(base({ operation: null })).problems.map((p) => p.code)).toEqual(['noOperation']);
    const wrong = returnCheck(base({ operation: { uuid: 'x', name: 'Venda de milho', undoes: false } }));
    expect(returnProblemText(wrong.problems[0], TEXTS).reason).toBe('Venda de milho não desfaz');
  });

  it('trocar o parceiro sem permissão é bloqueado; com permissão, pede o motivo (ESP-16, aceite 7)', () => {
    expect(returnCheck(base({ partner: { changed: true, allowed: false, reason: 'x' } })).problems.map((p) => p.code)).toEqual([
      'partnerPermission',
    ]);
    expect(returnCheck(base({ partner: { changed: true, allowed: true, reason: ' ' } })).problems.map((p) => p.code)).toEqual([
      'partnerReason',
    ]);
    // 29/12/2026 (front oficial): de 15 a 255 caracteres.
    for (const reason of ['Filial.', 'x'.repeat(256)])
      expect(returnCheck(base({ partner: { changed: true, allowed: true, reason } })).problems.map((p) => p.code)).toEqual([
        'partnerReason',
      ]);
    expect(returnCheck(base({ partner: { changed: true, allowed: true, reason: 'Filial do fornecedor.' } })).blocked).toBe(false);
  });

  it('motivo da devolução opcional, com tamanho máximo (presunção 19, 04/12/2026)', () => {
    expect(returnCheck(base({ reason: '  ' })).blocked).toBe(false);
    const long = returnCheck(base({ reason: 'x'.repeat(256) }));
    expect(returnProblemText(long.problems[0], TEXTS).reason).toBe('até 255');
  });

  it('origem cancelada vem primeiro e não pede itens', () => {
    const check = returnCheck(base({ state: 'cancelled', quantities: {} }));
    expect(check.problems[0]).toEqual({ code: 'source', block: 'cancelled' });
    expect(check.problems.some((p) => p.code === 'empty')).toBe(false);
  });
});
