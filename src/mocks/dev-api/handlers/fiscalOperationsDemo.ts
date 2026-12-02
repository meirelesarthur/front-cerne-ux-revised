// -----------------------------------------------------------------------------
// DEV MOCKS — Operações e Tipos de operação de DEMONSTRAÇÃO (protótipo, 01/12/2026, não portar).
//
// Reunião de Suprimentos (01/12): a Operação é o nome livre que aparece na ordem de compra e nas
// notas; a regra (direção, produto ou serviço, finalidade, o que gera) mora no Tipo de operação.
// Tudo em memória (recarregar a página volta ao início). Caminhos próprios, que não colidem com
// `/operations` (operação agrícola) nem com a natureza de operação de hoje:
//   /prototype/operation-types    (lista, /options, detalhe, criar, editar, excluir)
//   /prototype/fiscal-operations  (lista, detalhe, criar, editar, excluir)
// Ligado por `PURCHASE_ORDER_PROTOTYPE`. Nomes fictícios.
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import type { OperationTypeRule } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';

interface DemoOperationType extends OperationTypeRule {
  uuid: string;
  name: string;
  description: string | null;
  is_enabled: boolean;
}

interface DemoOperation {
  uuid: string;
  name: string;
  description: string | null;
  is_enabled: boolean;
  operation_type_uuid: string;
}

const typeUuid = (n: number) => `demo-ot-${String(n).padStart(3, '0')}`;
const operationUuid = (n: number) => `demo-op-${String(n).padStart(3, '0')}`;

const ALL = { generates_financial: true, moves_stock: true, generates_fiscal: true, generates_accounting: true };

let types: DemoOperationType[] = [
  { uuid: typeUuid(1), name: 'Compra para consumo', description: 'Material de uso no escritório e na sede.', direction: 'entrada', item_kind: 'produto', purpose: 'consumo', ...ALL, moves_stock: false, is_enabled: true },
  { uuid: typeUuid(2), name: 'Compra de insumos', description: 'Defensivos, fertilizantes e sementes que entram no estoque.', direction: 'entrada', item_kind: 'produto', purpose: 'insumo', ...ALL, is_enabled: true },
  { uuid: typeUuid(3), name: 'Compra de imobilizado', description: 'Máquinas, implementos e benfeitorias.', direction: 'entrada', item_kind: 'produto', purpose: 'imobilizado', ...ALL, moves_stock: false, is_enabled: true },
  { uuid: typeUuid(4), name: 'Bonificação recebida', description: 'Item que vem sem custo junto da compra.', direction: 'entrada', item_kind: 'produto', purpose: 'bonificacao', ...ALL, generates_financial: false, is_enabled: true },
  { uuid: typeUuid(5), name: 'Serviço tomado', description: 'Serviço de terceiros contratado pela fazenda.', direction: 'entrada', item_kind: 'servico', purpose: 'consumo', ...ALL, moves_stock: false, is_enabled: true },
  { uuid: typeUuid(6), name: 'Frete sobre compra', description: 'Transporte da mercadoria comprada.', direction: 'entrada', item_kind: 'servico', purpose: 'frete', ...ALL, moves_stock: false, is_enabled: true },
  { uuid: typeUuid(7), name: 'Venda de produção', description: 'Saída da produção vendida.', direction: 'saida', item_kind: 'produto', purpose: 'venda', ...ALL, is_enabled: true },
];

let operations: DemoOperation[] = [
  { uuid: operationUuid(1), name: 'Compra de material de escritório', description: null, is_enabled: true, operation_type_uuid: typeUuid(1) },
  { uuid: operationUuid(2), name: 'Compra de defensivos', description: null, is_enabled: true, operation_type_uuid: typeUuid(2) },
  { uuid: operationUuid(3), name: 'Compra de fertilizantes', description: null, is_enabled: true, operation_type_uuid: typeUuid(2) },
  { uuid: operationUuid(4), name: 'Compra de sementes', description: null, is_enabled: true, operation_type_uuid: typeUuid(2) },
  { uuid: operationUuid(5), name: 'Compra de máquinas e implementos', description: null, is_enabled: true, operation_type_uuid: typeUuid(3) },
  { uuid: operationUuid(6), name: 'Bonificação de fornecedor', description: 'Ex.: duas unidades a mais na mesma compra.', is_enabled: true, operation_type_uuid: typeUuid(4) },
  { uuid: operationUuid(7), name: 'Manutenção de máquinas por terceiros', description: null, is_enabled: true, operation_type_uuid: typeUuid(5) },
  { uuid: operationUuid(8), name: 'Frete de insumos', description: null, is_enabled: true, operation_type_uuid: typeUuid(6) },
  { uuid: operationUuid(9), name: 'Venda de soja', description: null, is_enabled: false, operation_type_uuid: typeUuid(7) },
];

let typeCounter = 0;
let operationCounter = 0;

const parseBody = (body: unknown): Record<string, any> => {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, any>;
    } catch {
      return {};
    }
  }
  return (body as Record<string, any>) ?? {};
};

const norm = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'pt-BR');

function paginate<T>(rows: T[], params: Record<string, any>) {
  const perPage = Number(params.per_page) || 10;
  const page = Number(params.page) || 1;
  const start = (page - 1) * perPage;
  return {
    body: rows.slice(start, start + perPage),
    meta: {
      current_page: page,
      last_page: Math.max(1, Math.ceil(rows.length / perPage)),
      per_page: perPage,
      total: rows.length,
    },
  };
}

const MISSING = { status: 404, body: null };

const typeView = (t: DemoOperationType) => ({
  ...t,
  operations_count: operations.filter((o) => o.operation_type_uuid === t.uuid).length,
});

const typeOption = (t: DemoOperationType) => ({
  uuid: t.uuid,
  name: t.name,
  direction: t.direction,
  item_kind: t.item_kind,
  purpose: t.purpose,
  generates_financial: t.generates_financial,
  moves_stock: t.moves_stock,
  generates_fiscal: t.generates_fiscal,
  generates_accounting: t.generates_accounting,
});

const operationView = (o: DemoOperation) => {
  const type = types.find((t) => t.uuid === o.operation_type_uuid);
  return {
    uuid: o.uuid,
    name: o.name,
    description: o.description,
    is_enabled: o.is_enabled,
    operation_type: type ? typeOption(type) : null,
  };
};

function typeFromInput(input: Record<string, any>, base: Partial<DemoOperationType> = {}): Omit<DemoOperationType, 'uuid'> {
  return {
    name: String(input.name ?? base.name ?? '').trim(),
    description: input.description ?? null,
    direction: input.direction ?? base.direction ?? 'entrada',
    item_kind: input.item_kind ?? base.item_kind ?? 'produto',
    purpose: input.purpose ?? base.purpose ?? 'consumo',
    generates_financial: !!(input.generates_financial ?? base.generates_financial),
    moves_stock: !!(input.moves_stock ?? base.moves_stock),
    generates_fiscal: !!(input.generates_fiscal ?? base.generates_fiscal),
    generates_accounting: !!(input.generates_accounting ?? base.generates_accounting),
    is_enabled: input.is_enabled !== false,
  };
}

// ---- Tipos de operação --------------------------------------------------------

const operationTypeRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/operation-types\/options$/,
    handler: () => ({ body: types.filter((t) => t.is_enabled).sort(byName).map(typeOption) }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/operation-types$/,
    handler: ({ params }) => {
      const search = norm(params.search).trim();
      const rows = types
        .filter((t) => !search || norm(`${t.name} ${t.description ?? ''}`).includes(search))
        .sort(byName)
        .map(typeView);
      return paginate(rows, params);
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/operation-types\/([^/]+)$/,
    handler: ({ match }) => {
      const found = types.find((t) => t.uuid === match[1]);
      return found ? { body: typeView(found) } : MISSING;
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/operation-types$/,
    handler: ({ body }) => {
      const data = typeFromInput(parseBody(body));
      if (!data.name) return { status: 422, body: null };
      typeCounter += 1;
      const created: DemoOperationType = { ...data, uuid: `demo-ot-new-${typeCounter}` };
      types = [...types, created];
      return { status: 201, body: typeView(created) };
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/operation-types\/([^/]+)$/,
    handler: ({ match, body }) => {
      const current = types.find((t) => t.uuid === match[1]);
      if (!current) return MISSING;
      const updated: DemoOperationType = { ...typeFromInput(parseBody(body), current), uuid: current.uuid };
      types = types.map((t) => (t.uuid === current.uuid ? updated : t));
      return { body: typeView(updated) };
    },
  },
  {
    method: 'delete',
    pattern: /^\/prototype\/operation-types\/([^/]+)$/,
    handler: ({ match }) => {
      if (!types.some((t) => t.uuid === match[1])) return MISSING;
      // A tela só deixa excluir tipo sem operação; aqui fica a mesma trava.
      if (operations.some((o) => o.operation_type_uuid === match[1])) return { status: 409, body: null };
      types = types.filter((t) => t.uuid !== match[1]);
      return { status: 204, body: null };
    },
  },
];

// ---- Operações ----------------------------------------------------------------

const operationRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/fiscal-operations$/,
    handler: ({ params }) => {
      const search = norm(params.search).trim();
      const rows = operations
        .map(operationView)
        .filter((o) => !search || norm(`${o.name} ${o.description ?? ''} ${o.operation_type?.name ?? ''}`).includes(search))
        .sort(byName);
      return paginate(rows, params);
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/fiscal-operations\/([^/]+)$/,
    handler: ({ match }) => {
      const found = operations.find((o) => o.uuid === match[1]);
      return found ? { body: operationView(found) } : MISSING;
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/fiscal-operations$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const name = String(input.name ?? '').trim();
      if (!name || !types.some((t) => t.uuid === input.operation_type_uuid)) return { status: 422, body: null };
      operationCounter += 1;
      const created: DemoOperation = {
        uuid: `demo-op-new-${operationCounter}`,
        name,
        description: input.description ?? null,
        is_enabled: input.is_enabled !== false,
        operation_type_uuid: input.operation_type_uuid,
      };
      operations = [...operations, created];
      return { status: 201, body: operationView(created) };
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/fiscal-operations\/([^/]+)$/,
    handler: ({ match, body }) => {
      const input = parseBody(body);
      const current = operations.find((o) => o.uuid === match[1]);
      if (!current) return MISSING;
      const updated: DemoOperation = {
        ...current,
        name: String(input.name ?? current.name).trim(),
        description: input.description ?? null,
        is_enabled: input.is_enabled !== false,
        operation_type_uuid: input.operation_type_uuid ?? current.operation_type_uuid,
      };
      operations = operations.map((o) => (o.uuid === current.uuid ? updated : o));
      return { body: operationView(updated) };
    },
  },
  {
    method: 'delete',
    pattern: /^\/prototype\/fiscal-operations\/([^/]+)$/,
    handler: ({ match }) => {
      if (!operations.some((o) => o.uuid === match[1])) return MISSING;
      operations = operations.filter((o) => o.uuid !== match[1]);
      return { status: 204, body: null };
    },
  },
];

export const fiscalOperationsDemoRoutes: MockRoute[] = [...operationTypeRoutes, ...operationRoutes];
