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
    expect(detail.group).toEqual({ uuid: DEMO_GROUP_UUIDS.maquinas, description: 'Máquinas e implementos', product_type: 'imobilizado' });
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
    // O grupo "Revenda" é insumo desde 04/12/2026 (presunção 5: quem diz que é revenda é a Operação).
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
    expect(call('get', `/prototype/product-groups/${DEMO_GROUP_UUIDS.insumos}/usage`).body).toEqual({ following: 2, own: 0, total: 2 });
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
    expect(list).toHaveLength(7);
    expect(list.find((g) => g.description === 'Serviços')?.product_type).toBe('servico');
    expect((call('get', '/product-groups/options').body as { label: string }[]).map((o) => o.label)).toContain('Produção');
  });

  it('tipo fora da lista é recusado', () => {
    expect(call('post', '/product-groups', { description: 'Outros', is_enabled: true, product_type: 'outros' }).status).toBe(422);
    // "Mercadoria para revenda" saiu da lista (presunção 5, 04/12/2026).
    expect(call('post', '/product-groups', { description: 'Loja', is_enabled: true, product_type: 'revenda' }).status).toBe(422);
  });

  it('o grupo "Revenda" de demonstração é insumo', () => {
    const list = call('get', '/product-groups', null, { per_page: 100 }).body as { description: string; product_type: string | null }[];
    expect(list.find((g) => g.description === 'Revenda')?.product_type).toBe('insumo');
  });

  it('grupo com produto não pode ser excluído; grupo vazio pode', () => {
    expect(call('delete', `/product-groups/${DEMO_GROUP_UUIDS.insumos}`).status).toBe(422);
    const created = call('post', '/product-groups', { description: 'Vazio', is_enabled: true, product_type: null });
    expect(call('delete', `/product-groups/${(created.body as { uuid: string }).uuid}`).status).toBe(204);
  });
});
