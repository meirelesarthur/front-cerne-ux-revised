import { describe, expect, it } from 'vitest';

import {
  applyShipment,
  closeDeliveryProblem,
  closeDeliveryProblemText,
  deliveryItemBalance,
  type FutureDeliveryFacts,
  futureDeliveryHarvestProblem,
  type FutureDeliveryProblemTexts,
  harvestRequiredText,
  proposeFutureDelivery,
  shipmentCheck,
  shipmentProblemText,
} from './futureDeliveryBalance';

const delivery = (over: Partial<FutureDeliveryFacts> = {}): FutureDeliveryFacts => ({
  uuid: 'fd-1',
  label: 'NF-e 8801 série 1',
  supplier_uuid: 'agrovale',
  issued_at: '2026-10-05',
  status: 'open',
  items: [{ key: 'i1', product: 'Soja TMG 7063', unit: 'SC', purchased: 100, received: 40 }],
  ...over,
});

const TEXTS: FutureDeliveryProblemTexts = {
  noDelivery: { reason: 'Sem entrega futura de {product}.', nextStep: 'Lance a entrega futura.' },
  overBalance: { reason: '{quantity} {unit} de {product}; saldo {balance} na {delivery}.', nextStep: 'Confira.' },
  close: { notOpen: 'Não está aberta.', permission: 'Sem permissão.', reason: 'Informe o motivo.', reasonLength: 'Até {max}.' },
};

describe('futureDeliveryBalance — safra da entrega futura de insumo (07/12/2026)', () => {
  const adubo = { product: 'Adubo NPK 04-14-08', product_type: 'insumo' };
  const trator = { product: 'Trator 110 cv', product_type: 'imobilizado' };

  it('insumo sem safra é barrado; com safra, passa', () => {
    expect(futureDeliveryHarvestProblem([adubo], null)).toEqual([adubo]);
    expect(futureDeliveryHarvestProblem([adubo], '   ')).toEqual([adubo]);
    expect(futureDeliveryHarvestProblem([adubo], 'Safra 2026/2027')).toEqual([]);
  });

  it('os outros tipos seguem com a safra opcional; na nota mista, só o insumo pede', () => {
    expect(futureDeliveryHarvestProblem([trator], null)).toEqual([]);
    expect(futureDeliveryHarvestProblem([{ product: 'Sem tipo', product_type: null }], null)).toEqual([]);
    expect(futureDeliveryHarvestProblem([trator, adubo], null)).toEqual([adubo]);
  });

  it('a frase leva o produto', () => {
    expect(harvestRequiredText(['Adubo NPK 04-14-08'], { reason: 'Falta a safra de {product}.', nextStep: 'Escolha a safra.' })).toEqual({
      reason: 'Falta a safra de Adubo NPK 04-14-08.',
      nextStep: 'Escolha a safra.',
    });
  });
});

describe('futureDeliveryBalance — saldo e proposta', () => {
  it('saldo = comprado − recebido, nunca negativo', () => {
    expect(deliveryItemBalance({ purchased: 100, received: 40 })).toBe(60);
    expect(deliveryItemBalance({ purchased: 100, received: 140 })).toBe(0);
  });

  it('propõe a entrega futura mais antiga com saldo, do mesmo fornecedor e produto (ESP-20, regra 2)', () => {
    const newer = delivery({ uuid: 'fd-2', label: 'NF-e 8890 série 1', issued_at: '2026-11-20' });
    expect(proposeFutureDelivery([newer, delivery()], 'agrovale', 'soja tmg 7063')).toBe('fd-1');
    expect(proposeFutureDelivery([delivery()], 'outro', 'Soja TMG 7063')).toBeNull();
    expect(proposeFutureDelivery([delivery()], 'agrovale', 'Milho híbrido')).toBeNull();
    expect(proposeFutureDelivery([delivery({ status: 'closed' })], 'agrovale', 'Soja TMG 7063')).toBeNull();
    const empty = delivery({ items: [{ key: 'i1', product: 'Soja TMG 7063', unit: 'SC', purchased: 100, received: 100 }] });
    expect(proposeFutureDelivery([empty], 'agrovale', 'Soja TMG 7063')).toBeNull();
  });
});

describe('futureDeliveryBalance — conferência da remessa', () => {
  const line = (quantity: number, over: Partial<{ key: string; product: string | null; delivery_uuid: string | null }> = {}) => ({
    key: 'r1',
    product: 'Soja TMG 7063',
    unit: 'SC',
    quantity,
    delivery_uuid: 'fd-1',
    ...over,
  });

  it('remessa de 70 com saldo de 60 é bloqueada (ESP-20, aceite 3)', () => {
    const { problems, receive } = shipmentCheck([line(70)], [delivery()], 'agrovale');
    expect(receive).toEqual([]);
    expect(shipmentProblemText(problems[0], TEXTS).reason).toBe('70 SC de Soja TMG 7063; saldo 60 na NF-e 8801 série 1.');
  });

  it('remessa sem entrega futura é bloqueada (ESP-20, aceite 4)', () => {
    const { problems } = shipmentCheck([line(20, { product: 'Milho híbrido', delivery_uuid: null })], [delivery()], 'agrovale');
    expect(problems).toEqual([{ code: 'noDelivery', key: 'r1', product: 'Milho híbrido' }]);
    expect(shipmentProblemText(problems[0], TEXTS).reason).toBe('Sem entrega futura de Milho híbrido.');
  });

  it('duas linhas do mesmo produto somam contra o mesmo saldo', () => {
    const { problems, receive } = shipmentCheck([line(40), line(30, { key: 'r2' })], [delivery()], 'agrovale');
    expect(receive).toHaveLength(1);
    expect(problems[0]).toMatchObject({ code: 'overBalance', key: 'r2', balance: 20 });
  });

  it('dentro do saldo, diz quanto baixa de cada entrega futura', () => {
    expect(shipmentCheck([line(60)], [delivery()], 'agrovale').receive).toEqual([
      { key: 'r1', delivery_uuid: 'fd-1', item_key: 'i1', quantity: 60 },
    ]);
  });
});

describe('futureDeliveryBalance — aplicar, concluir e encerrar', () => {
  it('remessa de 40 deixa saldo 60; a de 60 conclui (ESP-20, aceites 2 e 5)', () => {
    const start = delivery({ items: [{ key: 'i1', product: 'Soja TMG 7063', unit: 'SC', purchased: 100, received: 0 }] });
    const first = applyShipment(start, [{ item_key: 'i1', quantity: 40 }]);
    if ('error' in first) throw new Error('não aplicou');
    expect(deliveryItemBalance(first.delivery.items[0])).toBe(60);
    expect(first.concluded).toBe(false);
    const second = applyShipment(first.delivery, [{ item_key: 'i1', quantity: 60 }]);
    if ('error' in second) throw new Error('não aplicou');
    expect(second.concluded).toBe(true);
    expect(second.delivery.status).toBe('concluded');
  });

  it('o saldo nunca fica negativo: acima do saldo não aplica (ESP-20, regra 7)', () => {
    expect(applyShipment(delivery(), [{ item_key: 'i1', quantity: 70 }])).toEqual({ error: 'overBalance' });
    expect(applyShipment(delivery({ status: 'closed' }), [{ item_key: 'i1', quantity: 1 }])).toEqual({ error: 'notOpen' });
  });

  it('encerrar exige a aberta, permissão e motivo (ESP-20, regra 6)', () => {
    expect(closeDeliveryProblem({ status: 'concluded', allowed: true, reason: 'x' })).toBe('notOpen');
    expect(closeDeliveryProblem({ status: 'open', allowed: false, reason: 'x' })).toBe('permission');
    expect(closeDeliveryProblem({ status: 'open', allowed: true, reason: ' ' })).toBe('reason');
    expect(closeDeliveryProblemText('reasonLength', TEXTS)).toBe('Até 255.');
    expect(closeDeliveryProblem({ status: 'open', allowed: true, reason: 'O fornecedor não tem mais o produto.' })).toBeNull();
  });
});
