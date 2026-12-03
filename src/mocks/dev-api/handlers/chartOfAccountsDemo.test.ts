// Simulador do plano de contas (onda F3 da fila fiscal, 02/12/2026; não portar): ESP-32 aceites 1 a 6, 8 e 10,
// a prévia do alcance da T-31 e as recusas com a mesma frase da tela (critério geral 11).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { languageChartOfAccounts as PT } from '@/constants/languages/languagePtBr/languageChartOfAccounts';
import type { ImportPreview } from '@/utils/accountImportPreview';
import { catalogCodeProblems, codeLevel } from '@/utils/chartOfAccountsSync';

import type { MockRequest, MockResult } from '../index';
import { CATALOG_SKETCH_ROWS } from './chartOfAccountsCatalogData';
import { chartOfAccountsDemoRoutes, DEMO_CHART_TENANT_STORAGE_KEY, resetChartOfAccountsDemo } from './chartOfAccountsDemo';
import sample from './chartOfAccountsImportSample.csv?raw';
// Registra as categorias ligadas a cada conta (fonte única das categorias).
import './managementStructureDemo';

function call(method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}): MockResult {
  const route = chartOfAccountsDemoRoutes.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  const match = path.match(route.pattern) as RegExpMatchArray;
  return route.handler({ method, path, params, body, match, header: () => undefined });
}

interface Row {
  uuid: string;
  code: string;
  name: string;
  origin: string;
  active: boolean;
  categories: { code: string }[];
  usage_count: number;
}

/** Responde pelo contratante (infra de dev: a chave do localStorage). */
function asTenant(key: string | null) {
  vi.stubGlobal('localStorage', { getItem: (name: string) => (name === DEMO_CHART_TENANT_STORAGE_KEY ? key : null) });
}

const plan = () => call('get', '/prototype/chart-of-accounts', null, { per_page: 1000 }).body as Row[];
const accountOf = (code: string) => plan().find((a) => a.code === code);
const uuid = (tenant: string, code: string) => `demo-acc-${tenant}-${code}`;

function publishDraft(note = 'Rascunho de teste.') {
  const draft = call('get', '/prototype/chart-of-accounts-catalog/draft').body as { fingerprint: string };
  return call('post', '/prototype/chart-of-accounts-catalog/publish', { fingerprint: draft.fingerprint, note });
}

beforeEach(() => resetChartOfAccountsDemo());
afterEach(() => vi.unstubAllGlobals());

describe('catálogo carregado (aceite 10)', () => {
  it('341 contas, nenhum código repetido e todos no formato de cinco níveis', () => {
    const codes = CATALOG_SKETCH_ROWS.map(([code]) => code);
    expect(codes).toHaveLength(341);
    expect(catalogCodeProblems(codes)).toEqual([]);
    expect(codes.every((code) => codeLevel(code) >= 1 && codeLevel(code) <= 5)).toBe(true);
  });
});

describe('plano do contratante', () => {
  it('aceite 1: o contratante novo encontra o catálogo inteiro como "Padrão Cerne"', () => {
    asTenant('nova-esperanca');
    const rows = plan();
    expect(rows).toHaveLength(341);
    expect(rows.every((r) => r.origin === 'catalog')).toBe(true);
  });

  it('Santa Rita: duas personalizadas, uma excluída e a conta própria no código ocupado', () => {
    const rows = plan();
    expect(rows).toHaveLength(340);
    expect(rows.filter((r) => r.origin === 'customized').map((r) => r.code)).toEqual(['4.1.3.02.001', '4.2.2.01.004']);
    expect(rows.filter((r) => r.origin === 'own').map((r) => [r.code, r.name])).toEqual([['4.1.3.03.005', 'Seguro das lavouras']]);
    expect(rows.find((r) => r.code === '4.2.7.01.002')).toBeUndefined();
    const filtered = call('get', '/prototype/chart-of-accounts', null, { origin: 'custom', per_page: 50 }).body as Row[];
    expect(filtered).toHaveLength(3);
  });

  it('a conta mostra as categorias ligadas (mesma fonte das categorias) e o uso', () => {
    const fuel = accountOf('4.1.3.02.001') as Row;
    expect(fuel.categories.length).toBeGreaterThan(0);
    expect(fuel.usage_count).toBe(fuel.categories.length + 12);
  });

  it('conta em uso só desativa; grupo com contas não sai; a sem uso é excluída', () => {
    expect(call('delete', `/prototype/chart-of-accounts/${uuid('santa-rita', '1.1.1.01.003')}`)).toMatchObject({
      status: 422,
      message: PT.plan.errors.inUse,
    });
    expect(call('delete', `/prototype/chart-of-accounts/${uuid('santa-rita', '1.1.1.01')}`)).toMatchObject({
      status: 422,
      message: PT.plan.errors.hasChildren,
    });
    expect(call('delete', `/prototype/chart-of-accounts/${uuid('santa-rita', '4.2.6.02.002')}`)).toMatchObject({ status: 204 });
    const deactivated = call('post', `/prototype/chart-of-accounts/${uuid('santa-rita', '1.1.1.01.003')}/status`, { active: false });
    expect(deactivated.body).toMatchObject({ active: false, origin: 'customized' });
  });

  it('código e classe vêm do sistema; o código da conta do catálogo excluída fica reservado', () => {
    const next = call('get', '/prototype/chart-of-accounts/next-code', null, { parent_uuid: uuid('santa-rita', '4.2.7.01') });
    expect(next.body).toMatchObject({ code: '4.2.7.01.003', class: 'analytic' });
    expect(call('get', '/prototype/chart-of-accounts/next-code', null, { parent_uuid: uuid('santa-rita', '1.1.1.01.001') })).toMatchObject({
      status: 422,
      message: PT.plan.errors.parentAnalytic,
    });
  });

  it('aceite 5: "Voltar ao padrão" traz o catálogo de volta e a conta volta a receber a atualização', () => {
    const reverted = call('post', `/prototype/chart-of-accounts/${uuid('santa-rita', '4.1.3.02.001')}/revert`);
    expect(reverted.body).toMatchObject({ name: 'Combustíveis e lubrificantes', origin: 'catalog', catalog_values: null });
    expect(call('post', `/prototype/chart-of-accounts/${uuid('santa-rita', '4.1.3.03.005')}/revert`)).toMatchObject({
      status: 422,
      message: PT.plan.errors.revert.not_from_catalog,
    });
    expect(publishDraft().status).toBe(201);
    expect(accountOf('4.1.3.02.001')).toMatchObject({ name: 'Combustíveis, lubrificantes e graxas', origin: 'catalog' });
  });

  it('o aviso do código ocupado leva a "Criar à mão" no grupo, com o próximo código livre', () => {
    const notices = call('get', '/prototype/chart-of-accounts/notices').body as { uuid: string; create_parent_uuid: string }[];
    expect(notices).toHaveLength(1);
    const [notice] = notices;
    expect(notice.create_parent_uuid).toBe(uuid('santa-rita', '4.1.3.03'));
    const next = call('get', '/prototype/chart-of-accounts/next-code', null, { parent_uuid: notice.create_parent_uuid, notice: notice.uuid });
    expect(next.body).toMatchObject({ code: '4.1.3.03.006', notice: { name: 'Seguro rural', nature: 'debit' } });
    const created = call('post', '/prototype/chart-of-accounts', {
      parent_uuid: notice.create_parent_uuid,
      name: 'Seguro rural',
      nature: 'debit',
      from_notice: notice.uuid,
    });
    expect(created).toMatchObject({ status: 201, body: { code: '4.1.3.03.006', origin: 'own' } });
    expect(call('get', '/prototype/chart-of-accounts/notices').body).toEqual([]);
  });
});

describe('importação (aceite 8)', () => {
  it('a planilha de exemplo mostra o que cria, altera, exclui e desativa', () => {
    const preview = call('post', '/prototype/chart-of-accounts/import/preview', { text: sample }).body as ImportPreview;
    expect(preview.problems).toEqual([]);
    expect(preview.create.map((r) => r.code)).toEqual(['3.1.1.01.009', '3.1.1.01.010']);
    expect(preview.update.map((r) => r.code)).toEqual(['4.2.2.01.003']);
    expect(preview.delete.map((r) => r.code)).toEqual(['3.1.2.02.002', '4.1.2.02.002']);
    expect(preview.deactivate.map((r) => r.code)).toEqual(['1.1.1.01.003']);
    expect(preview.unchanged).toBe(336);
  });

  it('com exclusão, só grava depois da confirmação', () => {
    expect(call('post', '/prototype/chart-of-accounts/import', { text: sample })).toMatchObject({
      status: 422,
      message: PT.plan.errors.deletionsNotAcknowledged,
    });
    const done = call('post', '/prototype/chart-of-accounts/import', { text: sample, acknowledged_deletions: true });
    expect(done.body).toEqual({ created: 2, updated: 1, deleted: 2, deactivated: 1 });
    expect(accountOf('4.2.2.01.003')).toMatchObject({ name: 'Mensalidades de software e sistemas de gestão', origin: 'customized' });
    expect(accountOf('1.1.1.01.003')).toMatchObject({ active: false });
    expect(call('post', '/prototype/chart-of-accounts/import/preview', { text: sample }).body).toMatchObject({ create: [], delete: [] });
  });

  it('planilha com problema não grava nada', () => {
    const broken = `${sample}9.9.9.99.999;Conta sem grupo;Devedora;Ativa\n`;
    expect(call('post', '/prototype/chart-of-accounts/import', { text: broken, acknowledged_deletions: true })).toMatchObject({
      status: 422,
      message: PT.plan.importDialog.problemsTitle,
    });
  });
});

describe('catálogo da plataforma (T-31)', () => {
  it('a situação de cada conta nos contratantes ligados', () => {
    const rows = call('get', '/prototype/chart-of-accounts-catalog', null, { search: '4.1.3.02.001' }).body as {
      code: string;
      draft: string | null;
      standing: Record<string, number>;
    }[];
    expect(rows[0]).toMatchObject({ code: '4.1.3.02.001', draft: 'change', standing: { same: 2, customized: 2, deleted: 1 } });
  });

  it('aceite 6: a prévia mostra 5 contratantes e 9 contas, e a publicação entra no histórico', () => {
    const draft = call('get', '/prototype/chart-of-accounts-catalog/draft').body as {
      changes: unknown[];
      preview: { tenants_reached: number; accounts_reached: number; tenants_linked: number };
    };
    expect(draft.changes).toHaveLength(3);
    expect(draft.preview).toMatchObject({ tenants_reached: 5, accounts_reached: 9, tenants_linked: 5 });
    const published = publishDraft('Combustíveis e inoculantes.');
    expect(published.body).toMatchObject({ number: 2, tenants_reached: 5, accounts_reached: 9, notices: 1, author: { name: 'Renata Lobo' } });
    const history = call('get', '/prototype/chart-of-accounts-catalog/publications').body as { number: number }[];
    expect(history.map((p) => p.number)).toEqual([2, 1]);
    expect((call('get', '/prototype/chart-of-accounts-catalog/draft').body as { changes: unknown[] }).changes).toEqual([]);
  });

  it('aceites 2 a 4: chega a quem não mexeu; personalizada fica; excluída não volta; código ocupado vira aviso', () => {
    publishDraft();
    expect(accountOf('4.1.3.02.001')).toMatchObject({ name: 'Diesel e lubrificantes da frota', origin: 'customized' });
    expect(accountOf('4.2.7.01.002')).toBeUndefined();
    expect(accountOf('4.1.1.01.005')).toMatchObject({ name: 'Inoculantes e biológicos', origin: 'catalog' });
    asTenant('nova-esperanca');
    expect(accountOf('4.1.3.02.001')).toMatchObject({ name: 'Combustíveis, lubrificantes e graxas', origin: 'catalog' });
    asTenant('rio-claro');
    expect(accountOf('4.1.3.02.001')).toBeUndefined();
    asTenant('tres-irmaos');
    expect(accountOf('4.1.1.01.005')).toMatchObject({ name: 'Inoculantes', origin: 'own' });
    const notices = call('get', '/prototype/chart-of-accounts/notices').body as { code: string; name: string; reason: string }[];
    expect(notices).toEqual([expect.objectContaining({ code: '4.1.1.01.005', name: 'Inoculantes e biológicos', reason: 'code_taken' })]);
    asTenant('bela-vista');
    expect(plan()).toHaveLength(10);
  });

  it('publicar exige a prévia do mesmo rascunho; rascunho vazio não publica', () => {
    expect(call('post', '/prototype/chart-of-accounts-catalog/publish', { fingerprint: 'outro', note: null })).toMatchObject({
      status: 422,
      message: PT.catalog.errors.fingerprint,
    });
    expect(call('delete', '/prototype/chart-of-accounts-catalog/draft')).toMatchObject({ status: 204 });
    expect(publishDraft()).toMatchObject({ status: 422, message: PT.catalog.errors.emptyDraft });
  });

  it('rascunho: conta nova com código do sistema, edição que volta ao publicado sai, só analítica é retirada', () => {
    const next = call('get', '/prototype/chart-of-accounts-catalog/next-code', null, { parent_id: 'cat-4.1.3.03' });
    expect(next.body).toMatchObject({ code: '4.1.3.03.006' });
    const created = call('post', '/prototype/chart-of-accounts-catalog/draft/accounts', { parent_id: 'cat-4.1.3.03', name: 'Seguro de máquinas', nature: 'debit' });
    expect(created).toMatchObject({ status: 201, body: { code: '4.1.3.03.006', kind: 'new' } });
    const back = call('put', '/prototype/chart-of-accounts-catalog/draft/accounts/cat-4.1.3.02.001', { name: 'Combustíveis e lubrificantes' });
    expect(back.body).toBeNull();
    expect(call('post', '/prototype/chart-of-accounts-catalog/draft/accounts/cat-4.1.3/retire')).toMatchObject({
      status: 422,
      message: PT.catalog.errors.retireAnalyticOnly,
    });
    const draft = call('get', '/prototype/chart-of-accounts-catalog/draft').body as { changes: { code: string }[] };
    expect(draft.changes.map((c) => c.code)).toEqual(['4.1.1.01.005', '4.2.7.01.002', '4.1.3.03.006']);
  });
});
