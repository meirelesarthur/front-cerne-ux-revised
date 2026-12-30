import { describe, expect, it } from 'vitest';

import { buildProposalPlan, numberProposalOrders, suggestLowestCost, validateProposalPlan } from '@/utils/quotationProposals';

import { buildQuotationMap } from '../../Solicitacao/prototype/quotationMap';

import { mapItemUuids, paymentChoices, paymentsMissing, proposalsFromMap } from './quotationAward';

// Mesmo desenho da 0022 de demonstração, menor: 3 itens, 4 fornecedores (um ainda não respondeu).
// 08/12/2026: a aprovação é por PROPOSTA (~~vencedor por item~~); AgroNutri aceita fornecimento parcial.
const supplier = (uuid: string, name: string, prices: (number | null)[], extra: Record<string, unknown> = {}) => ({
  uuid,
  name,
  received: true,
  date: null,
  prices,
  total_reported: null,
  freight: 0,
  discount: 0,
  delivery_days: 5,
  payment_condition: null,
  ...extra,
});

const map = buildQuotationMap({
  items: [
    { uuid: 'i1', product: 'Semente', description: 'Semente milho', quantity: 45 },
    { uuid: 'i2', product: 'NPK', description: 'Adubo NPK', quantity: 12 },
    { uuid: 'i3', product: 'Herbicida', description: 'Herbicida', quantity: 60 },
  ],
  suppliers: [
    supplier('q-sementes', 'Sementes Brasil', [880, null, null]),
    supplier('q-agronutri', 'AgroNutri', [925, 3090, 48.5], { accepts_partial: true, freight: 200 }),
    supplier('q-campo', 'Campo Forte', [null, 3020, 51], { discount: 100 }),
    supplier('q-agrovale', 'AgroVale', [800, 2000, 10], { received: false }),
  ],
});

const proposals = proposalsFromMap(map);
const items = mapItemUuids(map);
const byUuid = (uuid: string) => proposals.find((p) => p.uuid === uuid)!;

describe('finalizar a cotação por proposta', () => {
  it('as propostas do mapa: só quem respondeu, com os itens cotados, o frete, o desconto e o parcial', () => {
    expect(proposals.map((p) => p.uuid).sort()).toEqual(['q-agronutri', 'q-campo', 'q-sementes']);
    expect(byUuid('q-sementes').items).toEqual([{ itemUuid: 'i1', quantity: 45, unitPrice: 880 }]);
    expect(byUuid('q-agronutri')).toMatchObject({ acceptsPartial: true, freight: 200 });
    expect(byUuid('q-campo')).toMatchObject({ acceptsPartial: false, discount: 100 });
  });

  it('aprovar a proposta leva todos os itens dela para a mesma ordem, com o preço cotado', () => {
    const plan = buildProposalPlan(items, proposals, ['q-campo']);
    expect(plan.orders).toEqual([
      {
        proposalUuid: 'q-campo',
        supplier: 'Campo Forte',
        items: [
          { item_uuid: 'i2', quantity: 12, unit_price: 3020 },
          { item_uuid: 'i3', quantity: 60, unit_price: 51 },
        ],
        itemsTotal: 39300,
        freight: 0,
        discount: 100,
        total: 39200,
      },
    ]);
    expect(plan.pendingItemUuids).toEqual(['i1']);
  });

  it('sugere a combinação de propostas de menor custo que cobre tudo', () => {
    // Sementes (39.600) + Campo Forte (39.200) = 78.800; AgroNutri sozinha = 81.615 + 200 de frete.
    const suggestion = suggestLowestCost(items, proposals);
    expect([...(suggestion?.approved ?? [])].sort()).toEqual(['q-campo', 'q-sementes']);
    expect(suggestion?.total).toBe(78800);
    expect(suggestion?.covered).toBe(3);
  });

  it('item em duas propostas aprovadas sai da que aceita fornecimento parcial', () => {
    const plan = buildProposalPlan(items, proposals, ['q-sementes', 'q-agronutri']);
    expect(plan.conflicts.map((c) => [c.itemUuid, c.kept])).toEqual([['i1', 'q-sementes']]);
    expect(plan.orders.find((o) => o.proposalUuid === 'q-agronutri')?.items.map((i) => i.item_uuid)).toEqual(['i2', 'i3']);
    expect(validateProposalPlan(plan)).toBeNull();
  });

  it('duas propostas que não aceitam parcial e cotaram o mesmo item não finalizam juntas', () => {
    const strict = proposals.map((p) => ({ ...p, acceptsPartial: false }));
    expect(validateProposalPlan(buildProposalPlan(items, strict, ['q-agronutri', 'q-campo']))).toBe('impossible');
  });

  // 29/12/2026 (front oficial): a escolha da condição de pagamento por proposta.
  it('pede a condição só da proposta marcada que ofereceu mais de uma', () => {
    const [sementes, agronutri] = map.suppliers.map((s) => s.uuid);
    const offers = {
      ...map,
      suppliers: map.suppliers.map((s) => ({
        ...s,
        payment_conditions: s.uuid === agronutri ? ['30 dias', '30/60 dias'] : ['À vista'],
      })),
    };
    expect(paymentChoices(offers, [sementes])).toEqual({});
    const choices = paymentChoices(offers, [sementes, agronutri]);
    expect(choices).toEqual({ [agronutri]: ['30 dias', '30/60 dias'] });
    expect(paymentsMissing(choices, {})).toEqual([agronutri]);
    expect(paymentsMissing(choices, { [agronutri]: '90 dias' })).toEqual([agronutri]);
    expect(paymentsMissing(choices, { [agronutri]: '30 dias' })).toEqual([]);
  });

  it('a ordem de maior valor mantém o código; a outra vira filha', () => {
    const plan = buildProposalPlan(items, proposals, ['q-sementes', 'q-campo']);
    expect(numberProposalOrders('0022', plan.orders).map((n) => [n.code, n.order.supplier])).toEqual([
      ['0022', 'Sementes Brasil'],
      ['0022-2', 'Campo Forte'],
    ]);
  });
});
