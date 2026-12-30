// Simulador das NFe Emitidas (não portar) — ajustes fiscais de 18 a 21/12/2026, tela 16: alíquota de PIS/COFINS do
// emissor, IBS/CBS por item com a fonte da regra, pendências do motor e a Operação gravada que hoje está inativa.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { MockRequest, MockResult } from '../index';
import { resetIssuersDemo } from './issuersDemo';
import {
  DEMO_NFE_ISSUER,
  DEMO_NFE_RECIPIENT,
  demoIbsCbsOf,
  demoPisCofinsRates,
  demoTaxPendencies,
  nfeDemoRoutes,
  resetNfeDemo,
} from './nfeDemo';
import { resetOperationFiscalDemo } from './operationFiscalDemo';
import { resetProductFiscalDemo } from './productFiscalDemo';

import type { NfeDetail, NfeOptions, NfeRow } from '@/pages/Fiscal/prototype/nfeService';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

const SOJA = '0f4d0000-0000-4000-8000-000000000001';
const MILHO = '0f4d0000-0000-4000-8000-000000000002';

function call(method: MockRequest['method'], path: string, params: Record<string, unknown> = {}): MockResult {
  const route = nfeDemoRoutes.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  return route.handler({
    method,
    path,
    params,
    body: null,
    match: path.match(route.pattern) as RegExpMatchArray,
    header: () => undefined,
  });
}
const list = () => call('get', '/prototype/nfe').body as NfeRow[];
const detail = (uuid: string) => call('get', `/prototype/nfe/${uuid}`).body as NfeDetail;

beforeEach(() => {
  resetIssuersDemo();
  resetOperationFiscalDemo();
  resetProductFiscalDemo();
  resetNfeDemo();
});

describe('PIS/COFINS do emissor (decisão do dono de 21/12/2026)', () => {
  it('CST que tributa usa a alíquota do emissor; CST que não tributa fica sem alíquota', () => {
    expect(demoPisCofinsRates(DEMO_NFE_ISSUER.TO, { pis_cst: '01', cofins_cst: '01' })).toEqual({
      pis: 1.65,
      cofins: 7.6,
      origin: 'issuer',
    });
    expect(demoPisCofinsRates(DEMO_NFE_ISSUER.TO, { pis_cst: '06', cofins_cst: '06' })).toEqual({
      pis: null,
      cofins: null,
      origin: 'issuer',
    });
  });

  it('emissor sem alíquota e CST que tributa: pendência "Cadastre a alíquota padrão de PIS/COFINS no emissor."', () => {
    const values = { pis_cst: '01', cofins_cst: '01' };
    const rates = demoPisCofinsRates(DEMO_NFE_ISSUER.GO, values);
    const pendencies = demoTaxPendencies({
      issuerUuid: DEMO_NFE_ISSUER.GO,
      recipientUuid: null,
      productUuid: SOJA,
      intentGroup: 'vender',
      rates,
      values,
    });
    expect(pendencies.map((p) => p.message)).toContain('Cadastre a alíquota padrão de PIS/COFINS no emissor.');
  });
});

describe('IBS/CBS do item', () => {
  it('venda com parâmetro próprio: fonte "operation_rule", CBS 0,9% e IBS estadual 0,1% sobre o total', () => {
    const ibs = demoIbsCbsOf({ uuid: 'demo-op-017', intent_group: 'vender' }, 1000, 'normal');
    expect(ibs).toMatchObject({ status: 'calculated', mandatory: true, cst: '000', source: 'operation_rule' });
    expect(ibs?.cbs).toEqual({ effective_rate: 0.9, value: 9 });
    expect(ibs?.ibs_state).toEqual({ effective_rate: 0.1, value: 1 });
  });

  it('outras vendas pelo CFOP; remessa para armazém suspensa e sem valor; Simples não é obrigatório', () => {
    expect(demoIbsCbsOf({ uuid: 'x', intent_group: 'vender' }, 100, 'normal')?.source).toBe('cfop_rule');
    expect(demoIbsCbsOf({ uuid: 'x', intent_group: 'outras' }, 100, 'normal')?.source).toBe('tenant_default');
    const stored = demoIbsCbsOf({ uuid: 'x', intent_group: 'armazem' }, 100, 'normal');
    expect(stored).toMatchObject({ cst: '550', cbs: { effective_rate: 0, value: 0 } });
    expect(demoIbsCbsOf({ uuid: 'x', intent_group: 'vender' }, 100, 'simples')?.mandatory).toBe(false);
    expect(demoIbsCbsOf(null, 100, 'normal')).toBeNull();
  });

  it('"Condição do emissor" e "Reforma 2027" (29/12/2026, front oficial)', () => {
    const op = { uuid: 'x', intent_group: 'vender' };
    expect(demoIbsCbsOf(op, 100, 'normal', 2026, true)?.source).toBe('issuer_condition');
    // O parâmetro da Operação vence a condição do emissor.
    expect(demoIbsCbsOf({ ...op, uuid: 'demo-op-017' }, 100, 'normal', 2026, true)?.source).toBe('operation_rule');
    expect(demoIbsCbsOf(op, 100, 'normal', 2027)?.rates_year).toBe(2027);
    expect(demoPisCofinsRates(DEMO_NFE_ISSUER.TO, { pis_cst: '01', cofins_cst: '01' }, 2027)).toEqual({
      pis: 0,
      cofins: 0,
      origin: 'reform_2027',
    });
  });

  it('pendências de exemplo nas frases do motor: classificação do destinatário e milho sem crédito presumido', () => {
    const base = { issuerUuid: DEMO_NFE_ISSUER.TO, intentGroup: 'vender', rates: { pis: null, cofins: null, origin: 'issuer' as const }, values: {} };
    const cerealista = demoTaxPendencies({ ...base, recipientUuid: DEMO_NFE_RECIPIENT.cerealista, productUuid: SOJA });
    expect(cerealista.map((p) => p.code)).toEqual(['ibs_cbs.recipient_classification_missing']);
    const milho = demoTaxPendencies({ ...base, recipientUuid: DEMO_NFE_RECIPIENT.valeVerde, productUuid: MILHO });
    expect(milho[0].message).toContain('crédito presumido');
  });
});

describe('notas da semente', () => {
  it('todo item resolvido traz IBS/CBS e as alíquotas de PIS/COFINS do emissor', () => {
    for (const row of list()) {
      const note = detail(row.uuid);
      for (const item of note.resolved.items) {
        // 29/12/2026 (front oficial): na nota com saída a partir de 01/03/2027 a alíquota vem da "Reforma 2027".
        const in2027 = (note.draft.departure_date ?? '') >= '2027-03-01';
        expect(item.pis_cofins_rates?.origin).toBe(in2027 ? 'reform_2027' : 'issuer');
        expect(item.ibs_cbs?.status).toBe('calculated');
      }
    }
  });

  it('há nota em digitação com a Operação gravada inativa, fora das opções do campo', () => {
    const options = call('get', '/prototype/nfe/options').body as NfeOptions;
    const inactive = list()
      .map((row) => detail(row.uuid))
      .find((note) => note.status === 'draft' && note.resolved.operation?.is_enabled === false);
    expect(inactive?.resolved.operation?.name).toBe('Venda de soja');
    expect(inactive?.resolved.operation?.intent_group).toBeTruthy();
    expect(options.operations.some((o) => o.uuid === inactive?.resolved.operation?.uuid)).toBe(false);
  });
});
