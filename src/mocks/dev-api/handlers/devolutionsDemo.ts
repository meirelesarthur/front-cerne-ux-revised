// -----------------------------------------------------------------------------
// DEV MOCKS — DEVOLUÇÃO INTERNA AO ESTOQUE com requisição de origem (29/12/2026; não portar). Mesmo contrato e mesmas
// recusas da API do front oficial (`ResolveDevolutionOriginAction`):
//   GET   /devolutions/requisition-options?product_uuid=   (só requisição do produto com saldo a devolver)
//   POST  /devolutions            items[].origin_requisition_uuid (por item)
//   PATCH /devolutions/:uuid      origin_requisition_uuid (ausente preserva, `null` desfaz)
//   GET   /devolutions/:uuid      devolve `origin_requisition`
// O resto da devolução continua no mock sintético, que gera os produtos do estoque: por isso cada produto ganha duas
// requisições inventadas, sempre as mesmas para o mesmo produto.
// -----------------------------------------------------------------------------

import type { DevolutionRequisitionOption } from '@/@types/v2/Devolutions';

import type { MockResult, MockRoute } from '../index';
import { syntheticHandle } from '../synthetic';

export const DEVOLUTION_ORIGIN_MESSAGES = {
  notFound: 'A requisição de origem não foi encontrada nesta fazenda.',
  otherProduct:
    'A requisição de origem é de outro produto. Escolha uma requisição do mesmo produto da devolução.',
  overBalance: (available: number) =>
    `A quantidade devolvida é maior que o saldo a devolver da requisição de origem (disponível: ${Math.max(
      available,
      0
    ).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}).`,
};

const SEEDS = [
  { suffix: 'rq2', code: '0042', date: '2026-12-10', center: 'Lavoura de soja', quantity: 20, returned: 5 },
  { suffix: 'rq1', code: '0037', date: '2026-11-28', center: 'Oficina mecânica', quantity: 8, returned: 0 },
];

interface Origin {
  product: string;
  option: DevolutionRequisitionOption;
}

/** Devolvido nesta sessão, por linha de requisição. */
let returnedNow = new Map<string, number>();
/** Vínculo de cada devolução: a linha da requisição e quanto dela esta devolução já abateu. */
let links = new Map<string, { origin: string; quantity: number } | null>();

const round2 = (value: number) => Math.round(value * 100) / 100;

function originsOf(product: string): Origin[] {
  return SEEDS.map((seed) => {
    const uuid = `${product}:${seed.suffix}`;
    const returned = round2(seed.returned + (returnedNow.get(uuid) ?? 0));
    return {
      product,
      option: {
        uuid,
        code: seed.code,
        date: seed.date,
        cost_center: { uuid: `demo-cc-${seed.suffix}`, description: seed.center },
        quantity: seed.quantity,
        returned,
        available: round2(seed.quantity - returned),
      },
    };
  });
}

function findOrigin(uuid: string): Origin | undefined {
  const at = uuid.lastIndexOf(':');
  return at > 0 ? originsOf(uuid.slice(0, at)).find((origin) => origin.option.uuid === uuid) : undefined;
}

const refuse = (message: string): MockResult => ({ status: 422, body: null, asError: true, message, errors: null });

/** Recusa da origem, na ordem da API: existe, é do mesmo produto, tem saldo. `own` = o que esta devolução já usa. */
function originRefusal(originUuid: string, product: string | null, quantity: number, own = 0): string | null {
  const origin = findOrigin(originUuid);
  if (!origin) return DEVOLUTION_ORIGIN_MESSAGES.notFound;
  if (product && origin.product !== product) return DEVOLUTION_ORIGIN_MESSAGES.otherProduct;
  const available = round2(origin.option.available + own);
  return round2(quantity) > available ? DEVOLUTION_ORIGIN_MESSAGES.overBalance(available) : null;
}

const addReturned = (originUuid: string, quantity: number) =>
  returnedNow.set(originUuid, round2((returnedNow.get(originUuid) ?? 0) + quantity));

type Raw = Record<string, any>;

const dataOf = (response: ReturnType<typeof syntheticHandle>) => (response?.data as { data?: any } | undefined)?.data;

/** Produto do estoque da linha, pelo mock sintético; desconhecido = `null` (não recusa por produto). */
function productOfStock(stockUuid: unknown): string | null {
  const rows = dataOf(syntheticHandle({ method: 'get', path: '/stocks', params: { per_page: 100 }, body: undefined }));
  const stock = (Array.isArray(rows) ? (rows as Raw[]) : []).find((row) => row.uuid === stockUuid);
  return stock?.product?.uuid ?? null;
}

const readBody = (body: unknown): Raw => (typeof body === 'string' ? JSON.parse(body || '{}') : (body ?? {})) as Raw;

function withOrigin(detail: Raw, uuid: string): Raw {
  const link = links.get(uuid);
  const origin = link ? findOrigin(link.origin)?.option : undefined;
  return {
    ...detail,
    origin_requisition: origin
      ? { uuid: origin.uuid, code: origin.code, date: origin.date, cost_center: origin.cost_center }
      : null,
  };
}

const readDetail = (uuid: string): Raw =>
  dataOf(syntheticHandle({ method: 'get', path: `/devolutions/${uuid}`, params: {}, body: undefined })) ?? { uuid };

const DETAIL = /^\/devolutions\/((?!import$|requisition-options$)[^/]+)$/;

export const devolutionsDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/devolutions\/requisition-options$/,
    handler: ({ params }) => {
      if (!params.product_uuid) return refuse('O campo produto é obrigatório.');
      return {
        body: originsOf(String(params.product_uuid))
          .map((origin) => origin.option)
          .filter((option) => option.available > 0),
      };
    },
  },
  {
    method: 'post',
    pattern: /^\/devolutions$/,
    usesSynthetic: true,
    handler: ({ body, params, path }) => {
      const items = (Array.isArray(readBody(body).items) ? readBody(body).items : []) as Raw[];
      const linked = items.filter((item) => item.origin_requisition_uuid);
      // Duas linhas podem usar a mesma requisição: o saldo é o que sobra depois das anteriores.
      const used = new Map<string, number>();
      for (const item of linked) {
        const origin = String(item.origin_requisition_uuid);
        const before = used.get(origin) ?? 0;
        const message = originRefusal(origin, productOfStock(item.stock_uuid), Number(item.quantity) || 0, -before);
        if (message) return refuse(message);
        used.set(origin, before + (Number(item.quantity) || 0));
      }
      used.forEach((quantity, origin) => addReturned(origin, quantity));
      return { status: 201, body: dataOf(syntheticHandle({ method: 'post', path, params, body })) ?? [] };
    },
  },
  {
    method: 'get',
    pattern: DETAIL,
    usesSynthetic: true,
    handler: ({ match }) => ({ body: withOrigin(readDetail(match[1]), match[1]) }),
  },
  {
    method: 'patch',
    pattern: DETAIL,
    usesSynthetic: true,
    handler: ({ match, body, path, params }) => {
      const uuid = match[1];
      const { origin_requisition_uuid: requested, ...input } = readBody(body);
      const current = links.get(uuid) ?? null;
      const next = requested === undefined ? (current?.origin ?? null) : requested;
      const detail = readDetail(uuid);
      const quantity = Number(input.quantity ?? detail.quantity) || 0;
      if (next) {
        const product = input.stock_uuid ? productOfStock(input.stock_uuid) : (detail.product?.uuid ?? null);
        const own = current && current.origin === next ? current.quantity : 0;
        const message = originRefusal(String(next), product, quantity, own);
        if (message) return refuse(message);
      }
      if (current) addReturned(current.origin, -current.quantity);
      if (next) addReturned(String(next), quantity);
      links.set(uuid, next ? { origin: String(next), quantity } : null);
      const saved = dataOf(syntheticHandle({ method: 'patch', path, params, body: input })) ?? detail;
      return { body: withOrigin(saved, uuid) };
    },
  },
];

/** Volta ao começo (testes). */
export function resetDevolutionsDemo(): void {
  returnedNow = new Map();
  links = new Map();
}
