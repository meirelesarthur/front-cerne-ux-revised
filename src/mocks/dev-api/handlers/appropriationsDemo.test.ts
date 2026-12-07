// Validação do apontamento executado no app, no simulador (protótipo de 07/12/2026; não portar). Fictício.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AppropriationDetail } from '@/@types/v2/Appropriations';

import type { PrototypeAppropriationExtras } from '@/pages/Operacional/Appropriations/appropriationServiceTypeLayout';

import type { MockRequest, MockResult, MockRoute } from '../index';

type Demo = AppropriationDetail & PrototypeAppropriationExtras;
let routes: MockRoute[];

beforeEach(async () => {
  vi.resetModules();
  routes = (await import('./appropriationsDemo')).appropriationsDemoRoutes;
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
