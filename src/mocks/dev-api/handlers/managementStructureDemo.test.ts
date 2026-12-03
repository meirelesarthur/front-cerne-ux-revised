// Simulador da estrutura gerencial (onda F2 da fila fiscal, 02/12/2026; não portar): recusa o mesmo que a tela,
// com a mesma mensagem (critério geral 11), e alimenta o rateio (C-18) com a categoria e os centros.
import { describe, expect, it } from 'vitest';

import { languageManagementStructure as PT } from '@/constants/languages/languagePtBr/languageManagementStructure';

import type { MockRequest, MockResult } from '../index';
import { demoCategoryDefaultShares, demoFarmCenters, managementStructureDemoRoutes } from './managementStructureDemo';
import { DEMO_FARMS } from './purchaseParametersDemo';

function call(method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}): MockResult {
  const route = managementStructureDemoRoutes.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  const match = path.match(route.pattern) as RegExpMatchArray;
  return route.handler({ method, path, params, body, match, header: () => undefined });
}

const SR = DEMO_FARMS.SANTA_RITA.uuid;

describe('categorias', () => {
  it('destaca a categoria de lançamento sem linha da DRE', () => {
    const result = call('get', '/prototype/management/categories', null, { attention: '1' });
    const rows = result.body as { uuid: string; attention: boolean }[];
    expect(rows.map((r) => r.uuid)).toEqual(['demo-fc-016']);
  });

  it('a categoria do catálogo não muda a definição, mas aceita centros, conta e rateio padrão', () => {
    const locked = call('put', '/prototype/management/categories/demo-fc-002', { name: 'Outro nome', reason: null });
    expect(locked).toMatchObject({ status: 422, message: PT.categories.errors.catalogLocked });
    const ok = call('put', '/prototype/management/categories/demo-fc-002', { account_code: '4.1.3.02.002', reason: null });
    expect(ok.status ?? 200).toBe(200);
    expect((ok.body as { account: { code: string } }).account.code).toBe('4.1.3.02.002');
  });

  it('rateio padrão que não fecha 100% é recusado com a frase da tela', () => {
    const result = call('put', '/prototype/management/categories/demo-fc-006', {
      default_split: [
        {
          farm_uuid: SR,
          shares: [
            { cost_center_uuid: 'demo-cc-002', hectares: null, percent: 60 },
            { cost_center_uuid: 'demo-cc-003', hectares: null, percent: 30 },
          ],
        },
      ],
    });
    expect(result).toMatchObject({ status: 422, message: 'Fazenda Santa Rita: o rateio padrão soma 90% (diferença de 10%).' });
  });

  it('cria a descendente com a linha herdada e recusa a descrição repetida', () => {
    const duplicate = call('post', '/prototype/management/categories', { parent_uuid: 'demo-fcg-2', name: 'insumos agrícolas', classification: 'custeio' });
    expect(duplicate).toMatchObject({ status: 422, message: PT.categories.errors.nameDuplicate });
    const created = call('post', '/prototype/management/categories', { parent_uuid: 'demo-fcg-2', name: 'Seguro rural', classification: 'custeio' });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ code: '2.09', catalog: false, dre: { status: 'line', inherited_from: { name: 'Custos de produção' } } });
  });

  it('a Personalizada sem uso é excluída; a do catálogo não', () => {
    expect(call('delete', '/prototype/management/categories/demo-fc-018')).toMatchObject({ status: 204 });
    expect(call('delete', '/prototype/management/categories/demo-fc-001')).toMatchObject({ status: 422, message: PT.categories.errors.catalogLocked });
  });
});

describe('centros de custo', () => {
  it('rateado que não fecha 100% é recusado; nível do catálogo não muda', () => {
    const result = call('put', '/prototype/management/cost-centers/demo-cc-001', {
      distribution: [{ cost_center_uuid: 'demo-cc-002', percent: 70 }],
    });
    expect(result).toMatchObject({ status: 422, message: 'A distribuição soma 70% (diferença de 30%).' });
    expect(call('put', '/prototype/management/cost-centers/demo-ccl-agr', { name: 'X' })).toMatchObject({
      status: 422,
      message: PT.costCenters.errors.catalogLocked,
    });
  });

  it('o modelo por atividade cria os três centros já ligados à fazenda sem centro', () => {
    const created = call('post', '/prototype/management/cost-centers/model', {
      farm_uuid: 'demo-farm-agua-limpa',
      activities: ['agriculture', 'livestock', 'administration'],
    });
    expect(created.status).toBe(201);
    expect((created.body as { name: string }[]).map((c) => c.name)).toEqual([
      'Agricultura — Água Limpa',
      'Pecuária — Água Limpa',
      'Administração — Água Limpa',
    ]);
    expect(demoFarmCenters('demo-farm-agua-limpa')[0]).toMatchObject({ is_default: true });
    expect(call('post', '/prototype/management/cost-centers/model', { farm_uuid: 'demo-farm-agua-limpa', activities: ['agriculture'] })).toMatchObject({
      status: 422,
      message: PT.costCenters.model.nothing,
    });
  });
});

describe('opções do rateio (C-18)', () => {
  it('categorias com conta e centros ligados; rateio padrão da categoria na fazenda', () => {
    const options = call('get', '/prototype/management/categories/options', null, { kind: 'expense' }).body as {
      uuid: string;
      account: { code: string } | null;
      cost_center_uuids: string[];
    }[];
    const insumos = options.find((c) => c.uuid === 'demo-fc-001');
    expect(insumos?.account?.code).toBe('4.1.1.01.004');
    expect(insumos?.cost_center_uuids).toContain('demo-cc-002');
    expect(options.find((c) => c.uuid === 'demo-fc-007')?.account).toBeNull();
    expect(demoCategoryDefaultShares('demo-fc-006', SR).map((s) => [s.cost_center.uuid, s.percent])).toEqual([
      ['demo-cc-002', 60],
      ['demo-cc-003', 40],
    ]);
    expect(demoFarmCenters(SR)[0]).toMatchObject({ uuid: 'demo-cc-001', is_default: true });
  });
});
