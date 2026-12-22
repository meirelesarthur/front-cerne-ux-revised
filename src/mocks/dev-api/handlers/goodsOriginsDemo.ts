// -----------------------------------------------------------------------------
// DEV MOCKS — ORIGEM DA MERCADORIA (ajustes fiscais 18-21/12/2026; não portar). Mesmo contrato da API do front oficial
// (`services/v2/GoodsOrigins/goods-origin-service.ts`):
//   GET  /goods-origins                 → as nove origens da NF-e (0 a 8), com a marca da empresa
//   PUT  /goods-origins/{code}          {flag, reason} → troca a marca (motivo obrigatório)
//   POST /goods-origins/{code}/restore  {reason}       → volta à marca padrão (motivo obrigatório)
// Recusas como a API: 422 `goods_origin.reason_required` (`errors.fields.reason`), 404 `goods_origin.not_found`, 422 de
// validação da marca (`errors.flag`). Em memória (recarregar a página volta ao início). A empresa de demonstração já
// alterou a origem 8 (Nacional → Importado), para a tela mostrar o selo "Alterado pela empresa".
// Descrições: tabela oficial de origem da mercadoria do ICMS (códigos 0 a 8).
// -----------------------------------------------------------------------------

import type { GoodsOrigin, GoodsOriginFlag } from '@/@types/v2/GoodsOrigins';

import type { MockResult, MockRoute } from '../index';

const FLAG_LABEL: Record<GoodsOriginFlag, string> = { N: 'Nacional', I: 'Importado' };

const SEED: { code: number; description: string; default_flag: GoodsOriginFlag; flag?: GoodsOriginFlag }[] = [
  { code: 0, description: 'Nacional, exceto as indicadas nos códigos 3, 4, 5 e 8', default_flag: 'N' },
  { code: 1, description: 'Estrangeira - Importação direta, exceto a indicada no código 6', default_flag: 'I' },
  { code: 2, description: 'Estrangeira - Adquirida no mercado interno, exceto a indicada no código 7', default_flag: 'I' },
  {
    code: 3,
    description: 'Nacional, mercadoria ou bem com Conteúdo de Importação superior a 40% e inferior ou igual a 70%',
    default_flag: 'N',
  },
  {
    code: 4,
    description:
      'Nacional, cuja produção tenha sido feita em conformidade com os processos produtivos básicos de que tratam as legislações citadas nos Ajustes',
    default_flag: 'N',
  },
  { code: 5, description: 'Nacional, mercadoria ou bem com Conteúdo de Importação inferior ou igual a 40%', default_flag: 'N' },
  {
    code: 6,
    description: 'Estrangeira - Importação direta, sem similar nacional, constante em lista da CAMEX e gás natural',
    default_flag: 'I',
  },
  {
    code: 7,
    description: 'Estrangeira - Adquirida no mercado interno, sem similar nacional, constante em lista da CAMEX e gás natural',
    default_flag: 'I',
  },
  {
    code: 8,
    description: 'Nacional, mercadoria ou bem com Conteúdo de Importação superior a 70%',
    default_flag: 'N',
    flag: 'I',
  },
];

let origins: GoodsOrigin[] = [];

function seed() {
  if (origins.length > 0) return;
  origins = SEED.map((item) => {
    const flag = item.flag ?? item.default_flag;
    return {
      code: item.code,
      description: item.description,
      flag,
      flag_label: FLAG_LABEL[flag],
      default_flag: item.default_flag,
      is_override: flag !== item.default_flag,
      updated_at: flag !== item.default_flag ? '2026-12-19T14:32:00-03:00' : null,
    };
  });
}

const parseBody = (body: unknown): Record<string, unknown> => {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return (body as Record<string, unknown>) ?? {};
};

const refuse = (status: number, code: string, message: string, errors: Record<string, string[]> | null = null): MockResult => ({
  status,
  asError: true,
  code,
  message,
  errors,
});

function find(code: string): GoodsOrigin | null {
  seed();
  return origins.find((origin) => String(origin.code) === code) ?? null;
}

function setFlag(origin: GoodsOrigin, flag: GoodsOriginFlag): GoodsOrigin {
  origin.flag = flag;
  origin.flag_label = FLAG_LABEL[flag];
  origin.is_override = flag !== origin.default_flag;
  origin.updated_at = new Date().toISOString();
  return { ...origin };
}

function reasonMissing(input: Record<string, unknown>): MockResult | null {
  const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
  if (reason) return null;
  return {
    ...refuse(422, 'goods_origin.reason_required', 'Informe o motivo da alteração.'),
    errorContext: { fields: { reason: ['Informe o motivo da alteração.'] } },
  };
}

export const goodsOriginsDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/goods-origins$/,
    handler: () => {
      seed();
      return { body: origins.map((origin) => ({ ...origin })) };
    },
  },
  {
    method: 'put',
    pattern: /^\/goods-origins\/(\d+)$/,
    handler: ({ match, body }) => {
      const origin = find(match[1]);
      if (!origin) return refuse(404, 'goods_origin.not_found', 'Origem da mercadoria não encontrada.');
      const input = parseBody(body);
      const missing = reasonMissing(input);
      if (missing) return missing;
      if (input.flag !== 'N' && input.flag !== 'I') {
        return { status: 422, asError: true, message: 'Escolha Nacional ou Importado.', errors: { flag: ['Escolha Nacional ou Importado.'] } };
      }
      return { body: setFlag(origin, input.flag) };
    },
  },
  {
    method: 'post',
    pattern: /^\/goods-origins\/(\d+)\/restore$/,
    handler: ({ match, body }) => {
      const origin = find(match[1]);
      if (!origin) return refuse(404, 'goods_origin.not_found', 'Origem da mercadoria não encontrada.');
      const missing = reasonMissing(parseBody(body));
      if (missing) return missing;
      return { body: setFlag(origin, origin.default_flag) };
    },
  },
];
