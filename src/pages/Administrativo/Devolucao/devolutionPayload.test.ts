// 29/12/2026 (front oficial): envio da devolução interna ao estoque, com a requisição de origem POR ITEM.
import { describe, expect, it } from 'vitest';

import type { DevolutionCreateForm, DevolutionItemForm, DevolutionUpdateForm } from '@/@types/v2/Devolutions';

import {
  buildCreateDevolutionPayload,
  buildUpdateDevolutionPatch,
  emptyDevolutionItem,
  originRequisitionOption,
  requisitionOptionLabel,
  requisitionToOption,
} from './devolutionPayload';

const item = (overrides: Partial<DevolutionItemForm> = {}): DevolutionItemForm => ({
  ...emptyDevolutionItem(),
  stock_id: { label: 'Adubo', value: 'stock-1' },
  quantity: 10,
  amount: 20,
  cost_center_id: { label: 'CC', value: 'cc-1' },
  product_uuid: 'prod-1',
  ...overrides,
});

const createForm = (items: DevolutionItemForm[]): DevolutionCreateForm => ({
  date: '2026-12-10',
  requester: { label: 'Maria', value: 'Maria' },
  items,
});

const updateForm: DevolutionUpdateForm = {
  date: '2026-12-10',
  requester: { label: 'Maria', value: 'Maria' },
  cost_center_id: { label: 'CC', value: 'cc-1' },
  quantity: 5,
  amount: 10,
  stock_id: null,
};

describe('buildCreateDevolutionPayload', () => {
  it('sem origem, o item não manda o campo nem os dados só da tela', () => {
    expect(buildCreateDevolutionPayload(createForm([item()])).items).toEqual([
      { stock_uuid: 'stock-1', quantity: 10, amount: 20, cost_center_uuid: 'cc-1' },
    ]);
  });

  it('o vínculo vai por item, nunca no cabeçalho', () => {
    const payload = buildCreateDevolutionPayload(
      createForm([item({ origin_requisition: { label: '0042', value: 'linha-42' } }), item()])
    );
    expect(payload).not.toHaveProperty('origin_requisition_uuid');
    expect(payload.items[0].origin_requisition_uuid).toBe('linha-42');
    expect(payload.items[1]).not.toHaveProperty('origin_requisition_uuid');
  });
});

describe('buildUpdateDevolutionPatch', () => {
  it('sem mexer na origem, não a manda (a API preserva o vínculo)', () => {
    expect(buildUpdateDevolutionPatch(updateForm, { quantity: true })).toEqual({ quantity: 5 });
  });

  it('escolher manda o uuid da linha; limpar manda null', () => {
    const origin_requisition = { label: '0042', value: 'linha-42' };
    expect(buildUpdateDevolutionPatch({ ...updateForm, origin_requisition }, { origin_requisition: true })).toEqual({
      origin_requisition_uuid: 'linha-42',
    });
    expect(
      buildUpdateDevolutionPatch({ ...updateForm, origin_requisition: null }, { origin_requisition: true })
    ).toEqual({ origin_requisition_uuid: null });
  });
});

describe('rótulo da requisição (a API não manda pronto)', () => {
  const option = {
    uuid: 'linha-42',
    code: '0042',
    date: '2026-12-01',
    cost_center: { uuid: 'cc-x', description: 'Centro X' },
    quantity: 10,
    returned: 4,
    available: 6,
  };

  it('código, data e centro de custo, com o saldo nas opções', () => {
    expect(requisitionToOption(option)).toEqual({ label: '0042 · 01/12/2026 · Centro X', value: 'linha-42' });
    expect(requisitionOptionLabel(option, 'saldo a devolver: {available}')).toBe(
      '0042 · 01/12/2026 · Centro X (saldo a devolver: 6)'
    );
    expect(requisitionOptionLabel({ ...option, date: null, cost_center: null })).toBe('0042');
  });

  it('o detalhe preenche o campo; sem origem fica vazio', () => {
    expect(originRequisitionOption(option)).toEqual({ label: '0042 · 01/12/2026 · Centro X', value: 'linha-42' });
    expect(originRequisitionOption(undefined)).toBeNull();
    expect(originRequisitionOption(null)).toBeNull();
  });
});
