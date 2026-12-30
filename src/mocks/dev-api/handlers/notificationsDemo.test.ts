// Avisos do sino no simulador (onda F10 da fila fiscal, 03/12/2026; não portar): ESP-27 e fluxos F-07 e F-11 — para
// quem vai cada aviso e qual tela ele abre (`utils/notificationRouting.ts`). A segunda checagem está em
// `changeLogDemo.test.ts`. Pessoas, notas e compras fictícias.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { noticeRoutes } from '@/utils/notificationRouting';

import type { MockRequest, MockResult } from '../index';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

type NotificationsModule = typeof import('./notificationsDemo');
type OrdersModule = typeof import('./purchaseOrdersDemo');
type NfeModule = typeof import('./nfeDemo');
let notifications: NotificationsModule;
let orders: OrdersModule;
let nfe: NfeModule;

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
  loginAs(null);
  notifications = await import('./notificationsDemo');
  orders = await import('./purchaseOrdersDemo');
  nfe = await import('./nfeDemo');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function call(method: MockRequest['method'], path: string): MockResult {
  const route = notifications.notificationsDemoRoutes.find(
    (r) => r.method === method && r.pattern.test(path)
  );
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  return route.handler({
    method,
    path,
    params: {},
    body: null,
    match: path.match(route.pattern) as RegExpMatchArray,
    header: () => undefined,
  });
}

interface Item {
  id: string;
  message: string;
  detail: string;
  url: string;
}
const mine = () => call('get', '/notifications').body as Item[];
const ofKind = (items: Item[], prefix: string) =>
  items.filter((item) => item.id.startsWith(`${prefix}:`));

describe('para quem vai e o que abre (ESP-27)', () => {
  it('nota rejeitada: o responsável fiscal recebe todas e cada uma abre a nota no campo a corrigir', () => {
    loginAs('responsavel_fiscal');
    const rejected = nfe.demoRejectedNfes();
    expect(rejected.length).toBeGreaterThan(0);
    const items = ofKind(mine(), 'nfe');
    expect(items.map((item) => item.url).sort()).toEqual(
      rejected.map((note) => noticeRoutes.nfeRejected(note.uuid)).sort()
    );
    expect(items.every((item) => item.detail.length > 0)).toBe(true);
  });

  it('nota rejeitada: o Contador só recebe as que ele mesmo enviou', () => {
    loginAs('contador');
    const sentBySergio = nfe.demoRejectedNfes().filter((note) => note.sent_by === 'Sérgio Bastos');
    expect(ofKind(mine(), 'nfe')).toHaveLength(sentBySergio.length);
  });

  it('aprovação pendente: só quem está na vez; abre a Cotação ou a Ordem', () => {
    const awaiting = orders.demoPurchasesAwaitingApproval().filter((p) => p.turn_uuids.length > 0);
    expect(awaiting.length).toBeGreaterThan(0);
    // 29/12/2026: o usuário de dev também aprova a Cotação 0024, e recebe só as compras em que está na vez.
    const devTurn = awaiting.filter((p) => p.turn_uuids.includes('00000000-0000-4000-8000-0000000000aa'));
    expect(devTurn).toHaveLength(1);
    expect(ofKind(mine(), 'approval').map((item) => item.url)).toEqual([noticeRoutes.quotation(devTurn[0].uuid)]);
    // Quem não aprova (a Responsável fiscal) não recebe.
    loginAs('responsavel_fiscal');
    expect(ofKind(mine(), 'approval')).toEqual([]);
    // A gerente recebe exatamente as compras em que está na vez.
    loginAs('gerente');
    const anaTurn = awaiting.filter((p) => p.turn_uuids.includes('demo-user-ana'));
    expect(
      ofKind(mine(), 'approval')
        .map((item) => item.url)
        .sort()
    ).toEqual(
      anaTurn
        .map((p) =>
          p.kind === 'quotation' ? noticeRoutes.quotation(p.uuid) : noticeRoutes.order(p.uuid)
        )
        .sort()
    );
  });

  it('o Contador (só consulta) não recebe certificado, captura nem remessa', () => {
    loginAs('contador');
    const items = mine();
    expect(ofKind(items, 'certificate')).toEqual([]);
    expect(ofKind(items, 'capture')).toEqual([]);
    expect(ofKind(items, 'shipment')).toEqual([]);
  });

  it('remessa sem entrega futura e falha da captura abrem a nota da remessa e os documentos recebidos', () => {
    const items = mine();
    for (const item of ofKind(items, 'shipment'))
      expect(item.url).toMatch(/^\/administrativo\/doc-fiscal\/novo\?documento=/);
    for (const item of ofKind(items, 'capture')) expect(item.url).toBe(noticeRoutes.capture());
    expect(ofKind(items, 'shipment').length + ofKind(items, 'capture').length).toBeGreaterThan(0);
  });
});

describe('lido (por pessoa)', () => {
  it('marcar como lido tira do sino só de quem marcou; "marcar todos" esvazia', () => {
    const before = mine();
    expect(before.length).toBeGreaterThan(1);
    call('post', `/notifications/${encodeURIComponent(before[0].id)}/read`);
    expect(mine().map((item) => item.id)).not.toContain(before[0].id);
    expect(call('get', '/notifications').meta).toEqual({ unread_count: before.length - 1 });
    // Outra pessoa continua vendo o aviso, se for para ela.
    loginAs('responsavel_fiscal');
    const helena = mine().map((item) => item.id);
    if (before[0].id.startsWith('nfe:')) expect(helena).toContain(before[0].id);
    loginAs(null);
    call('post', '/notifications/read-all');
    expect(mine()).toEqual([]);
  });
});
