// Simulador do assistente de implantação fiscal e do checklist (onda F9 da fila fiscal, 03/12/2026; não portar):
// ESP-14 aceites 1 a 6, ESP-13 aceite 2 (o pacote padrão a partir das atividades) e as recusas com a mesma frase da
// tela (critério geral 11). Contratante novo (Fazenda Nova Esperança), sem emissor.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { languageFiscalIssuers } from '@/constants/languages/languagePtBr/languageFiscalIssuers';
import { languageFiscalSetup as PT } from '@/constants/languages/languagePtBr/languageFiscalSetup';

import type { ChecklistItem } from '@/utils/fiscalSetupChecklist';

import type {
  FiscalChecklistView,
  FiscalSetupView,
  SetupCertificateCheck,
  SetupPackageView,
} from '@/pages/Fiscal/prototype/fiscalSetupService';
import type { IssuerDetailView } from '@/pages/Fiscal/prototype/issuerService';

import type { MockRequest, MockResult } from '../index';
import { DEMO_NEW_TENANT, DEMO_NEW_TENANT_HOLDER, DEMO_TENANT_STORAGE_KEY } from './demoTenant';
import { demoOperations, resetFiscalOperationsDemo } from './fiscalOperationsDemo';
import { fiscalSetupDemoRoutes, resetFiscalSetupDemo } from './fiscalSetupDemo';
import { issuersDemoRoutes, resetIssuersDemo } from './issuersDemo';
import { resetNfeDemo } from './nfeDemo';
import { demoActiveNoteMessagesCount, resetNoteMessagesDemo } from './noteMessagesDemo';
import { resetOperationFiscalDemo } from './operationFiscalDemo';
import { packageTemplateUuid } from './operationPackageData';

// O pacote padrão (soja, armazém, máquina usada) só existe com o protótipo fiscal ligado.
vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

/** IE que a SEFAZ (simulada) conhece para o CPF do titular da Nova Esperança. */
const KNOWN_IE = '13145896201';
const WRONG_IE = '13145896210';

function stubStorage(values: Record<string, string>) {
  const store = new Map(Object.entries(values));
  vi.stubGlobal('localStorage', {
    getItem: (name: string) => store.get(name) ?? null,
    setItem: (name: string, value: string) => store.set(name, value),
    removeItem: (name: string) => store.delete(name),
  });
}

function call(
  routes: typeof fiscalSetupDemoRoutes,
  method: MockRequest['method'],
  path: string,
  body: unknown = null,
  params: Record<string, unknown> = {}
): MockResult {
  const route = routes.find((r) => r.method === method && r.pattern.test(path));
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

const setup = (
  method: MockRequest['method'],
  path: string,
  body: unknown = null,
  params: Record<string, unknown> = {}
) => call(fiscalSetupDemoRoutes, method, `/prototype/fiscal-setup${path}`, body, params);
const view = (params: Record<string, unknown> = {}) =>
  setup('get', '', null, params).body as FiscalSetupView;
const checklist = () => (setup('get', '/checklist').body as FiscalChecklistView).result;
const item = (key: ChecklistItem['key']) =>
  checklist().items.find((i) => i.key === key) as ChecklistItem;

const issuerInput = (patch: Record<string, unknown> = {}) => ({
  issuer: {
    name: DEMO_NEW_TENANT_HOLDER.name,
    trade_name: DEMO_NEW_TENANT_HOLDER.trade_name,
    document: DEMO_NEW_TENANT_HOLDER.document,
    issues_invoice: true,
    regime: 'normal',
    uf: 'MT',
    city: 'Sorriso',
    state_registration: WRONG_IE,
    ...patch,
  },
});

/** Passos 1 a 5 do contratante novo, até a nota de teste. */
function untilTestInvoice(): FiscalSetupView {
  const key = view().key;
  setup('put', `/${key}/issuer`, issuerInput());
  const certificate = setup('post', `/${key}/certificate/verify`, {
    file_name: 'certificado-nova-esperanca.pfx',
    has_password: true,
  }).body as SetupCertificateCheck;
  setup('put', `/${key}/certificate`, { certificate, series: { number: 1, last_number: 0 } });
  setup('put', `/${key}/activities`, { activities: ['sells_production', 'uses_warehouse'] });
  const pkg = setup('get', `/${key}/package`).body as SetupPackageView;
  setup('post', `/${key}/package/accept`, { selection: pkg.selection });
  return setup('put', `/${key}/accountant`, {
    choice: 'invite',
    accountant_uuid: null,
    name: 'Lívia Moraes',
    email: 'livia.moraes@contabil-demo.test',
  }).body as FiscalSetupView;
}

beforeEach(() => {
  stubStorage({
    [DEMO_TENANT_STORAGE_KEY]: DEMO_NEW_TENANT,
    'dev-auth-demo-profile': 'implantacao',
  });
  resetIssuersDemo();
  resetFiscalOperationsDemo();
  resetOperationFiscalDemo();
  resetNoteMessagesDemo();
  resetNfeDemo();
  resetFiscalSetupDemo();
});

afterEach(() => vi.unstubAllGlobals());

describe('contratante novo', () => {
  it('começa sem emissor, sem Operação e sem mensagem, no passo 1 com os dados do titular', () => {
    const first = view();
    expect(first.issuer).toBeNull();
    expect(first.step).toBe('issuer');
    expect(first.holder).toMatchObject({
      name: DEMO_NEW_TENANT_HOLDER.name,
      document: DEMO_NEW_TENANT_HOLDER.document,
    });
    expect(first.started_by?.name).toBe(DEMO_NEW_TENANT_HOLDER.name);
    expect(demoOperations()).toHaveLength(0);
    expect(demoActiveNoteMessagesCount()).toBe(0);
    expect(call(issuersDemoRoutes, 'get', '/prototype/issuers').body).toEqual([]);
  });
});

describe('passo 1 (T-02)', () => {
  it('recusa com a frase da regra pura: documento sem dígito e IE ausente', () => {
    const key = view().key;
    const noDigit = setup('put', `/${key}/issuer`, issuerInput({ document: '315.842.796-00' }));
    expect(noDigit).toMatchObject({
      status: 422,
      message: languageFiscalIssuers.errors.document.cpf_digit,
    });
    const noIe = setup('put', `/${key}/issuer`, issuerInput({ state_registration: '' }));
    expect(noIe.message).toBe(languageFiscalIssuers.errors.document.registration_required);
    const noAnswer = setup('put', `/${key}/issuer`, issuerInput({ issues_invoice: null }));
    expect(noAnswer.message).toBe(PT.issuer.errors.issuesInvoice);
  });

  it('29/12/2026: recusa endereço e alíquota ausentes com a frase da tela; a inscrição vazia herda a da fazenda', () => {
    const key = view().key;
    const address = {
      street: 'Estrada da Serra',
      street_number: '100',
      district: 'Zona rural',
      zip_code: '78890-000',
      phone: '',
      email: '',
      perc_pis_padrao: 0,
      perc_cofins_padrao: 0,
      farm_uuid: '00000000-0000-4000-8000-000000000001',
    };
    expect(setup('put', `/${key}/issuer`, issuerInput({ ...address, street: '' })).message).toBe(
      PT.issuer.errors.street
    );
    expect(
      setup('put', `/${key}/issuer`, issuerInput({ ...address, perc_pis_padrao: null })).message
    ).toBe(PT.issuer.errors.pis);
    const saved = setup('put', `/${key}/issuer`, issuerInput({ ...address, state_registration: '' }))
      .body as FiscalSetupView;
    expect(saved.issuer).toMatchObject({
      street: 'Estrada da Serra',
      zip_code: '78890-000',
      perc_pis_padrao: 0,
      state_registrations: ['290000012'],
    });
  });

  it('"não vou emitir nota agora" encerra a implantação e deixa os itens de emissão fora do checklist (aceite 5)', () => {
    const key = view().key;
    const done = setup(
      'put',
      `/${key}/issuer`,
      issuerInput({ issues_invoice: false, regime: null, state_registration: '' })
    ).body as FiscalSetupView;
    expect(done).toMatchObject({ finished: true, not_issuing: true, step: 'issuer' });
    expect(done.issuer).toMatchObject({ issues_invoice: false, environment: 'homologacao' });
    expect(setup('post', `/${key}/step`, { step: 'certificate' }).message).toBe(
      PT.production.errors.stepLocked
    );
    const result = checklist();
    expect(item('certificate')).toMatchObject({
      status: 'not_applicable',
      automatic_not_applicable: true,
    });
    expect(item('issuer').status).toBe('done');
    expect(result.items.filter((i) => i.status !== 'not_applicable').map((i) => i.key)).toEqual([
      'issuer',
      'categories',
      'cost_centers',
    ]);
  });
});

describe('passo 2: certificado (aceite 3)', () => {
  it('o vencido é recusado com a correção; sem senha, recusa; o válido segue', () => {
    const key = view().key;
    setup('put', `/${key}/issuer`, issuerInput());
    expect(
      setup('post', `/${key}/certificate/verify`, { file_name: 'cert.pfx', has_password: false })
        .message
    ).toBe(PT.certificate.errors.password);
    const expired = setup('post', `/${key}/certificate/verify`, {
      file_name: 'certificado-vencido.pfx',
      has_password: true,
    }).body as SetupCertificateCheck;
    const refused = setup('put', `/${key}/certificate`, {
      certificate: expired,
      series: { number: 1, last_number: 0 },
    });
    expect(refused.status).toBe(422);
    expect(refused.message).toBe(
      PT.certificate.errors.certificateExpired.replace(
        '{date}',
        expired.valid_until.split('-').reverse().join('/')
      )
    );
    const valid = setup('post', `/${key}/certificate/verify`, {
      file_name: 'certificado.pfx',
      has_password: true,
    }).body as SetupCertificateCheck;
    const next = setup('put', `/${key}/certificate`, {
      certificate: valid,
      series: { number: 1, last_number: 37 },
    }).body as FiscalSetupView;
    expect(next.step).toBe('activities');
    expect(next.issuer?.certificate?.valid_until).toBe(valid.valid_until);
    expect(next.issuer?.series.find((s) => s.is_default)).toMatchObject({
      number: 1,
      last_number: 37,
    });
  });
});

describe('passos 3 e 4: atividades → Operações sugeridas (ESP-13 aceite 2; ESP-14 regra 5)', () => {
  it('sugere o pacote das atividades, avisa o que o Cerne não emite e cria Operações e mensagens ligadas', () => {
    const key = view().key;
    setup('put', `/${key}/issuer`, issuerInput());
    const valid = setup('post', `/${key}/certificate/verify`, {
      file_name: 'certificado.pfx',
      has_password: true,
    }).body as SetupCertificateCheck;
    setup('put', `/${key}/certificate`, {
      certificate: valid,
      series: { number: 1, last_number: 0 },
    });
    expect(setup('put', `/${key}/activities`, { activities: ['imports_inputs'] }).message).toBe(
      PT.activities.errors.onlyUnsupported
    );
    setup('put', `/${key}/activities`, {
      activities: ['sells_production', 'uses_warehouse', 'imports_inputs'],
    });
    const pkg = setup('get', `/${key}/package`).body as SetupPackageView;
    expect(pkg.regime).toBe('normal');
    expect(pkg.suggestion.unsupported).toEqual([{ activity: 'imports_inputs', reason: 'import' }]);
    expect(pkg.items.map((i) => i.uuid)).toEqual(
      expect.arrayContaining([packageTemplateUuid(22), packageTemplateUuid(28)])
    );
    expect(pkg.selection).toContain(packageTemplateUuid(22));
    // Desmarcar tudo recusa; marcar o que não foi sugerido também.
    expect(setup('post', `/${key}/package/accept`, { selection: [] }).message).toBe(
      PT.package.errors.empty
    );
    expect(
      setup('post', `/${key}/package/accept`, { selection: [packageTemplateUuid(1)] }).message
    ).toBe(PT.package.errors.notOffered);
    // A seleção desmarcada fica guardada (sair e voltar).
    const partial = pkg.selection.filter((uuid) => uuid !== packageTemplateUuid(28));
    setup('put', `/${key}/package/selection`, { selection: partial });
    expect((setup('get', `/${key}/package`).body as SetupPackageView).selection).toEqual(partial);
    const accepted = setup('post', `/${key}/package/accept`, { selection: partial }).body as {
      view: FiscalSetupView;
      created: number;
      messages: number;
    };
    expect(accepted.created).toBe(partial.length);
    expect(accepted.messages).toBeGreaterThan(0);
    expect(accepted.view).toMatchObject({ step: 'accountant', package_accepted: true });
    expect(demoOperations().map((o) => o.template_uuid)).not.toContain(packageTemplateUuid(28));
    // Reaplicar não duplica: o que já existe aparece como "já criada".
    const again = setup('get', `/${key}/package`).body as SetupPackageView;
    expect(
      again.suggestion.operations.find((o) => o.template_uuid === packageTemplateUuid(22))?.state
    ).toBe('in_use');
  });
});

describe('passos 5 a 7 e retomada', () => {
  it('convida o contador, rejeita a nota de teste pela IE do emissor, autoriza depois de corrigir e ativa a produção', () => {
    const atAccountant = untilTestInvoice();
    const key = atAccountant.key;
    expect(atAccountant.step).toBe('test_invoice');
    expect(atAccountant.accountant?.accountant?.email).toBe('livia.moraes@contabil-demo.test');

    const sent = setup('post', `/${key}/test-invoice`);
    expect(sent.message).toBeUndefined();
    const rejected = sent.body as FiscalSetupView;
    expect(rejected.test_invoice).toMatchObject({
      status: 'rejected',
      rejection: { reason: 'issuer_ie', params: { value: WRONG_IE } },
    });
    expect(rejected.reached).toBe('test_invoice');
    expect(setup('post', `/${key}/step`, { step: 'production' }).message).toBe(
      PT.production.errors.stepLocked
    );

    // Corrige a IE no passo 1 e emite de novo (a mesma nota, outra vez).
    setup('post', `/${key}/step`, { step: 'issuer' });
    setup('put', `/${key}/issuer`, issuerInput({ state_registration: KNOWN_IE }));
    const authorized = setup('post', `/${key}/test-invoice`).body as FiscalSetupView;
    expect(authorized.test_invoice).toMatchObject({
      status: 'authorized',
      uuid: rejected.test_invoice?.uuid,
    });
    expect(authorized.reached).toBe('production');
    expect(authorized.issuer?.test_invoice).not.toBeNull();

    // Concluir sem produção recusa; ativar pela ação de sempre do emissor (C-05) e concluir.
    expect(setup('post', `/${key}/finish`).message).toBe(PT.production.errors.notActive);
    const issuerUuid = authorized.issuer?.uuid as string;
    const active = call(
      issuersDemoRoutes,
      'post',
      `/prototype/issuers/${issuerUuid}/activate-production`,
      // 29/12/2026: a primeira ativação pede o próximo número em produção (front oficial).
      { reason: 'Nota de teste autorizada.', production_next_number: 1 }
    ).body as IssuerDetailView;
    expect(active.environment).toBe('producao');
    const finished = setup('post', `/${key}/finish`).body as FiscalSetupView;
    expect(finished.finished).toBe(true);
  });

  it('sair e voltar retoma o mesmo passo; um segundo emissor tem a própria implantação', () => {
    const first = untilTestInvoice();
    expect(view().key).toBe(first.key);
    expect(view().step).toBe('test_invoice');
    const second = view({ novo: 1 });
    expect(second.key).not.toBe(first.key);
    expect(second.step).toBe('issuer');
    expect(second.holder).toBeNull();
    expect(second.progresses.map((p) => p.key)).toEqual([first.key, second.key]);
    // As atividades são do contratante: o segundo emissor já as encontra.
    expect(second.activities).toEqual(['sells_production', 'uses_warehouse']);
    expect(view({ issuer: first.issuer?.uuid }).key).toBe(first.key);
  });
});

describe('checklist (T-03; aceites 5 e 6)', () => {
  it('mostra o que falta, por item, e chega a 100% só com produção ativa', () => {
    expect(checklist().complete).toBe(false);
    expect(item('issuer')).toMatchObject({
      status: 'pending',
      required: true,
      target: { kind: 'wizard', step: 'issuer' },
    });
    const at = untilTestInvoice();
    expect(item('test_invoice')).toMatchObject({
      status: 'pending',
      target: { kind: 'wizard', step: 'test_invoice', issuer_uuid: at.issuer?.uuid },
    });
    expect(item('operations').status).toBe('done');
    expect(item('production')).toMatchObject({ status: 'pending', required: true });
  });

  it('"não se aplica": recusado no obrigatório, exige motivo e só o administrador marca', () => {
    untilTestInvoice();
    const required = setup('post', '/checklist/production/not-applicable', {
      reason: 'Ainda não.',
    });
    expect(required.message).toBe(PT.checklist.notApplicable.errors.required);
    expect(setup('post', '/checklist/cost_centers/not-applicable', { reason: '  ' }).message).toBe(
      PT.checklist.notApplicable.errors.reason
    );
    const marked = (
      setup('post', '/checklist/cost_centers/not-applicable', {
        reason: 'A fazenda não separa custos por centro.',
      }).body as FiscalChecklistView
    ).result;
    const centers = marked.items.find((i) => i.key === 'cost_centers') as ChecklistItem;
    if (centers.status !== 'done')
      expect(centers).toMatchObject({
        status: 'not_applicable',
        manual: { by: DEMO_NEW_TENANT_HOLDER.name },
      });
    setup('delete', '/checklist/cost_centers/not-applicable');
    expect(item('cost_centers').manual).toBeNull();

    stubStorage({
      [DEMO_TENANT_STORAGE_KEY]: DEMO_NEW_TENANT,
      'dev-auth-demo-profile': 'responsavel_fiscal',
    });
    expect(
      setup('post', '/checklist/accountant/not-applicable', { reason: 'Sem contador.' }).message
    ).toBe(PT.checklist.notApplicable.errors.admin);
  });
});
