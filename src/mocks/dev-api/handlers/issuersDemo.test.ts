// Simulador dos Emissores NFe (onda F4 da fila fiscal, 03/12/2026; não portar): ESP-12 aceites 1 a 3, o emissor
// padrão único por pessoa (regra 7) e as recusas com a mesma frase da tela (critério geral 9).
import { beforeEach, describe, expect, it } from 'vitest';

import { languageFiscalIssuers as PT } from '@/constants/languages/languagePtBr/languageFiscalIssuers';
import { languageFiscalKit as KIT } from '@/constants/languages/languagePtBr/languageFiscalKit';

import type { FarmIssuerDefaults } from '@/pages/Fiscal/prototype/issuerFarmDefaultsService';
import type { IssuerDetailView, IssuerEditable, IssuerIbsCbsState, IssuerRow } from '@/pages/Fiscal/prototype/issuerService';

import type { MockRequest, MockResult } from '../index';
import { demoChangesOf } from './changeLogDemo';
import { demoOutboundOperations } from './fiscalOperationsDemo';
import { demoFarmDefaultIssuerUuid, demoMarkNfeTestInvoice, demoTakeNextNfeNumber, issuersDemoRoutes, resetIssuersDemo } from './issuersDemo';

const TO = '0f4e0000-0000-4000-8000-000000000001';
const GO = '0f4e0000-0000-4000-8000-000000000002';
// 04/12/2026: o segundo produtor da Santa Rita (só recebe documentos; a DFe Recebidas filtra por ele).
const TO_PEDRO = '0f4e0000-0000-4000-8000-000000000003';

function call(method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}): MockResult {
  const route = issuersDemoRoutes.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  const match = path.match(route.pattern) as RegExpMatchArray;
  return route.handler({ method, path, params, body, match, header: () => undefined });
}

const list = (params: Record<string, unknown> = {}) => call('get', '/prototype/issuers', null, params).body as IssuerRow[];
const detail = (uuid: string) => call('get', `/prototype/issuers/${uuid}`).body as IssuerDetailView;

/** O que a ficha manda: o detalhe sem o que não se edita. */
function editable(issuer: IssuerDetailView): IssuerEditable {
  const { uuid: _uuid, environment: _environment, certificate: _certificate, test_invoice: _test, draft_invoices: _drafts, ...rest } = issuer;
  return rest;
}

const save = (uuid: string, change: Partial<IssuerEditable>, reason: string | null = 'Ajuste conferido com o contador.') =>
  call('put', `/prototype/issuers/${uuid}`, { issuer: { ...editable(detail(uuid)), ...change }, reason, effective_from: null });

beforeEach(() => resetIssuersDemo());

describe('lista (aceite 1)', () => {
  it('mostra os emissores com ambiente, certificado e série padrão', () => {
    const rows = list();
    expect(rows.map((r) => r.uuid).sort()).toEqual([TO, GO, TO_PEDRO]);
    const go = rows.find((r) => r.uuid === GO) as IssuerRow;
    expect(go).toMatchObject({ uf: 'GO', regime: 'simples', environment: 'homologacao', default_series: 1 });
    expect(rows.find((r) => r.uuid === TO)).toMatchObject({ uf: 'TO', regime: 'normal', environment: 'producao' });
  });

  it('filtros: em homologação e certificado a vencer trazem só o emissor de GO', () => {
    expect(list({ view: 'homologation' }).map((r) => r.uuid)).toEqual([GO]);
    expect(list({ view: 'attention' }).map((r) => r.uuid)).toEqual([GO]);
  });
});

describe('ativar produção (aceites 1 e 2; Q-12)', () => {
  it('GO sem nota de teste: recusa com a mesma frase do bloqueio da tela', () => {
    const result = call('post', `/prototype/issuers/${GO}/activate-production`, { reason: 'Testes concluídos.' });
    expect(result.status).toBe(422);
    expect(result.message).toBe(PT.activation.blockers.no_test_invoice);
    expect(detail(GO).environment).toBe('homologacao');
  });

  it('TO: voltar para homologação e ativar de novo pedem motivo e ficam no histórico, com valores legíveis', () => {
    const noReason = call('post', `/prototype/issuers/${TO}/back-to-homologation`, { reason: '  ' });
    expect(noReason.message).toBe(KIT.changeLog.errors.reason);

    call('post', `/prototype/issuers/${TO}/back-to-homologation`, { reason: 'Troca do certificado.' });
    const back = detail(TO);
    expect(back.environment).toBe('homologacao');
    // A nota de teste autorizada continua valendo (premissa PF4-14).
    expect(back.test_invoice).not.toBeNull();

    const activated = call('post', `/prototype/issuers/${TO}/activate-production`, { reason: 'Certificado novo instalado.' });
    expect(activated.status).toBeUndefined();
    expect(detail(TO).environment).toBe('producao');

    // As duas gravações caem no mesmo instante no teste: procura cada uma pelo motivo.
    const history = demoChangesOf('issuer', TO);
    const backEntry = history.find((e) => e.reason === 'Troca do certificado.');
    const activateEntry = history.find((e) => e.reason === 'Certificado novo instalado.');
    expect(backEntry?.changes).toEqual([{ field: 'environment', before: PT.environment.producao, after: PT.environment.homologacao }]);
    expect(activateEntry?.changes).toEqual([{ field: 'environment', before: PT.environment.homologacao, after: PT.environment.producao }]);
  });
});

describe('salvar o emissor (aceite 3; recusas como a tela)', () => {
  it('troca de regime: impacto nas Operações de saída, nos produtos e nas notas em digitação', () => {
    const impact = call('get', `/prototype/issuers/${GO}/regime-impact`, null, { regime: 'normal' }).body as Record<string, number>;
    expect(impact.operations).toBe(demoOutboundOperations().length);
    expect(impact.products).toBeGreaterThan(0);
    expect(impact.drafts).toBe(1);
    const same = call('get', `/prototype/issuers/${GO}/regime-impact`, null, { regime: 'simples' }).body as Record<string, number>;
    expect(same).toMatchObject({ operations: 0, products: 0 });
  });

  it('grava a troca de regime com antes, depois e motivo legíveis', () => {
    const result = save(GO, { regime: 'normal' }, 'Saiu do Simples.');
    expect(result.status).toBeUndefined();
    const entry = demoChangesOf('issuer', GO).find((e) => e.reason === 'Saiu do Simples.');
    expect(entry?.changes).toContainEqual({ field: 'regime', before: PT.regime.simples, after: PT.regime.normal });
  });

  it('recusa sem motivo, sem nome e ao tirar série com nota emitida', () => {
    expect(save(GO, { capture_time: '08:00' }, null).message).toBe(KIT.changeLog.errors.reason);
    expect(save(GO, { name: '  ' }).message).toBe(PT.errors.name);
    const removed = save(TO, { series: detail(TO).series.filter((s) => s.number !== 2) });
    expect(removed.status).toBe(422);
    expect(removed.message).toBe(PT.errors.seriesInUse.replace('{number}', '2'));
  });

  it('29/12/2026: nome fantasia, contato e endereço são obrigatórios; CT-e e MDF-e aceitam vazio e recusam zero', () => {
    expect(save(TO, { trade_name: ' ' }).message).toBe(PT.errors.tradeName);
    expect(save(TO, { email: 'joaquim' }).message).toBe(PT.errors.email);
    expect(save(TO, { street: '' }).errors).toEqual({ street: [PT.errors.street] });
    expect(save(TO, { city: null, uf: null }).message).toBe(PT.errors.city);
    expect(save(TO, { cte_series: 0 }).message).toBe(PT.errors.otherNumber);
    expect(save(TO, { cte_series: 2, cte_last_number: 10, sped_profile: 'A' }).status).toBeUndefined();
    expect(detail(TO)).toMatchObject({ cte_series: 2, cte_last_number: 10, sped_profile: 'A' });
  });

  it('sem venda a consumidor final, a fonte do tributo aproximado não fica gravada', () => {
    save(GO, { sells_to_final_consumer: false });
    expect(detail(GO).tax_burden_source).toBeNull();
  });
});

// 29/12/2026 (front oficial): "Próximo número em produção" na primeira ativação da série.
describe('próximo número em produção', () => {
  const activate = (body: Record<string, unknown>) =>
    call('post', `/prototype/issuers/${GO}/activate-production`, { reason: 'Testes concluídos.', ...body });

  it('pede o número, recusa o inválido com a frase da tela e a primeira nota sai com ele', () => {
    expect(demoTakeNextNfeNumber(GO, 1)).toBe(1);
    demoMarkNfeTestInvoice(GO, 1, '2026-12-29T10:00:00.000Z');
    expect(activate({}).message).toBe(PT.activation.productionNumber.errors.required);
    expect(activate({ production_next_number: 0 }).message).toBe(PT.activation.productionNumber.errors.invalid);
    expect(activate({ production_next_number: 1_000_000_000 }).message).toBe(PT.activation.productionNumber.errors.tooHigh);
    expect(activate({ production_next_number: 501 }).status).toBeUndefined();
    expect(demoTakeNextNfeNumber(GO, 1)).toBe(501);
  });

  it('voltar para homologação e ativar de novo não pergunta e retoma a numeração de produção', () => {
    const last = detail(TO).series[0].last_number;
    call('post', `/prototype/issuers/${TO}/back-to-homologation`, { reason: 'Troca do certificado.' });
    demoTakeNextNfeNumber(TO, 1);
    demoTakeNextNfeNumber(TO, 1);
    call('post', `/prototype/issuers/${TO}/activate-production`, { reason: 'Certificado novo.' });
    expect(detail(TO).series[0].last_number).toBe(last);
  });
});

// 29/12/2026 (front oficial): condição IBS/CBS do emissor.
describe('condição IBS/CBS', () => {
  const path = (uuid: string) => `/prototype/issuers/${uuid}/ibs-cbs-condition`;
  const state = (uuid: string, since?: string) => call('get', path(uuid), null, { since }).body as IssuerIbsCbsState;
  const put = (body: Record<string, unknown>) => call('put', path(TO), { reason: 'Orientação do contador.', ...body });

  it('sem registro vale o regime regular e falta declarar; registrado para 2027, o aviso some e entra no histórico', () => {
    expect(state(TO)).toMatchObject({ requires_declaration: true, current: { source: 'default', condition: 'regular' } });
    expect(state(GO)).toMatchObject({ requires_declaration: false, current: { source: 'issuer', condition: 'simples' } });
    const result = put({ condition: 'rural_non_taxpayer', basis: 'below_limit', valid_from: '2027-01-01' });
    expect(result.status).toBeUndefined();
    expect(state(TO).requires_declaration).toBe(false);
    const entry = demoChangesOf('issuer', TO).find((e) => e.reason === 'Orientação do contador.');
    expect(entry?.changes[0]).toMatchObject({ field: 'ibs_cbs_condition', before: null });
  });

  it('recusa sem motivo, com base de outra condição e na data já usada, com as frases da tela', () => {
    expect(put({ condition: 'regular', basis: 'simples_national', valid_from: '2027-01-01' }).message).toBe(PT.ibsCbs.errors.basisMismatch);
    expect(put({ condition: 'regular', basis: 'regular_taxpayer', valid_from: '2027-01-01', reason: ' ' }).message).toBe(PT.ibsCbs.errors.reasonRequired);
    put({ condition: 'regular', basis: 'regular_taxpayer', valid_from: '2027-01-01' });
    expect(put({ condition: 'simples', basis: 'simples_national', valid_from: '2027-01-01' }).message).toBe(PT.ibsCbs.errors.dateTaken);
  });

  it('conta as notas já autorizadas desde a data', () => {
    const year = new Date().getFullYear();
    expect(state(TO, `${year}-11-01`).authorized_invoices_since).toBe(3);
  });
});

// 29/12/2026 (front oficial): o emissor padrão saiu da ficha do emissor e fica na Fazenda.
describe('emissor padrão por fazenda', () => {
  const FARM = '00000000-0000-4000-8000-000000000001';
  const path = `/farms/${FARM}/issuer-defaults`;

  it('mostra o padrão da fazenda, o meu e só os emissores que servem', () => {
    const data = call('get', path).body as FarmIssuerDefaults;
    expect(data.farm).toMatchObject({ issuer: { uuid: TO }, eligible: true });
    expect(data.mine?.issuer.uuid).toBe(TO);
    // O Pedro é da mesma fazenda, mas não emite nota; a Boa Vista não é desta fazenda.
    expect(data.options.map((o) => o.uuid)).toEqual([TO]);
  });

  it('recusa emissor que não serve, tira o padrão e avisa quando o gravado deixa de servir', () => {
    expect(call('put', `${path}/farm`, { issuer_uuid: TO_PEDRO }).message).toBe(PT.farmDefaults.reasons.not_nfe);
    expect(call('put', `${path}/farm`, { issuer_uuid: GO }).message).toBe(PT.farmDefaults.reasons.not_linked);
    const cleared = call('put', `${path}/me`, { issuer_uuid: null }).body as FarmIssuerDefaults;
    expect(cleared.mine).toBeNull();
    expect(demoFarmDefaultIssuerUuid(FARM)).toBe(TO);
    save(TO, { is_enabled: false });
    expect((call('get', path).body as FarmIssuerDefaults).farm).toMatchObject({ eligible: false, reason: 'disabled' });
    expect(demoFarmDefaultIssuerUuid(FARM)).toBeNull();
  });

  it('sem fazenda na conversa, o emissor padrão é o meu; sem ele, o primeiro que emite nota', () => {
    expect((call('get', '/prototype/issuers/default').body as { uuid: string }).uuid).toBe(TO);
    save(TO, { is_enabled: false });
    expect((call('get', '/prototype/issuers/default').body as { uuid: string }).uuid).toBe(GO);
  });
});
