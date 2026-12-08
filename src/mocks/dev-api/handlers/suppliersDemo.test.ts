// Decisões do dono de 08/12/2026: cadastro único de fornecedores, catálogo único de produtos e ficha do fornecedor
// sem aba visível vazia. Percorre os fornecedores de demonstração e confere a fonte única com a ficha do produto
// (D-50) e com a compra. DEV ONLY (não portar).
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ProductRecordDetail } from '@/pages/CadastrosBase/Produtos/Catalogo/prototype/productRecordService';
import type { SupplierRecordDetail, SupplierRow } from '@/pages/CadastrosBase/Fornecedores/prototype/supplierRecordService';
import { groupBySupplier, defaultAssignment } from '@/utils/supplierGroups';
import {
  isValidSupplierDocument,
  supplierRecordProblems,
  type SupplierRecordTab,
  supplierRecordTabs,
} from '@/utils/supplierRecordRules';

import type { MockRequest, MockResult, MockRoute } from '../index';
import { demoProductUuid } from './productCatalogDemoData';
import { productFiscalDemoRoutes, resetProductFiscalDemo } from './productFiscalDemo';
import { demoPurchaseProducts, purchaseOrderDemoRoutes } from './purchaseOrdersDemo';
import { suppliersDemoRoutes } from './suppliersDemo';
import { DEMO_SUPPLIER_UUID, demoSuppliers, resetSuppliersDemo } from './suppliersDemoStore';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

const ROUTES: MockRoute[] = [...suppliersDemoRoutes, ...productFiscalDemoRoutes, ...purchaseOrderDemoRoutes];

function call(method: MockRequest['method'], path: string, input: { params?: Record<string, unknown>; body?: unknown } = {}): MockResult {
  const route = ROUTES.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  const match = path.match(route.pattern) as RegExpMatchArray;
  return route.handler({ method, path, params: input.params ?? {}, body: input.body ?? null, match, header: () => undefined });
}

const detailOf = (uuid: string) => call('get', `/prototype/suppliers/${uuid}`).body as SupplierRecordDetail;
const REQUEST_0026 = '0000d3e0-0000-4000-8000-000000000026';

interface RequestItem {
  uuid: string;
  description: string;
  quantity: number;
  amount: number;
  product: { uuid: string; code: string | null; description: string } | null;
  default_provider: { uuid: string; name: string; supplier_code: string | null; unit: string | null; factor: number | null } | null;
}
const itemsOf0026 = () => (call('get', `/request-purchases/${REQUEST_0026}`).body as { items: RequestItem[] }).items;
const groupsOf0026 = () => {
  const items = itemsOf0026().map((item) => ({
    uuid: item.uuid,
    name: item.description,
    quantity: item.quantity,
    amount: item.amount,
    defaultSupplierUuid: item.default_provider?.uuid ?? null,
  }));
  return groupBySupplier(items, defaultAssignment(items), '0026').map((g) => ({
    supplier: g.supplierUuid,
    items: g.items.length,
    total: g.total,
    code: g.code,
  }));
};

beforeEach(() => {
  resetSuppliersDemo();
  resetProductFiscalDemo();
});

describe('cadastro único de fornecedores (08/12/2026)', () => {
  it('12 a 15 fornecedores fictícios, variados e com documento válido', () => {
    const all = demoSuppliers();
    expect(all.length).toBeGreaterThanOrEqual(12);
    expect(all.length).toBeLessThanOrEqual(15);
    for (const s of all) {
      expect(isValidSupplierDocument(s.data.person, s.data.document), s.data.name).toBe(true);
      expect(supplierRecordProblems(s.data), s.data.name).toEqual({});
      for (const email of [s.data.email, ...s.data.contacts.map((c) => c.email)]) {
        if (email) expect(email.endsWith('.test'), email).toBe(true);
      }
    }
    expect(all.some((s) => s.data.person === 'PF')).toBe(true);
    expect(all.some((s) => !s.data.is_enabled)).toBe(true);
    expect(new Set(all.map((s) => s.data.addresses[0]?.state)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(all.map((s) => s.data.document)).size).toBe(all.length);
  });

  it('a lista traz só os ativos por padrão, filtra e conta os produtos pela ficha do produto', () => {
    const active = call('get', '/prototype/suppliers').body as SupplierRow[];
    const everyone = call('get', '/prototype/suppliers', { params: { status: 'all' } }).body as SupplierRow[];
    expect(everyone).toHaveLength(demoSuppliers().length);
    expect(active).toHaveLength(everyone.length - 1);
    expect((call('get', '/prototype/suppliers', { params: { status: 'all', person: 'PF' } }).body as SupplierRow[]).length).toBe(2);
    expect(
      (call('get', '/prototype/suppliers', { params: { category: 'frete' } }).body as SupplierRow[]).map((r) => r.name)
    ).toEqual(['Transportes Rio Grande']);
    expect((call('get', '/prototype/suppliers', { params: { search: 'tratormaq' } }).body as SupplierRow[])[0]).toMatchObject({
      uuid: 'demo-prov-tratormaq',
      city: 'Uberlândia/MG',
    });
    expect(everyone.find((r) => r.uuid === 'demo-prov-horizonte')?.products_count).toBe(0);
    expect(everyone.find((r) => r.uuid === 'demo-prov-tratormaq')?.products_count).toBeGreaterThan(10);
  });
});

describe('nenhuma aba visível vazia na ficha do fornecedor (regra do dono)', () => {
  it('toda aba que o detalhe mostra tem conteúdo, em todos os fornecedores de demonstração', () => {
    const empty: string[] = [];
    for (const s of demoSuppliers()) {
      const detail = detailOf(s.uuid);
      const { data } = detail;
      const tabs = supplierRecordTabs('view', data, {
        products: detail.products.length,
        purchases: detail.purchases.quotations.length + detail.purchases.orders.length,
        history: detail.history.length,
      });
      const filled: Record<SupplierRecordTab, boolean> = {
        general: !!data.name && !!data.document && !!data.tax_regime && data.categories.length > 0,
        contacts: data.addresses.length > 0 && data.contacts.some((c) => c.receives_quotation),
        commercial: !!data.commercial.payment_terms && data.commercial.lead_time_days !== null && !!data.commercial.freight,
        products: detail.products.length > 0 && detail.products.every((p) => !!p.supplier_code && !!p.unit),
        purchases: detail.purchases.quotations.length + detail.purchases.orders.length > 0,
        bank: data.bank_accounts.length > 0,
        history: detail.history.length > 0,
      };
      for (const tab of tabs) if (!filled[tab]) empty.push(`${data.name}: ${tab}`);
      // Geral, contatos e histórico existem em todos.
      expect(tabs, data.name).toEqual(expect.arrayContaining(['general', 'contacts', 'history']));
    }
    expect(empty).toEqual([]);
  });

  it('o fornecedor sem produto vinculado e sem cotação não mostra essas abas', () => {
    const detail = detailOf('demo-prov-horizonte');
    const tabs = supplierRecordTabs('view', detail.data, {
      products: detail.products.length,
      purchases: detail.purchases.quotations.length + detail.purchases.orders.length,
      history: detail.history.length,
    });
    expect(tabs).toEqual(['general', 'contacts', 'commercial', 'bank', 'history']);
  });

  it('"Cotações e ordens" sai dos pedidos de compra', () => {
    const { purchases } = detailOf('demo-prov-agronutri');
    expect(purchases.stats.invited).toBe(purchases.quotations.length);
    expect(purchases.stats.answered).toBeGreaterThan(0);
    expect(purchases.orders.some((o) => o.code === '0012')).toBe(true);
    expect(purchases.quotations.find((q) => q.code === '0012')?.won).toBe(true);
  });
});

describe('gravar a ficha do fornecedor', () => {
  it('recusa com a mesma frase da tela e grava com histórico', () => {
    const { data } = detailOf('demo-prov-posto');
    const refused = call('put', '/prototype/suppliers/demo-prov-posto', { body: { data: { ...data, name: ' ' } } });
    expect(refused).toMatchObject({ status: 422, message: 'Campo obrigatório.' });
    const duplicated = call('put', '/prototype/suppliers/demo-prov-posto', {
      body: { data: { ...data, document: '39.061.572/0001-16' } },
    });
    expect(duplicated).toMatchObject({ status: 422, message: 'Já existe um fornecedor com este documento.' });

    const before = detailOf('demo-prov-posto').history.length;
    const saved = call('put', '/prototype/suppliers/demo-prov-posto', {
      body: { data: { ...data, commercial: { ...data.commercial, payment_terms: '21 dias' } } },
    }).body as SupplierRecordDetail;
    expect(saved.data.commercial.payment_terms).toBe('21 dias');
    expect(saved.history).toHaveLength(before + 1);
    expect(saved.history[0].changes).toEqual([{ field: 'commercial.payment_terms', before: '15 dias', after: '21 dias' }]);
  });

  it('desativar tira o fornecedor da lista padrão e das opções da compra', () => {
    call('put', '/prototype/suppliers/demo-prov-labsolo/enabled', { body: { is_enabled: false } });
    expect((call('get', '/prototype/suppliers').body as SupplierRow[]).some((r) => r.uuid === 'demo-prov-labsolo')).toBe(false);
    const options = call('get', '/prototype/purchase-orders/options').body as { providers: { uuid: string }[] };
    expect(options.providers.some((p) => p.uuid === 'demo-prov-labsolo')).toBe(false);
    expect(options.providers.some((p) => p.uuid === 'demo-prov-casafazendeiro')).toBe(false);
    expect(options.providers.some((p) => p.uuid === 'demo-prov-tratormaq')).toBe(true);
  });

  it('a compra lê o nome do fornecedor do cadastro (sem cópia)', () => {
    const { data } = detailOf('demo-prov-riogrande');
    call('put', '/prototype/suppliers/demo-prov-riogrande', { body: { data: { ...data, name: 'Transportes Rio Grande Logística' } } });
    const options = call('get', '/prototype/purchase-orders/options').body as { providers: { uuid: string; name: string }[] };
    expect(options.providers.find((p) => p.uuid === 'demo-prov-riogrande')?.name).toBe('Transportes Rio Grande Logística');
  });
});

describe('catálogo único de produtos e fornecedor padrão da ficha (D-50)', () => {
  it('todo produto da busca da compra é um produto do cadastro (uuid da ficha)', () => {
    const products = demoPurchaseProducts();
    expect(products.length).toBeGreaterThanOrEqual(27);
    for (const product of products) {
      expect(product.uuid, product.name).toMatch(/^0f4d0000-0000-4000-8000-\d{12}$/);
      const record = call('get', `/prototype/products/${product.uuid}/record`);
      expect(record.status ?? 200, product.name).toBe(200);
    }
    // Os nomes dos exemplos de compra continuam valendo (tabela de correspondência).
    for (const name of ['Diesel S10', 'Filtro JD RE504836', 'Soja TMG 7063', 'Diária de colheita manual']) {
      expect(products.some((p) => p.name === name), name).toBe(true);
    }
  });

  it('o item da Solicitação aponta para o produto do cadastro (editar não dá "não encontrado")', () => {
    const items = itemsOf0026();
    expect(items).toHaveLength(9);
    for (const item of items.filter((i) => i.product)) {
      const record = call('get', `/prototype/products/${item.product!.uuid}/record`);
      expect(record.status ?? 200, item.description).toBe(200);
      expect((record.body as ProductRecordDetail).data.description).toBe(item.product!.description);
    }
    // A lona não é produto do cadastro: fica sem produto e sem fornecedor definido.
    expect(items.find((i) => i.description.startsWith('Lona'))).toMatchObject({ product: null, default_provider: null });
    // O vínculo vem inteiro da ficha: código no fornecedor, embalagem e fator.
    expect(items.find((i) => i.description === 'Filtro de óleo do motor')?.default_provider).toEqual({
      uuid: 'demo-prov-tratormaq',
      name: 'TratorMaq Peças Agrícolas',
      supplier_code: 'TM-FO-4471',
      unit: 'UN',
      factor: 1,
    });
  });

  it('a busca de produto das telas (/products/options) lê o mesmo cadastro', () => {
    const options = call('get', '/products/options', { params: { search: 'diesel', per_page: 50 } }).body as { uuid: string; code: string }[];
    expect(options).toEqual([expect.objectContaining({ uuid: demoProductUuid(3), code: '000201' })]);
  });

  it('a 0026 agrupa pelo fornecedor padrão da ficha: Posto 3, TratorMaq 5 e 1 sem fornecedor', () => {
    expect(groupsOf0026()).toEqual([
      { supplier: 'demo-prov-posto', items: 3, total: 23364, code: '0026' },
      { supplier: 'demo-prov-tratormaq', items: 5, total: 6820, code: '0026-2' },
      { supplier: null, items: 1, total: 780, code: null },
    ]);
  });

  it('trocar o fornecedor padrão na ficha do produto muda o agrupamento da próxima Solicitação', () => {
    const uuid = demoProductUuid(10); // Filtro de óleo do motor (na compra, "Filtro JD RE504836")
    const { data } = call('get', `/prototype/products/${uuid}/record`).body as ProductRecordDetail;
    const next = {
      ...data,
      suppliers: [
        ...data.suppliers.map((s) => ({ ...s, is_default: false })),
        {
          key: 'sp-novo',
          supplier_uuid: DEMO_SUPPLIER_UUID.posto,
          supplier_code: 'PER-FILTRO-OLEO',
          unit: 'UN',
          conversion: 'multiply' as const,
          factor: 1,
          is_default: true,
        },
      ],
    };
    const saved = call('put', `/prototype/products/${uuid}/record`, { body: { data: next, reason: null, effective_from: null } });
    expect(saved.status ?? 200).toBe(200);
    expect(groupsOf0026()).toEqual([
      { supplier: 'demo-prov-posto', items: 4, total: 23880, code: '0026' },
      { supplier: 'demo-prov-tratormaq', items: 4, total: 6304, code: '0026-2' },
      { supplier: null, items: 1, total: 780, code: null },
    ]);
    // E a ficha do fornecedor passa a mostrar o produto (visão inversa, mesma fonte).
    expect(detailOf('demo-prov-posto').products.find((p) => p.product_uuid === uuid)).toMatchObject({
      supplier_code: 'PER-FILTRO-OLEO',
      is_default: true,
    });
  });

  it('fornecedor padrão inativo não agrupa: o item cai em "Sem fornecedor definido"', () => {
    call('put', '/prototype/suppliers/demo-prov-posto/enabled', { body: { is_enabled: false } });
    expect(groupsOf0026()).toEqual([
      { supplier: 'demo-prov-tratormaq', items: 5, total: 6820, code: '0026' },
      { supplier: null, items: 4, total: 24144, code: null },
    ]);
  });
});
