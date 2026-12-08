// Validação do apontamento executado no app, no simulador (protótipo de 07/12/2026; não portar). Fictício.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AppropriationDetail } from '@/@types/v2/Appropriations';

import type { ServiceTypeParams } from '@/pages/CadastrosBase/TiposServico/serviceTypeParams';
import {
  type AppropriationTabKey,
  type PrototypeAppropriationExtras,
  appropriationLayout,
  visibleAppropriationTabs,
} from '@/pages/Operacional/Appropriations/appropriationServiceTypeLayout';

import type { MockRequest, MockResult, MockRoute } from '../index';

type Demo = AppropriationDetail & PrototypeAppropriationExtras;
let routes: MockRoute[];

beforeEach(async () => {
  vi.resetModules();
  const [appropriations, serviceTypes] = await Promise.all([import('./appropriationsDemo'), import('./serviceTypesDemo')]);
  routes = [...appropriations.appropriationsDemoRoutes, ...serviceTypes.serviceTypesDemoRoutes];
});

function call(method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}): MockResult {
  const route = routes.find((candidate) => candidate.method === method && candidate.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  return route.handler({ method, path, params, body, match: path.match(route.pattern) as RegExpMatchArray, header: () => undefined });
}

const uuid = (n: number) => `da0a0000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const detail = (n: number) => call('get', `/appropriations/${uuid(n)}`).body as Demo;

describe('dados da demonstração', () => {
  it('AP-0141 executado no app, com previsto diferente do realizado', () => {
    const ap = detail(141);
    expect(ap.status).toBe('E');
    expect(ap.origin).toBe('app');
    expect(ap.execution?.executed_by.name).toBe('José Carlos Pereira');
    expect(ap.planned?.stock?.find((s) => s.product_uuid === 'demo-pr-glif')?.quantity).toBe(2);
    expect(ap.stock_items.find((s) => s.product?.uuid === 'demo-pr-glif')?.quantity).toBe(2.5);
    expect(ap.planned?.equipment?.[0].quantity).toBe(7);
    expect(ap.equipment_items[0].quantity).toBe(8.4);
  });

  it('AP-0145 com correção pedida; AP-0142 apropriado depois de duas rodadas; AP-0143 do web', () => {
    expect(detail(145)).toMatchObject({ status: 'C', origin: 'app' });
    expect(detail(145).reviews?.[0]).toMatchObject({ decision: 'correction', items: ['fieldRecord'] });
    const ap142 = detail(142);
    expect(ap142.status).toBe('A');
    expect(ap142.reviews?.map((r) => r.decision)).toEqual(['correction', 'validated']);
    expect(ap142.reviews?.[1].grade).toBe(5);
    expect(ap142.movements.map((m) => m.current_status)).toEqual(['O', 'E', 'C', 'E', 'F', 'A']);
    expect(detail(143)).toMatchObject({ status: 'O', origin: 'web' });
  });

  it('a lista traz a origem', () => {
    const rows = call('get', '/appropriations', null, { per_page: 50 }).body as Demo[];
    expect(rows.find((r) => r.code === 'AP-0141')?.origin).toBe('app');
    expect(rows.find((r) => r.code === 'AP-0144')?.origin).toBe('web');
    expect(rows[0]).not.toHaveProperty('reviews');
  });
});

// Regra do dono (07/12/2026): ao ver ou editar um apontamento, nenhuma aba que aparece fica vazia.
describe('nenhuma aba vazia nos apontamentos de demonstração', () => {
  const all = () => (call('get', '/appropriations', null, { per_page: 100 }).body as Demo[]).map((row) => detail(Number(row.code.slice(3))));
  const params = (ap: Demo) => call('get', `/prototype/service-types/${ap.service_type?.uuid}`).body as ServiceTypeParams;
  const counts = (ap: Demo): Record<AppropriationTabKey, number> => ({
    labor: ap.labor_items.length,
    equipment: ap.equipment_items.length,
    stock: ap.stock_items.length,
    occurrences: ap.occurrences.length,
    production: ap.production_items.length,
    fieldRecord: (ap.field_photos?.length ?? 0) + (ap.signature ? 1 : 0),
  });

  it('são 17 apontamentos, com todas as situações e as duas origens', () => {
    const rows = all();
    expect(rows).toHaveLength(17);
    expect(new Set(rows.map((ap) => ap.status))).toEqual(new Set(['O', 'F', 'A', 'E', 'C', 'R']));
    expect(new Set(rows.map((ap) => ap.origin))).toEqual(new Set(['app', 'web']));
  });

  it('toda aba visível pelo Tipo de serviço tem ao menos um item, e nenhuma aba aparece só pelo dado', () => {
    for (const ap of all()) {
      const layout = appropriationLayout(params(ap));
      const byRule = visibleAppropriationTabs(layout);
      const n = counts(ap);
      for (const tab of byRule) expect({ code: ap.code, tab, items: n[tab] > 0 }).toEqual({ code: ap.code, tab, items: true });
      expect({ code: ap.code, tabs: visibleAppropriationTabs(layout, n) }).toEqual({ code: ap.code, tabs: byRule });
      if (byRule.includes('fieldRecord')) {
        expect(ap.field_photos?.length ?? 0, ap.code).toBeGreaterThanOrEqual(Math.min(layout.minPhotos, 1));
        if (layout.requiresSignature) expect(ap.signature, ap.code).toBeTruthy();
      }
      if (layout.textMin) expect((ap.description ?? '').length, ap.code).toBeGreaterThanOrEqual(layout.textMin);
      if (layout.textMax) expect((ap.description ?? '').length, ap.code).toBeLessThanOrEqual(layout.textMax);
      // Execução (só origem app) e Movimentações também não ficam vazias.
      if (ap.origin === 'app') expect(ap.execution?.executed_by, ap.code).toBeTruthy();
      expect(ap.movements.length, ap.code).toBeGreaterThan(0);
    }
  });

  it('previsto × realizado com diferença para cima e para baixo', () => {
    const glif = detail(141);
    expect(glif.stock_items[0].quantity).toBeGreaterThan(glif.planned?.stock?.[0].quantity ?? Infinity);
    const kcl = detail(156);
    expect(kcl).toMatchObject({ status: 'E', origin: 'app' });
    expect(kcl.stock_items[0].quantity).toBeLessThan(kcl.planned?.stock?.[0].quantity ?? 0);
    expect(detail(157)).toMatchObject({ status: 'R', origin: 'app' });
    expect(detail(157).reviews?.[0].decision).toBe('rejected');
  });
});

describe('rotas da validação', () => {
  it('validar: vai a Finalizado com a revisão e o movimento', () => {
    const out = call('patch', `/appropriations/${uuid(141)}/validate`, { grade: 4, comment: 'Ok' });
    const ap = out.body as Demo;
    expect(ap.status).toBe('F');
    expect(ap.reviews?.at(-1)).toMatchObject({ round: 1, decision: 'validated', grade: 4, comment: 'Ok' });
    expect(ap.movements.at(-1)).toMatchObject({ previous_status: 'E', current_status: 'F', observation: 'Validado com nota 4/5. Ok' });
    // Só em E: validar de novo é recusado.
    expect(call('patch', `/appropriations/${uuid(141)}/validate`, {}).status).toBe(422);
  });

  it('pedir correção e recusar exigem motivo', () => {
    expect(call('patch', `/appropriations/${uuid(141)}/request-correction`, { reason: ' ' }).status).toBe(422);
    const corrected = call('patch', `/appropriations/${uuid(141)}/request-correction`, { reason: 'Falta foto', items: ['stock:demo-pr-glif'] }).body as Demo;
    expect(corrected.status).toBe('C');
    expect(corrected.reviews?.at(-1)?.items).toEqual(['stock:demo-pr-glif']);
  });

  it('recusar: vai a Recusado; situação que não é E responde 422', () => {
    expect(call('patch', `/appropriations/${uuid(143)}/reject`, { reason: 'x' }).status).toBe(422);
    expect(call('patch', `/appropriations/${uuid(145)}/reject`, { reason: 'x' }).status).toBe(422);
    const rejected = call('patch', `/appropriations/${uuid(141)}/reject`, { reason: 'Serviço não feito' }).body as Demo;
    expect(rejected.status).toBe('R');
    expect(rejected.movements.at(-1)?.observation).toBe('Recusado: Serviço não feito');
  });

  it('nota fora de 1 a 5 é recusada', () => {
    expect(call('patch', `/appropriations/${uuid(141)}/validate`, { grade: 7 }).status).toBe(422);
  });
});
