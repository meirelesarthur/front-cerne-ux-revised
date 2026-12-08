// Simulador da etapa Fiscal do produto (onda F4 da fila fiscal, 03/12/2026; não portar): ESP-11 aceites 1 a 5 do
// lado dos dados (produtos de exemplo, filtro de incompletos, recusas com a mesma frase da tela e histórico legível).
import { beforeEach, describe, expect, it } from 'vitest';

import { languageFiscalKit as KIT } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageProductFiscal as PT } from '@/constants/languages/languagePtBr/languageProductFiscal';
import { languageProductRecord as RECORD } from '@/constants/languages/languagePtBr/languageProductRecord';

import type { ProductRecordDetail } from '@/pages/CadastrosBase/Produtos/Catalogo/prototype/productRecordService';
import type { ProductFiscalDetail, ProductRow } from '@/pages/Fiscal/prototype/productFiscalService';
import type { ProductFiscalClassification } from '@/utils/productFiscalCompleteness';
import type { ProductRecordData } from '@/utils/productRecordRules';

import type { MockRequest, MockResult } from '../index';
import { demoChangesOf } from './changeLogDemo';
import { demoProductBySupplierCode, productFiscalDemoRoutes, resetProductFiscalDemo } from './productFiscalDemo';

function call(method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}): MockResult {
  const route = productFiscalDemoRoutes.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  const match = path.match(route.pattern) as RegExpMatchArray;
  return route.handler({ method, path, params, body, match, header: () => undefined });
}

const rows = (params: Record<string, unknown> = {}) => call('get', '/prototype/products', null, { per_page: 100, ...params }).body as ProductRow[];
const byCode = (code: string) => rows().find((r) => r.code === code) as ProductRow;
const fiscalOf = (uuid: string) => (call('get', `/prototype/products/${uuid}/fiscal`).body as ProductFiscalDetail).fiscal;

const save = (uuid: string, change: Partial<ProductFiscalClassification>, reason: string | null = 'Classificação conferida.') =>
  call('put', `/prototype/products/${uuid}/fiscal`, { fiscal: { ...fiscalOf(uuid), ...change }, reason, effective_from: null });

beforeEach(() => resetProductFiscalDemo());

describe('produtos de exemplo', () => {
  it('um sem NCM, um combustível com ANP, um imobilizado e um serviço', () => {
    expect(fiscalOf(byCode('000102').uuid)).toMatchObject({ issues_invoice: true, ncm: null });
    expect(fiscalOf(byCode('000201').uuid).anp_code).toBeTruthy();
    // O tipo vem do grupo (decisão do dono de 04/12/2026): a lista mostra o tipo que vale.
    expect(byCode('000301').product_type).toBe('imobilizado');
    expect(byCode('000401').product_type).toBe('servico');
  });

  it('filtro "incompletos para nota" (aceite 3): o milho e o inseticida sem NCM e o lubrificante sem ANP', () => {
    expect(rows({ incomplete: 'true' }).map((r) => r.code)).toEqual(['000102', '000202', '000512']);
  });

  // 08/12/2026 (catálogo único): 38 produtos de fazenda + os 15 que só existiam no simulador de compras.
  it('53 produtos de fazenda, com a unidade de estoque na lista (07/12/2026; 08/12/2026)', () => {
    expect(rows()).toHaveLength(53);
    expect(byCode('000510')).toMatchObject({ description: 'Herbicida glifosato WG 5 kg', stock_unit: 'KG', product_type: 'insumo' });
  });

  it('o cadastro de produção recebe a classe preenchida (campo obrigatório do formulário)', () => {
    const product = call('get', `/products/${byCode('000102').uuid}`).body as { kind: { description: string } | null };
    expect(product.kind?.description).toBeTruthy();
  });
});

describe('rastreio que vale na entrada (07/12/2026)', () => {
  it('imobilizado com lote gravado não pede lote na entrada; a marcação fica guardada (PR-13)', () => {
    const uuid = byCode('000303').uuid;
    const record = call('get', `/prototype/products/${uuid}/record`).body as ProductRecordDetail;
    expect(record.data.stock.requires_lot).toBe(true);
    expect((call('get', `/products/${uuid}`).body as { has_lot: boolean }).has_lot).toBe(false);
    expect((call('get', `/products/${byCode('000510').uuid}`).body as { has_lot: boolean }).has_lot).toBe(true);
  });
});

describe('ficha com abas (07/12/2026)', () => {
  const recordOf = (uuid: string) => call('get', `/prototype/products/${uuid}/record`).body as ProductRecordDetail;
  const saveRecord = (uuid: string, change: (data: ProductRecordData) => ProductRecordData, reason: string | null = null) =>
    call('put', `/prototype/products/${uuid}/record`, { data: change(recordOf(uuid).data), reason, effective_from: null });

  it('a ficha traz embalagens, fazendas, fornecedores e os dados agronômicos', () => {
    const herbicida = recordOf(byCode('000510').uuid).data;
    expect(herbicida.packagings).toHaveLength(2);
    expect(herbicida.stock.farms.map((f) => f.min_stock)).toEqual([200, 40]);
    expect(herbicida.suppliers.filter((s) => s.is_default)).toHaveLength(1);
    expect(herbicida.agronomic).toMatchObject({ toxicological_class: '5', requires_prescription: true });
  });

  it('GTIN com dígito errado é recusado com a frase da tela', () => {
    const uuid = byCode('000510').uuid;
    const result = saveRecord(uuid, (data) => ({
      ...data,
      packagings: data.packagings.map((p, i) => (i === 0 ? { ...p, gtin_mode: 'gtin' as const, gtin: '7891000315508' } : p)),
    }));
    expect(result.status).toBe(422);
    expect(result.message).toBe(RECORD.problems.gtin_invalid);
  });

  it('sem mudar a classificação, grava sem motivo; mudando, pede o motivo', () => {
    const uuid = byCode('000510').uuid;
    expect(saveRecord(uuid, (data) => ({ ...data, brand: 'Outra marca' })).status).toBeUndefined();
    expect(recordOf(uuid).data.brand).toBe('Outra marca');
    const refused = saveRecord(uuid, (data) => ({ ...data, fiscal: { ...data.fiscal, icms_cst: '41' } }));
    expect(refused.message).toBe(KIT.changeLog.errors.reason);
  });

  it('cria pela ficha e o vínculo do fornecedor casa pelo código (D-50)', () => {
    const base = recordOf(byCode('000510').uuid).data;
    const created = call('post', '/prototype/products/record', {
      data: { ...base, code: null, description: 'Herbicida glifosato WG 5 kg (cópia)', suppliers: [{ ...base.suppliers[0], supplier_code: 'NOVO-1' }] },
      reason: null,
      effective_from: null,
    });
    expect(created.status).toBe(201);
    const uuid = (created.body as ProductRecordDetail).uuid;
    expect(demoProductBySupplierCode('demo-prov-agronutri', 'novo-1')?.uuid).toBe(uuid);
  });
});

describe('salvar a classificação (recusas como a tela; histórico legível)', () => {
  it('sai com nota sem NCM: recusa com a frase do campo', () => {
    const milho = byCode('000102').uuid;
    const result = save(milho, { tax_unit: 'KG' });
    expect(result.status).toBe(422);
    expect(result.message).toBe(PT.errors.required.ncm);
  });

  it('sem motivo: recusa com a frase do registro de alterações', () => {
    const milho = byCode('000102').uuid;
    expect(save(milho, { ncm: '1005.90.10' }, null).message).toBe(KIT.changeLog.errors.reason);
  });

  it('com NCM e motivo: grava, fica pronto para nota e o histórico mostra código e descrição', () => {
    const milho = byCode('000102').uuid;
    expect(save(milho, { ncm: '1005.90.10' }).status).toBeUndefined();
    expect(byCode('000102').status).toBe('ready');
    const entry = demoChangesOf('product_fiscal', milho).find((e) => e.reason === 'Classificação conferida.');
    expect(entry?.changes).toContainEqual({ field: 'ncm', before: null, after: '1005.90.10 — Milho em grão, exceto para semeadura' });
  });
});
