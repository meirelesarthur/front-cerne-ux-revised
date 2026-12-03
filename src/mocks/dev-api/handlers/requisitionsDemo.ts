// -----------------------------------------------------------------------------
// DEV MOCKS — Requisição / Saída do protótipo fiscal (onda F7b da fila fiscal, 03/12/2026; não portar). Só com
// `FISCAL_PROTOTYPE`. ESP-34 (custo do item de estoque no consumo), regras 5 e 6 e aceite 3: o item de estoque entra
// no custo quando sai, no centro de custo informado; a saída sem centro é recusada com a MESMA frase da tela
// (`requisitionCostCenter`, critério geral 11).
//
// Dados fictícios, coerentes com as Ordens e as notas da onda F7a (Fazenda Santa Rita, a fazenda do login de
// desenvolvimento): o NPK 20-05-20 da NF-e 77310 (ordem 0012) está no Depósito de insumos; os óleos e a graxa, no
// Almoxarifado da oficina. Os centros são os da estrutura gerencial (`managementStructureDemo.ts`).
//
// Caminhos (sobrepõem o mock sintético só com a flag):
//   GET  /requisitions (product_uuid, warehouse_uuid, cost_center_uuid, date_from, date_to, page, per_page)
//   GET  /requisitions/:uuid · POST /requisitions (lote; recusa a saída sem centro) · DELETE /requisitions/:uuid
//   GET  /prototype/requisitions/warehouses · GET /prototype/requisitions/stocks?warehouse_uuid=&search=
// -----------------------------------------------------------------------------

import type { MockResult, MockRoute } from '../index';

import { languageRequisitions as PT } from '@/constants/languages/languagePtBr/languageRequisitions';

import type { RequisitionDetail, RequisitionListItem } from '@/@types/v2/Requisitions';
import type { StockListItem } from '@/@types/v2/Stocks';
import type { WarehouseListItem } from '@/@types/v2/Warehouses';
import { requisitionCostCenter, requisitionCostCenterText } from '@/utils/requisitionCostCenter';

import { currentDemoActor } from './demoTenant';
import { demoFarmCenters } from './managementStructureDemo';
import { DEMO_FARMS, DEMO_PEOPLE } from './purchaseParametersDemo';

const FARM = DEMO_FARMS.SANTA_RITA.uuid;
const COST_TEXTS = { one: PT.requisition.form.costOnExit.blockOne, many: PT.requisition.form.costOnExit.blockMany };
const STATUS = { 1: 'Aguardando assinatura', 2: 'Assinada' } as const;
const CLASSIFICATION: Record<string, string> = { N: 'Não classificado', C: 'Capex', O: 'Opex' };

const WAREHOUSES: WarehouseListItem[] = [
  {
    uuid: 'demo-wh-oficina',
    initials: 'ALM',
    description: 'Almoxarifado da oficina',
    type: 'insumos',
    type_label: 'Insumos',
    is_active: true,
    created_at: '2026-01-10T08:00:00',
    updated_at: null,
  },
  {
    uuid: 'demo-wh-insumos',
    initials: 'DEP',
    description: 'Depósito de insumos',
    type: 'insumos',
    type_label: 'Insumos',
    is_active: true,
    created_at: '2026-01-10T08:00:00',
    updated_at: null,
  },
];

interface DemoStock {
  uuid: string;
  product: { uuid: string; code: string; description: string };
  warehouse_uuid: string;
  quantity: number;
  unit: string;
  average_cost: number;
}

function initialStocks(): DemoStock[] {
  return [
    { uuid: 'demo-st-001', product: { uuid: 'demo-pr-oleo', code: 'LUB-015', description: 'Óleo 15W-40' }, warehouse_uuid: 'demo-wh-oficina', quantity: 48, unit: 'L', average_cost: 38.5 },
    { uuid: 'demo-st-002', product: { uuid: 'demo-pr-hidr', code: 'LUB-068', description: 'Óleo hidráulico 68' }, warehouse_uuid: 'demo-wh-oficina', quantity: 60, unit: 'L', average_cost: 31.2 },
    { uuid: 'demo-st-003', product: { uuid: 'demo-pr-graxa', code: 'LUB-101', description: 'Graxa de lítio' }, warehouse_uuid: 'demo-wh-oficina', quantity: 12, unit: 'KG', average_cost: 22 },
    { uuid: 'demo-st-004', product: { uuid: 'demo-pr-npk', code: 'FER-2052', description: 'NPK 20-05-20' }, warehouse_uuid: 'demo-wh-insumos', quantity: 12, unit: 't', average_cost: 3480 },
    { uuid: 'demo-st-005', product: { uuid: 'demo-pr-ureia', code: 'FER-045', description: 'Ureia 45%' }, warehouse_uuid: 'demo-wh-insumos', quantity: 4, unit: 't', average_cost: 3900 },
    { uuid: 'demo-st-006', product: { uuid: 'demo-pr-inset', code: 'DEF-210', description: 'Inseticida lagarta' }, warehouse_uuid: 'demo-wh-insumos', quantity: 35, unit: 'L', average_cost: 182.5 },
  ];
}

interface DemoRequisition {
  uuid: string;
  code: string;
  status: 1 | 2;
  requester: string;
  classification: string;
  stock_uuid: string;
  quantity: number;
  amount: number;
  cost_center_uuid: string;
  user: { uuid: string; name: string };
  created_at: string;
}

function initialRequisitions(): DemoRequisition[] {
  const { CARLOS, ANA } = DEMO_PEOPLE;
  return [
    {
      uuid: 'demo-rq-001',
      code: '0003',
      status: 2,
      requester: 'Oficina — troca de óleo dos tratores',
      classification: 'O',
      stock_uuid: 'demo-st-001',
      quantity: 12,
      amount: 462,
      cost_center_uuid: 'demo-cc-004',
      user: CARLOS,
      created_at: '2026-11-26T14:20:00',
    },
    {
      uuid: 'demo-rq-002',
      code: '0004',
      status: 1,
      requester: 'Plantio da soja — talhões 3 a 7',
      classification: 'O',
      stock_uuid: 'demo-st-004',
      quantity: 8,
      amount: 27840,
      cost_center_uuid: 'demo-cc-002',
      user: ANA,
      created_at: '2026-11-28T07:40:00',
    },
    {
      uuid: 'demo-rq-003',
      code: '0004',
      status: 1,
      requester: 'Plantio da soja — talhões 3 a 7',
      classification: 'O',
      stock_uuid: 'demo-st-005',
      quantity: 2,
      amount: 7800,
      cost_center_uuid: 'demo-cc-003',
      user: ANA,
      created_at: '2026-11-28T07:40:00',
    },
  ];
}

let stocks = initialStocks();
let requisitions = initialRequisitions();
let counter = 3;

const refuse = (message: string): MockResult => ({ status: 422, body: null, asError: true, message, errors: null });
const stockOf = (uuid: string) => stocks.find((stock) => stock.uuid === uuid);
const warehouseOf = (uuid: string) => WAREHOUSES.find((warehouse) => warehouse.uuid === uuid);
const centerOf = (uuid: string) => {
  const found = [...demoFarmCenters(FARM), ...demoFarmCenters(DEMO_FARMS.BOA_VISTA.uuid)].find((center) => center.uuid === uuid);
  return found ? { uuid: found.uuid, description: found.name } : null;
};
const plain = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
const pad = (n: number) => String(n).padStart(2, '0');
const nowLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

function stockView(stock: DemoStock): StockListItem {
  const warehouse = warehouseOf(stock.warehouse_uuid);
  return {
    uuid: stock.uuid,
    product: { ...stock.product },
    warehouse: { uuid: stock.warehouse_uuid, initials: warehouse?.initials ?? '', description: warehouse?.description ?? '' },
    quantity: stock.quantity,
    unit: stock.unit,
    provider_lot: null,
    lot: null,
    expiration_date: null,
    average_cost: stock.average_cost,
    total: Math.round(stock.quantity * stock.average_cost * 100) / 100,
    info: `${stock.product.description} (${stock.quantity.toLocaleString('pt-BR')} ${stock.unit})`,
  };
}

function listItem(row: DemoRequisition): RequisitionListItem {
  const stock = stockOf(row.stock_uuid);
  const warehouse = stock ? warehouseOf(stock.warehouse_uuid) : undefined;
  return {
    uuid: row.uuid,
    status: { value: row.status, label: STATUS[row.status] },
    code: row.code,
    product: stock ? { ...stock.product } : null,
    quantity: row.quantity,
    unit: stock?.unit ?? null,
    warehouse: warehouse ? { uuid: warehouse.uuid, description: warehouse.description } : null,
    cost_center: centerOf(row.cost_center_uuid),
    user: { ...row.user },
    created_at: row.created_at,
  };
}

function detail(row: DemoRequisition): RequisitionDetail {
  const item = listItem(row);
  return {
    uuid: row.uuid,
    code: row.code,
    type: 'Requisição',
    requester: row.requester,
    classification: CLASSIFICATION[row.classification] ?? row.classification,
    area: null,
    product: item.product,
    warehouse: item.warehouse,
    quantity: row.quantity,
    unit: item.unit,
    user: item.user,
    created_at: row.created_at,
  };
}

const page = <T>(rows: T[], params: Record<string, any>) => {
  const perPage = Number(params.per_page) || 25;
  const current = Number(params.page) || 1;
  return {
    body: rows.slice((current - 1) * perPage, current * perPage),
    meta: { current_page: current, last_page: Math.max(1, Math.ceil(rows.length / perPage)), per_page: perPage, total: rows.length, from: null, to: null, links: { first: null, prev: null, next: null, last: null } },
  };
};

export const requisitionsDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/requisitions\/warehouses$/,
    handler: ({ params }) => {
      const search = plain(params.search);
      return page(
        WAREHOUSES.filter((warehouse) => !search || plain(`${warehouse.initials} ${warehouse.description}`).includes(search)),
        params
      );
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/requisitions\/stocks$/,
    handler: ({ params }) => {
      const search = plain(params.search);
      const rows = stocks
        .filter((stock) => !params.warehouse_uuid || stock.warehouse_uuid === params.warehouse_uuid)
        .filter((stock) => stock.quantity > 0)
        .filter((stock) => !search || plain(`${stock.product.code} ${stock.product.description}`).includes(search))
        .map(stockView);
      return page(rows, params);
    },
  },
  {
    method: 'get',
    pattern: /^\/requisitions$/,
    handler: ({ params }) => {
      const rows = [...requisitions]
        .sort((a, b) => b.code.localeCompare(a.code) || a.uuid.localeCompare(b.uuid))
        .filter((row) => !params.cost_center_uuid || row.cost_center_uuid === params.cost_center_uuid)
        .filter((row) => !params.product_uuid || stockOf(row.stock_uuid)?.product.uuid === params.product_uuid)
        .filter((row) => !params.warehouse_uuid || stockOf(row.stock_uuid)?.warehouse_uuid === params.warehouse_uuid)
        .filter((row) => !params.date_from || row.created_at.slice(0, 10) >= String(params.date_from))
        .filter((row) => !params.date_to || row.created_at.slice(0, 10) <= String(params.date_to))
        .map(listItem);
      return page(rows, params);
    },
  },
  {
    method: 'get',
    pattern: /^\/requisitions\/([^/]+)$/,
    handler: ({ match }) => {
      const row = requisitions.find((item) => item.uuid === match[1]);
      return row ? { body: detail(row) } : { status: 404, body: null, asError: true, message: 'Requisição não encontrada.', errors: null };
    },
  },
  // Saída em lote: `{ requester, classification, area_uuid?, items: [{ stock_uuid, quantity, amount, warehouse_uuid,
  // cost_center_uuid }] }`. ESP-34, aceite 3: sem centro, recusa com a mesma frase da tela.
  {
    method: 'post',
    pattern: /^\/requisitions$/,
    handler: ({ body }) => {
      const input = (typeof body === 'string' ? JSON.parse(body || '{}') : body ?? {}) as Record<string, any>;
      const items: Record<string, any>[] = Array.isArray(input.items) ? input.items : [];
      if (items.length === 0) return refuse(PT.requisition.form.validation.itemsMin);
      const missing = requisitionCostCenter(items.map((item) => ({ cost_center: item.cost_center_uuid })));
      if (missing) return refuse(requisitionCostCenterText(missing, COST_TEXTS));
      for (const item of items) {
        const stock = stockOf(String(item.stock_uuid ?? ''));
        if (!stock) return refuse(PT.requisition.form.validation.itemStockRequired);
        if (!(Number(item.quantity) > 0) || Number(item.quantity) > stock.quantity) return refuse(PT.requisition.form.fields.item.insufficientStock);
        if (!centerOf(String(item.cost_center_uuid))) return refuse(PT.requisition.form.validation.costCenterRequired);
      }
      counter += 1;
      const code = String(counter + 1).padStart(4, '0');
      const at = nowLocal();
      // Rodada final fiscal (03/12/2026): o responsável gravado é quem está usando (o mesmo nome que o formulário
      // mostra), e não sempre o usuário de dev.
      const actor = currentDemoActor();
      const created = items.map((item, index) => {
        const stock = stockOf(String(item.stock_uuid)) as DemoStock;
        stock.quantity = Math.round((stock.quantity - Number(item.quantity)) * 1000) / 1000;
        const row: DemoRequisition = {
          uuid: `demo-rq-${String(counter).padStart(3, '0')}-${index + 1}`,
          code,
          status: 1,
          requester: String(input.requester ?? ''),
          classification: String(input.classification ?? 'N'),
          stock_uuid: stock.uuid,
          quantity: Number(item.quantity),
          amount: Number(item.amount) || Math.round(Number(item.quantity) * stock.average_cost * 100) / 100,
          cost_center_uuid: String(item.cost_center_uuid),
          user: { uuid: actor.uuid, name: actor.name },
          created_at: at,
        };
        requisitions.push(row);
        return detail(row);
      });
      return { status: 201, body: created };
    },
  },
  {
    method: 'delete',
    pattern: /^\/requisitions\/([^/]+)$/,
    handler: ({ match }) => {
      const row = requisitions.find((item) => item.uuid === match[1]);
      if (!row) return { status: 404, body: null, asError: true, message: 'Requisição não encontrada.', errors: null };
      const stock = stockOf(row.stock_uuid);
      if (stock) stock.quantity = Math.round((stock.quantity + row.quantity) * 1000) / 1000;
      requisitions = requisitions.filter((item) => item.uuid !== row.uuid);
      return { status: 204, body: null };
    },
  },
];

/** Volta ao começo (testes). */
export function resetRequisitionsDemo(): void {
  stocks = initialStocks();
  requisitions = initialRequisitions();
  counter = 3;
}
