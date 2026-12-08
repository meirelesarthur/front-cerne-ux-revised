// Regra do dono (07/12/2026): na ficha do produto (visualizar e editar), nenhuma aba que aparece fica vazia. Percorre
// os 38 produtos de demonstração com o protótipo fiscal ligado (as Operações de venda da produção só existem com a
// flag) e confere que toda aba visível pelo `productRecordLayout` tem ao menos um item. DEV ONLY (não portar).
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type {
  ProductRecordDetail,
  ProductRecordOptions,
} from '@/pages/CadastrosBase/Produtos/Catalogo/prototype/productRecordService';
import type { ProductRow } from '@/pages/Fiscal/prototype/productFiscalService';
import { withGroupDefaults } from '@/utils/productFiscalCompleteness';
import { productRecordLayout, type ProductRecordTab } from '@/utils/productRecordRules';

import type { MockRequest, MockResult } from '../index';
import { demoChangesOf } from './changeLogDemo';
import { productFiscalDemoRoutes, resetProductFiscalDemo } from './productFiscalDemo';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

function call(method: MockRequest['method'], path: string, params: Record<string, unknown> = {}): MockResult {
  const route = productFiscalDemoRoutes.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  const match = path.match(route.pattern) as RegExpMatchArray;
  return route.handler({ method, path, params, body: null, match, header: () => undefined });
}

beforeEach(() => resetProductFiscalDemo());

describe('nenhuma aba visível vazia nos produtos de demonstração (regra do dono de 07/12/2026)', () => {
  it('toda aba que o tipo mostra tem ao menos um item', () => {
    const rows = call('get', '/prototype/products', { per_page: 100 }).body as ProductRow[];
    const options = call('get', '/prototype/product-record-options').body as ProductRecordOptions;
    // 08/12/2026 (catálogo único com a compra): 38 + 15 produtos que só existiam no simulador de compras.
    expect(rows).toHaveLength(53);
    const empty: string[] = [];
    for (const row of rows) {
      const { data } = call('get', `/prototype/products/${row.uuid}/record`).body as ProductRecordDetail;
      const group = options.groups.find((g) => g.uuid === data.group_uuid);
      const category = options.categories.find((c) => c.uuid === data.category_uuid);
      const effective = withGroupDefaults(data.fiscal, {
        product_type: group?.product_type ?? null,
        taxation: group?.taxation ?? null,
      });
      const layout = productRecordLayout(effective.product_type, category?.agro_kind ?? null);
      const operations = call('get', '/prototype/product-operations', { product_type: effective.product_type })
        .body as unknown[];
      // A aba Fiscal mostra a classificação que vale; o produto incompleto mostra o que falta (nunca fica vazia).
      const filled: Record<ProductRecordTab, boolean> = {
        general: !!data.description.trim() && !!data.group_uuid && !!data.category_uuid,
        units: !!data.stock_unit && data.packagings.length > 0,
        stock: data.stock.controls_stock && data.stock.farms.length > 0,
        suppliers: data.suppliers.length > 0 && data.suppliers.every((s) => !!s.supplier_code),
        fiscal: !!effective.product_type,
        agronomic:
          data.agronomic.active_ingredients.length > 0 ||
          !!data.agronomic.cultivar_uuid ||
          !!data.agronomic.mapa_registry,
        operations: operations.length > 0,
        history: demoChangesOf('product_fiscal', row.uuid).length > 0,
      };
      for (const tab of layout.tabs) if (!filled[tab]) empty.push(`${row.code} ${row.description}: ${tab}`);
    }
    expect(empty).toEqual([]);
  });
});
