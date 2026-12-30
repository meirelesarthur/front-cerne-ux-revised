// Contas a pagar do protótipo fiscal (onda F7b da fila fiscal, 03/12/2026; não portar): os títulos nascidos da nota
// de entrada (ESP-19, aceite 6) e do "Gerar financeiro" da ordem sem nota (ESP-25, regra 5), um só por documento,
// com a mesma frase da tela (`payableFromPurchase`).
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { languagePayables as PT } from '@/constants/languages/languagePtBr/languagePayables';

import type { PurchaseOrderEntity } from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderEntity';
import { orderReceivedExtras } from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderLines';
import type { PayableDetail, PayableRow } from '@/pages/Financeiro/ContasAPagar/prototype/payablesService';
import { initialEntryDraft } from '@/pages/Fiscal/prototype/entryInvoiceCheck';
import type { EntryDocumentDetail, EntryOptions } from '@/pages/Fiscal/prototype/receivedDocumentsService';
import { defaultPayableDue, orderPayableBase } from '@/utils/payableFromPurchase';
import { todayYmd } from '@/utils/fiscalCodeRules';

import type { MockRequest, MockResult, MockRoute } from '../index';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

type PayablesModule = typeof import('./payablesDemo');
type OrdersModule = typeof import('./purchaseOrdersDemo');
type DocsModule = typeof import('./receivedDocumentsDemo');
let payables: PayablesModule;
let orders: OrdersModule;
let docs: DocsModule;

beforeEach(async () => {
  vi.resetModules();
  payables = await import('./payablesDemo');
  orders = await import('./purchaseOrdersDemo');
  docs = await import('./receivedDocumentsDemo');
});

function callOn(routes: MockRoute[], method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}): MockResult {
  const route = routes.find((candidate) => candidate.method === method && candidate.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  return route.handler({ method, path, params, body, match: path.match(route.pattern) as RegExpMatchArray, header: () => undefined });
}

const list = (params: Record<string, unknown> = {}) => callOn(payables.payablesDemoRoutes, 'get', '/prototype/payables', null, params).body as PayableRow[];
const payable = (uuid: string) => callOn(payables.payablesDemoRoutes, 'get', `/prototype/payables/${uuid}`).body as PayableDetail;
const order = (uuid: string) => callOn(orders.purchaseOrderDemoRoutes, 'get', `/prototype/purchase-orders/${uuid}`).body as PurchaseOrderEntity;
const generate = (uuid: string, body: unknown) => callOn(orders.purchaseOrderDemoRoutes, 'post', `/prototype/purchase-orders/${uuid}/financial`, body);

const uuidOf = (n: number) => `0000d3e0-0000-4000-8000-${String(n).padStart(12, '0')}`;
const author = { name: 'Helena Prado' };

/** O envio do diálogo "Gerar financeiro", com as parcelas e o rateio herdados da ordem. */
function inheritedPayload(o: PurchaseOrderEntity) {
  const extras = orderReceivedExtras(
    o.items.map((item) => ({ ...item, tax_value: o.taxes?.lines.find((line) => line.item_uuid === item.uuid)?.total ?? null })),
    o.payment?.expenses
  );
  const base = orderPayableBase({ items: o.items, installments: o.payment?.installments ?? [], extras }, defaultPayableDue(todayYmd()));
  return {
    base,
    body: {
      installments: base.installments,
      apportionment: base.apportionment.map((line) => ({
        category_uuid: line.category?.uuid,
        cost_center_uuid: line.cost_center?.uuid,
        value: line.value,
        percent: line.percent,
        origin: 'document',
      })),
      adjusted: false,
      author,
    },
  };
}

describe('lista e detalhe', () => {
  it('abre nos títulos em aberto, com a origem ligada; filtra pagos e busca pela nota', () => {
    const open = list();
    expect(open.map((row) => row.code)).toEqual(expect.arrayContaining(['CP-0002', 'CP-0003', 'CP-0004']));
    expect(open.map((row) => row.code)).not.toContain('CP-0001');
    expect(list({ view: 'paid' }).map((row) => row.code).sort()).toEqual(['CP-0001', 'CP-0005']);
    const found = list({ view: 'all', search: '77310' });
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ code: 'CP-0003', origin: 'document', order: { code: '0012' }, document: { uuid: 'demo-rd-007' } });
  });

  it('o título só de estoque não tem rateio; o lançado direto mostra a conta da categoria', () => {
    const stock = payable(list({ view: 'all', search: 'CP-0003' })[0].uuid);
    expect(stock.stock).toBe(69600);
    expect(stock.apportionment).toEqual([]);
    expect(stock.installments).toHaveLength(3);
    const manual = payable(list({ view: 'all', search: 'CP-0004' })[0].uuid);
    expect(manual.apportionment.map((line) => line.percent)).toEqual([60, 40]);
    expect(manual.apportionment[0].category?.account?.code).toBeTruthy();
  });
});

describe('"Gerar financeiro" da ordem sem nota (ESP-25, regra 5)', () => {
  it('0020 recebida pela conferência física gera um título só, com as parcelas e o rateio da ordem', () => {
    const o = order(uuidOf(20));
    expect(o.status).toBe(8);
    expect(o.invoices).toHaveLength(0);
    const { base, body } = inheritedPayload(o);
    expect(base.value).toBe(9600);
    const created = generate(o.uuid, body).body as PayableDetail;
    expect(created).toMatchObject({ origin: 'order', order: { code: '0020' }, value: 9600, stock: 0 });
    expect(created.installments.map((row) => row.value)).toEqual([9600]);
    expect(created.history.map((entry) => entry.kind)).toEqual(['created_order']);
    expect(order(o.uuid).payables).toEqual([expect.objectContaining({ code: created.code, origin: 'order' })]);

    const again = generate(o.uuid, body);
    expect(again.status).toBe(422);
    expect(again.message).toBe(PT.problems.orderHasPayable.replace('{code}', '0020'));
  });

  it('parcelas que não fecham o valor são recusadas com a frase da tela; o ajuste fica registrado', () => {
    const o = order(uuidOf(20));
    const { body } = inheritedPayload(o);
    const short = generate(o.uuid, { ...body, installments: [{ seq: 1, due_date: '2026-12-20', value: 9000 }] });
    expect(short.status).toBe(422);
    expect(short.message?.replace(/ /g, ' ')).toBe('As parcelas somam R$ 9.000,00 e o título, R$ 9.600,00.');
    const split = generate(o.uuid, {
      ...body,
      installments: [
        { seq: 1, due_date: '2026-12-10', value: 4800 },
        { seq: 2, due_date: '2027-01-10', value: 4800 },
      ],
      adjusted: true,
    }).body as PayableDetail;
    expect(split.adjusted).toMatchObject({ name: author.name });
    expect(split.history.map((entry) => entry.kind)).toEqual(['created_order', 'adjusted']);
  });

  it('ordem com nota vinculada: o título nasce da nota (sem segundo título)', () => {
    const response = generate(uuidOf(12), { installments: [{ seq: 1, due_date: '2026-12-20', value: 1 }], apportionment: [], adjusted: false, author });
    expect(response.status).toBe(422);
    expect(response.message).toBe(PT.problems.orderHasInvoice.replace('{code}', '0012'));
  });
});

describe('título nascido da nota de entrada (ESP-19, aceite 6)', () => {
  const BASE = '/prototype/received-documents';
  const detail = (uuid: string) => callOn(docs.receivedDocumentsDemoRoutes, 'get', `${BASE}/${uuid}`).body as EntryDocumentDetail;
  const options = () => callOn(docs.receivedDocumentsDemoRoutes, 'get', `${BASE}/options`).body as EntryOptions;

  it('a nota lançada gera o título e aponta para ele', () => {
    const d = detail('demo-rd-008');
    expect(d.payable ?? null).toBeNull();
    const result = callOn(docs.receivedDocumentsDemoRoutes, 'post', `${BASE}/demo-rd-008/confirm`, {
      draft: initialEntryDraft(d, options()),
      author,
    });
    expect(result.body).toMatchObject({ result: 'launched' });
    const ref = detail('demo-rd-008').payable;
    expect(ref).toMatchObject({ origin: 'document' });
    const created = payable(ref?.uuid as string);
    expect(created.document).toMatchObject({ uuid: 'demo-rd-008' });
    expect(created.history[0]).toMatchObject({ kind: 'created_document', by: author.name });
    expect(list({ view: 'all' }).filter((row) => row.document?.uuid === 'demo-rd-008')).toHaveLength(1);

    const label = created.document?.label as string;
    expect(payables.demoPayableProblem({ ...draftOf(created), origin: 'document', document: { uuid: 'demo-rd-008', label } })).toBe(
      PT.problems.documentHasPayable.replace('{document}', label)
    );
  });

  it('a nota com preço acima da ordem aceito vincula e gera o título na hora, sem alçada (presunção 9)', () => {
    const d = detail('demo-rd-002');
    const draft = initialEntryDraft(d, options());
    const accepted = { ...draft, items: draft.items.map((item) => ({ ...item, decision: 'accept' as const })) };
    const result = callOn(docs.receivedDocumentsDemoRoutes, 'post', `${BASE}/demo-rd-002/confirm`, { draft: accepted, author });
    expect(result.body).toMatchObject({ result: 'linked', order_code: '0031' });
    expect(detail('demo-rd-002').payable).toMatchObject({ origin: 'document' });
  });
});

function draftOf(item: PayableDetail) {
  return {
    provider_uuid: item.provider.uuid,
    value: item.value,
    stock: item.stock,
    installments: item.installments,
    apportionment: item.apportionment,
  };
}
