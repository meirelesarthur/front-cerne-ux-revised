// Simulador das NFe Emitidas (onda F6 da fila fiscal, 03/12/2026; não portar): ESP-15 (emissão), ESP-17 (eventos e
// inutilização) e a recusa da transmissão com a mesma frase da pré-validação da tela (critério geral 11).
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { languageFiscalKit as KIT } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageNfeEmission as PT } from '@/constants/languages/languagePtBr/languageNfeEmission';
import { languageOperationFiscal } from '@/constants/languages/languagePtBr/languageOperationFiscal';
import { languageProductFiscal } from '@/constants/languages/languagePtBr/languageProductFiscal';

import type { ComplementarySaved, ComplementarySource } from '@/@types/v2/ComplementaryNfe';

import { danfeHtml, nfeXml } from '@/pages/Fiscal/NfeEmitidas/prototype/nfeFiles';
import { nfeCheck, nfeIssueText } from '@/pages/Fiscal/prototype/nfeCheck';
import type {
  NfeDetail,
  NfeDraft,
  NfeOptions,
  NfeResolved,
  NfeRow,
  NfeVoidContext,
} from '@/pages/Fiscal/prototype/nfeService';
import { EMPTY_NFE_DRAFT } from '@/pages/Fiscal/prototype/nfeService';

import type { MockRequest, MockResult } from '../index';
import { demoNfeIssuer, resetIssuersDemo } from './issuersDemo';
import {
  DEMO_NFE_ISSUER,
  DEMO_NFE_RECIPIENT,
  demoIncomeApportionment,
  finishNfeDemoTransmissions,
  nfeDemoRoutes,
  resetNfeDemo,
} from './nfeDemo';
import { resetOperationFiscalDemo } from './operationFiscalDemo';
import { productFiscalDemoRoutes, resetProductFiscalDemo } from './productFiscalDemo';

// As Operações do pacote padrão (soja, armazém, máquina usada) só existem com o protótipo fiscal ligado.
vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

const SOJA = '0f4d0000-0000-4000-8000-000000000001';
const MILHO = '0f4d0000-0000-4000-8000-000000000002';
const PULVERIZADOR = '0f4d0000-0000-4000-8000-000000000005';
const LABELS = {
  productField: languageProductFiscal.fields,
  taxField: languageOperationFiscal.taxFields,
  apportionment: KIT.apportionment.errors,
};

function call(
  method: MockRequest['method'],
  path: string,
  body: unknown = null,
  params: Record<string, unknown> = {}
): MockResult {
  const route = nfeDemoRoutes.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  const match = path.match(route.pattern) as RegExpMatchArray;
  return route.handler({ method, path, params, body, match, header: () => undefined });
}

function productCall(
  method: MockRequest['method'],
  path: string,
  body: unknown = null
): MockResult {
  const route = productFiscalDemoRoutes.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  return route.handler({
    method,
    path,
    params: {},
    body,
    match: path.match(route.pattern) as RegExpMatchArray,
    header: () => undefined,
  });
}

const author = { name: 'Helena Prado' };
const list = (params: Record<string, unknown> = {}) =>
  call('get', '/prototype/nfe', null, params).body as NfeRow[];
const detail = (uuid: string) => call('get', `/prototype/nfe/${uuid}`).body as NfeDetail;
const resolve = (draft: NfeDraft) =>
  call('post', '/prototype/nfe/resolve', { draft }).body as NfeResolved;
const create = (draft: NfeDraft) =>
  call('post', '/prototype/nfe', { draft, author }).body as NfeDetail;
const byNumber = (number: number) =>
  detail(list().find((r) => r.number === number)?.uuid as string);
const drafts = () => list({ status: 'draft' }).map((r) => detail(r.uuid));

function transmit(uuid: string, draft?: NfeDraft) {
  const result = call('post', `/prototype/nfe/${uuid}/transmit`, {
    draft: draft ?? detail(uuid).draft,
    author,
  });
  finishNfeDemoTransmissions();
  return result;
}

// 29/12/2026 (front oficial): a forma de pagamento passou a ser obrigatória para emitir.
const draft = (patch: Partial<NfeDraft>): NfeDraft => ({
  ...EMPTY_NFE_DRAFT,
  payment_type: '15',
  financial: { ...EMPTY_NFE_DRAFT.financial },
  ...patch,
});

beforeEach(() => {
  resetNfeDemo();
  resetIssuersDemo();
  resetOperationFiscalDemo();
  resetProductFiscalDemo();
});

describe('opções e emissor padrão (ESP-15, regra 9 e aceite 5)', () => {
  it('traz só Operações de saída (sem devoluções) e o emissor padrão de quem emite', () => {
    const options = call('get', '/prototype/nfe/options').body as NfeOptions;
    expect(options.default_issuer_uuid).toBe(DEMO_NFE_ISSUER.TO);
    expect(options.operations.map((o) => o.name)).toContain('Venda de soja — Tocantins');
    expect(options.operations.some((o) => o.intent_group === 'devolucoes')).toBe(false);
    expect(options.recipients.find((r) => r.uuid === DEMO_NFE_RECIPIENT.exterior)?.foreign).toBe(
      true
    );
  });

  it('sem emissor no rascunho, resolve com o padrão: inscrição, série e próximo número vêm dele', () => {
    const resolved = resolve(
      draft({ operation_uuid: 'demo-op-017', recipient_uuid: DEMO_NFE_RECIPIENT.cerealista })
    );
    expect(resolved.issuer).toMatchObject({
      uuid: DEMO_NFE_ISSUER.TO,
      state_registration: '290000012',
      series: 1,
      next_number: 1249,
      is_default: true,
    });
  });
});

describe('cenário pelo destino e origem dos valores (ESP-15, aceites 1 e 2)', () => {
  it('cliente de outro estado: CFOP de fora da Operação, sem a pessoa escolher', () => {
    const d1 = drafts().find(
      (d) =>
        d.resolved.recipient?.uuid === DEMO_NFE_RECIPIENT.valeVerde &&
        d.resolved.issuer?.uf === 'TO'
    ) as NfeDetail;
    expect(d1.resolved.scope).toBe('fora');
    expect(d1.resolved.items[0].cfop).toMatchObject({ value: '6101', origin: 'operation' });
  });

  // 29/12/2026 (front oficial): a exceção fiscal deixou de entrar na tributação do item; substitui a regra de 07/12/2026.
  it('dentro do estado: 5101; a exceção fiscal cadastrada não entra mais na nota', () => {
    const resolved = resolve(
      draft({
        operation_uuid: 'demo-op-017',
        recipient_uuid: DEMO_NFE_RECIPIENT.cerealista,
        items: [{ key: 'a', product_uuid: SOJA, quantity: 100, unit_price: 2, overrides: {} }],
      })
    );
    const item = resolved.items[0];
    expect(item.cfop.value).toBe('5101');
    expect(item.taxes.find((t) => t.field === 'icms_rate')).toMatchObject({
      origin: 'operation',
      uf: 'TO',
    });
    // "Diferimento do ICMS — soja em grão (TO)" continua cadastrada, mas o CST vem da Operação.
    expect(item.taxes.map((t) => String(t.origin))).not.toContain('exception');
    expect(item.taxes.find((t) => t.field === 'icms_cst')?.origin).toBe('operation');
  });

  it('valor alterado na nota vence o da Operação, e "Restaurar" devolve o da Operação', () => {
    const by = { name: 'Helena Prado', at: '2026-12-07T10:00:00.000Z' };
    const resolved = resolve(
      draft({
        operation_uuid: 'demo-op-017',
        recipient_uuid: DEMO_NFE_RECIPIENT.cerealista,
        items: [
          {
            key: 'a',
            product_uuid: SOJA,
            quantity: 100,
            unit_price: 2,
            overrides: { icms_cst: { value: '51', reason: 'Pedido do contador.', by } },
          },
        ],
      })
    );
    // Sem a exceção, a Operação resolve 00: o valor alterado do teste passa a ser outro (51).
    expect(resolved.items[0].taxes.find((t) => t.field === 'icms_cst')).toMatchObject({
      value: '51',
      resolved: '00',
      origin: 'changed',
      resolved_origin: 'operation',
    });
  });
});

describe('regras do front oficial (29/12/2026)', () => {
  const soja = { key: 'a', product_uuid: SOJA, quantity: 100, unit_price: 20, overrides: {} };
  const sale = (patch: Partial<NfeDraft> = {}) =>
    draft({ operation_uuid: 'demo-op-017', recipient_uuid: DEMO_NFE_RECIPIENT.cerealista, items: [soja], ...patch });

  it('total a receber: em 2026 é o total da nota; a partir de 01/03/2027, IBS e CBS somam e as parcelas acompanham', () => {
    const now = resolve(sale({ departure_date: '2026-12-29' }));
    expect(now.totals.payable).toBe(now.totals.total);
    // Janeiro e fevereiro de 2027 ainda seguem a regra de 2026, como no oficial.
    const february = resolve(sale({ departure_date: '2027-02-28' }));
    expect(february.totals.payable).toBe(february.totals.total);
    const next = resolve(sale({ departure_date: '2027-03-01' }));
    expect(next.totals.payable).toBeCloseTo(next.totals.total + (next.totals.ibs ?? 0) + (next.totals.cbs ?? 0), 2);
    expect(next.financial.installments.reduce((sum, i) => sum + i.value, 0)).toBeCloseTo(next.totals.payable as number, 2);
  });

  it('sem forma de pagamento a nota não é emitida, com a mesma frase na tela e na transmissão', () => {
    const note = create(sale({ payment_type: null }));
    const issue = nfeCheck(note.resolved, LABELS).find((i) => i.code === 'payment_missing');
    expect(issue?.blocking).toBe(true);
    const result = transmit(note.uuid);
    expect(result.status).toBe(422);
    expect(result.message).toBe(nfeIssueText(issue as never, PT));
  });

  it('a origem que já gerou financeiro trava o da nota: autoriza sem título', () => {
    const note = create(
      sale({ source: { kind: 'stock_writeoff', uuid: 'b-1', code: '12', financial_locked: true } })
    );
    expect(note.resolved.financial.generates).toBe(false);
    transmit(note.uuid);
    expect(detail(note.uuid)).toMatchObject({ status: 'authorized', receivable: null });
  });

  it('a Venda entrega cliente, itens e a Operação do Pedido como sugestão', () => {
    const handoff = call('get', '/sales/0b720000-0000-4000-8000-000000000001/nfe-draft').body as Record<string, any>;
    expect(handoff.sale.uuid).toBe('0b720000-0000-4000-8000-000000000001');
    expect(handoff.client?.uuid).toMatch(/^demo-cli-/);
    expect(handoff.items.length).toBeGreaterThan(0);
    // O cliente da venda existe entre os destinatários da nota.
    const options = call('get', '/prototype/nfe/options').body as NfeOptions;
    expect(options.recipients.some((r) => r.uuid === handoff.client.uuid)).toBe(true);
  });
});

describe('nota complementar (29/12/2026, front oficial)', () => {
  const sourceOf = (uuid: string) =>
    call('get', `/prototype/complements/sources/nfe/${uuid}`).body as ComplementarySource;
  const post = (body: Record<string, unknown>) => call('post', '/prototype/complements', { author, ...body });

  it('só a nota autorizada é complementada; a cancelada é recusada com o motivo', () => {
    const cancelled = byNumber(1245);
    expect(sourceOf(cancelled.uuid)).toMatchObject({
      can_complement: false,
      block: { code: 'complement.source_cancelled' },
    });
    expect(byNumber(1247).complementable).toBe(true);
    expect(cancelled.complementable).toBe(false);
  });

  it('preço: grava a diferença, transmite como NF-e e não aceita complementar a complementar', () => {
    const origin = byNumber(1247);
    const source = sourceOf(origin.uuid);
    const line = source.lines[0];
    const body = { source_uuid: origin.uuid, mode: 'price', lines: [{ source_line_uuid: line.uuid, difference: 500 }] };
    const reduced = post({ ...body, lines: [{ source_line_uuid: line.uuid, difference: -1 }] });
    expect(reduced.status).toBe(422);
    expect((reduced.meta as { problems: { code: string }[] }).problems[0].code).toBe('complement.reduction');
    const saved = post(body).body as ComplementarySaved;
    expect(saved).toMatchObject({ state: 'draft', finnfe: 2, ref_nfe: origin.authorization?.access_key });
    expect(saved.totals.total).toBe(500);
    expect(sourceOf(origin.uuid).complements.map((c) => c.uuid)).toEqual([saved.nfe_uuid]);
    // Até autorizar, a lista abre a tela da complementar.
    expect(list().find((r) => r.uuid === saved.nfe_uuid)?.return_path).toContain(`/complementar?nota=${saved.nfe_uuid}`);
    expect(transmit(saved.nfe_uuid).status).toBeUndefined();
    const done = detail(saved.nfe_uuid);
    expect(done.status).toBe('authorized');
    expect(done.resolved.totals.total).toBe(500);
    expect(done).toMatchObject({ complementable: false, returnable: false });
    expect(sourceOf(saved.nfe_uuid).block?.code).toBe('complement.source_is_complement');
    expect(list().find((r) => r.uuid === saved.nfe_uuid)?.return_path).toBeUndefined();
  });

  it('só imposto: não gera título a receber', () => {
    const origin = byNumber(1247);
    const line = sourceOf(origin.uuid).lines[0];
    const saved = post({
      source_uuid: origin.uuid,
      mode: 'tax',
      lines: [{ source_line_uuid: line.uuid, icms_base: 1000, icms_amount: 120 }],
    }).body as ComplementarySaved;
    expect(saved).toMatchObject({ generates_financial: false, totals: { products: 0, icms_base: 1000, icms: 120 } });
    transmit(saved.nfe_uuid);
    expect(detail(saved.nfe_uuid)).toMatchObject({ status: 'authorized', receivable: null });
  });
});

describe('pré-validação = recusa da transmissão (ESP-15, aceites 3, 6 e 7; H-05)', () => {
  it('aponta os três erros plantados antes da transmissão, e a transmissão recusa com a mesma frase', () => {
    const planted = drafts().find(
      (d) => d.resolved.recipient?.uuid === DEMO_NFE_RECIPIENT.serraAzul
    ) as NfeDetail;
    const issues = nfeCheck(planted.resolved, LABELS);
    const codes = issues.filter((i) => i.blocking).map((i) => i.code);
    expect(codes).toEqual(
      expect.arrayContaining(['product_incomplete', 'recipient_ie_invalid', 'cfop_scope'])
    );
    const result = transmit(planted.uuid);
    expect(result.status).toBe(422);
    expect(result.message).toBe(nfeIssueText(issues.filter((i) => i.blocking)[0], PT));
    expect(detail(planted.uuid).status).toBe('draft');
  });

  it('impacto de salvar o produto (C-03): conta as notas ainda editáveis que levam o produto', () => {
    list();
    const milho = productCall('get', `/prototype/products/${MILHO}/fiscal`).body as {
      draft_invoices: number;
    };
    const editable = list().filter((r) => r.status === 'draft' || r.status === 'rejected');
    const withMilho = editable.filter((r) =>
      detail(r.uuid).draft.items.some((i) => i.product_uuid === MILHO)
    );
    expect(milho.draft_invoices).toBe(withMilho.length);
    expect(milho.draft_invoices).toBeGreaterThan(0);
  });

  it('produto de tipo que a Operação não aceita fica apontado', () => {
    const resolved = resolve(
      draft({
        operation_uuid: 'demo-op-017',
        recipient_uuid: DEMO_NFE_RECIPIENT.cerealista,
        items: [
          { key: 'p', product_uuid: PULVERIZADOR, quantity: 1, unit_price: 85000, overrides: {} },
        ],
      })
    );
    expect(resolved.items[0].accepted).toBe(false);
    expect(nfeCheck(resolved, LABELS).some((i) => i.code === 'product_not_accepted')).toBe(true);
  });

  it('completar o NCM do milho no produto (painel lateral) libera a nota rejeitada, que autoriza com o mesmo número', () => {
    const rejected = byNumber(1248);
    expect(rejected.resolved.items[0].fiscal_missing_fields).toContain('ncm');
    const path = `/prototype/products/${MILHO}/fiscal`;
    const current = productCall('get', path).body as { fiscal: Record<string, unknown> };
    const saved = productCall('put', path, {
      fiscal: { ...current.fiscal, ncm: '1005.90.10' },
      reason: 'NCM conferido com o contador.',
      effective_from: null,
    });
    expect(saved.status).toBeUndefined();
    call('post', `/prototype/nfe/${rejected.uuid}/origin-fixed`, {
      product_uuid: MILHO,
      reason: 'NCM conferido com o contador.',
      author,
    });
    expect(nfeCheck(detail(rejected.uuid).resolved, LABELS).filter((i) => i.blocking)).toEqual([]);
    transmit(rejected.uuid);
    const done = detail(rejected.uuid);
    expect(done.status).toBe('authorized');
    expect(done.authorization?.number).toBe(1248);
    expect(done.history.map((h) => h.kind)).toContain('origin_fixed');
  });
});

describe('transmissão e financeiro (ESP-15, aceite 4; regras 11 e 13)', () => {
  it('soja para Goiás: autoriza com o próximo número e cria o título a receber', () => {
    const d1 = drafts().find(
      (d) =>
        d.resolved.recipient?.uuid === DEMO_NFE_RECIPIENT.valeVerde &&
        d.resolved.issuer?.uf === 'TO'
    ) as NfeDetail;
    const result = call('post', `/prototype/nfe/${d1.uuid}/transmit`, { draft: d1.draft, author });
    expect((result.body as NfeDetail).status).toBe('processing');
    expect((result.body as NfeDetail).transmission).toBe('sending');
    finishNfeDemoTransmissions();
    const done = detail(d1.uuid);
    expect(done.status).toBe('authorized');
    expect(done.authorization?.number).toBe(1249);
    expect(done.authorization?.access_key).toMatch(/^\d{44}$/);
    expect(done.receivable?.total).toBe(66000);
    expect(done.history.map((h) => h.kind)).toEqual(
      expect.arrayContaining(['transmitted', 'authorized'])
    );
  });

  it('Operação que não gera financeiro autoriza sem título', () => {
    const note = create(
      draft({
        operation_uuid: 'demo-op-019',
        recipient_uuid: DEMO_NFE_RECIPIENT.armazem,
        items: [{ key: 'r', product_uuid: SOJA, quantity: 1000, unit_price: 2, overrides: {} }],
      })
    );
    expect(note.resolved.financial.generates).toBe(false);
    transmit(note.uuid);
    const done = detail(note.uuid);
    expect(done.status).toBe('authorized');
    expect(done.receivable).toBeNull();
  });

  it('emissor de Goiás: SEFAZ fora do ar na primeira vez (nota salva), autoriza em homologação na segunda', () => {
    const d4 = drafts().find((d) => d.resolved.issuer?.uuid === DEMO_NFE_ISSUER.GO) as NfeDetail;
    expect(demoNfeIssuer(DEMO_NFE_ISSUER.GO)?.has_test_invoice).toBe(false);
    transmit(d4.uuid);
    const first = detail(d4.uuid);
    expect(first.status).toBe('draft');
    expect(first.unavailable?.code).toBe('108');
    transmit(d4.uuid);
    const second = detail(d4.uuid);
    expect(second.status).toBe('authorized');
    expect(second.authorization?.environment).toBe('homologacao');
    // A primeira nota autorizada em homologação vira a nota de teste do emissor (libera "Ativar produção").
    expect(demoNfeIssuer(DEMO_NFE_ISSUER.GO)?.has_test_invoice).toBe(true);
  });

  it('venda: rateio sem categoria financeira é aviso e não impede a emissão (07/12/2026; substitui a presunção 12)', () => {
    const farm = demoNfeIssuer(DEMO_NFE_ISSUER.TO)?.farm_uuid ?? null;
    const note = create(
      draft({
        operation_uuid: 'demo-op-017',
        recipient_uuid: DEMO_NFE_RECIPIENT.planalto,
        items: [{ key: 'g', product_uuid: SOJA, quantity: 1000, unit_price: 2, overrides: {} }],
        // A pessoa tirou a categoria da linha.
        financial: {
          ...EMPTY_NFE_DRAFT.financial,
          apportionment: demoIncomeApportionment(farm, 2000, null),
        },
      })
    );
    expect(note.resolved.financial.generates).toBe(true);
    expect(note.resolved.financial.apportionment.every((row) => row.category === null)).toBe(true);
    expect(note.resolved.financial.apportionment_problem).toBeNull();
    const warning = nfeCheck(note.resolved, LABELS).find((i) => i.code === 'apportionment_category');
    expect(warning).toMatchObject({ blocking: false, group: 'financial' });
    // A transmissão não é recusada pelo rateio: a nota segue para a SEFAZ (que rejeita este cliente pela inscrição).
    transmit(note.uuid);
    expect(detail(note.uuid).status).toBe('rejected');
  });

  it('venda: o rateio que nasce traz a categoria financeira da Operação, com a origem "Da Operação"', () => {
    const resolved = resolve(
      draft({
        operation_uuid: 'demo-op-017',
        recipient_uuid: DEMO_NFE_RECIPIENT.cerealista,
        items: [{ key: 'g', product_uuid: SOJA, quantity: 1000, unit_price: 2, overrides: {} }],
      })
    );
    const rows = resolved.financial.apportionment;
    expect(rows.length).toBeGreaterThan(0);
    // Com categoria na Operação, toda linha nasce com ela e com a origem; sem categoria na Operação, nasce sem as duas.
    expect(rows.every((row) => (row.category ? row.origin === 'operation' : row.origin === null))).toBe(true);
  });

  it('inscrição que a SEFAZ não encontra: rejeitada com a causa e o caminho para o campo', () => {
    const farm = demoNfeIssuer(DEMO_NFE_ISSUER.TO)?.farm_uuid ?? null;
    const note = create(
      draft({
        operation_uuid: 'demo-op-017',
        recipient_uuid: DEMO_NFE_RECIPIENT.planalto,
        items: [{ key: 'g', product_uuid: SOJA, quantity: 1000, unit_price: 2, overrides: {} }],
        // A pessoa escolheu a categoria (presunção 12).
        financial: {
          ...EMPTY_NFE_DRAFT.financial,
          apportionment: demoIncomeApportionment(farm, 2000, 'demo-fc-011'),
        },
      })
    );
    transmit(note.uuid);
    const done = detail(note.uuid);
    expect(done.status).toBe('rejected');
    expect(done.rejection).toMatchObject({
      code: '233',
      reason: 'recipient_ie',
      target: { kind: 'field', field: 'state_registration' },
    });
  });

  it('nota autorizada não muda depois (ESP-09, aceite 5): a resolução fica congelada', () => {
    const a2 = byNumber(1246);
    expect(a2.status).toBe('authorized');
    expect(a2.resolved.on).toBe('2026-11-25');
  });
});

describe('eventos (ESP-17)', () => {
  it('cancelamento: motivo de 15 a 255 caracteres; cancela o título', () => {
    const a1 = byNumber(1247);
    const short = call('post', `/prototype/nfe/${a1.uuid}/cancel`, { reason: 'curto', author });
    expect(short.status).toBe(422);
    expect(short.message).toBe(PT.events.errors.reasonMin.replace('{min}', '15'));
    const ok = call('post', `/prototype/nfe/${a1.uuid}/cancel`, {
      reason: 'Venda desfeita a pedido do cliente.',
      author,
    }).body as NfeDetail;
    expect(ok.status).toBe('cancelled');
    expect(ok.receivable?.cancelled).toBe(true);
    expect(ok.events.at(-1)).toMatchObject({ kind: 'cancellation', sefaz: { code: '135' } });
  });

  it('a Faturista cancela e o histórico guarda quem fez (presunção 14, 04/12/2026)', () => {
    const a1 = byNumber(1247);
    const done = call('post', `/prototype/nfe/${a1.uuid}/cancel`, {
      reason: 'Venda desfeita a pedido do cliente.',
      author: { name: 'Caio Nunes' },
    }).body as NfeDetail;
    expect(done.status).toBe('cancelled');
    expect(done.history.at(-1)).toMatchObject({ kind: 'cancelled', author: 'Caio Nunes' });
  });

  it('carta de correção numera em sequência', () => {
    const a1 = byNumber(1247);
    const done = call('post', `/prototype/nfe/${a1.uuid}/correction`, {
      text: 'O peso líquido correto é 30.000 kg.',
      author,
    }).body as NfeDetail;
    expect(done.events.filter((e) => e.kind === 'correction').map((e) => e.sequence)).toEqual([
      1, 2,
    ]);
  });

  it('inutilização: faixa com número já usado é recusada antes do envio; faixa livre passa', () => {
    const base = {
      issuer_uuid: DEMO_NFE_ISSUER.TO,
      series: 1,
      justification: 'Números pulados por falha no envio.',
      author,
    };
    const refused = call('post', '/prototype/nfe/void-range', { ...base, start: 1244, end: 1246 });
    expect(refused.status).toBe(422);
    expect(refused.message).toBe(
      PT.void.errors.used.replace('{numbers}', '1245 (cancelada), 1246 (autorizada)')
    );
    const ok = call('post', '/prototype/nfe/void-range', { ...base, start: 1242, end: 1244 });
    expect(ok.status).toBe(201);
    const context = call('get', '/prototype/nfe/voids').body as NfeVoidContext;
    expect(context.voids.map((v) => `${v.start}-${v.end}`)).toEqual(['1242-1244', '1240-1241']);
    expect(
      context.used[DEMO_NFE_ISSUER.TO][1].filter((u) => u.status === 'voided').map((u) => u.number)
    ).toEqual([1240, 1241, 1242, 1243, 1244]);
  });
});

describe('rascunho e duplicar (ESP-15, regra 11)', () => {
  it('alterar valor fiscal fica no histórico com o motivo; duplicar começa sem as alterações', () => {
    const d2 = drafts().find(
      (d) => d.resolved.recipient?.uuid === DEMO_NFE_RECIPIENT.cerealista && d.status === 'draft'
    ) as NfeDetail;
    const changed: NfeDraft = {
      ...d2.draft,
      items: d2.draft.items.map((i) => ({
        ...i,
        overrides: {
          icms_rate: {
            value: 12,
            reason: 'Pedido do contador.',
            by: { name: 'Helena Prado', at: '2026-12-03T10:00:00.000Z' },
          },
        },
      })),
    };
    const saved = call('put', `/prototype/nfe/${d2.uuid}`, { draft: changed, author })
      .body as NfeDetail;
    expect(saved.history.at(-1)).toMatchObject({
      kind: 'value_changed',
      reason: 'Pedido do contador.',
      params: { field: 'icms_rate', after: '12' },
    });
    expect(saved.resolved.items[0].taxes.find((t) => t.field === 'icms_rate')).toMatchObject({
      origin: 'changed',
      value: 12,
    });
    const copy = call('post', `/prototype/nfe/${d2.uuid}/duplicate`, { author }).body as NfeDetail;
    expect(copy.status).toBe('draft');
    expect(copy.draft.items[0].overrides).toEqual({});
  });

  it('nota nova gravada já com valor alterado: o histórico guarda a alteração e o motivo', () => {
    const by = { name: 'Helena Prado', at: '2026-12-03T10:00:00.000Z' };
    const note = create(
      draft({
        operation_uuid: 'demo-op-017',
        recipient_uuid: DEMO_NFE_RECIPIENT.cerealista,
        items: [
          {
            key: 'n',
            product_uuid: SOJA,
            quantity: 10,
            unit_price: 2,
            overrides: { icms_rate: { value: 12, reason: 'Pedido do contador.', by } },
          },
        ],
      })
    );
    expect(note.history.map((h) => h.kind)).toEqual(['created', 'value_changed']);
    expect(note.history[1]).toMatchObject({
      reason: 'Pedido do contador.',
      params: { field: 'icms_rate', after: '12' },
    });
  });

  it('milho sem NCM aparece como incompleto no item (o painel lateral completa)', () => {
    const resolved = resolve(
      draft({
        operation_uuid: 'demo-op-015',
        recipient_uuid: DEMO_NFE_RECIPIENT.cerealista,
        items: [{ key: 'm', product_uuid: MILHO, quantity: 10, unit_price: 1, overrides: {} }],
      })
    );
    expect(resolved.items[0].fiscal_missing_fields).toEqual(['ncm']);
  });
});

describe('DANFE e XML gerados da nota autorizada (ESP-17, regra 5; ESP-30, aceite 1)', () => {
  const FILE_LABELS = {
    taxField: languageOperationFiscal.taxFields as unknown as Record<string, string>,
    homologation: KIT.environment.homologation,
  };

  it('XML no leiaute da NF-e: chave, número, CFOP do cenário, complemento em infCpl e protocolo', () => {
    const d1 = drafts().find(
      (d) =>
        d.resolved.recipient?.uuid === DEMO_NFE_RECIPIENT.valeVerde &&
        d.resolved.issuer?.uf === 'TO'
    ) as NfeDetail;
    transmit(d1.uuid, { ...d1.draft, complement: 'Pedido 4471 & frete pago.' });
    const done = detail(d1.uuid);
    const xml = nfeXml(done);
    const key = done.authorization?.access_key as string;
    expect(xml).toContain(`<infNFe Id="NFe${key}" versao="4.00">`);
    expect(xml).toContain('<nNF>1249</nNF>');
    expect(xml).toContain('<tpAmb>1</tpAmb>');
    expect(xml).toContain('<idDest>2</idDest>');
    expect(xml).toContain('<CFOP>6101</CFOP>');
    expect(xml).toContain('<infCpl>Pedido 4471 &amp; frete pago.</infCpl>');
    expect(xml).toContain(`<nProt>${done.authorization?.protocol}</nProt>`);
    for (const item of done.resolved.items.filter((i) => i.messages.length))
      expect(xml).toContain(`<infAdProd>${item.messages[0]}`);
  });

  it('nota autorizada em homologação: DANFE com a marca e XML com tpAmb 2', () => {
    const d4 = drafts().find((d) => d.resolved.issuer?.uuid === DEMO_NFE_ISSUER.GO) as NfeDetail;
    transmit(d4.uuid);
    transmit(d4.uuid);
    const done = detail(d4.uuid);
    const danfe = danfeHtml(done, PT, FILE_LABELS);
    expect(danfe).toContain(`<div class="mark">${KIT.environment.homologation}</div>`);
    expect(danfe).toContain(
      `<tr><th>Natureza da operação</th><td>${done.resolved.operation?.name}</td></tr>`
    );
    expect(nfeXml(done)).toContain('<tpAmb>2</tpAmb>');
    const production = drafts().find((d) => d.resolved.issuer?.uf === 'TO') as NfeDetail;
    expect(danfeHtml(production, PT, FILE_LABELS)).not.toContain('class="mark"');
  });
});
