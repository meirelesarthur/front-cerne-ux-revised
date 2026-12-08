// src/pages/Planos/Contratacao/pricing.test.ts
// Cotação por quantidade (modelo único): seleção de módulos, comparação de planos, anual, consultoria,
// totais do pedido e limites contratados. A paridade com o servidor está em pricing-quantity.test.ts.

import { describe, expect, it } from 'vitest';

import { QUANTITY_CATALOG } from './catalog';
import {
  annualMonthly,
  annualTotal,
  compareTiersQuantity,
  consultPrice,
  formatBRL,
  modulesLost,
  orderTotals,
  pruneUnavailable,
  quoteQuantity,
  toggleModule,
  type Selection,
} from './pricing';

const quote = (plan: Selection['plan'], sel: Selection) =>
  quoteQuantity(plan, sel, QUANTITY_CATALOG);

// Fazenda de 1.200 cabeças (500 incluídas no Pro: 7 blocos de 100 adicionais).
const sel = (
  plan: Selection['plan'],
  users: number,
  modules: string[] = [],
  size = 1200,
  unit: Selection['unit'] = 'cab'
): Selection => ({
  plan,
  users,
  modules: new Set(modules),
  unit,
  size,
  consult: 'none',
});

describe('quote por quantidade', () => {
  it('Pro 1.200 cab com acessos incluídos e sem módulos = R$ 329 (§2.3 do contrato)', () => {
    const q = quote('Pro', sel('Pro', 5));
    expect(q.month).toBe(329);
    expect(q.extraSeats).toBe(0);
  });

  it('abaixo do incluído paga só a base e a quantidade não tem teto', () => {
    const small = quote('Pro', sel('Pro', 5, [], 300));
    expect(small.month).toBe(small.base);
    expect(small.addonsTotal).toBe(0);
    expect(quote('Pro', sel('Pro', 5, [], 20001)).limits.animalsLimit).not.toBeNull();
  });

  it('cobra acesso extra: R$ 25 em todos os planos (Enterprise inclui 20)', () => {
    const extra = (p: Selection['plan'], n: number) => quote(p, sel(p, n)).month;
    expect(extra('Pro', 7) - extra('Pro', 5)).toBe(2 * 25);
    expect(extra('Deluxe', 13) - extra('Deluxe', 10)).toBe(3 * 25);
    expect(quote('Enterprise', sel('Enterprise', 20)).extraSeats).toBe(0);
    expect(extra('Enterprise', 24) - extra('Enterprise', 20)).toBe(4 * 25);
  });

  it('mista: base mista e uma linha de adicional por medida', () => {
    const mix: Selection = { ...sel('Pro', 5, [], 1250, 'mix'), sizeHa: 900 };
    const q = quote('Pro', mix);
    expect(q.base).toBe(QUANTITY_CATALOG.mixedBasePrice.Pro);
    expect(q.addons.map((a) => a.measure)).toEqual(['cab', 'ha']);
    expect(q.limits.animalsLimit).not.toBeNull();
    expect(q.limits.haLimit).not.toBeNull();
  });

  it('módulo avulso soma no Pro e vem incluído no Deluxe', () => {
    const mods = ['ofx'];
    const pro = quote('Pro', sel('Pro', 5, mods));
    expect(pro.month).toBe(quote('Pro', sel('Pro', 5)).month + 79);
    const deluxe = quote('Deluxe', sel('Deluxe', 5, mods));
    expect(deluxe.month).toBe(quote('Deluxe', sel('Deluxe', 5)).month);
    expect(deluxe.includedModules.map((m) => m.key)).toEqual(['ofx']);
  });

  it('módulo que só existe a partir de um plano invalida a cotação abaixo dele', () => {
    expect(quote('Pro', sel('Pro', 5, ['dre'])).valid).toBe(false);
    expect(quote('Deluxe', sel('Deluxe', 5, ['dre'])).valid).toBe(true);
  });
});

describe('toggleModule / pruneUnavailable', () => {
  it('marcar módulo exclusivo sobe o plano', () => {
    const r = toggleModule(sel('Pro', 5), 'dre', true);
    expect(r.selection.plan).toBe('Deluxe');
    expect(r.adjustedTo).toBe('Deluxe');
  });

  it('marcar avulso não muda o plano', () => {
    const r = toggleModule(sel('Pro', 5), 'sup', true);
    expect(r.selection.plan).toBe('Pro');
    expect(r.adjustedTo).toBeUndefined();
  });

  it('rebaixar remove módulos que deixam de existir', () => {
    const r = pruneUnavailable(sel('Pro', 5, ['dre', 'ofx']));
    expect([...r.selection.modules]).toEqual(['ofx']);
    expect(r.removed.map((m) => m.key)).toEqual(['dre']);
  });
});

describe('compareTiersQuantity', () => {
  it('Enterprise pode sair mais barato que Pro + muitos avulsos', () => {
    const { quotes, cheapest } = compareTiersQuantity(
      sel('Pro', 5, ['sup', 'ven', 'os', 'pes', 'ras']),
      QUANTITY_CATALOG
    );
    expect(quotes).toHaveLength(3);
    expect(cheapest.tier).toBe('Enterprise');
    expect(cheapest.month).toBe(Math.min(...quotes.map((q) => q.month)));
  });

  it('ignora planos que não atendem', () => {
    const { quotes, cheapest } = compareTiersQuantity(sel('Deluxe', 5, ['dre']), QUANTITY_CATALOG);
    expect(quotes.find((q) => q.tier === 'Pro')?.valid).toBe(false);
    expect(cheapest.tier).toBe('Deluxe');
  });
});

describe('anual, consultoria e formatação', () => {
  it('anual cobra 10 de 12 meses', () => {
    expect(annualTotal(490)).toBe(4900);
    expect(annualMonthly(490)).toBe(408.33);
  });

  it('GB Consult: valores de referência', () => {
    expect(['none', 'fis', 'faz', 'cor'].map((k) => consultPrice(k))).toEqual([0, 489, 1290, 3490]);
  });

  it('formata BRL sem ,00 e o catálogo tem 17 módulos', () => {
    expect(formatBRL(349)).toBe('R$ 349');
    expect(formatBRL(408.33)).toBe('R$ 408,33');
    expect(QUANTITY_CATALOG.modules.length).toBe(17);
  });

  it('GIA: o catálogo do cliente não traz custo interno (D-FE-02)', () => {
    expect('costPerMessage' in QUANTITY_CATALOG.gia).toBe(false);
    expect('margin' in QUANTITY_CATALOG.gia).toBe(false);
  });

  it('janela da GIA: 137 mensagens/dia por pessoa em todos os planos', () => {
    expect(
      ['Pro', 'Deluxe', 'Enterprise'].map((t) => QUANTITY_CATALOG.gia.tiers[t as 'Pro'].window)
    ).toEqual([137, 137, 137]);
    expect(QUANTITY_CATALOG.gia.extraPackPrice).toBe(29);
  });
});

describe('totais do pedido e limites (como o servidor)', () => {
  it('anual: 10/12 sobre o TOTAL com GB Consult (D13)', () => {
    const q = { month: 490 };
    const t = orderTotals(q, 'fis', 'annual');
    expect(t.softwareMonth).toBe(490);
    expect(t.totalMonth).toBe(979);
    expect(t.annualMonthly).toBe(815.83);
    expect(t.chargeNow).toBe(9790);
  });

  it('mensal: cobrado agora = total do mês', () => {
    const t = orderTotals({ month: 189 }, 'fis', 'monthly');
    expect(t.totalMonth).toBe(678);
    expect(t.chargeNow).toBe(678);
  });

  it('anual arredonda meio-para-cima em centavos (1898 → 1581,67)', () => {
    expect(annualMonthly(1898)).toBe(1581.67);
  });

  it('limites contratados: cab só cabeças, ha só hectares, mista as duas', () => {
    const cab = quote('Pro', sel('Pro', 5, [], 1200)).limits;
    expect(cab.animalsLimit).toBe(1200);
    expect(cab.haLimit).toBeNull();
    const ha = quote('Pro', sel('Pro', 5, [], 1000, 'ha')).limits;
    expect(ha.animalsLimit).toBeNull();
    expect(ha.haLimit).toBe(1000);
    const mix = quote('Pro', { ...sel('Pro', 5, [], 1250, 'mix'), sizeHa: 900 }).limits;
    expect(mix.animalsLimit).toBe(1300); // arredondado ao bloco de 100
    expect(mix.haLimit).toBe(900);
  });
});

describe('modulesLost (K-17)', () => {
  const names = (from: Selection['plan'], to: Selection['plan'], modules: string[] = []) =>
    modulesLost(from, to, { modules: new Set(modules) }, QUANTITY_CATALOG).map((m) => m.key);

  it('Deluxe → Pro perde os módulos que o Deluxe inclui e o Pro não', () => {
    const lost = names('Deluxe', 'Pro');
    const deluxeOnly = QUANTITY_CATALOG.modules
      .filter((m) => m.includedIn === 'Deluxe')
      .map((m) => m.key);
    expect(deluxeOnly.length).toBeGreaterThan(0);
    expect(lost).toEqual(expect.arrayContaining(deluxeOnly));
    // nada que o Pro já inclui entra na lista
    QUANTITY_CATALOG.modules
      .filter((m) => m.includedIn === 'Pro')
      .forEach((m) => expect(lost).not.toContain(m.key));
  });

  it('Enterprise → Deluxe perde só o que é do Enterprise', () => {
    const lost = names('Enterprise', 'Deluxe');
    const entOnly = QUANTITY_CATALOG.modules
      .filter((m) => m.includedIn === 'Enterprise')
      .map((m) => m.key);
    expect(lost.sort()).toEqual(entOnly.sort());
  });

  it('avulso marcado que o plano menor vende não se perde (é cobrado nele)', () => {
    const sellable = QUANTITY_CATALOG.modules.find(
      (m) => m.includedIn === 'Deluxe' && m.price !== null
    )!;
    expect(sellable).toBeTruthy();
    expect(names('Deluxe', 'Pro', [sellable.key])).not.toContain(sellable.key);
    expect(names('Deluxe', 'Pro')).toContain(sellable.key);
  });

  it('mesmo plano ou subida não perde nada', () => {
    expect(names('Pro', 'Pro')).toEqual([]);
    expect(names('Pro', 'Enterprise')).toEqual([]);
  });
});
