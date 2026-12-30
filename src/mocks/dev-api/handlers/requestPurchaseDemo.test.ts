// Simulador da Solicitação (29/12/2026, novidades do front oficial): mesmas recusas e mesmas frases da tela.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { languagePurchaseOrderFlow } from '@/constants/languages/languagePtBr/languagePurchaseOrderFlow';
import { languageRequestPurchases } from '@/constants/languages/languagePtBr/languageRequestPurchases';

import type { PendingMyApprovalRow, RequestPurchaseData } from '@/@types/v2/RequestPurchases';

import type { MockResult } from '../index';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

const VALIDATION = languageRequestPurchases.requestPurchase.form.validation;
const PATH = '/request-purchases';
const uuidOf = (n: number) => `0000d3e0-0000-4000-8000-${String(n).padStart(12, '0')}`;

let routes: (typeof import('./purchaseOrdersDemo'))['purchaseOrderDemoRoutes'];
let productRoutes: (typeof import('./productFiscalDemo'))['productFiscalDemoRoutes'];
let operation: (typeof import('./fiscalOperationsDemo'))['DEMO_OPERATION'];

beforeEach(async () => {
  vi.resetModules();
  routes = (await import('./purchaseOrdersDemo')).purchaseOrderDemoRoutes;
  productRoutes = (await import('./productFiscalDemo')).productFiscalDemoRoutes;
  operation = (await import('./fiscalOperationsDemo')).DEMO_OPERATION;
});

const run = (
  source: typeof routes,
  method: string,
  path: string,
  body: unknown = null,
  params: Record<string, string> = {}
): MockResult => {
  const route = source.find((candidate) => candidate.method === method && candidate.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  return route.handler({
    method,
    path,
    params,
    body,
    match: path.match(route.pattern) as RegExpMatchArray,
    header: () => undefined,
  } as never) as MockResult;
};
const call = (method: string, path: string, body: unknown = null, params: Record<string, string> = {}) =>
  run(routes, method, path, body, params);
const list = (params: Record<string, string>) => call('get', PATH, null, { per_page: '100', ...params }).body as RequestPurchaseData[];
const productsOf = (params: Record<string, string>) =>
  run(productRoutes, 'get', '/products/options', null, { per_page: '100', ...params }).body as { uuid: string }[];

/** O formulário como o serviço manda (`FormData`, com `items[0][campo]`). */
const service = (overrides: { items?: Record<string, string>[] } & Record<string, unknown> = {}): FormData => {
  const { items, ...fields } = {
    operation_uuid: operation.manutencaoTerceiros,
    request_date: '2026-12-29',
    description: 'Revisão do trator',
    justification: 'Preventiva',
    items: [{ description: 'Mão de obra', quantity: '1' }] as Record<string, string>[],
    ...overrides,
  };
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => value && form.append(key, String(value)));
  items.forEach((item, index) =>
    Object.entries(item).forEach(([key, value]) => form.append(`items[${index}][${key}]`, value))
  );
  return form;
};

describe('gravar Solicitação', () => {
  it('sem Operação, recusa com a frase da tela', () => {
    expect(call('post', PATH, service({ operation_uuid: null }))).toMatchObject({
      status: 422,
      message: VALIDATION.operationRequired,
    });
  });

  it('Operação de produto exige o produto; a do item vence a geral', () => {
    const items = [{ description: 'Glifosato', quantity: '10' }];
    expect(call('post', PATH, service({ operation_uuid: operation.defensivos, items })).message).toBe(
      VALIDATION.itemProductRequired
    );
    expect(
      call('post', PATH, service({ items: [{ ...items[0], operation_uuid: operation.defensivos }] })).message
    ).toBe(VALIDATION.itemProductRequired);
  });

  it('guarda a Operação de cada item, a observação e a safra', () => {
    const saved = call(
      'post',
      PATH,
      service({
        harvest_uuid: 'demo-harvest-2627',
        items: [
          { description: 'Mão de obra', quantity: '1', observation: 'Na sede' },
          { description: 'Frete', quantity: '1', operation_uuid: operation.freteInsumos },
        ],
      })
    );
    expect(saved.status).toBe(201);
    const body = saved.body as RequestPurchaseData & { harvest: { uuid: string } | null };
    expect(body.harvest?.uuid).toBe('demo-harvest-2627');
    expect(body.items?.[0]).toMatchObject({ observation: 'Na sede' });
    expect(body.items?.[1].operation?.uuid).toBe(operation.freteInsumos);
  });

  it('safra fora do período da data é recusada', () => {
    expect(call('post', PATH, service({ harvest_uuid: 'demo-harvest-2526' })).message).toBe(
      languagePurchaseOrderFlow.refusals.harvestOutOfPeriod
    );
  });

  it('editar não troca a Operação da solicitação', () => {
    const created = call('post', PATH, service()).body as RequestPurchaseData;
    const edited = call(
      'post',
      `${PATH}/${created.uuid}`,
      service({ operation_uuid: operation.defensivos, description: 'Revisão geral' })
    ).body as RequestPurchaseData;
    expect(edited.operation?.uuid).toBe(operation.manutencaoTerceiros);
    expect(edited.description).toBe('Revisão geral');
  });
});

describe('finalizar e excluir', () => {
  it('finalizar recusa pedido na etapa Solicitação', () => {
    const refused = call('post', `${PATH}/${uuidOf(15)}/finish`);
    expect(refused.status).toBe(422);
    expect(refused.message).toContain('Só é possível finalizar');
  });

  it('exclui só enquanto está em "Solicitação"', () => {
    const created = call('post', PATH, service()).body as RequestPurchaseData;
    expect(call('delete', `${PATH}/${created.uuid}`).status).toBe(204);
    expect(call('get', `${PATH}/${created.uuid}`).status).toBe(404);
    expect(call('delete', `${PATH}/${uuidOf(28)}`)).toMatchObject({
      status: 422,
      message: 'A solicitação só pode ser excluída enquanto estiver no status "Solicitação".',
    });
  });
});

describe('listas', () => {
  it('"Todas" traz qualquer etapa; a etapa filtra', () => {
    const stagesOf = (rows: RequestPurchaseData[]) => new Set(rows.map((row) => (row as { stage?: string }).stage));
    expect(stagesOf(list({ scope: 'tenant' })).size).toBeGreaterThan(1);
    expect(stagesOf(list({ scope: 'tenant', stage: 'solicitacao' }))).toEqual(new Set(['solicitacao']));
  });

  it('"Criadas por mim" é parte de "Todas"', () => {
    const all = list({ scope: 'tenant' }).map((row) => row.uuid);
    const mine = list({ scope: 'mine' }).map((row) => row.uuid);
    expect(mine.length).toBeLessThan(all.length);
    expect(mine.every((uuid) => all.includes(uuid))).toBe(true);
  });

  it('a busca da lista é pelo código', () => {
    expect(list({ scope: 'tenant', search: '0015', search_by: 'code' }).map((row) => row.code)).toEqual(['0015']);
    expect(list({ scope: 'tenant', search: 'inexistente', search_by: 'code' })).toEqual([]);
  });

});

describe('Para eu aprovar', () => {
  const pending = (params: Record<string, string> = {}) =>
    call('get', `${PATH}/pending-my-approval`, null, { per_page: '100', ...params }).body as PendingMyApprovalRow[];

  it('o usuário da demonstração abre com a 0024 na vez dele (29/12/2026)', () => {
    expect(pending().map((row) => row.code)).toEqual(['0024']);
  });

  it('fica vazia quando nenhum pedido do filtro está na vez da pessoa', () => {
    expect(pending({ kind: 'standalone' })).toEqual([]);
  });

  it('com a Ana logada, traz a proposta da 0024 que espera por ela', async () => {
    vi.resetModules();
    vi.doMock('./purchaseParametersDemo', async (importOriginal) => {
      const original = await importOriginal<typeof import('./purchaseParametersDemo')>();
      return { ...original, DEMO_PEOPLE: { ...original.DEMO_PEOPLE, ME: original.DEMO_PEOPLE.ANA } };
    });
    try {
      routes = (await import('./purchaseOrdersDemo')).purchaseOrderDemoRoutes;
      expect(pending()).toEqual([
        expect.objectContaining({
          code: '0024',
          kind: 'quotation',
          phase: 'approval',
          value: 17400,
          proposal: expect.objectContaining({ provider: expect.objectContaining({ name: expect.any(String) }) }),
        }),
      ]);
      expect(pending({ search: 'trator' })).toHaveLength(1);
      expect(pending({ search: 'inexistente' })).toEqual([]);
      expect(pending({ kind: 'standalone' })).toEqual([]);
    } finally {
      vi.doUnmock('./purchaseParametersDemo');
    }
  });
});

describe('produtos pela Operação do item', () => {
  it('a Operação filtra o catálogo', () => {
    const all = productsOf({});
    const filtered = productsOf({ fiscal_operation_uuid: operation.defensivos });
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.length).toBeLessThan(all.length);
  });
});
