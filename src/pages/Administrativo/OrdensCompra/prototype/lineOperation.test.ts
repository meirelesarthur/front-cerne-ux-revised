// Operação por linha na Ordem gerada pela Cotação (onda F7b da fila fiscal, 03/12/2026; ESP-23, regra 2): a regra
// pura da tela e a do simulador (`purchaseOrdersDemo.ts`, `POST …/:uuid/line-operation`), com a mesma frase.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { languageRequestPurchases } from '@/constants/languages/languagePtBr/languageRequestPurchases';

import type { MockResult } from '@/mocks/dev-api/index';

import {
  LINE_OPERATION_STATUS,
  lineOperationEditable,
  lineOperationOptions,
  lineOperationProblem,
  lineOperationProblemText,
} from './lineOperation';
import type { PurchaseOrderEntity } from './purchaseOrderEntity';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

const TEXTS = languageRequestPurchases.requestPurchase.form.prototype.purchaseOrder;
const line = (patch: Partial<{ received_quantity: number; cancelled: boolean; generates_financial: boolean }> = {}) => ({
  received_quantity: 0,
  cancelled: false,
  generates_financial: true,
  ...patch,
});

describe('regra pura', () => {
  it('só muda com a ordem aguardando a compra e a linha sem recebimento nem cancelamento', () => {
    expect(LINE_OPERATION_STATUS).toBe(6);
    expect(lineOperationEditable({ status: 6, line: line() })).toBe(true);
    expect(lineOperationEditable({ status: 7, line: line() })).toBe(false);
    expect(lineOperationEditable({ status: 6, line: line({ received_quantity: 1 }) })).toBe(false);
    expect(lineOperationEditable({ status: 6, line: line({ cancelled: true }) })).toBe(false);
  });

  it('só troca para a mesma classe "gera financeiro" (PF7-26), com a frase da tela', () => {
    expect(lineOperationProblem({ status: 6, line: line() }, { generates_financial: true })).toBeNull();
    expect(lineOperationProblem({ status: 6, line: line() }, { generates_financial: false })).toBe('class');
    expect(lineOperationProblem({ status: 8, line: line() }, { generates_financial: true })).toBe('locked');
    expect(lineOperationProblemText('class', TEXTS)).toBe(TEXTS.lineOperationClass);
    expect(lineOperationProblemText('locked', TEXTS)).toBe(TEXTS.lineOperationLocked);
  });

  it('as opções da linha são as da mesma classe (ausente = gera financeiro)', () => {
    const options = [
      { uuid: 'a', generates_financial: true },
      { uuid: 'b', generates_financial: false },
      { uuid: 'c' },
    ];
    expect(lineOperationOptions(options, true).map((option) => option.uuid)).toEqual(['a', 'c']);
    expect(lineOperationOptions(options, false).map((option) => option.uuid)).toEqual(['b']);
  });
});

describe('simulador (ordem 0016, gerada pela Cotação)', () => {
  type OrdersModule = typeof import('@/mocks/dev-api/handlers/purchaseOrdersDemo');
  type OperationsModule = typeof import('@/mocks/dev-api/handlers/fiscalOperationsDemo');
  let orders: OrdersModule;
  let operations: OperationsModule;

  beforeEach(async () => {
    vi.resetModules();
    orders = await import('@/mocks/dev-api/handlers/purchaseOrdersDemo');
    operations = await import('@/mocks/dev-api/handlers/fiscalOperationsDemo');
  });

  const call = (method: 'get' | 'post', path: string, body: unknown = null): MockResult => {
    const route = orders.purchaseOrderDemoRoutes.find((candidate) => candidate.method === method && candidate.pattern.test(path));
    if (!route) throw new Error(`sem rota ${method} ${path}`);
    return route.handler({ method, path, params: {}, body, match: path.match(route.pattern) as RegExpMatchArray, header: () => undefined });
  };
  const uuid16 = '0000d3e0-0000-4000-8000-000000000016';

  it('troca a Operação da linha para outra que gera financeiro e recusa a bonificação com a mesma frase', () => {
    const before = call('get', `/prototype/purchase-orders/${uuid16}`).body as PurchaseOrderEntity;
    expect(before.status).toBe(6);
    expect(before.quotation).not.toBeNull();
    const item = before.items[0];

    const refused = call('post', `/prototype/purchase-orders/${uuid16}/line-operation`, {
      item_uuid: item.uuid,
      operation_uuid: operations.DEMO_OPERATION.bonificacao,
    });
    expect(refused.status).toBe(422);
    expect(refused.message).toBe(TEXTS.lineOperationClass);

    const done = call('post', `/prototype/purchase-orders/${uuid16}/line-operation`, {
      item_uuid: item.uuid,
      operation_uuid: operations.DEMO_OPERATION.maoDeObraTerceiros,
    });
    expect(done.status ?? 200).toBe(200);
    expect((done.body as PurchaseOrderEntity).items[0].operation?.uuid).toBe(operations.DEMO_OPERATION.maoDeObraTerceiros);
    expect((done.body as PurchaseOrderEntity).total).toBe(before.total);
  });
});
