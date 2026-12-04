// src/mocks/dev-api/handlers/productGroupsDemo.ts
// -----------------------------------------------------------------------------
// DEV ONLY (não portar) — PROTÓTIPO FISCAL (04/12/2026): o cadastro de Grupos de produto com o tipo de produto
// fiscal (decisão do dono: o tipo vem do grupo; o produto só guarda o próprio quando é diferente). Ligado por
// `FISCAL_PROTOTYPE`, antes do mock sintético, para que a lista, o formulário do grupo e o seletor de grupo do
// produto usem os mesmos grupos dos produtos de demonstração. Tudo em memória. Nomes fictícios.
//
// Rotas (mesmo contrato do cadastro de produção, `services/v2/ProductGroups/product-group-service.ts`, com o
// campo `product_type` a mais):
//   GET    /product-groups                         (search, is_enabled, page, per_page)
//   GET    /product-groups/options                 (search) — só os ativos
//   GET    /product-groups/:uuid
//   POST   /product-groups                         { description, is_enabled, product_type }
//   PUT    /product-groups/:uuid                   { ..., reason, effective_from } — trocar o tipo com produtos
//          que seguem o grupo é parâmetro fiscal (C-03): pede motivo e entra no histórico de cada produto
//   DELETE /product-groups/:uuid                   recusa quando há produto no grupo (como a API)
//   GET    /prototype/product-groups/:uuid/usage   { following, own, total } — impacto da troca do tipo
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import { PRODUCT_FISCAL_TYPES } from '@/utils/productFiscalCompleteness';

import { demoGroupProductUsage, demoRecordGroupTypeChange } from './productFiscalDemo';
import {
  createDemoProductGroup,
  deleteDemoProductGroup,
  type DemoProductGroup,
  demoProductGroup,
  demoProductGroups,
  updateDemoProductGroup,
} from './productGroupsDemoStore';

const GROUP_UUID = '([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})';

/** Mensagens do contrato de produção (`GroupProductRequest` e `DeleteGroupProductAction`). */
const MESSAGES = {
  notFound: 'Grupo de produto não encontrado.',
  description: 'Informe a descrição do grupo.',
  type: 'Escolha um tipo de produto da lista.',
  inUse: 'Grupo de produto está em uso e não pode ser excluído.',
};

const refuse = (message: string, errors: Record<string, string[]> | null = null) => ({
  status: 422,
  body: null,
  asError: true,
  message,
  errors,
});

const MISSING = { status: 404, body: null, asError: true, message: MESSAGES.notFound };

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

const toItem = (g: DemoProductGroup) => ({
  uuid: g.uuid,
  description: g.description,
  is_enabled: g.is_enabled,
  product_type: g.product_type,
});

const toDetail = (g: DemoProductGroup) => ({ ...toItem(g), created_at: g.created_at, updated_at: g.updated_at });

/** O que a tela mandou (descrição, situação e tipo), conferido. */
function readGroup(
  body: Record<string, any>,
  current?: DemoProductGroup
): { value: Pick<DemoProductGroup, 'description' | 'is_enabled' | 'product_type'> } | { error: ReturnType<typeof refuse> } {
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (!description) return { error: refuse(MESSAGES.description, { description: [MESSAGES.description] }) };
  const rawType = typeof body.product_type === 'string' && body.product_type ? body.product_type : null;
  if (rawType && !PRODUCT_FISCAL_TYPES.includes(rawType as FiscalProductType)) {
    return { error: refuse(MESSAGES.type, { product_type: [MESSAGES.type] }) };
  }
  return {
    value: {
      description,
      is_enabled: typeof body.is_enabled === 'boolean' ? body.is_enabled : (current?.is_enabled ?? true),
      // Sem o campo no corpo (ex.: a tela sem o protótipo), o tipo fica como está.
      product_type: 'product_type' in body ? ((rawType as FiscalProductType | null) ?? null) : (current?.product_type ?? null),
    },
  };
}

export const productGroupsDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/product-groups$/,
    handler: ({ params }) => {
      const search = norm(params.search);
      const enabled = params.is_enabled === 'true' ? true : params.is_enabled === 'false' ? false : null;
      const rows = demoProductGroups()
        .filter((g) => (!search || norm(g.description).includes(search)) && (enabled === null || g.is_enabled === enabled))
        .map(toItem);
      const perPage = Number(params.per_page) || 25;
      const page = Number(params.page) || 1;
      const start = (page - 1) * perPage;
      const slice = rows.slice(start, start + perPage);
      return {
        body: slice,
        meta: {
          current_page: page,
          last_page: Math.max(1, Math.ceil(rows.length / perPage)),
          per_page: perPage,
          total: rows.length,
          from: slice.length ? start + 1 : null,
          to: slice.length ? start + slice.length : null,
        },
      };
    },
  },
  {
    method: 'get',
    pattern: /^\/product-groups\/options$/,
    handler: ({ params }) => {
      const search = norm(params.search);
      const options = demoProductGroups()
        .filter((g) => g.is_enabled && (!search || norm(g.description).includes(search)))
        .map((g) => ({ uuid: g.uuid, label: g.description }));
      return { body: options };
    },
  },
  {
    method: 'get',
    pattern: new RegExp(`^/product-groups/${GROUP_UUID}$`),
    handler: ({ match }) => {
      const group = demoProductGroup(match[1]);
      return group ? { body: toDetail(group) } : MISSING;
    },
  },
  {
    method: 'post',
    pattern: /^\/product-groups$/,
    handler: ({ body }) => {
      const read = readGroup(parseBody(body));
      if ('error' in read) return read.error;
      return { status: 201, body: toDetail(createDemoProductGroup(read.value)) };
    },
  },
  {
    method: 'put',
    pattern: new RegExp(`^/product-groups/${GROUP_UUID}$`),
    handler: ({ match, body }) => {
      const group = demoProductGroup(match[1]);
      if (!group) return MISSING;
      const input = parseBody(body);
      const read = readGroup(input, group);
      if ('error' in read) return read.error;
      // Trocar o tipo muda o tipo dos produtos que seguem o grupo: entra no histórico de cada um, com motivo.
      const refused = demoRecordGroupTypeChange(group.uuid, group.product_type, read.value.product_type, {
        reason: typeof input.reason === 'string' ? input.reason : null,
        effective_from: typeof input.effective_from === 'string' ? input.effective_from : null,
      });
      // A frase é a mesma da tela: o diálogo de gravação a põe no campo certo (motivo ou vigência).
      if (refused) return refuse(refused);
      const updated = updateDemoProductGroup(group.uuid, read.value);
      return updated ? { body: toDetail(updated) } : MISSING;
    },
  },
  {
    method: 'delete',
    pattern: new RegExp(`^/product-groups/${GROUP_UUID}$`),
    handler: ({ match }) => {
      const group = demoProductGroup(match[1]);
      if (!group) return MISSING;
      if (demoGroupProductUsage(group.uuid).total > 0) return refuse(MESSAGES.inUse);
      deleteDemoProductGroup(group.uuid);
      return { status: 204, body: null };
    },
  },
  {
    method: 'get',
    pattern: new RegExp(`^/prototype/product-groups/${GROUP_UUID}/usage$`),
    handler: ({ match }) => (demoProductGroup(match[1]) ? { body: demoGroupProductUsage(match[1]) } : MISSING),
  },
];
