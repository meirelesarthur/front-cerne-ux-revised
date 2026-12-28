// Tipos de ocorrência no simulador (protótipo de 28/12/2026; não portar). Fictício.
import { describe, expect, it } from 'vitest';

import type { MockRequest, MockResult } from '../index';

import { DEMO_OCCURRENCE_TYPE, occurrenceTypesDemoRoutes } from './occurrenceTypesDemo';

const routes = occurrenceTypesDemoRoutes((uuid) => uuid === DEMO_OCCURRENCE_TYPE.material);

function call(method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}): MockResult {
  const route = routes.find((candidate) => candidate.method === method && candidate.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  return route.handler({ method, path, params, body, match: path.match(route.pattern) as RegExpMatchArray, header: () => undefined });
}

const BASE = '/prototype/occurrence-types';

describe('Tipos de ocorrência', () => {
  it('falta de material interrompe, pede itens e permite comprar', () => {
    expect(call('get', `${BASE}/${DEMO_OCCURRENCE_TYPE.material}`).body).toMatchObject({
      interrupts_execution: true,
      asks_items: true,
      allows_purchase_request: true,
    });
  });

  it('sem pedir itens não permite solicitar compra; nome repetido é recusado', () => {
    const created = call('post', BASE, { name: 'Acidente', asks_items: false, allows_purchase_request: true });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ allows_purchase_request: false });
    expect(call('post', BASE, { name: ' acidente ' }).status).toBe(422);
    expect(call('post', BASE, { name: '' }).status).toBe(422);
  });

  it('tipo inativo sai do seletor; tipo já usado não é excluído', () => {
    call('put', `${BASE}/${DEMO_OCCURRENCE_TYPE.other}`, { is_enabled: false });
    const options = call('get', `${BASE}/options`).body as { uuid: string }[];
    expect(options.some((t) => t.uuid === DEMO_OCCURRENCE_TYPE.other)).toBe(false);
    expect(call('delete', `${BASE}/${DEMO_OCCURRENCE_TYPE.material}`).status).toBe(422);
    expect(call('delete', `${BASE}/${DEMO_OCCURRENCE_TYPE.machine}`).status).toBe(204);
  });
});
