// Requisição / Saída do protótipo fiscal (onda F7b da fila fiscal, 03/12/2026; não portar): ESP-34, aceite 3 — a saída
// sem centro de custo é recusada com a mesma frase da tela (`requisitionCostCenter`); com centro, o item sai do
// estoque (ao custo médio) e entra no custo no centro informado.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { languageRequisitions as PT } from '@/constants/languages/languagePtBr/languageRequisitions';

import type { RequisitionDetail, RequisitionListItem } from '@/@types/v2/Requisitions';
import type { StockListItem } from '@/@types/v2/Stocks';

import type { MockRequest, MockResult } from '../index';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

type RequisitionsModule = typeof import('./requisitionsDemo');
type ManagementModule = typeof import('./managementStructureDemo');
let requisitions: RequisitionsModule;
let management: ManagementModule;

beforeEach(async () => {
  vi.resetModules();
  requisitions = await import('./requisitionsDemo');
  management = await import('./managementStructureDemo');
});

function call(method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}): MockResult {
  const route = requisitions.requisitionsDemoRoutes.find((candidate) => candidate.method === method && candidate.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  return route.handler({ method, path, params, body, match: path.match(route.pattern) as RegExpMatchArray, header: () => undefined });
}

const SANTA_RITA = '00000000-0000-4000-8000-000000000001';
const stocks = (warehouse: string) =>
  call('get', '/prototype/requisitions/stocks', null, { warehouse_uuid: warehouse }).body as StockListItem[];

function payload(items: { stock_uuid: string; quantity: number; cost_center_uuid: string | null }[]) {
  return {
    requester: 'Equipe de plantio',
    classification: 'O',
    items: items.map((item) => ({ ...item, amount: 0, warehouse_uuid: 'demo-wh-insumos' })),
  };
}

describe('saída com custo no consumo (ESP-34)', () => {
  it('sem centro de custo: recusa com a frase da tela, de um item ou de vários', () => {
    const [npk, ureia] = stocks('demo-wh-insumos');
    const one = call('post', '/requisitions', payload([{ stock_uuid: npk.uuid, quantity: 1, cost_center_uuid: null }]));
    expect(one.status).toBe(422);
    expect(one.message).toBe(PT.requisition.form.costOnExit.blockOne.replace('{row}', '1'));
    const many = call(
      'post',
      '/requisitions',
      payload([
        { stock_uuid: npk.uuid, quantity: 1, cost_center_uuid: null },
        { stock_uuid: ureia.uuid, quantity: 1, cost_center_uuid: '' },
      ])
    );
    expect(many.message).toBe(PT.requisition.form.costOnExit.blockMany.replace('{count}', '2'));
    expect(stocks('demo-wh-insumos')[0].quantity).toBe(npk.quantity);
  });

  it('com centro: o item sai do estoque no centro informado', () => {
    const npk = stocks('demo-wh-insumos').find((stock) => stock.product.code && stock.info.includes('NPK')) ?? stocks('demo-wh-insumos')[0];
    const center = management.demoFarmCenters(SANTA_RITA)[0];
    const done = call('post', '/requisitions', payload([{ stock_uuid: npk.uuid, quantity: 2, cost_center_uuid: center.uuid }]));
    expect(done.status).toBe(201);
    const [created] = done.body as RequisitionDetail[];
    expect(created.code).toBe('0005');
    expect(stocks('demo-wh-insumos').find((stock) => stock.uuid === npk.uuid)?.quantity).toBe(npk.quantity - 2);
    const listed = call('get', '/requisitions', null, { cost_center_uuid: center.uuid }).body as RequisitionListItem[];
    const row = listed.find((item) => item.code === '0005');
    expect(row?.cost_center?.uuid).toBe(center.uuid);
    expect(row?.quantity).toBe(2);
  });

  it('quantidade acima do estoque é recusada', () => {
    const [npk] = stocks('demo-wh-insumos');
    const center = management.demoFarmCenters(SANTA_RITA)[0];
    const response = call('post', '/requisitions', payload([{ stock_uuid: npk.uuid, quantity: npk.quantity + 1, cost_center_uuid: center.uuid }]));
    expect(response.message).toBe(PT.requisition.form.fields.item.insufficientStock);
  });
});
