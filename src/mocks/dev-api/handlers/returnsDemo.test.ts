// Devolução a partir do documento no simulador (onda F8 da fila fiscal, 03/12/2026; não portar): ESP-16, com a
// nota de entrada e a NF-e emitida como origem, a mesma frase da tela (`returnBalance`) e o envio da F6. Fictício.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { languageFiscalReturn as PT } from '@/constants/languages/languagePtBr/languageFiscalReturn';
import { languageNfeEmission } from '@/constants/languages/languagePtBr/languageNfeEmission';

import type { NfeDetail, NfeRow } from '@/pages/Fiscal/prototype/nfeService';
import type { ReceivedDocumentRow, ReceivedList } from '@/pages/Fiscal/prototype/receivedDocumentsService';
import type { ReturnSource, ReturnView } from '@/pages/Fiscal/prototype/returnService';

import type { MockRequest, MockResult, MockRoute } from '../index';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

type ReturnsModule = typeof import('./returnsDemo');
type DocsModule = typeof import('./receivedDocumentsDemo');
type NfeModule = typeof import('./nfeDemo');
let returns: ReturnsModule;
let docs: DocsModule;
let nfe: NfeModule;

beforeEach(async () => {
  vi.resetModules();
  docs = await import('./receivedDocumentsDemo');
  nfe = await import('./nfeDemo');
  returns = await import('./returnsDemo');
});

function callOn(routes: MockRoute[], method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}): MockResult {
  const route = routes.find((candidate) => candidate.method === method && candidate.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  return route.handler({ method, path, params, body, match: path.match(route.pattern) as RegExpMatchArray, header: () => undefined });
}

const author = { name: 'Helena Prado' };
const source = (kind: 'entry' | 'sale', uuid: string) =>
  callOn(returns.returnsDemoRoutes, 'get', '/prototype/returns/source', null, { kind, uuid }).body as ReturnSource;
const emit = (body: Record<string, unknown>) => callOn(returns.returnsDemoRoutes, 'post', '/prototype/returns', { author, ...body });
const view = (uuid: string) => callOn(returns.returnsDemoRoutes, 'get', `/prototype/returns/${uuid}`).body as ReturnView;
const cancel = (uuid: string, reason: string, canCancel = true) =>
  callOn(returns.returnsDemoRoutes, 'post', `/prototype/returns/${uuid}/cancel`, { reason, author, can_cancel: canCancel });
const docRow = (uuid: string) =>
  (callOn(docs.receivedDocumentsDemoRoutes, 'get', '/prototype/received-documents', null, { view: 'all' }).body as ReceivedList).rows.find(
    (row) => row.uuid === uuid
  ) as ReceivedDocumentRow;
const nfeRows = () => callOn(nfe.nfeDemoRoutes, 'get', '/prototype/nfe', null, { per_page: 100 }).body as NfeRow[];
const nfeByNumber = (number: number) => nfeRows().find((row) => row.number === number && !row.return_path) as NfeRow;
const nfeDetail = (uuid: string) => callOn(nfe.nfeDemoRoutes, 'get', `/prototype/nfe/${uuid}`).body as NfeDetail;

/** A devolução de compra pronta: 10 das 50 unidades do herbicida da NF-e 30144. */
function entryReturn(quantity: number, extra: Record<string, unknown> = {}) {
  const src = source('entry', 'demo-rd-012');
  return emit({
    kind: 'entry',
    source_uuid: 'demo-rd-012',
    operation_uuid: src.default_operation_uuid,
    quantities: { i1: quantity },
    partner_uuid: src.source.partner.uuid,
    partner_reason: '',
    can_change_partner: false,
    reason: 'Produto entregue em excesso.',
    notes: '',
    freight: 'issuer',
    ...extra,
  });
}

describe('devolução de compra (ESP-16)', () => {
  it('a origem traz o saldo, só as Operações que desfazem e o emissor da fazenda', () => {
    const src = source('entry', 'demo-rd-012');
    expect(src.source).toMatchObject({ label: 'NF-e 30144 · Série 1', state: 'active', partner: { name: 'Campo Forte Fertilizantes', uf: 'GO' } });
    expect(src.items[0]).toMatchObject({ description: 'Herbicida pré-emergente', quantity: 50, returned: 0, unit: 'UN' });
    expect(src.operations.length).toBeGreaterThan(0);
    expect(src.operations.every((operation) => /devolu/i.test(operation.name))).toBe(true);
    expect(src.operations.find((operation) => operation.uuid === src.default_operation_uuid)?.cfop).toMatch(/^52/);
    expect(src.issuer).toMatchObject({ uf: 'GO', environment: 'homologacao' });
    expect(docRow('demo-rd-012').returnable).toBe(true);
    // A entrega futura e a remessa não têm devolução pelo Tipo.
    expect(docRow('demo-rd-013').returnable).toBe(false);
    expect(docRow('demo-rd-014').returnable).toBe(false);
  });

  it('devolve 10 das 50 com os impostos na proporção e o envio da F6', () => {
    const created = entryReturn(10).body as ReturnView;
    expect(created).toMatchObject({ status: 'processing', transmission: 'sending' });
    expect(created.totals).toEqual({ products: 12400, icms: 868, ipi: 620, pis: 204.6, cofins: 942.4, total: 13020 });
    returns.finishReturnsDemoTransmissions();
    expect(view(created.uuid)).toMatchObject({ status: 'authorized', authorization: { environment: 'homologacao' } });
    const src = source('entry', 'demo-rd-012');
    expect(src.items[0]).toMatchObject({ returned: 10 });
    expect(src.returns.map((item) => item.uuid)).toEqual([created.uuid]);
    // Entra na lista de NF-e e abre na tela da devolução (29/12/2026: na própria devolução gravada).
    expect(nfeRows().find((row) => row.uuid === created.uuid)?.return_path).toBe(
      `/administrativo/doc-fiscal/demo-rd-012/devolver?devolucao=${created.uuid}`
    );
  });

  it('gravada em digitação reserva o saldo, sem número; editar não conta a própria reserva; transmitir numera', () => {
    const draft = entryReturn(30, { draft: true }).body as ReturnView;
    expect(draft).toMatchObject({ status: 'draft', number: null, effects: [] });
    expect(source('entry', 'demo-rd-012').items[0].returned).toBe(30);
    expect(entryReturn(25).message).toBe(
      PT.blocks.overBalance.reason.replace('{item}', 'Herbicida pré-emergente').replace('{balance}', '20').replace('{unit}', 'UN')
    );
    const own = callOn(returns.returnsDemoRoutes, 'get', '/prototype/returns/source', null, {
      kind: 'entry',
      uuid: 'demo-rd-012',
      return_uuid: draft.uuid,
    }).body as ReturnSource;
    expect(own.items[0].returned).toBe(0);
    const put = (quantity: number) =>
      callOn(returns.returnsDemoRoutes, 'put', `/prototype/returns/${draft.uuid}`, {
        quantities: { i1: quantity },
        reason: 'Quantidade revista.',
        notes: '',
        freight: 'issuer',
      });
    expect(put(51).status).toBe(422);
    expect(put(40).body).toMatchObject({ uuid: draft.uuid, status: 'draft', reason: 'Quantidade revista.' });
    const sent = callOn(returns.returnsDemoRoutes, 'post', `/prototype/returns/${draft.uuid}/transmit`).body as ReturnView;
    expect(sent.status).toBe('processing');
    expect(sent.number).not.toBeNull();
    // Enviada, não muda mais.
    expect(put(10).message).toBe(PT.errors.notDraft);
  });

  it('a prévia do rascunho é o que a autorização faz; o cancelamento desfaz e o título volta (29/12/2026)', () => {
    const draft = entryReturn(10, { draft: true }).body as ReturnView;
    const preview = draft.effects_preview;
    expect(preview).toMatchObject({ stock_items: 1, title_label: expect.any(String) });
    expect((preview?.compensation_amount ?? 0) + (preview?.credit?.amount ?? 0)).toBe(13020);
    callOn(returns.returnsDemoRoutes, 'post', `/prototype/returns/${draft.uuid}/transmit`);
    returns.finishReturnsDemoTransmissions();
    const done = view(draft.uuid);
    expect(done.effects_preview).toBeNull();
    expect(done.effects[0]).toMatchObject({ kind: 'stock_out', quantity: 10, reversed: false });
    const compensated = done.effects.filter((effect) => effect.kind === 'payable_compensation');
    expect(compensated.reduce((sum, effect) => sum + (effect.amount ?? 0), 0)).toBeCloseTo(preview?.compensation_amount ?? 0, 2);
    // A devolução seguinte já encontra o título menor: tudo devolvido não compensa mais que o saldo.
    const rest = entryReturn(40, { draft: true }).body as ReturnView;
    const cancelled = cancel(draft.uuid, 'Devolução registrada em duplicidade.').body as ReturnView;
    expect(cancelled.effects.every((effect) => effect.reversed)).toBe(true);
    expect(view(rest.uuid).effects_preview?.compensation_amount ?? 0).toBeGreaterThanOrEqual(
      rest.effects_preview?.compensation_amount ?? 0
    );
  });

  it('acima do saldo é recusada com a frase da tela', () => {
    entryReturn(10);
    returns.finishReturnsDemoTransmissions();
    expect(entryReturn(45).message).toBe(
      PT.blocks.overBalance.reason.replace('{item}', 'Herbicida pré-emergente').replace('{balance}', '40').replace('{unit}', 'UN')
    );
  });

  it('cancelar a devolução devolve o saldo; tudo devolvido, a nota deixa de oferecer "Devolver"', () => {
    const created = entryReturn(50).body as ReturnView;
    expect(cancel(created.uuid, 'Erro de digitação.').message).toBe(PT.errors.notAuthorized);
    returns.finishReturnsDemoTransmissions();
    expect(docRow('demo-rd-012').returnable).toBe(false);
    expect(entryReturn(1).message).toBe(PT.blocks.exhausted.reason);
    // Sem `nfe_edit` (07/12/2026), o cancelamento é recusado e o saldo fica como está.
    expect(cancel(created.uuid, 'Devolução registrada em duplicidade.', false).message).toBe(PT.errors.cancelPermission);
    expect(view(created.uuid).status).toBe('authorized');
    expect(cancel(created.uuid, 'curto').message).toBe(languageNfeEmission.events.errors.reasonMin.replace('{min}', '15'));
    const cancelled = cancel(created.uuid, 'Devolução registrada em duplicidade.').body as ReturnView;
    expect(cancelled).toMatchObject({ status: 'cancelled', cancellation: { by: author.name } });
    expect(source('entry', 'demo-rd-012').items[0].returned).toBe(0);
    expect(docRow('demo-rd-012').returnable).toBe(true);
  });

  it('troca de parceiro só com permissão e motivo; Operação que não desfaz é recusada', () => {
    expect(entryReturn(5, { partner_uuid: 'demo-prov-agrovale' }).message).toBe(PT.blocks.partnerPermission.reason);
    // 29/12/2026 (front oficial): o motivo da troca passa a ter de 15 a 255 caracteres; antes só não podia ser vazio.
    const partnerReason = PT.blocks.partnerReason.reason.replace('{min}', '15').replace('{max}', '255');
    const change = { partner_uuid: 'demo-prov-agrovale', can_change_partner: true };
    expect(entryReturn(5, change).message).toBe(partnerReason);
    expect(entryReturn(5, { ...change, partner_reason: 'curto' }).message).toBe(partnerReason);
    const moved = entryReturn(5, {
      partner_uuid: 'demo-prov-agrovale',
      can_change_partner: true,
      partner_reason: 'A devolução vai para o fornecedor que intermediou.',
    }).body as ReturnView;
    expect(moved).toMatchObject({ partner: { name: 'AgroVale Distribuidora' }, partner_reason: expect.stringContaining('fornecedor') });
    expect(entryReturn(5, { operation_uuid: 'demo-op-003' }).message).toMatch(/não desfaz/);
  });

  it('o motivo da devolução é opcional e vai para a nota só quando preenchido (presunção 19, 04/12/2026)', () => {
    const blank = entryReturn(5, { reason: '' });
    expect(blank.status).toBe(201);
    expect((blank.body as ReturnView).reason).toBe('');
    expect(entryReturn(5, { reason: 'x'.repeat(256) }).message).toBe(
      PT.blocks.reasonLength.reason.replace('{max}', '255')
    );
  });
});

describe('devolução de venda (ESP-16)', () => {
  it('a NF-e 1247 autorizada oferece "Devolver"; a 1245 cancelada, não', () => {
    const authorized = nfeByNumber(1247);
    const cancelled = nfeByNumber(1245);
    expect(nfeDetail(authorized.uuid).returnable).toBe(true);
    expect(nfeDetail(cancelled.uuid).returnable).toBe(false);
    const src = source('sale', cancelled.uuid);
    expect(src.source.state).toBe('cancelled');
    expect(
      emit({
        kind: 'sale',
        source_uuid: cancelled.uuid,
        operation_uuid: src.operations[0]?.uuid ?? null,
        quantities: { [src.items[0].key]: 100 },
        partner_uuid: src.source.partner.uuid,
        partner_reason: '',
        can_change_partner: false,
        reason: 'Teste.',
        notes: '',
        freight: 'none',
      }).message
    ).toBe(PT.blocks.cancelled.reason);
  });

  it('devolve parte da venda com a Operação de devolução de venda e o CFOP de entrada', () => {
    const authorized = nfeByNumber(1247);
    const src = source('sale', authorized.uuid);
    expect(src.source).toMatchObject({ state: 'active', partner: { uf: 'GO' } });
    expect(src.operations.length).toBeGreaterThan(0);
    const operation = src.operations[0];
    expect(operation.cfop).toMatch(/^2/);
    const created = emit({
      kind: 'sale',
      source_uuid: authorized.uuid,
      operation_uuid: operation.uuid,
      quantities: { [src.items[0].key]: 5000 },
      partner_uuid: src.source.partner.uuid,
      partner_reason: '',
      can_change_partner: false,
      reason: 'Carga recusada por umidade.',
      notes: '',
      freight: 'recipient',
    }).body as ReturnView;
    expect(created.number).toBe(1249);
    expect(created.lines[0]).toMatchObject({ quantity: 5000, value: 10900 });
    returns.finishReturnsDemoTransmissions();
    expect(source('sale', authorized.uuid).items[0].returned).toBe(5000);
  });
});
