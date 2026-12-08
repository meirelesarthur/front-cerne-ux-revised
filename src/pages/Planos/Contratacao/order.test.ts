// src/pages/Planos/Contratacao/order.test.ts
// K-02: o pedido salvo reabre o configurador exatamente como estava (`selectionFromOrder`).

import { describe, expect, it } from 'vitest';

import { QUANTITY_CATALOG } from './catalog';
import { selectionFromOrder, summaryLines, type OnboardingOrder } from './order';
import { orderTotals, quoteQuantity, type BillingCycle } from './pricing';

const baseOrder = (over: Partial<OnboardingOrder>): OnboardingOrder => ({
  plan: 'Pro',
  unit: 'cab',
  size: 1200,
  users: 5,
  base: 189,
  seatsIncluded: 5,
  extraSeats: 0,
  extraSeatsTotal: 0,
  modules: [],
  consult: null,
  billing: 'monthly',
  softwareMonth: 0,
  totalMonth: 0,
  chargeNow: 0,
  ...over,
});

// Refaz a cotação a partir da seleção devolvida (o que o configurador faz ao montar o pedido).
function requote(order: OnboardingOrder) {
  const sel = selectionFromOrder(order);
  const q = quoteQuantity(sel.plan, { ...sel, sizeHa: sel.sizeHa ?? 400 }, QUANTITY_CATALOG);
  const billing: BillingCycle = order.billing;
  return { sel, q, totals: orderTotals(q, sel.consult, billing, QUANTITY_CATALOG) };
}

describe('selectionFromOrder', () => {
  it('cabeças: plano, medida, quantidade, acessos e módulos avulsos', () => {
    const sel = selectionFromOrder(
      baseOrder({
        plan: 'Deluxe',
        size: 1500,
        users: 12,
        modules: [{ key: 'dre', name: 'DRE', price: 50 }],
      })
    );
    expect(sel).toMatchObject({
      plan: 'Deluxe',
      unit: 'cab',
      size: 1500,
      users: 12,
      consult: 'none',
    });
    expect([...sel.modules]).toEqual(['dre']);
    expect(sel.sizeHa).toBeUndefined();
  });

  it('agricultura: hectares em `size`, sem `sizeHa`', () => {
    const sel = selectionFromOrder(baseOrder({ unit: 'ha', size: 800 }));
    expect(sel).toMatchObject({ unit: 'ha', size: 800 });
    expect(sel.sizeHa).toBeUndefined();
  });

  it('mista: cabeças em `size` e hectares em `sizeHa`', () => {
    const sel = selectionFromOrder(baseOrder({ unit: 'mix', size: 800, sizeHa: 300, users: 7 }));
    expect(sel).toMatchObject({ unit: 'mix', size: 800, sizeHa: 300, users: 7 });
  });

  it.each([
    ['cab mensal', baseOrder({ plan: 'Deluxe', size: 1500, users: 12 })],
    ['cab anual', baseOrder({ plan: 'Pro', size: 1200, billing: 'annual' })],
    ['ha mensal', baseOrder({ plan: 'Enterprise', unit: 'ha', size: 1800, users: 25 })],
    [
      'mix anual',
      baseOrder({ plan: 'Deluxe', unit: 'mix', size: 1250, sizeHa: 900, billing: 'annual' }),
    ],
  ])('ida e volta (%s): a seleção devolvida cota igual à seleção original', (_n, order) => {
    const original = {
      plan: order.plan,
      users: order.users,
      modules: new Set<string>(),
      unit: order.unit,
      size: order.size,
      sizeHa: order.sizeHa ?? 400,
      consult: 'none',
    };
    const expected = quoteQuantity(order.plan, original, QUANTITY_CATALOG);
    const { q, totals, sel } = requote(order);
    expect(q.month).toBe(expected.month);
    expect(totals.chargeNow).toBe(
      orderTotals(expected, 'none', order.billing, QUANTITY_CATALOG).chargeNow
    );
    expect(sel.unit).toBe(order.unit);
  });

  it('com módulo avulso: a seleção cota o módulo (mesmo total que marcar a caixa)', () => {
    const dre = QUANTITY_CATALOG.modules.find((m) => m.includedIn !== 'Pro' && m.price !== null)!;
    const order = baseOrder({ modules: [{ key: dre.key, name: dre.name, price: dre.price! }] });
    const { q } = requote(order);
    expect(q.addedModules.map((m) => m.key)).toEqual([dre.key]);
  });
});

// K-05: o resumo do pagamento repete as parcelas do configurador e fecha com o total do servidor.
describe('summaryLines', () => {
  const dre = QUANTITY_CATALOG.modules.find((m) => m.includedIn !== 'Pro' && m.price !== null)!;

  // Monta o pedido como o configurador (`buildOrder`) a partir da seleção.
  function orderFrom(
    plan: OnboardingOrder['plan'],
    unit: OnboardingOrder['unit'],
    size: number,
    sizeHa: number | undefined,
    users: number,
    modules: string[],
    billing: BillingCycle
  ): OnboardingOrder {
    const sel = {
      plan,
      users,
      modules: new Set(modules),
      unit,
      size,
      sizeHa: sizeHa ?? 400,
      consult: 'none',
    };
    const q = quoteQuantity(plan, sel, QUANTITY_CATALOG);
    const totals = orderTotals(q, 'none', billing, QUANTITY_CATALOG);
    return {
      plan,
      unit,
      size,
      sizeHa: unit === 'mix' ? sizeHa : undefined,
      addons: q.addons.map((a) => ({
        measure: a.measure,
        included: a.included,
        blockSize: a.blockSize,
        blocks: a.blocks,
        contracted: a.contracted,
        total: a.totalCents / 100,
      })),
      addonsTotal: q.addonsTotal,
      users,
      base: q.base,
      seatsIncluded: QUANTITY_CATALOG.seatsIncluded[plan],
      extraSeats: q.extraSeats,
      extraSeatsTotal: q.seatsTotal,
      modules: q.addedModules.map((m) => ({ key: m.key, name: m.name, price: m.price ?? 0 })),
      consult: null,
      billing,
      softwareMonth: totals.softwareMonth,
      totalMonth: totals.totalMonth,
      chargeNow: totals.chargeNow,
    };
  }

  it.each([
    ['cab mensal com extras', orderFrom('Pro', 'cab', 1700, undefined, 9, [], 'monthly')],
    ['cab anual com módulo', orderFrom('Deluxe', 'cab', 1200, undefined, 8, [dre.key], 'annual')],
    [
      'ha mensal com módulo e extras',
      orderFrom('Pro', 'ha', 950, undefined, 7, [dre.key], 'monthly'),
    ],
    ['ha anual', orderFrom('Enterprise', 'ha', 2500, undefined, 30, [], 'annual')],
    ['mista mensal', orderFrom('Deluxe', 'mix', 800, 300, 7, [dre.key], 'monthly')],
    [
      'mista anual com extras e módulo',
      orderFrom('Pro', 'mix', 1300, 450, 12, [dre.key], 'annual'),
    ],
  ])('%s: base + adicionais + extras + módulos = softwareMonth = Cobrado agora', (_n, order) => {
    const { lines, monthSum, chargeSum } = summaryLines(order);
    expect(monthSum).toBe(order.softwareMonth);
    expect(chargeSum).toBe(order.chargeNow);
    if (order.billing === 'annual') expect(chargeSum).toBe(monthSum * 10);
    expect(lines[0]).toEqual({ kind: 'base', amount: order.base });
    expect(lines.filter((l) => l.kind === 'extraSeats')).toHaveLength(order.extraSeats > 0 ? 1 : 0);
    expect(lines.filter((l) => l.kind === 'module')).toHaveLength(order.modules.length);
  });

  it('uma linha de adicional por medida com blocos cobrados (mista: até duas)', () => {
    const mixed = orderFrom('Pro', 'mix', 5000, 3000, 5, [], 'monthly');
    const addons = summaryLines(mixed).lines.filter((l) => l.kind === 'addon');
    expect(addons.map((l) => l.kind === 'addon' && l.measure).sort()).toEqual(['cab', 'ha']);
    expect(
      summaryLines(orderFrom('Pro', 'cab', 100, undefined, 5, [], 'monthly')).lines
    ).toHaveLength(1);
  });

  it('extras: preço unitário = total / quantidade', () => {
    const order = orderFrom('Pro', 'cab', 500, undefined, 9, [], 'monthly');
    const extras = summaryLines(order).lines.find((l) => l.kind === 'extraSeats');
    expect(extras).toMatchObject({
      kind: 'extraSeats',
      count: 4,
      unitPrice: QUANTITY_CATALOG.extraSeatPrice.Pro,
    });
  });

  it('pedido sem a lista de adicionais (rascunho antigo) não quebra', () => {
    const order = baseOrder({ base: 100, softwareMonth: 100, chargeNow: 100 });
    expect(summaryLines(order).monthSum).toBe(100);
  });
});
