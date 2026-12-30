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
    // 29/12/2026 (front oficial): além da venda comum, a API avisa o empate com outro par e as outras listas do par.
    expect(created.meta).toMatchObject({
      warnings: [
        { code: 'tax_reform.tie', rules: [{ cst_code: '000', classification_code: '000001' }] },
        { code: 'tax_reform.common_sale_cfop', cfop: '5102' },
        { code: 'tax_reform.pair_has_lists', lists: ['ncm', 'group', 'recipient'] },
      ],
    });
  });

  it('alíquotas de 2027 como no padrão oficial: início em 01/03/2027, CBS 10,4% e "Soma no total" Sim', () => {
    const list = tr('get', '/tax-reform/rates').body as TaxReformRow[];
    expect(list.find((row) => row.year === 2026)).toMatchObject({ starts_on: '2026-01-01', cbs_rate: 0.9, sums_into_invoice_total: false });
    expect(list.find((row) => row.year === 2027)).toMatchObject({
      starts_on: '2027-03-01',
      cbs_rate: 10.4,
      ibs_state_rate: 0.05,
      ibs_municipal_rate: 0.05,
      sums_into_invoice_total: true,
    });
  });

  it('duas linhas de alíquota não começam no mesmo dia; vazio vale 01/01 do ano', () => {
    const base = { cbs_rate: 1, reason: REASON };
    const taken = tr('post', '/tax-reform/rates', { ...base, year: 2028, starts_on: '2027-03-01' });
    expect(taken).toMatchObject({ status: 422, code: 'tax_reform.duplicate_key' });
    expect(Object.keys((taken.errorContext?.fields ?? {}) as Record<string, unknown>)).toEqual(['starts_on']);
    expect(tr('post', '/tax-reform/rates', { ...base, year: 2026, starts_on: null })).toMatchObject({ status: 422 });
    expect(tr('post', '/tax-reform/rates', { ...base, year: 2027, starts_on: null }).status).toBe(201);
  });

  it('histórico guarda o antes e o depois, e restaurar volta o valor (com motivo)', () => {
    const cst = (tr('get', '/tax-reform/csts', null, { search: '550' }).body as TaxReformRow[])[0];
    tr('put', `/tax-reform/csts/${cst.uuid}`, { description: 'Suspensão (teste)', reason: REASON });
    const [entry] = tr('get', `/tax-reform/csts/${cst.uuid}/history`).body as Record<string, unknown>[];
    expect(entry).toMatchObject({
      event: 'updated',
      reason: REASON,
      restorable: true,
      changes: [{ field: 'description', before: 'Suspensão', after: 'Suspensão (teste)' }],
    });
    const path = `/config-changes/${String(entry.uuid)}/restore`;
    expect(tr('post', path, { reason: ' ' })).toMatchObject({ status: 422, code: 'tax_reform.reason_required' });
    expect(tr('post', path, { reason: REASON }).body).toMatchObject({ description: 'Suspensão', row_state: 'standard' });
    const table = tr('get', '/tax-reform/history', null, { resource: 'csts' });
    expect((table.body as { event: string }[]).map((item) => item.event)).toEqual(['restored', 'updated']);
  });

  it('a atualização do padrão pela GB está no histórico e não se restaura', () => {
    const entries = tr('get', '/tax-reform/history', null, { resource: 'product-groups' }).body as Record<string, unknown>[];
    expect(entries).toEqual([expect.objectContaining({ event: 'default_update', restorable: false, author: null })]);
    expect(tr('post', `/config-changes/${String(entries[0].uuid)}/restore`, { reason: REASON }).status).toBe(404);
  });

  it('uma linha da CST x Classe traz as contagens das regras de escolha do par', () => {
    const rule = (tr('get', '/tax-reform/rules', null, { cst_code: '200', classification_code: '200003' }).body as TaxReformRow[])[0];
    expect(tr('get', `/tax-reform/rules/${rule.uuid}`).body).toMatchObject({ choice_counts: { ncm: 0, group: 1, recipient: 0, cfop: 0 } });
  });

  it('alcance da regra por CFOP: a Operação com regra própria fica de fora', () => {
    const pair = { cst_code: '200', classification_code: '200034', cfop: '5101' };
    const reach = tr('get', '/tax-reform/cfop-rules/reach', null, pair).body as {
      operations_reached: { total: number; items: { uuid: string }[] };
      operations_with_own_rule: { items: { uuid: string }[] };
      is_common_sale: boolean;
      pair_has_lists: Record<string, boolean>;
    };
    expect(reach.is_common_sale).toBe(true);
    expect(reach.pair_has_lists).toEqual({ ncm: true, group: true, recipient: true });
    expect(reach.operations_reached.total).toBe(reach.operations_reached.items.length);
    const own = reach.operations_with_own_rule.items.map((item) => item.uuid);
    expect(reach.operations_reached.items.filter((item) => own.includes(item.uuid))).toEqual([]);
  });

  it('municípios aparecem com nome e UF', () => {
    const out = tr('get', '/tax-reform/options/municipalities', null, { search: 'sorriso' });
    expect(out.body).toEqual([{ ibge_code: 5107925, name: 'Sorriso', uf: 'MT' }]);
  });
});
