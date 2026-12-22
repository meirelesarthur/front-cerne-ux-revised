// Simulador dos Emissores NFe (onda F4 da fila fiscal, 03/12/2026; não portar): ESP-12 aceites 1 a 3, o emissor
// padrão único por pessoa (regra 7) e as recusas com a mesma frase da tela (critério geral 9).
import { beforeEach, describe, expect, it } from 'vitest';

import { languageFiscalIssuers as PT } from '@/constants/languages/languagePtBr/languageFiscalIssuers';
import { languageFiscalKit as KIT } from '@/constants/languages/languagePtBr/languageFiscalKit';

import type { IssuerDetailView, IssuerEditable, IssuerRow } from '@/pages/Fiscal/prototype/issuerService';

import type { MockRequest, MockResult } from '../index';
import { demoChangesOf } from './changeLogDemo';
import { demoOutboundOperations } from './fiscalOperationsDemo';
import { issuersDemoRoutes, resetIssuersDemo } from './issuersDemo';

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

function editable(issuer: IssuerDetailView): IssuerEditable {
  const { name, trade_name, document, issues_invoice, regime, series, state_registrations, farm_uuids, accountant_uuid } = issuer;
  const { capture_time, icms_relief, default_farm_uuids, default_user_uuids, is_enabled, perc_pis_padrao, perc_cofins_padrao } = issuer;
  return {
    name,
    trade_name,
    document,
    issues_invoice,
    regime,
    series: series.map((s) => ({ ...s })),
    state_registrations: [...state_registrations],
    farm_uuids: [...farm_uuids],
    accountant_uuid,
    capture_time,
    icms_relief,
    default_farm_uuids: [...default_farm_uuids],
    default_user_uuids: [...default_user_uuids],
    is_enabled,
    perc_pis_padrao,
    perc_cofins_padrao,
  };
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

  it('emissor padrão por pessoa é único: marcar no GO tira do TO e muda o padrão de Parametrizações', () => {
    expect((call('get', '/prototype/issuers/default').body as { uuid: string }).uuid).toBe(TO);
    save(GO, { default_user_uuids: ['demo-user-fiscal'] });
    expect(detail(TO).default_user_uuids).not.toContain('demo-user-fiscal');
    expect((call('get', '/prototype/issuers/default').body as { uuid: string }).uuid).toBe(GO);
  });
});
