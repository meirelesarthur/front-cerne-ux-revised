// Simulador dos documentos recebidos e da nota de entrada (onda F7a da fila fiscal, 03/12/2026; não portar):
// ESP-18 (lista, manifestação, ignorar, filtros, XML) e ESP-19 (conferência pela Ordem, memória do fornecedor,
// preço acima sem alçada desde 04/12/2026, ordem exigida), com a Ordem como fonte única do saldo (D-26) e a mesma
// frase da tela.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { languageReceivedDocuments as PT } from '@/constants/languages/languagePtBr/languageReceivedDocuments';

import {
  entryCheck,
  findProduct,
  initialEntryDraft,
  productByDescription,
  productCandidates,
  withProduct,
} from '@/pages/Fiscal/prototype/entryInvoiceCheck';
import type {
  EntryDocumentDetail,
  EntryDraft,
  EntryOptions,
  ReceivedDocumentRow,
  ReceivedList,
  SavedReceivedFilter,
} from '@/pages/Fiscal/prototype/receivedDocumentsService';

import type { MockRequest, MockResult } from '../index';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

type DocsModule = typeof import('./receivedDocumentsDemo');
type OrdersModule = typeof import('./purchaseOrdersDemo');
let docs: DocsModule;
let orders: OrdersModule;

const BASE = '/prototype/received-documents';
const author = { name: 'Helena Prado' };

// Cada teste começa do zero: a Ordem (fonte do saldo) e os documentos voltam à semente.
beforeEach(async () => {
  vi.resetModules();
  docs = await import('./receivedDocumentsDemo');
  orders = await import('./purchaseOrdersDemo');
});

function call(
  method: MockRequest['method'],
  path: string,
  body: unknown = null,
  params: Record<string, unknown> = {},
  user?: string
): MockResult {
  const route = docs.receivedDocumentsDemoRoutes.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  const match = path.match(route.pattern) as RegExpMatchArray;
  return route.handler({
    method,
    path,
    params,
    body,
    match,
    header: (name) => (name === 'X-Prototype-User' ? user : undefined),
  });
}

const list = (params: Record<string, unknown> = {}) => call('get', BASE, null, params).body as ReceivedList;
const detail = (uuid: string) => call('get', `${BASE}/${uuid}`).body as EntryDocumentDetail;
const options = () => call('get', `${BASE}/options`).body as EntryOptions;
const confirm = (uuid: string, draft: EntryDraft) => call('post', `${BASE}/${uuid}/confirm`, { draft, author });
const rowOf = (uuid: string) => (list({ view: 'all' }).rows.find((row) => row.uuid === uuid) as ReceivedDocumentRow);

function draftOf(uuid: string): { detail: EntryDocumentDetail; options: EntryOptions; draft: EntryDraft } {
  const d = detail(uuid);
  const o = options();
  return { detail: d, options: o, draft: initialEntryDraft(d, o) };
}

const decideAll = (draft: EntryDraft, decision: 'accept' | 'adjust'): EntryDraft => ({
  ...draft,
  items: draft.items.map((item) => ({ ...item, decision })),
});

/** O armazém começa vazio (04/12/2026, presunção 20): quem confere escolhe o do tipo do produto na fazenda. */
const withWarehouses = (d: EntryDocumentDetail, o: EntryOptions, draft: EntryDraft): EntryDraft => ({
  ...draft,
  items: draft.items.map((item) => {
    const product = findProduct(o.products, item.product);
    const warehouse = product?.warehouse
      ? o.warehouses.find((candidate) => candidate.farm_uuid === d.document.farm?.uuid && candidate.kind === product.warehouse_kind)
      : undefined;
    return warehouse ? { ...item, warehouse_uuid: warehouse.uuid, warehouse_origin: 'changed' } : item;
  }),
});

describe('lista (ESP-18)', () => {
  it('abre na fila a lançar, com as contagens das visões e o filtro de NFS-e', () => {
    const result = list();
    const uuids = result.rows.map((row) => row.uuid);
    expect(uuids).not.toContain('demo-rd-007');
    // 04/12/2026 (decisão do dono, presunção 13): sem "Ignorar", a 011 fica na fila até ser lançada.
    expect(uuids).toContain('demo-rd-011');
    // Onda F8: mais 8 notas (012 a 019), 4 delas lançadas pela própria confirmação na carga da semente.
    // 29/12/2026 (front oficial): mais a 020 (item de patrimônio); "Aguardando aprovação" sai e entra "Digitadas".
    expect(result.counts).toEqual({ pending: 15, divergent: 3, launched: 5, all: 20, manual: 0 });
    expect(list({ view: 'divergent' }).rows.map((row) => row.uuid).sort()).toEqual(['demo-rd-002', 'demo-rd-004', 'demo-rd-006']);
    // 04/12/2026 (decisão do dono): sem CT-e; o frete municipal (008) é NFS-e.
    expect(list({ view: 'all', kind: 'nfse' }).rows.map((row) => row.uuid).sort()).toEqual(['demo-rd-008', 'demo-rd-009']);
    expect(rowOf('demo-rd-001').order).toMatchObject({ code: '0031', relation: 'suggested' });
    expect(rowOf('demo-rd-007')).toMatchObject({ launch: 'linked', order: { code: '0012', relation: 'linked' } });
    expect(rowOf('demo-rd-008').manifest).toBeNull();
  });

  it('filtra pelo emissor da fazenda (N emissores na Santa Rita) e lista os emissores', () => {
    const result = list({ view: 'all' });
    expect(result.issuers.map((issuer) => issuer.name)).toEqual([
      'Agropecuária Boa Vista Ltda',
      'Joaquim Ferreira Lima',
      'Pedro Ferreira Lima',
    ]);
    const pedro = result.issuers.find((issuer) => issuer.name === 'Pedro Ferreira Lima')!;
    expect(pedro.ie).toBe('290000034');
    expect(list({ view: 'all', issuer: pedro.uuid }).rows.map((row) => row.uuid).sort()).toEqual([
      'demo-rd-005',
      'demo-rd-008',
      'demo-rd-011',
    ]);
    const boaVista = result.issuers.find((issuer) => issuer.name === 'Agropecuária Boa Vista Ltda')!;
    expect(list({ view: 'all', issuer: boaVista.uuid }).rows.map((row) => row.uuid).sort()).toEqual(['demo-rd-009', 'demo-rd-012']);
    expect(rowOf('demo-rd-001').issuer).toMatchObject({ name: 'Joaquim Ferreira Lima', ie: '290000012' });
    // As contagens das visões seguem o emissor escolhido.
    expect(list({ issuer: pedro.uuid }).counts.all).toBe(3);
  });

  it('busca por número, fornecedor e chave', () => {
    expect(list({ view: 'all', search: '30118' }).rows.map((row) => row.uuid)).toEqual(['demo-rd-003']);
    expect(list({ view: 'all', search: 'campo forte' }).rows).toHaveLength(4);
    const key = rowOf('demo-rd-001').access_key as string;
    expect(key).toHaveLength(44);
    expect(list({ view: 'all', search: key }).rows.map((row) => row.uuid)).toEqual(['demo-rd-001']);
  });

  it('manifesta em lote só NF-e, até 20, com justificativa no desconhecimento', () => {
    expect(call('post', `${BASE}/manifest`, { uuids: ['demo-rd-008'], event: 'awareness', author }).message).toBe(
      PT.manifest.errors.onlyNfe
    );
    const many = Array.from({ length: 21 }, () => 'demo-rd-002');
    expect(call('post', `${BASE}/manifest`, { uuids: many, event: 'awareness', author }).message).toBe(
      PT.manifest.errors.limit.replace('{max}', '20')
    );
    expect(call('post', `${BASE}/manifest`, { uuids: ['demo-rd-002'], event: 'unknown', reason: 'curta', author }).message).toBe(
      PT.manifest.errors.reasonMin.replace('{min}', '15')
    );
    const done = call('post', `${BASE}/manifest`, { uuids: ['demo-rd-002', 'demo-rd-005'], event: 'confirmed', author });
    expect(done.body).toEqual({ count: 2 });
    expect(rowOf('demo-rd-002').manifest).toBe('confirmed');
    expect(detail('demo-rd-005').history.at(-1)).toMatchObject({ kind: 'manifested', by: 'Helena Prado', params: { event: 'confirmed' } });
  });

  it('não existe "Ignorar": o documento fica na fila até ser lançado (presunção 13, 04/12/2026)', () => {
    expect(() => call('post', `${BASE}/demo-rd-005/ignore`, { reason: 'Nota duplicada pelo fornecedor', author })).toThrow('sem rota');
    expect(() => call('post', `${BASE}/demo-rd-005/restore`, { author })).toThrow('sem rota');
    expect(rowOf('demo-rd-005').launch).toBe('toLaunch');
    expect(detail('demo-rd-011').history.map((entry) => entry.kind)).not.toContain('ignored');
  });

  it('filtros salvos são de cada pessoa e não repetem o nome', () => {
    const issuer = list().issuers[0].uuid;
    const saved = call('post', `${BASE}/filters`, { name: 'NFS-e a lançar', filter: { view: 'pending', kind: 'nfse', issuer } }, {}, 'Helena Prado');
    expect((saved.body as SavedReceivedFilter).filter).toMatchObject({ view: 'pending', kind: 'nfse', issuer });
    expect(call('get', `${BASE}/filters`, null, {}, 'Helena Prado').body).toHaveLength(1);
    expect(call('get', `${BASE}/filters`, null, {}, 'Caio Nunes').body).toHaveLength(0);
    expect(call('post', `${BASE}/filters`, { name: 'nfs-e a lançar', filter: {} }, {}, 'Helena Prado').message).toBe(
      PT.saveFilter.errors.duplicate
    );
    expect(call('post', `${BASE}/filters`, { name: '  ', filter: {} }, {}, 'Helena Prado').message).toBe(PT.saveFilter.errors.name);
  });

  it('XML: baixa, recusa o repetido e recebe um novo', () => {
    const file = call('get', `${BASE}/demo-rd-001/xml`).body as { file_name: string; xml: string };
    expect(file.xml).toContain('<nNF>5612</nNF>');
    const repeated = call('post', `${BASE}/upload`, { file_name: file.file_name, xml: file.xml, author });
    expect(repeated.message).toBe(
      PT.upload.errors.duplicate.replace('{document}', 'NF-e 5612 · Série 1').replace('{supplier}', 'Posto Estrada Real')
    );
    const fresh = file.xml.replace('<nNF>5612</nNF>', '<nNF>5699</nNF>').replace(/Id="NFe\d{44}"/, 'Id="NFe"');
    const created = call('post', `${BASE}/upload`, { file_name: 'nova.xml', xml: fresh, author }).body as ReceivedDocumentRow;
    expect(created).toMatchObject({ kind: 'nfe', number: '5699', supplier: { uuid: 'demo-prov-posto' }, manifest: 'pending' });
    // O emissor sai do destinatário do XML.
    expect(file.xml).toContain('<dest><CPF>48392017579</CPF>');
    expect(created.issuer).toMatchObject({ name: 'Joaquim Ferreira Lima' });
    expect(call('post', `${BASE}/upload`, { file_name: 'x.xml', xml: '<html/>', author }).message).toBe(PT.upload.errors.invalid);
    // 04/12/2026: CT-e recebido não entra aqui; a recusa diz onde ele fica.
    const cte = '<?xml version="1.0"?><cteProc versao="4.00"><CTe><infCte Id="CTe1"><ide><nCT>1</nCT></ide></infCte></CTe></cteProc>';
    expect(call('post', `${BASE}/upload`, { file_name: 'frete.xml', xml: cte, author }).message).toBe(PT.upload.errors.cte);
  });

  it('NFS-e: o tomador do XML define o emissor', () => {
    const file = call('get', `${BASE}/demo-rd-008/xml`).body as { file_name: string; xml: string };
    expect(file.xml).toContain('<TomadorServico>');
    const fresh = file.xml.replace('<Numero>1185</Numero>', '<Numero>1199</Numero>');
    const created = call('post', `${BASE}/upload`, { file_name: 'nfse.xml', xml: fresh, author }).body as ReceivedDocumentRow;
    expect(created).toMatchObject({ kind: 'nfse', number: '1199', manifest: null, issuer: { name: 'Pedro Ferreira Lima' } });
  });

  it('"Todos os emissores": sem emissor (ou vazio) a lista traz a fila inteira (07/12/2026)', () => {
    expect(list({ view: 'all' }).rows).toHaveLength(20);
    expect(list({ view: 'all', issuer: '' }).rows).toHaveLength(20);
    expect(list({ issuer: '' }).counts).toMatchObject({ pending: 15, all: 20 });
    // Os documentos do XML dizem a origem.
    expect(rowOf('demo-rd-001').source).toBe('xml');
    expect(detail('demo-rd-001').document).toMatchObject({ source: 'xml', issuer: { name: 'Joaquim Ferreira Lima' } });
  });
});

describe('nota sem XML (decisão do dono, 07/12/2026; substitui a PF7-7)', () => {
  const issuerOf = (name: string) => list({ view: 'all' }).issuers.find((issuer) => issuer.name === name)!.uuid;
  const manual = (over: Record<string, unknown> = {}) => ({
    reason: 'producer',
    reason_text: null,
    supplier_uuid: 'demo-prov-posto',
    issuer_uuid: issuerOf('Joaquim Ferreira Lima'),
    document_type: 'product',
    number: '418',
    series: null,
    issued_at: '2026-12-01',
    items: [{ description: 'Óleo diesel S10', unit: 'L', quantity: 500, unit_price: 6.2 }],
    author,
    ...over,
  });

  it('exige o motivo e os dados, com a mesma frase da tela', () => {
    expect(call('post', `${BASE}/manual`, manual({ reason: null })).message).toBe(PT.manual.errors.reason);
    expect(call('post', `${BASE}/manual`, manual({ reason: 'other', reason_text: 'curto' })).message).toBe(
      PT.manual.errors.reasonText.replace('{min}', '10').replace('{max}', '255')
    );
    expect(call('post', `${BASE}/manual`, manual({ supplier_uuid: null })).message).toBe(PT.manual.errors.supplier);
    expect(call('post', `${BASE}/manual`, manual({ document_type: null })).message).toBe(PT.manual.errors.documentType);
    expect(call('post', `${BASE}/manual`, manual({ number: '' })).message).toBe(PT.manual.errors.number);
    expect(call('post', `${BASE}/manual`, manual({ issued_at: '2999-01-01' })).message).toBe(PT.manual.errors.issuedFuture);
    expect(call('post', `${BASE}/manual`, manual({ items: [] })).message).toBe(PT.manual.errors.items);
    expect(
      call('post', `${BASE}/manual`, manual({ items: [{ description: 'Bezerros', unit: 'CB', quantity: 0, unit_price: 10 }] })).message
    ).toBe(PT.manual.errors.itemQuantity.replace('{row}', '1'));
    expect(list({ view: 'all' }).rows).toHaveLength(20);
  });

  it('cria o documento digitado, com a origem e o motivo, na fila a lançar; sem XML e sem manifestação', () => {
    const created = call('post', `${BASE}/manual`, manual()).body as ReceivedDocumentRow;
    expect(created).toMatchObject({
      kind: 'nfe',
      number: '418',
      source: 'manual',
      manifest: null,
      access_key: null,
      value: 3100,
      supplier: { uuid: 'demo-prov-posto' },
      issuer: { name: 'Joaquim Ferreira Lima' },
    });
    expect(list().rows.map((row) => row.uuid)).toContain(created.uuid);
    const opened = detail(created.uuid);
    expect(opened.document).toMatchObject({ source: 'manual', manual_reason: 'producer', manual_reason_text: null });
    expect(opened.history[0]).toMatchObject({ kind: 'typed', by: 'Helena Prado', params: { reason: 'producer' } });
    expect(opened).toMatchObject({ updated_by: 'Helena Prado' });
    // A mesma conferência de sempre recebe o documento digitado.
    const draft = initialEntryDraft(opened, options());
    expect(draft.items).toHaveLength(1);
    expect(call('get', `${BASE}/${created.uuid}/xml`).message).toBe(PT.manual.notXml);
    expect(call('get', `${BASE}/${created.uuid}/danfe`).message).toBe(PT.manual.notXml);
    expect(call('post', `${BASE}/manifest`, { uuids: [created.uuid], event: 'awareness', author }).message).toBe(PT.manual.notXml);
    // A mesma nota do mesmo fornecedor não entra duas vezes.
    // A recusa leva a nota que já existe (a tela oferece "Abrir a nota digitada").
    expect(call('post', `${BASE}/manual`, manual())).toMatchObject({
      message: PT.manual.errors.duplicate,
      code: 'received.duplicate',
      errorData: { document_uuid: created.uuid },
    });
  });

  it('serviço entra como NFS-e e a visão "Digitadas" traz só as digitadas, em qualquer situação', () => {
    const service = call('post', `${BASE}/manual`, manual({ document_type: 'service' })).body as ReceivedDocumentRow;
    expect(service).toMatchObject({ kind: 'nfse', manual_reason: 'producer' });
    expect(list({ view: 'manual' })).toMatchObject({ total: 1, counts: { manual: 1 } });
    expect(list({ view: 'manual' }).rows[0].uuid).toBe(service.uuid);
  });

  it('inclui, corrige e remove item até confirmar; o último não sai e o XML não muda', () => {
    const created = call('post', `${BASE}/manual`, manual()).body as ReceivedDocumentRow;
    const path = `${BASE}/${created.uuid}`;
    const freight = { description: 'Frete da entrega', unit: 'un', quantity: 1, unit_price: 200, discount: 50 };
    expect(call('delete', `${path}/items/i1`).message).toBe(PT.entry.manualItems.errors.empty);
    expect(call('post', `${path}/items`, { item: { ...freight, unit: '' } }).message).toBe(PT.entry.manualItems.invalidUnit);
    const added = call('post', `${path}/items`, { item: freight }).body as EntryDocumentDetail;
    expect(added.document.items.map((item) => item.key)).toEqual(['i1', 'i2']);
    expect(added.document.items[1]).toMatchObject({ unit: 'UN', discount: 50, total: 150 });
    expect(added.document.value).toBe(3250);
    // A correção vai com o rascunho e já aparece no documento e no total da lista.
    const draft: EntryDraft = {
      ...initialEntryDraft(added, options()),
      manual_items: { i1: { description: 'Diesel S10', unit: 'l', quantity: 100, unit_price: 6, discount: null } },
    };
    const saved = call('post', `${path}/draft`, { draft, author }).body as EntryDocumentDetail;
    expect(saved.document.items[0]).toMatchObject({ description: 'Diesel S10', unit: 'L', quantity: 100, total: 600 });
    expect(saved.draft).not.toHaveProperty('manual_items');
    expect(rowOf(created.uuid).value).toBe(750);
    const bad = { ...draft, manual_items: { i1: { description: 'Diesel S10', unit: 'L', quantity: 0, unit_price: 6, discount: null } } };
    expect(call('post', `${path}/draft`, { draft: bad, author }).message).toBe(PT.entry.manualItems.invalidQuantity);
    const removed = call('delete', `${path}/items/i1`).body as EntryDocumentDetail;
    expect(removed.document.items.map((item) => item.key)).toEqual(['i2']);
    expect(removed.draft?.items.map((item) => item.key)).toEqual(['i2']);
    expect(call('post', `${BASE}/demo-rd-001/items`, { item: freight }).message).toBe(PT.entry.manualItems.errors.notEditable);
  });

  it('exclui a digitada não lançada; a de XML não sai', () => {
    const created = call('post', `${BASE}/manual`, manual()).body as ReceivedDocumentRow;
    expect(call('delete', `${BASE}/demo-rd-001`).asError).toBe(true);
    expect(call('delete', `${BASE}/${created.uuid}`).asError).toBeFalsy();
    expect(list({ view: 'all' }).rows.map((row) => row.uuid)).not.toContain(created.uuid);
  });

  it('o motivo "Outro" guarda o texto; as opções trazem fornecedores e unidades', () => {
    const created = call(
      'post',
      `${BASE}/manual`,
      manual({ reason: 'other', reason_text: 'Nota em papel emitida pela prefeitura', number: '77' })
    ).body as ReceivedDocumentRow;
    expect(detail(created.uuid).document).toMatchObject({
      manual_reason: 'other',
      manual_reason_text: 'Nota em papel emitida pela prefeitura',
    });
    expect(options().suppliers?.some((supplier) => supplier.uuid === 'demo-prov-posto')).toBe(true);
    expect(options().units).toContain('CB');
  });
});

describe('lista e nota como no front oficial (29/12/2026)', () => {
  it('pagina de 20 em 20; a página além da última mostra a última', () => {
    expect(list({ view: 'all', page: 1 })).toMatchObject({ total: 20, pages: 1 });
    const issuer = list().issuers[0].uuid;
    for (let n = 0; n < 5; n += 1) {
      call('post', `${BASE}/manual`, {
        reason: 'talao',
        supplier_uuid: 'demo-prov-posto',
        issuer_uuid: issuer,
        document_type: 'product',
        number: `90${n}`,
        issued_at: '2026-12-01',
        items: [{ description: 'Item', unit: 'UN', quantity: 1, unit_price: 10 }],
        author,
      });
    }
    const first = list({ view: 'all', page: 1 });
    expect(first).toMatchObject({ total: 25, pages: 2 });
    expect(first.rows).toHaveLength(20);
    expect(list({ view: 'all', page: 9 }).rows).toHaveLength(5);
  });

  it('a ordem escolhida no rascunho aparece como "Escolhida"', () => {
    const { draft } = draftOf('demo-rd-001');
    call('post', `${BASE}/demo-rd-001/draft`, { draft: { ...draft, order_origin: 'chosen' }, author });
    expect(rowOf('demo-rd-001').order).toMatchObject({ code: '0031', relation: 'chosen' });
  });

  it('a captura diz o emissor que falhou, com a frase da consulta', () => {
    const { capture, issuers } = list();
    capture.failing_issuers.forEach((failing) => {
      expect(issuers.map((issuer) => issuer.uuid)).toContain(failing.uuid);
      expect(failing.name).not.toBe('—');
      expect(failing.message).toBeTruthy();
    });
    expect(!!capture.failed_at).toBe(capture.failing_issuers.length > 0);
  });

  it('DANFE do documento em PDF', () => {
    const file = call('get', `${BASE}/demo-rd-001/danfe`).body as { file_name: string; pdf: string };
    expect(file.file_name).toMatch(/^danfe-\d{44}\.pdf$/);
    expect(file.pdf.startsWith('%PDF-1.4')).toBe(true);
    expect(file.pdf).toContain('NF-e 5612');
  });

  it('009 soma IBS e CBS no total: dois totais a pagar', () => {
    const { detail: d, options: o, draft } = draftOf('demo-rd-009');
    const check = entryCheck({ document: d.document, launched: false, draft, orders: d.orders, options: o, shares: {} });
    expect(d.document).toMatchObject({ value: 17574, rtc_in_total: true });
    expect(check.payable_rtc).toEqual({ with_rtc: 17574, without_rtc: 17400 });
  });
});

describe('nota de entrada (ESP-19)', () => {
  it('001 casa com a 0031 pela memória e baixa o saldo pela nota vinculada (D-26); o armazém começa vazio', () => {
    const { detail: d, options: o, draft: initial } = draftOf('demo-rd-001');
    const order = d.orders.find((candidate) => candidate.code === '0031');
    expect(initial.order_uuid).toBe(order?.uuid);
    expect(initial.items.map((item) => [item.product?.name, item.product_origin, item.operation_origin])).toEqual([
      ['Diesel S10', 'memory', 'order'],
      ['Óleo 15W-40', 'memory', 'order'],
    ]);
    expect(initial.items.map((item) => item.warehouse_uuid)).toEqual([null, null]);
    expect(confirm('demo-rd-001', initial).message).toBe(PT.entry.blocks.warehouse.reasonOne);
    const draft = withWarehouses(d, o, initial);
    expect(draft.items[1].warehouse_uuid).toBe('demo-wh-002');
    const result = confirm('demo-rd-001', draft);
    expect(result.body).toMatchObject({ result: 'linked', order_code: '0031' });
    const after = orders.demoEntryOrder(order?.uuid as string);
    expect(after?.lines.map((line) => line.received_quantity)).toEqual([3000, 4]);
    expect(rowOf('demo-rd-001')).toMatchObject({ launch: 'linked', order: { code: '0031', relation: 'linked' } });
    expect(confirm('demo-rd-001', draft).message).toBe(PT.entry.blocks.launched.reason);
  });

  it('002 com preço 3,51% acima pede decisão e, aceito, vincula e baixa o saldo sem alçada (presunção 9)', () => {
    const { detail: d, options: o, draft: initial } = draftOf('demo-rd-002');
    const draft = withWarehouses(d, o, initial);
    expect(confirm('demo-rd-002', draft).message).toBe(PT.entry.blocks.undecided.reasonOne);
    const result = confirm('demo-rd-002', decideAll(draft, 'accept'));
    expect(result.body).toMatchObject({ result: 'linked', order_code: '0031' });
    const order = orders.demoEntryOrder(d.orders[0].uuid);
    expect(order?.lines[0].received_quantity).toBe(2000);
    expect(rowOf('demo-rd-002')).toMatchObject({ launch: 'linked', order: { relation: 'linked' } });
    // A diferença fica registrada: na conferência gravada (decisão "Aceitar") e no histórico, que vincula sem alçada.
    const after = detail('demo-rd-002');
    expect(after.launch_record?.draft.items[0].decision).toBe('accept');
    expect(after.history.map((entry) => entry.kind)).toEqual(expect.arrayContaining(['launched', 'linked']));
    expect(after.history.map((entry) => entry.kind)).not.toContain('approval');
    expect(after.payable).not.toBeNull();
  });

  it('004 acima do saldo: aceito, a linha fecha e o excesso não baixa, sem alçada (presunção 11)', () => {
    const { detail: d, options: o, draft: initial } = draftOf('demo-rd-004');
    const draft = withWarehouses(d, o, initial);
    expect(d.orders.find((candidate) => candidate.uuid === draft.order_uuid)?.code).toBe('0012');
    expect(confirm('demo-rd-004', draft).message).toBe(PT.entry.blocks.undecided.reasonOne);
    expect(confirm('demo-rd-004', decideAll(draft, 'adjust')).message).toBe(PT.entry.blocks.adjust.reasonOne);
    expect(confirm('demo-rd-004', decideAll(draft, 'accept')).body).toMatchObject({ result: 'linked' });
    const npk = orders.demoEntryOrder(draft.order_uuid as string)?.lines[0];
    expect(npk?.received_quantity).toBe(40);
  });

  it('006 sem ordem numa Operação que exige: a mesma frase da tela', () => {
    const { draft, options: o } = draftOf('demo-rd-006');
    expect(draft.order_uuid).toBeNull();
    const operation = o.operations.find((candidate) => candidate.uuid === draft.items[0].operation_uuid);
    expect(operation?.requires_order).toBe(true);
    expect(confirm('demo-rd-006', draft).message).toBe(
      PT.entry.blocks.orderRequired.reason.replace('{operation}', operation?.name as string)
    );
    expect(rowOf('demo-rd-006').launch).toBe('divergent');
  });

  it('003 sem memória: a descrição com 90% ou mais preenche o produto (presunção 23); confirmada, a 005 vem da memória', () => {
    const { detail: d, options: o, draft: initial } = draftOf('demo-rd-003');
    const order = d.orders.find((candidate) => candidate.uuid === initial.order_uuid) ?? null;
    expect(productByDescription(d.document.items[0], productCandidates(o.products, order))?.name).toBe('Ureia 45%');
    expect(initial.items[0]).toMatchObject({ product: { name: 'Ureia 45%' }, product_origin: 'description', operation_origin: 'order' });
    const draft = withWarehouses(d, o, initial);
    expect(confirm('demo-rd-003', draft).body).toMatchObject({ result: 'linked', order_code: '0012-2' });
    expect(detail('demo-rd-003').history.map((entry) => entry.kind)).toContain('memory_learned');
    const next = draftOf('demo-rd-005');
    expect(next.draft.items[0]).toMatchObject({ product: { name: 'Ureia 45%' }, product_origin: 'memory' });
    expect(confirm('demo-rd-005', withWarehouses(next.detail, next.options, next.draft)).body).toMatchObject({
      result: 'linked',
      order_code: '0012-2',
    });
  });

  it('trocar o produto preenchido pela descrição fica "Alterado por você"', () => {
    const { detail: d, options: o, draft } = draftOf('demo-rd-003');
    const other = o.products.find((product) => product.name !== 'Ureia 45%') ?? null;
    const chosen = withProduct(draft, d, o, 'i1', other ? { uuid: other.uuid, name: other.name } : null);
    expect(chosen.items[0].product_origin).toBe('changed');
  });

  it('010 bonificação casa pela Operação e fica fora do valor (Q-27, PR-8)', () => {
    const { detail: d, options: o, draft: initial } = draftOf('demo-rd-010');
    const draft = withWarehouses(d, o, initial);
    const operations = draft.items.map((item) => o.operations.find((candidate) => candidate.uuid === item.operation_uuid)?.generates_financial);
    expect(operations).toEqual([true, false]);
    const check = entryCheck({ document: d.document, launched: false, draft, orders: d.orders, options: o, shares: {} });
    expect(check.value).toBe(890);
    expect(check.problems).toEqual([]);
    expect(confirm('demo-rd-010', draft).body).toMatchObject({ result: 'linked', order_code: '0030' });
  });

  it('008 NFS-e de frete sem ordem: despesa direta com o rateio dos padrões', () => {
    const { detail: d, options: o, draft } = draftOf('demo-rd-008');
    expect(draft.order_uuid).toBeNull();
    const shares = call('post', `${BASE}/demo-rd-008/shares`, {
      items: draft.items.map((item) => ({ key: item.key, operation_uuid: item.operation_uuid, product: item.product?.name ?? null })),
    }).body as Record<string, unknown[]>;
    expect(shares.i1.length).toBeGreaterThan(0);
    const check = entryCheck({ document: d.document, launched: false, draft, orders: d.orders, options: o, shares: shares as never });
    expect(check.items[0].destination).toBe('expense');
    expect(check.totals.apportioned).toBe(2400);
    expect(confirm('demo-rd-008', draft).body).toMatchObject({ result: 'launched', order_code: null });
    expect(rowOf('demo-rd-008').launch).toBe('launched');
  });

  it('rascunho guarda a conferência e põe o documento em conferência', () => {
    const { draft } = draftOf('demo-rd-009');
    call('post', `${BASE}/demo-rd-009/draft`, { draft, author });
    expect(rowOf('demo-rd-009').launch).toBe('draft');
    expect(detail('demo-rd-009').draft).not.toBeNull();
  });
});
