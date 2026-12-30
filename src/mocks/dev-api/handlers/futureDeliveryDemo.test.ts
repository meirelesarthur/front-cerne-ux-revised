// Entrega futura e simples remessa no simulador (onda F8 da fila fiscal, 03/12/2026; não portar): ESP-20, com a nota
// de entrada como porta (a Operação diz o efeito) e a mesma frase da tela (`futureDeliveryBalance`). Dados fictícios.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { languageFutureDelivery as FD } from '@/constants/languages/languagePtBr/languageFutureDelivery';

import type { PayableRow } from '@/pages/Financeiro/ContasAPagar/prototype/payablesService';
import { findProduct, initialEntryDraft } from '@/pages/Fiscal/prototype/entryInvoiceCheck';
import type { FutureDeliveryDetail, FutureDeliveryList } from '@/pages/Fiscal/prototype/futureDeliveryService';
import type { EntryDocumentDetail, EntryDraft, EntryOptions } from '@/pages/Fiscal/prototype/receivedDocumentsService';

import type { MockRequest, MockResult, MockRoute } from '../index';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

type DocsModule = typeof import('./receivedDocumentsDemo');
type DeliveriesModule = typeof import('./futureDeliveryDemo');
type PayablesModule = typeof import('./payablesDemo');
let docs: DocsModule;
let deliveries: DeliveriesModule;
let payables: PayablesModule;

beforeEach(async () => {
  vi.resetModules();
  docs = await import('./receivedDocumentsDemo');
  deliveries = await import('./futureDeliveryDemo');
  payables = await import('./payablesDemo');
});

function callOn(routes: MockRoute[], method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}): MockResult {
  const route = routes.find((candidate) => candidate.method === method && candidate.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  return route.handler({ method, path, params, body, match: path.match(route.pattern) as RegExpMatchArray, header: () => undefined });
}

const DOCS = '/prototype/received-documents';
const author = { name: 'Helena Prado' };
const list = (params: Record<string, unknown> = {}) =>
  callOn(deliveries.futureDeliveryDemoRoutes, 'get', '/prototype/future-deliveries', null, params).body as FutureDeliveryList;
const detail = (uuid: string) => callOn(docs.receivedDocumentsDemoRoutes, 'get', `${DOCS}/${uuid}`).body as EntryDocumentDetail;
const options = () => callOn(docs.receivedDocumentsDemoRoutes, 'get', `${DOCS}/options`).body as EntryOptions;
// O armazém começa vazio (04/12/2026, presunção 20): a pessoa escolhe o do tipo do produto na fazenda da nota.
const draftOf = (uuid: string): EntryDraft => {
  const d = detail(uuid);
  const o = options();
  const draft = initialEntryDraft(d, o);
  return {
    ...draft,
    items: draft.items.map((item) => {
      const product = findProduct(o.products, item.product);
      const warehouse = product?.warehouse
        ? o.warehouses.find((candidate) => candidate.farm_uuid === d.document.farm?.uuid && candidate.kind === product.warehouse_kind)
        : undefined;
      return warehouse ? { ...item, warehouse_uuid: warehouse.uuid, warehouse_origin: 'changed' as const } : item;
    }),
  };
};
const confirm = (uuid: string, draft: EntryDraft = draftOf(uuid)) =>
  callOn(docs.receivedDocumentsDemoRoutes, 'post', `${DOCS}/${uuid}/confirm`, { draft, author });
const payablesOf = (uuid: string) =>
  (callOn(payables.payablesDemoRoutes, 'get', '/prototype/payables', null, { view: 'all' }).body as PayableRow[]).filter(
    (row) => row.document?.uuid === uuid
  );
const soy = (list_: FutureDeliveryList) => list_.deliveries.find((delivery) => delivery.label.includes('8801')) as FutureDeliveryDetail;

describe('semente (ESP-20)', () => {
  it('o fornecedor com 100 SC comprados e a remessa de 40; o segundo fornecedor com saldo aberto', () => {
    const result = list();
    expect(result.deliveries.map((delivery) => delivery.supplier.name).sort()).toEqual(['AgroVale Distribuidora', 'Campo Forte Fertilizantes']);
    const fd = soy(result);
    expect(fd.items[0]).toMatchObject({ product: 'Soja TMG 7063', unit: 'SC', purchased: 100, received: 40 });
    expect(fd.shipments).toHaveLength(1);
    expect(fd.shipments[0]).toMatchObject({ label: 'NF-e 8834 · Série 1', lines: [{ quantity: 40 }] });
    expect(fd.harvest).toBe('Safra 2026/2027');
    expect(result.suppliers.find((s) => s.name === 'AgroVale Distribuidora')?.balances).toEqual([
      { product: 'Soja TMG 7063', unit: 'SC', balance: 60 },
    ]);
    // A remessa de milho sem entrega futura aparece em destaque.
    expect(result.pending).toEqual([
      expect.objectContaining({ document_uuid: 'demo-rd-017', product: 'Milho híbrido', quantity: 20, unit: 'SC' }),
    ]);
    expect(result.filters.harvests).toEqual(['Safra 2026/2027', 'Safra 2025/2026']);
  });

  it('a remessa estornada fica no histórico com a data e não conta no recebido (29/12/2026, front oficial)', () => {
    const npk = list().deliveries.find((delivery) => delivery.label.includes('30090')) as FutureDeliveryDetail;
    expect(npk.shipments).toEqual([
      expect.objectContaining({ label: 'NF-e 30117 · Série 1', reversed_at: '2026-08-06T16:05:00', lines: [expect.objectContaining({ quantity: 15 })] }),
    ]);
    expect(npk).toMatchObject({ status: 'open', items: [{ purchased: 40, received: 0 }] });
    expect(soy(list()).shipments[0].reversed_at).toBeNull();
  });

  it('a entrega futura gera título e não pede armazém; a remessa não gera título', () => {
    expect(payablesOf('demo-rd-013')).toHaveLength(1);
    expect(payablesOf('demo-rd-019')).toHaveLength(1);
    expect(payablesOf('demo-rd-014')).toHaveLength(0);
    expect(detail('demo-rd-013').history.map((entry) => entry.kind)).toContain('delivery_opened');
    expect(detail('demo-rd-014').history.find((entry) => entry.kind === 'delivery_received')?.params).toEqual({
      document: 'NF-e 8801 · Série 1',
    });
  });

  it('filtra por fornecedor, produto e safra', () => {
    expect(list({ harvest: 'Safra 2025/2026' }).deliveries.map((delivery) => delivery.label)).toEqual(['NF-e 30090 · Série 1']);
    expect(list({ product: 'Soja TMG 7063' }).deliveries).toHaveLength(1);
    expect(list({ supplier: 'demo-prov-agrovale' }).pending).toHaveLength(1);
    expect(list({ supplier: 'demo-prov-campoforte' }).pending).toHaveLength(0);
  });

  it('entrega futura de insumo exige safra, com a frase da tela; os outros tipos e a nota sem ordem seguem (07/12/2026)', () => {
    const insumo = { key: 'i1', product: 'Soja TMG 7063', unit: 'SC', purchased: 100, product_type: 'insumo' };
    const trator = { key: 'i2', product: 'Trator 110 cv', unit: 'UN', purchased: 1, product_type: 'imobilizado' };
    expect(deliveries.demoFutureDeliveryHarvestRefusal({ harvest: null, items: [trator, insumo] })).toBe(
      FD.blocks.harvestRequired.reason.replace('{product}', 'Soja TMG 7063')
    );
    expect(deliveries.demoFutureDeliveryHarvestRefusal({ harvest: 'Safra 2026/2027', items: [insumo] })).toBeNull();
    expect(deliveries.demoFutureDeliveryHarvestRefusal({ harvest: null, items: [trator] })).toBeNull();
    // Os dados de demonstração são coerentes: toda entrega futura da semente tem safra.
    expect(list({ view: 'all' }).deliveries.every((delivery) => !!delivery.harvest)).toBe(true);
  });
});

describe('simples remessa pela nota de entrada', () => {
  it('acima do saldo é recusada com a frase da tela e nada muda', () => {
    const result = confirm('demo-rd-015');
    expect(result.message).toBe(
      FD.blocks.overBalance.reason
        .replace('{quantity}', '70')
        .replace(/\{unit\}/g, 'SC')
        .replace('{product}', 'Soja TMG 7063')
        .replace('{balance}', '60')
        .replace('{delivery}', 'NF-e 8801 · Série 1')
    );
    expect(soy(list()).items[0].received).toBe(40);
  });

  it('a remessa que zera o saldo conclui a entrega futura, sem título', () => {
    expect(confirm('demo-rd-016').body).toMatchObject({ result: 'launched' });
    expect(soy(list({ view: 'concluded' }))).toMatchObject({ status: 'concluded', items: [{ received: 100 }] });
    expect(payablesOf('demo-rd-016')).toHaveLength(0);
    // O registro guarda a entrega futura em que baixou.
    expect(detail('demo-rd-016').launch_record?.draft.items[0].future_delivery_uuid).toBe(soy(list({ view: 'concluded' })).uuid);
  });

  it('sem entrega futura é recusada; lançada a entrega futura de milho, a remessa casa pela proposta', () => {
    expect(confirm('demo-rd-017').message).toBe(FD.blocks.noDelivery.reason.replace('{product}', 'Milho híbrido'));
    // 07/12/2026: entrega futura de insumo sem safra não confirma; com a safra escolhida, lança.
    expect(confirm('demo-rd-018').message).toBe(FD.blocks.harvestRequired.reason.replace('{product}', 'Milho híbrido'));
    expect(confirm('demo-rd-018', { ...draftOf('demo-rd-018'), harvest: options().harvests?.[0] ?? '2026/2027' }).body).toMatchObject({
      result: 'launched',
    });
    expect(list().pending).toHaveLength(0);
    expect(confirm('demo-rd-017').body).toMatchObject({ result: 'launched' });
    const corn = list().deliveries.find((delivery) => delivery.label.includes('8890')) as FutureDeliveryDetail;
    expect(corn.items[0]).toMatchObject({ purchased: 50, received: 20 });
  });
});

describe('encerrar o saldo (ESP-20, regra 6)', () => {
  const close = (uuid: string, body: Record<string, unknown>) =>
    callOn(deliveries.futureDeliveryDemoRoutes, 'post', `/prototype/future-deliveries/${uuid}/close`, { author, ...body });

  it('exige permissão e motivo; encerrada, sai das abertas', () => {
    const fd = soy(list());
    expect(close(fd.uuid, { reason: 'x', can_close: false }).message).toBe(FD.close.errors.permission);
    expect(close(fd.uuid, { reason: '  ', can_close: true }).message).toBe(FD.close.errors.reason);
    const done = close(fd.uuid, { reason: 'O fornecedor não vai entregar o restante.', can_close: true }).body as FutureDeliveryDetail;
    expect(done).toMatchObject({ status: 'closed', closed: { by: author.name, reason: 'O fornecedor não vai entregar o restante.' } });
    expect(list().deliveries.some((delivery) => delivery.uuid === fd.uuid)).toBe(false);
    expect(close(fd.uuid, { reason: 'de novo', can_close: true }).message).toBe(FD.close.errors.notOpen);
    // Sem entrega futura aberta, a remessa seguinte é recusada.
    expect(confirm('demo-rd-016').message).toBe(FD.blocks.noDelivery.reason.replace('{product}', 'Soja TMG 7063'));
  });
});
