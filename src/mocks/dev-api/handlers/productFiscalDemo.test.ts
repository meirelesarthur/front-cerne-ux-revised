// Simulador da etapa Fiscal do produto (onda F4 da fila fiscal, 03/12/2026; não portar): ESP-11 aceites 1 a 5 do
// lado dos dados (produtos de exemplo, filtro de incompletos, recusas com a mesma frase da tela e histórico legível).
import { beforeEach, describe, expect, it } from 'vitest';

import { languageFiscalKit as KIT } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageProductFiscal as PT } from '@/constants/languages/languagePtBr/languageProductFiscal';

import type { ProductFiscalDetail, ProductRow } from '@/pages/Fiscal/prototype/productFiscalService';
import type { ProductFiscalClassification } from '@/utils/productFiscalCompleteness';

import type { MockRequest, MockResult } from '../index';
import { demoChangesOf } from './changeLogDemo';
import { productFiscalDemoRoutes, resetProductFiscalDemo } from './productFiscalDemo';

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

  it('filtro "incompletos para nota" (aceite 3): o milho sem NCM e o lubrificante sem ANP', () => {
    expect(rows({ incomplete: 'true' }).map((r) => r.code)).toEqual(['000102', '000202']);
  });

  it('o cadastro de produção recebe a classe preenchida (campo obrigatório do formulário)', () => {
    const product = call('get', `/products/${byCode('000102').uuid}`).body as { kind: { description: string } | null };
    expect(product.kind?.description).toBeTruthy();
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
