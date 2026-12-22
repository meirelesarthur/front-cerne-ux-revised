// Simulador da Origem da mercadoria e das Tabelas da reforma (ajustes fiscais 18-21/12/2026; não portar): as recusas que
// as telas mostram (motivo, CST em uso no "Desligar", combinação de marcas repetida, CFOP ou Operação) e o contrato
// lido pelo serviço do oficial (`meta.pagination`, `code`, `errors.fields`, `errors.usages`).
import { describe, expect, it, vi } from 'vitest';

import type { GoodsOrigin } from '@/@types/v2/GoodsOrigins';
import type { TaxReformRow } from '@/@types/v2/TaxReform';

import type { MockRequest, MockResult, MockRoute } from '../index';
import { goodsOriginsDemoRoutes } from './goodsOriginsDemo';
import { taxReformDemoRoutes } from './taxReformDemo';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

const REASON = 'Conferido com o contador.';

function call(routes: MockRoute[], method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}): MockResult {
  const route = routes.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  const match = path.match(route.pattern) as RegExpMatchArray;
  return route.handler({ method, path, params, body: body === null ? null : JSON.stringify(body), match, header: () => undefined });
}

const tr = (method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}) =>
  call(taxReformDemoRoutes, method, path, body, params);

describe('Origem da mercadoria (simulador)', () => {
  it('lista as origens 0 a 8 com a 8 alterada pela empresa', () => {
    const rows = call(goodsOriginsDemoRoutes, 'get', '/goods-origins').body as GoodsOrigin[];
    expect(rows.map((row) => row.code)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    const eight = rows.find((row) => row.code === 8) as GoodsOrigin;
    expect(eight).toMatchObject({ flag: 'I', default_flag: 'N', is_override: true });
  });

  it('recusa sem motivo com o código da API e grava com motivo', () => {
    const refused = call(goodsOriginsDemoRoutes, 'put', '/goods-origins/1', { flag: 'N', reason: ' ' });
    expect(refused).toMatchObject({ status: 422, asError: true, code: 'goods_origin.reason_required' });
    const saved = call(goodsOriginsDemoRoutes, 'put', '/goods-origins/1', { flag: 'N', reason: REASON }).body as GoodsOrigin;
    expect(saved).toMatchObject({ flag: 'N', is_override: true });
    const restored = call(goodsOriginsDemoRoutes, 'post', '/goods-origins/1/restore', { reason: REASON }).body as GoodsOrigin;
    expect(restored).toMatchObject({ flag: 'I', is_override: false });
  });
});

describe('Tabelas da reforma (simulador)', () => {
  it('lista paginada com contagens e cópia pronta', () => {
    const out = tr('get', '/tax-reform/product-groups', null, { per_page: 25, order: 'code' });
    expect((out.body as TaxReformRow[]).length).toBe(7);
    expect(out.meta).toMatchObject({ copy: { status: 'ready' }, counts: { default_changed: 1 } });
  });

  it('Desligar o CST 200 da classe 200034 é recusado e diz onde está em uso', () => {
    const klass = (tr('get', '/tax-reform/classes', null, { search: '200034' }).body as TaxReformRow[])[0];
    const out = tr('delete', `/tax-reform/classes/${klass.uuid}/csts/200`, { reason: REASON });
    expect(out).toMatchObject({ status: 422, code: 'tax_reform.pair_in_use' });
    expect(out.errorContext?.usages).toEqual([
      { type: 'operations', label: 'Operações', count: 2 },
      { type: 'ibs_cbs_parameters', label: 'Parâmetros IBS/CBS', count: 1 },
    ]);
  });

  it('Desligar o CST 510 exclui a regra criada pela empresa', () => {
    const klass = (tr('get', '/tax-reform/classes', null, { search: '200034' }).body as TaxReformRow[])[0];
    const out = tr('delete', `/tax-reform/classes/${klass.uuid}/csts/510`, { reason: REASON });
    expect(out.body).toMatchObject({ deleted_rules: 1, inactivated_rules: 0 });
  });

  it('combinação de marcas repetida cai no primeiro marcador ligado', () => {
    const out = tr('post', '/tax-reform/recipients', {
      description: 'Teste',
      is_taxpayer: false,
      is_rural_producer: true,
      is_simples_national: false,
      is_cooperative: false,
      declares_presumed_credit: false,
      reason: REASON,
    });
    expect(out).toMatchObject({ status: 422, code: 'tax_reform.duplicate_recipient_combination' });
    expect(Object.keys((out.errorContext?.fields ?? {}) as Record<string, unknown>)).toEqual(['is_rural_producer']);
  });

  it('linha da 5110 tem o CFOP ou a Operação, nunca os dois nem nenhum', () => {
    const pair = { cst_code: '200', classification_code: '200034', reason: REASON };
    expect(tr('post', '/tax-reform/cfop-rules', { ...pair, cfop: null, operation_uuid: null })).toMatchObject({ status: 422 });
    const created = tr('post', '/tax-reform/cfop-rules', { ...pair, cfop: '5102' });
    expect(created.status).toBe(201);
    expect(created.meta).toMatchObject({ warnings: [{ code: 'tax_reform.common_sale_cfop', cfop: '5102' }] });
  });

  it('municípios aparecem com nome e UF', () => {
    const out = tr('get', '/tax-reform/options/municipalities', null, { search: 'sorriso' });
    expect(out.body).toEqual([{ ibge_code: 5107925, name: 'Sorriso', uf: 'MT' }]);
  });
});
