// Histórico de alterações no simulador (onda F10 da fila fiscal, 03/12/2026; não portar): a segunda checagem (ESP-04,
// regra 7; D-08 a), a restauração pelo histórico (regra 6) e os avisos do sino que ela gera (ESP-27). As recusas são
// as mesmas frases da tela (`utils/changeLogRules.ts`). Dados fictícios.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { languageGovernance as GOV } from '@/constants/languages/languagePtBr/languageGovernance';

import type {
  OperationFiscalDetail,
  OperationFiscalEditable,
} from '@/pages/Fiscal/prototype/operationFiscalService';
import type { ChangeLogEntry } from '@/utils/changeLogRules';
import { todayYmd } from '@/utils/fiscalCodeRules';
import { noticeRoutes } from '@/utils/notificationRouting';

import type { MockRequest, MockResult, MockRoute } from '../index';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

type ChangeLogModule = typeof import('./changeLogDemo');
type OperationModule = typeof import('./operationFiscalDemo');
type NotificationsModule = typeof import('./notificationsDemo');
type RolesModule = typeof import('./rolesDemo');
type ParametersModule = typeof import('./purchaseParametersDemo');
let changeLog: ChangeLogModule;
let operations: OperationModule;
let notifications: NotificationsModule;
let roles: RolesModule;
let parameters: ParametersModule;

/** O login de demonstração por perfil (sem perfil = o usuário de dev, com todas as permissões). */
function loginAs(profile: string | null) {
  vi.stubGlobal('localStorage', {
    getItem: (name: string) => (name === 'dev-auth-demo-profile' ? profile : null),
    setItem: () => undefined,
    removeItem: () => undefined,
  });
}

beforeEach(async () => {
  vi.resetModules();
  loginAs('responsavel_fiscal');
  changeLog = await import('./changeLogDemo');
  operations = await import('./operationFiscalDemo');
  notifications = await import('./notificationsDemo');
  roles = await import('./rolesDemo');
  parameters = await import('./purchaseParametersDemo');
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

const OPERATION = 'demo-op-001';
const BASE = '/prototype/fiscal-operations';
const log = (method: MockRequest['method'], path: string, body: unknown = null) =>
  callOn(changeLog.changeLogDemoRoutes, method, path, body);
const detail = () =>
  callOn(operations.operationFiscalDemoRoutes, 'get', `${BASE}/${OPERATION}/fiscal`)
    .body as OperationFiscalDetail;
const editableOf = (d: OperationFiscalDetail): OperationFiscalEditable => ({
  name: d.name,
  description: d.description,
  is_enabled: d.is_enabled,
  finality: d.finality,
  cfop: { ...d.cfop },
  financial_category_uuid: d.financial_category?.uuid ?? null,
  requires_purchase_order: d.requires_purchase_order,
  uf_rules: d.uf_rules.flatMap((r) => (r.values ? [{ uf: r.uf, values: { ...r.values } }] : [])),
  message_uuids: d.messages.map((m) => m.uuid),
});
const rename = (name: string) =>
  callOn(operations.operationFiscalDemoRoutes, 'put', `${BASE}/${OPERATION}/fiscal`, {
    operation: { ...editableOf(detail()), name },
    reason: 'Nome mais claro para o faturamento.',
    effective_from: todayYmd(),
  });
const pending = () => log('get', '/prototype/change-log/pending').body as ChangeLogEntry[];
const mySecondCheckNotices = () =>
  (
    callOn(notifications.notificationsDemoRoutes, 'get', '/notifications').body as {
      id: string;
      url: string;
    }[]
  ).filter((n) => n.id.startsWith('second-check:'));

describe('segunda checagem (ESP-04, regra 7; D-08 a)', () => {
  it('desligada por padrão: salvar a Operação vale na hora', () => {
    expect(
      (log('get', '/prototype/change-log/settings').body as { second_check: boolean }).second_check
    ).toBe(false);
    const result = rename('Compra de material de escritório (revisada)');
    expect(result.asError).toBeFalsy();
    expect((result.body as OperationFiscalDetail).pending_change ?? null).toBeNull();
    expect(detail().name).toBe('Compra de material de escritório (revisada)');
    expect(pending()).toEqual([]);
  });

  it('só quem altera os parâmetros da empresa liga a opção (a mesma frase da tela)', () => {
    loginAs('faturista');
    const refused = log('put', '/prototype/change-log/settings', { second_check: true });
    expect(refused).toMatchObject({ status: 403, message: GOV.history.settings.errors.permission });
    loginAs('responsavel_fiscal');
    expect(
      (
        log('put', '/prototype/change-log/settings', { second_check: true }).body as {
          second_check: boolean;
        }
      ).second_check
    ).toBe(true);
  });

  it('ligada: a alteração espera; quem alterou não aprova; sem permissão não aprova; outro responsável aprova e vale', () => {
    const original = detail().name;
    log('put', '/prototype/change-log/settings', { second_check: true });
    const saved = rename('Escritório e papelaria');
    expect((saved.body as OperationFiscalDetail).pending_change).toMatchObject({
      area: 'operation',
      record_uuid: OPERATION,
    });
    // A Operação não muda até a aprovação.
    expect(detail().name).toBe(original);
    const [entry] = pending();
    expect(entry.author.name).toBe('Helena Prado');

    // Quem alterou não aprova a própria mudança.
    expect(log('post', `/prototype/change-log/pending/${entry.uuid}/approve`)).toMatchObject({
      status: 403,
      message: GOV.history.pending.errors.own,
    });
    // O Contador só consulta.
    loginAs('contador');
    expect(log('post', `/prototype/change-log/pending/${entry.uuid}/approve`)).toMatchObject({
      status: 403,
      message: GOV.history.pending.errors.permission,
    });
    // Outro responsável (o usuário de dev) aprova: vale e entra no histórico com quem aprovou.
    loginAs(null);
    const approved = log('post', `/prototype/change-log/pending/${entry.uuid}/approve`);
    expect(approved.asError).toBeFalsy();
    expect(detail().name).toBe('Escritório e papelaria');
    expect(pending()).toEqual([]);
    // Mais nova primeiro.
    const [recorded] = changeLog.demoChangesOf('operation', OPERATION);
    expect(recorded.author.name).toBe('Helena Prado');
    expect(recorded.approved_by?.name).toBe('Rodrigo Albuquerque');
    // Já decidida: não aprova de novo.
    expect(log('post', `/prototype/change-log/pending/${entry.uuid}/approve`)).toMatchObject({
      status: 404,
      message: GOV.history.pending.errors.missing,
    });
  });

  it('recusar: o registro continua como está e a alteração sai da fila', () => {
    const original = detail().name;
    log('put', '/prototype/change-log/settings', { second_check: true });
    rename('Nome que não vai valer');
    const [entry] = pending();
    loginAs(null);
    expect(log('post', `/prototype/change-log/pending/${entry.uuid}/reject`).asError).toBeFalsy();
    expect(detail().name).toBe(original);
    expect(pending()).toEqual([]);
  });

  it('o aviso do sino vai para quem pode aprovar, menos quem alterou, e abre o histórico na alteração (ESP-27)', () => {
    log('put', '/prototype/change-log/settings', { second_check: true });
    rename('Escritório e papelaria');
    const [entry] = pending();
    // Quem alterou não recebe.
    expect(mySecondCheckNotices()).toEqual([]);
    // O Contador não pode aprovar: não recebe.
    loginAs('contador');
    expect(mySecondCheckNotices()).toEqual([]);
    // Outro responsável recebe, com o destino certo.
    loginAs(null);
    const [notice] = mySecondCheckNotices();
    expect(notice.url).toBe(noticeRoutes.secondCheck(entry.uuid));
    // Aprovada, o aviso some sozinho (regra 3).
    log('post', `/prototype/change-log/pending/${entry.uuid}/approve`);
    expect(mySecondCheckNotices()).toEqual([]);
  });
});

describe('restaurar pelo histórico (ESP-04, regra 6)', () => {
  it('perfil: a versão 0 volta inteira como versão nova; sem permissão é recusado', () => {
    const uuid = 'profile-faturista-bv';
    loginAs('contador');
    expect(
      log('post', '/prototype/change-log/restore', {
        area: 'profile',
        record_uuid: uuid,
        version: 0,
        reason: null,
      })
    ).toMatchObject({
      status: 403,
      message: GOV.history.errors.restorePermission,
    });
    loginAs(null);
    const before = changeLog.demoChangesOf('profile', uuid).length;
    const restored = log('post', '/prototype/change-log/restore', {
      area: 'profile',
      record_uuid: uuid,
      version: 0,
      reason: 'O escritório deixou de lançar as notas recebidas.',
    });
    expect(restored).toMatchObject({ status: 201, body: { restored_version: 0, pending: false } });
    expect(changeLog.demoChangesOf('profile', uuid)).toHaveLength(before + 1);
    const profile = roles.demoAccessProfiles().find((p) => p.uuid === uuid);
    expect(profile?.name).toBe('Faturista Boa Vista');
    // A tarefa "lançar notas recebidas" volta marcada (o perfil volta a ser o Faturista inteiro).
    const faturista = roles
      .demoAccessProfiles()
      .find((p) => p.uuid === roles.standardProfileUuid('faturista'));
    expect([...(profile?.permissions ?? [])].sort()).toEqual(
      [...(faturista?.permissions ?? [])].sort()
    );
  });

  it('alçadas: restaurar a versão 0 volta a 1 aprovação acima de R$ 50.000 em insumos, com vigência', () => {
    loginAs(null);
    const top = () => parameters.purchaseParameters.approvalRules()[0].tiers.at(-1)?.required;
    expect(top()).toBe(2);
    const restored = log('post', '/prototype/change-log/restore', {
      area: 'approval_tier',
      record_uuid: 'approval-rules',
      version: 0,
      reason: null,
      effective_from: todayYmd(),
    });
    expect(restored).toMatchObject({
      status: 201,
      body: { area: 'approval_tier', restored_version: 0 },
    });
    expect(top()).toBe(1);
  });

  it('área que se restaura pelo próprio registro é recusada com a frase da tela', () => {
    loginAs(null);
    expect(
      log('post', '/prototype/change-log/restore', { area: 'issuer', record_uuid: 'x', version: 0 })
    ).toMatchObject({
      status: 422,
      message: GOV.history.errors.restoreArea,
    });
  });
});
