// Parametrizações de compra no simulador (onda F10 da fila fiscal, 03/12/2026; não portar): vigência das alçadas
// (C-15), o simulador de aprovação (ESP-24, regra 6) com a MESMA decisão do envio e a ciência à parte. Dados fictícios.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ApprovalRule } from '@/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParameters';
import { todayYmd } from '@/utils/fiscalCodeRules';

import type { MockRequest, MockResult, MockRoute } from '../index';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

type OrdersModule = typeof import('./purchaseOrdersDemo');
type ParametersModule = typeof import('./purchaseParametersDemo');
type OperationsModule = typeof import('./fiscalOperationsDemo');
let orders: OrdersModule;
let parameters: ParametersModule;
let operations: OperationsModule;

beforeEach(async () => {
  vi.resetModules();
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => undefined,
    removeItem: () => undefined,
  });
  orders = await import('./purchaseOrdersDemo');
  parameters = await import('./purchaseParametersDemo');
  operations = await import('./fiscalOperationsDemo');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function callOn(
  routes: MockRoute[],
  method: MockRequest['method'],
  path: string,
  body: unknown = null,
  params: Record<string, unknown> = {}
): MockResult {
  const route = routes.find(
    (candidate) => candidate.method === method && candidate.pattern.test(path)
  );
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  return route.handler({
    method,
    path,
    params,
    body,
    match: path.match(route.pattern) as RegExpMatchArray,
    header: () => undefined,
  });
}

const call = (
  method: MockRequest['method'],
  path: string,
  body: unknown = null,
  params: Record<string, unknown> = {}
) => callOn(orders.purchaseOrderDemoRoutes, method, path, body, params);

/** Hoje mais `days` dias (AAAA-MM-DD). */
function plusDays(days: number): string {
  const [y, m, d] = todayYmd().split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

interface Schedule {
  quote_bands: { in_force_from: string | null; scheduled: { effective_from: string }[] };
  approval_rules: { in_force_from: string | null; scheduled: { effective_from: string }[] };
  awaiting_approval: number;
}
const schedule = () => call('get', '/prototype/purchase-parameters/schedule').body as Schedule;
const topRequired = (rules: ApprovalRule[]) => rules[0].tiers.at(-1)?.required;
const withTopRequired = (rules: ApprovalRule[], required: number): ApprovalRule[] =>
  rules.map((rule, index) =>
    index === 0
      ? {
          ...rule,
          tiers: rule.tiers.map((tier, i) =>
            i === rule.tiers.length - 1 ? { ...tier, required } : tier
          ),
        }
      : rule
  );

describe('vigência das alçadas (C-15)', () => {
  it('a alteração com data futura fica agendada: hoje vale a de antes e o simulador da data já usa a nova', () => {
    const current = parameters.purchaseParameters.approvalRules();
    expect(topRequired(current)).toBe(2);
    expect(schedule().awaiting_approval).toBe(orders.demoPurchasesAwaitingApproval().length);
    const future = plusDays(10);
    const saved = call('put', '/prototype/purchase-parameters/approval-rules', {
      rules: withTopRequired(current, 1),
      reason: 'Volta a uma aprovação a partir da safra nova.',
      effective_from: future,
    });
    expect(saved.asError).toBeFalsy();
    expect(schedule().approval_rules.scheduled.map((s) => s.effective_from)).toEqual([future]);
    expect(topRequired(parameters.purchaseParameters.approvalRules())).toBe(2);

    const type = operations.demoOperationTypeOf(operations.DEMO_OPERATION.defensivos)?.uuid;
    const simulate = (date: string) =>
      call('get', '/prototype/purchase-orders/approval-simulation', null, {
        value: 80000,
        operation_type_uuid: type,
        farm_uuid: parameters.DEMO_FARMS.SANTA_RITA.uuid,
        date,
      }).body as { required: number; rules_from: string | null };
    expect(simulate(todayYmd()).required).toBe(2);
    expect(simulate(future)).toMatchObject({ required: 1, rules_from: future });
  });

  it('gravar com data até a agendada substitui a agendada (premissa PF10-4)', () => {
    const current = parameters.purchaseParameters.approvalRules();
    call('put', '/prototype/purchase-parameters/approval-rules', {
      rules: withTopRequired(current, 1),
      effective_from: plusDays(10),
    });
    call('put', '/prototype/purchase-parameters/approval-rules', {
      rules: withTopRequired(current, 1),
      effective_from: todayYmd(),
    });
    expect(schedule().approval_rules.scheduled).toEqual([]);
    expect(topRequired(parameters.purchaseParameters.approvalRules())).toBe(1);
  });

  it('vigência no passado é recusada', () => {
    const current = parameters.purchaseParameters.approvalRules();
    const refused = call('put', '/prototype/purchase-parameters/approval-rules', {
      rules: withTopRequired(current, 1),
      effective_from: plusDays(-1),
    });
    expect(refused.asError).toBe(true);
    expect(topRequired(parameters.purchaseParameters.approvalRules())).toBe(2);
  });
});

describe('simulador de aprovação (ESP-24, regra 6)', () => {
  it('dá o mesmo caminho, os mesmos aprovadores e o mesmo número da prévia do envio', () => {
    const operation = operations.DEMO_OPERATION.defensivos;
    const type = operations.demoOperationTypeOf(operation)?.uuid;
    for (const farm of [
      parameters.DEMO_FARMS.SANTA_RITA.uuid,
      parameters.DEMO_FARMS.BOA_VISTA.uuid,
    ]) {
      for (const value of [5000, 30000, 80000]) {
        const preview = call('get', '/prototype/purchase-orders/approval-preview', null, {
          value,
          operation_uuid: operation,
          farm_uuid: farm,
        }).body as Record<string, unknown>;
        const simulation = call('get', '/prototype/purchase-orders/approval-simulation', null, {
          value,
          operation_type_uuid: type,
          farm_uuid: farm,
        }).body as Record<string, unknown>;
        const pick = (r: Record<string, unknown>) => ({
          route: r.route,
          required: r.required,
          // 29/12/2026: o simulador passou a dizer também se cada um tem encarregado (`has_chain`); a pessoa é a mesma.
          approvers: (r.approvers as { uuid: string; name: string }[]).map(({ uuid, name }) => ({ uuid, name })),
          excluded: r.excluded,
        });
        expect(pick(simulation), `${value} na fazenda ${farm}`).toEqual(pick(preview));
      }
    }
  });

  it('a ciência não conta como aprovação', () => {
    const type = operations.demoOperationTypeOf(operations.DEMO_OPERATION.defensivos)?.uuid;
    const result = call('get', '/prototype/purchase-orders/approval-simulation', null, {
      value: 80000,
      operation_type_uuid: type,
      farm_uuid: parameters.DEMO_FARMS.SANTA_RITA.uuid,
    }).body as { science_counts_as_approval: boolean };
    expect(result.science_counts_as_approval).toBe(false);
  });

  it('sem fazenda ou sem tipo, recusa', () => {
    expect(
      call('get', '/prototype/purchase-orders/approval-simulation', null, { value: 1000 })
    ).toMatchObject({ status: 422 });
  });

  // ---- 29/12/2026 (front oficial): Origem, Quem pede, data de hoje em diante e motivo de quem ficou de fora.
  const simulateWith = (params: Record<string, unknown>) =>
    call('get', '/prototype/purchase-orders/approval-simulation', null, {
      value: 80000,
      operation_type_uuid: operations.demoOperationTypeOf(operations.DEMO_OPERATION.defensivos)?.uuid,
      farm_uuid: parameters.DEMO_FARMS.SANTA_RITA.uuid,
      ...params,
    });

  it('recusa data passada, como a tela', () => {
    expect(simulateWith({ date: plusDays(-1) })).toMatchObject({ status: 422 });
    expect(simulateWith({ date: todayYmd() }).asError).toBeFalsy();
  });

  it('diz a origem, quem pede, por que cada um ficou de fora e, na avulsa, sem mínimo de cotações', () => {
    const { CARLOS } = parameters.DEMO_PEOPLE;
    const quotation = simulateWith({ requester_uuid: CARLOS.uuid }).body as Record<string, unknown>;
    expect(quotation).toMatchObject({ kind: 'quotation', requester: { uuid: CARLOS.uuid, name: CARLOS.name } });
    expect(quotation.quotes_required).toBe(3);
    expect(
      Object.fromEntries((quotation.excluded as { uuid: string; reason: string }[]).map((p) => [p.uuid, p.reason]))
    ).toEqual({
      [parameters.DEMO_PEOPLE.BEATRIZ.uuid]: 'other_farm',
      [CARLOS.uuid]: 'requester',
    });
    expect(simulateWith({ kind: 'standalone' }).body).toMatchObject({ kind: 'standalone', quotes_required: null });
  });
});

describe('Fluxo de compra e Aprovadores (29/12/2026, front oficial)', () => {
  const flowPath = '/prototype/purchase-parameters/flow';

  it('ligar a aprovação automática exige valor; desligar guarda o que estava', () => {
    const { auto_approval: auto } = parameters.purchaseParameters.flow();
    const refused = call('put', flowPath, { profile: 'padrao', auto_approval: { ...auto, enabled: true, value: 0 } });
    expect(refused).toMatchObject({ status: 422, asError: true });
    call('put', flowPath, { profile: 'padrao', auto_approval: { ...auto, enabled: false } });
    expect(parameters.purchaseParameters.flow().auto_approval).toEqual({ ...auto, enabled: false });
  });

  it('trocar o perfil diz quantas cotações passaram ao novo; salvar sem trocar, nenhuma', () => {
    const { auto_approval: auto } = parameters.purchaseParameters.flow();
    const same = call('put', flowPath, { profile: 'padrao', auto_approval: auto }).body as { pending_moved?: number };
    expect(same.pending_moved ?? 0).toBe(0);
    const changed = call('put', flowPath, { profile: 'completo', auto_approval: auto }).body as { pending_moved?: number };
    expect(changed.pending_moved).toBeGreaterThan(0);
  });

  it('o limite do último nível fica gravado e bloqueia a compra acima dele', () => {
    const rules = parameters.purchaseParameters.approvalRules().map((rule, index) =>
      index === 0 ? { ...rule, tiers: rule.tiers.slice(0, 2) } : rule
    );
    expect(call('put', '/prototype/purchase-parameters/approval-rules', { rules }).asError).toBeFalsy();
    expect(parameters.purchaseParameters.approvalRules()[0].tiers.at(-1)?.up_to).toBe(50000);
    const preview = call('get', '/prototype/purchase-orders/approval-preview', null, {
      value: 80000,
      operation_uuid: operations.DEMO_OPERATION.defensivos,
      farm_uuid: parameters.DEMO_FARMS.SANTA_RITA.uuid,
    }).body as { route: string };
    expect(preview.route).toBe('aboveLimit');
  });

  it('aprovador em alçada não se exclui; fora dela, sim', () => {
    const { JOAO, RAFAEL } = parameters.DEMO_PEOPLE;
    const refused = call('delete', `/prototype/purchase-parameters/approvers/${JOAO.uuid}`);
    expect(refused).toMatchObject({ asError: true, message: parameters.APPROVER_IN_USE });
    expect(call('delete', `/prototype/purchase-parameters/approvers/${RAFAEL.uuid}`).asError).toBeFalsy();
    expect(parameters.purchaseParameters.approvers().some((a) => a.user_uuid === RAFAEL.uuid)).toBe(false);
  });
});
