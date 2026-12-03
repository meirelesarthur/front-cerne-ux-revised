import { describe, expect, it } from 'vitest';

import { notificationRoute } from './notificationRoute';
import {
  certificateNoticeKind,
  isGenericNotice,
  isRecipient,
  type Notice,
  noticeRoutes,
  noticesFor,
  noticeText,
  type NoticeTexts,
} from './notificationRouting';

const notice = (over: Partial<Notice>): Notice => ({
  id: 'n1',
  kind: 'nfe_rejected',
  at: '2026-12-02T11:30:00.000Z',
  audience: {},
  route: noticeRoutes.nfeRejected('nfe-1'),
  params: { record: 'NF-e 1248' },
  ...over,
});

const helena = { uuid: 'u-helena', permissions: ['natop_edit', 'issue_edit'] };
const caio = { uuid: 'u-caio', permissions: ['nfe_create'] };
const ana = { uuid: 'demo-user-ana', permissions: ['request-authorization_edit'] };

describe('para quem vai (ESP-27, regra 2)', () => {
  it('nota rejeitada: quem emitiu e o responsável fiscal', () => {
    const n = notice({ audience: { users: ['u-caio'], anyPermission: ['natop_edit'] } });
    expect(isRecipient(n, caio)).toBe(true);
    expect(isRecipient(n, helena)).toBe(true);
    expect(isRecipient(n, ana)).toBe(false);
  });

  it('aprovação pendente: só quem está na vez (aceite 2)', () => {
    const n = notice({ kind: 'approval_pending', audience: { users: ['demo-user-ana'] } });
    expect(isRecipient(n, ana)).toBe(true);
    expect(isRecipient(n, helena)).toBe(false);
  });

  it('segunda checagem: quem pode aprovar, menos quem alterou', () => {
    const n = notice({
      kind: 'second_check_pending',
      audience: { anyPermission: ['natop_edit'], except: ['u-helena'] },
    });
    expect(isRecipient(n, helena)).toBe(false);
    expect(isRecipient(n, { uuid: 'u-renata', permissions: ['natop_edit'] })).toBe(true);
  });
});

describe('lista do sino (regras 3 e 4)', () => {
  it('tira os lidos e os genéricos e põe o mais novo primeiro', () => {
    const all = [
      notice({
        id: 'a',
        at: '2026-12-01T10:00:00.000Z',
        audience: { anyPermission: ['natop_edit'] },
      }),
      notice({
        id: 'b',
        at: '2026-12-02T10:00:00.000Z',
        audience: { anyPermission: ['natop_edit'] },
      }),
      notice({ id: 'c', audience: { anyPermission: ['natop_edit'] }, params: {} }),
      notice({ id: 'd', audience: { anyPermission: ['natop_edit'] } }),
    ];
    expect(noticesFor(all, helena, new Set(['d'])).map((n) => n.id)).toEqual(['b', 'a']);
    expect(isGenericNotice(all[2])).toBe(true);
  });

  it('todo destino é caminho interno que o sino abre', () => {
    for (const route of [
      noticeRoutes.nfeRejected('x'),
      noticeRoutes.quotation('x'),
      noticeRoutes.order('x'),
      noticeRoutes.certificate('x'),
      noticeRoutes.secondCheck('x'),
      noticeRoutes.shipment('x'),
      noticeRoutes.capture(),
    ]) {
      expect(notificationRoute(route)).toBe(route);
    }
  });
});

describe('certificado (regra 5)', () => {
  it('avisa com antecedência e no vencimento', () => {
    expect(certificateNoticeKind(45)).toBeNull();
    expect(certificateNoticeKind(20)).toBe('certificate_expiring');
    expect(certificateNoticeKind(0)).toBe('certificate_expiring');
    expect(certificateNoticeKind(-1)).toBe('certificate_expired');
    expect(certificateNoticeKind(null)).toBeNull();
  });
});

describe('texto (regra 1)', () => {
  it('preenche o registro e o que fazer', () => {
    const texts = {
      nfe_rejected: { message: '{record} rejeitada — {partner}', detail: '{reason}' },
    } as unknown as NoticeTexts;
    expect(
      noticeText(
        notice({ params: { record: 'NF-e 1248', partner: 'Cerealista', reason: 'Sem NCM.' } }),
        texts
      )
    ).toEqual({ message: 'NF-e 1248 rejeitada — Cerealista', detail: 'Sem NCM.' });
  });
});
