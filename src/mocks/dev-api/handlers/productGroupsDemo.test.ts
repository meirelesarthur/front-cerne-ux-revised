// Simulador dos Grupos de produto com o tipo de produto fiscal (protótipo fiscal, 04/12/2026; não portar). Decisão do
// dono: o tipo vem do grupo; o produto só guarda o próprio quando é diferente. Cobre a herança, a exceção, a troca do
// tipo no grupo (C-03: motivo e histórico de cada produto que segue o grupo) e o cadastro dos grupos.
import { beforeEach, describe, expect, it } from 'vitest';

import { languageFiscalKit as KIT } from '@/constants/languages/languagePtBr/languageFiscalKit';

import type { ProductFiscalDetail, ProductRow } from '@/pages/Fiscal/prototype/productFiscalService';
import type { ProductFiscalClassification } from '@/utils/productFiscalCompleteness';

import type { MockRequest, MockResult, MockRoute } from '../index';
import { demoChangesOf } from './changeLogDemo';
import { demoFiscalProducts, demoProductFiscalType, productFiscalDemoRoutes, resetProductFiscalDemo } from './productFiscalDemo';
import { productGroupsDemoRoutes } from './productGroupsDemo';
import { DEMO_GROUP_UUIDS, resetProductGroupsDemo } from './productGroupsDemoStore';

const ROUTES: MockRoute[] = [...productFiscalDemoRoutes, ...productGroupsDemoRoutes];

function call(method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}): MockResult {
  const route = ROUTES.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  const match = path.match(route.pattern) as RegExpMatchArray;
  return route.handler({ method, path, params, body, match, header: () => undefined });
}

const rows = () => call('get', '/prototype/products', null, { per_page: 100 }).body as ProductRow[];
const byCode = (code: string) => rows().find((r) => r.code === code) as ProductRow;
const detailOf = (uuid: string) => call('get', `/prototype/products/${uuid}/fiscal`).body as ProductFiscalDetail;

const saveProduct = (uuid: string, change: Partial<ProductFiscalClassification>, reason: string) =>
  call('put', `/prototype/products/${uuid}/fiscal`, { fiscal: { ...detailOf(uuid).fiscal, ...change }, reason, effective_from: null });

const saveGroup = (uuid: string, body: Record<string, unknown>) =>
  call('put', `/product-groups/${uuid}`, { description: 'Insumos', is_enabled: true, ...body });

beforeEach(() => {
  resetProductFiscalDemo();
  resetProductGroupsDemo();
});

describe('o tipo de produto vem do grupo', () => {
  it('o detalhe guarda só a exceção (vazio = segue o grupo) e traz o grupo com o tipo dele', () => {
    const detail = detailOf(byCode('000301').uuid);
    expect(detail.fiscal.product_type).toBeNull();
    expect(detail.group).toMatchObject({
      uuid: DEMO_GROUP_UUIDS.maquinas,
      description: 'Máquinas, equipamentos e veículos',
      product_type: 'imobilizado',
    });
  });

  it('as saídas para as outras telas usam o tipo que vale (NF-e, Operação, nota de entrada)', () => {
    const soja = byCode('000101');
    expect(soja.product_type).toBe('producao_propria');
    expect(demoProductFiscalType(soja.uuid)).toBe('producao_propria');
    expect(demoFiscalProducts().find((p) => p.uuid === soja.uuid)?.fiscal.product_type).toBe('producao_propria');
  });

  it('tipo diferente do grupo vira exceção do produto; o mesmo do grupo volta a seguir o grupo', () => {
    const racao = byCode('000601').uuid;
    expect(saveProduct(racao, { product_type: 'uso_consumo' }, 'Ração passou a ser consumo da fazenda.').status).toBeUndefined();
    expect(detailOf(racao).fiscal.product_type).toBe('uso_consumo');
    expect(byCode('000601').product_type).toBe('uso_consumo');
    const entry = demoChangesOf('product_fiscal', racao).find((e) => e.reason === 'Ração passou a ser consumo da fazenda.');
    // A ração é do grupo "Insumos pecuários" (insumo; D-52, 07/12/2026).
    expect(entry?.changes).toContainEqual({ field: 'product_type', before: 'Insumo (do grupo)', after: 'Uso e consumo' });

    expect(saveProduct(racao, { product_type: 'insumo' }, 'Voltou a seguir o grupo.').status).toBeUndefined();
    expect(detailOf(racao).fiscal.product_type).toBeNull();
  });

  it('grupo sem tipo: o produto que sai com nota fica incompleto (falta o tipo)', () => {
    expect(saveGroup(DEMO_GROUP_UUIDS.producao, { description: 'Produção', product_type: null, reason: 'Tipo revisto.' }).status).toBeUndefined();
    expect(byCode('000101')).toMatchObject({ product_type: null, status: 'incomplete' });
    expect(byCode('000101').missing).toContain('product_type');
  });
});

describe('troca do tipo no grupo (parâmetro fiscal, C-03)', () => {
  it('impacto: quantos produtos seguem o tipo do grupo', () => {
    expect(call('get', `/prototype/product-groups/${DEMO_GROUP_UUIDS.insumos}/usage`).body).toEqual({
      // 08/12/2026 (catálogo único): 11 + os 5 insumos agrícolas que vieram do simulador de compras.
      following: 16,
      following_taxation: 16,
      own: 0,
      total: 16,
    });
  });

  it('sem motivo: recusa com a frase do registro de alterações e não muda nada', () => {
    const result = saveGroup(DEMO_GROUP_UUIDS.insumos, { product_type: 'uso_consumo' });
    expect(result.status).toBe(422);
    expect(result.message).toBe(KIT.changeLog.errors.reason);
    expect(byCode('000501').product_type).toBe('insumo');
  });

  it('com motivo: os produtos que seguem o grupo mudam e o histórico de cada um registra', () => {
    const ureia = byCode('000501').uuid;
    expect(saveGroup(DEMO_GROUP_UUIDS.insumos, { product_type: 'uso_consumo', reason: 'Insumos de consumo da fazenda.' }).status).toBeUndefined();
    expect(byCode('000501').product_type).toBe('uso_consumo');
    expect(byCode('000502').product_type).toBe('uso_consumo');
    const entry = demoChangesOf('product_fiscal', ureia).find((e) => e.reason === 'Insumos de consumo da fazenda.');
    expect(entry?.changes).toContainEqual({
      field: 'product_type',
      before: 'Insumo (do grupo)',
      after: 'Uso e consumo (do grupo)',
    });
  });

  it('o produto com tipo próprio não muda com o grupo', () => {
    const npk = byCode('000502').uuid;
    saveProduct(npk, { product_type: 'uso_consumo' }, 'NPK de consumo.');
    expect(saveGroup(DEMO_GROUP_UUIDS.insumos, { product_type: 'imobilizado', reason: 'Insumos viraram patrimônio.' }).status).toBeUndefined();
    expect(byCode('000502').product_type).toBe('uso_consumo');
    expect(byCode('000501').product_type).toBe('imobilizado');
  });

  it('sem produtos que seguem o grupo, grava sem pedir motivo', () => {
    const created = call('post', '/product-groups', { description: 'Sementes', is_enabled: true, product_type: 'insumo' });
    const uuid = (created.body as { uuid: string }).uuid;
    expect(call('put', `/product-groups/${uuid}`, { description: 'Sementes', is_enabled: true, product_type: 'uso_consumo' }).status).toBeUndefined();
  });
});

describe('cadastro dos grupos', () => {
  it('lista e opções trazem os grupos de demonstração; a lista traz o tipo', () => {
    const list = call('get', '/product-groups', null, { per_page: 100 }).body as { description: string; product_type: string | null }[];
    expect(list).toHaveLength(9);
    expect(list.find((g) => g.description === 'Serviços')?.product_type).toBe('servico');
    expect((call('get', '/product-groups/options').body as { label: string }[]).map((o) => o.label)).toContain('Produção');
  });

  it('grupos-padrão (D-52, 07/12/2026): um tipo fiscal por grupo, sem "Revenda" nem "Exportação"', () => {
    const list = call('get', '/product-groups', null, { per_page: 100 }).body as { description: string; product_type: string | null }[];
    expect(Object.fromEntries(list.map((g) => [g.description, g.product_type]))).toEqual({
      'Combustíveis e lubrificantes': 'uso_consumo',
      'Insumos agrícolas': 'insumo',
      'Insumos de industrialização': 'insumo',
      'Insumos gerais': 'uso_consumo',
      'Insumos pecuários': 'insumo',
      'Máquinas, equipamentos e veículos': 'imobilizado',
      'Peças e manutenção': 'uso_consumo',
      Produção: 'producao_propria',
      Serviços: 'servico',
    });
  });

  it('tipo fora da lista é recusado', () => {
    expect(call('post', '/product-groups', { description: 'Outros', is_enabled: true, product_type: 'outros' }).status).toBe(422);
    // "Mercadoria para revenda" saiu da lista (presunção 5, 04/12/2026).
    expect(call('post', '/product-groups', { description: 'Loja', is_enabled: true, product_type: 'revenda' }).status).toBe(422);
  });

  it('tributação padrão (D-51): grava, entra no histórico de quem segue o grupo e não muda a exceção', () => {
    const npk = byCode('000502').uuid;
    const ureia = byCode('000501').uuid;
    const taxation = { origin: '0', tax_unit: 'KG', icms_cst: '41', icms_csosn: '300', pis_cst: '06', cofins_cst: '06' };
    const refused = saveGroup(DEMO_GROUP_UUIDS.insumos, { description: 'Insumos agrícolas', product_type: 'insumo', taxation });
    expect(refused.status).toBe(422);
    expect(refused.message).toBe(KIT.changeLog.errors.reason);
    expect(
      saveGroup(DEMO_GROUP_UUIDS.insumos, { description: 'Insumos agrícolas', product_type: 'insumo', taxation, reason: 'ICMS revisto.' }).status
    ).toBeUndefined();
    expect(demoFiscalProducts().find((p) => p.uuid === npk)?.fiscal.icms_cst).toBe('41');
    // A Ureia tem a situação do ICMS própria (exceção): não muda nem entra no histórico.
    expect(demoFiscalProducts().find((p) => p.uuid === ureia)?.fiscal.icms_cst).toBe('51');
    expect(demoChangesOf('product_fiscal', ureia).some((e) => e.reason === 'ICMS revisto.')).toBe(false);
    const entry = demoChangesOf('product_fiscal', npk).find((e) => e.reason === 'ICMS revisto.');
    expect(entry?.changes.map((c) => c.field)).toEqual(['icms_cst']);
    expect(String(entry?.changes[0].after)).toContain('(do grupo)');
  });

  it('grupo com produto não pode ser excluído; grupo vazio pode', () => {
    expect(call('delete', `/product-groups/${DEMO_GROUP_UUIDS.insumos}`).status).toBe(422);
    const created = call('post', '/product-groups', { description: 'Vazio', is_enabled: true, product_type: null });
    expect(call('delete', `/product-groups/${(created.body as { uuid: string }).uuid}`).status).toBe(204);
  });
});
