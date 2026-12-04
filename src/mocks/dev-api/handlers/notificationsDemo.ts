// -----------------------------------------------------------------------------
// DEV MOCKS — AVISOS DO SINO de demonstração (ESP-27; fluxos F-07 e F-11). Onda F10 da fila fiscal (03/12/2026; não
// portar). Só com `FISCAL_PROTOTYPE`.
//
// Os avisos são CALCULADOS do estado de agora dos outros mocks (regra 3: o resolvido some sozinho), com as regras
// puras de `utils/notificationRouting.ts` (para quem vai, destino, texto):
//   - nota rejeitada (`nfeDemo`): quem enviou a nota e o responsável fiscal; abre a nota no campo a corrigir;
//   - aprovação pendente (`purchaseOrdersDemo`): só os aprovadores que estão na vez; abre a Cotação ou a Ordem;
//   - certificado vencendo ou vencido (`issuersDemo`): quem cuida do emissor; abre o certificado do emissor;
//   - alteração aguardando a segunda checagem (`changeLogDemo`): quem pode aprovar, menos quem alterou; abre o
//     histórico de alterações na alteração;
//   - remessa sem entrega futura (`futureDeliveryDemo`): quem lança a nota de entrada; abre a nota da remessa;
//   - falha da captura (`receivedDocumentsDemo`): quem manifesta e quem cuida do emissor; abre os documentos recebidos.
// Lido = some do sino da pessoa (por pessoa, em memória; recarregar a página volta ao início). Textos em PT-BR, como
// os outros mocks (a API de verdade devolve no idioma da pessoa).
//
// Caminhos:
//   GET  /notifications             avisos da pessoa (`meta.unread_count`)
//   POST /notifications/{id}/read   marca um como lido
//   POST /notifications/read-all    marca todos como lidos
// Pessoas, notas e documentos fictícios.
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { languageGovernance } from '@/constants/languages/languagePtBr/languageGovernance';
import { languageNfeEmission } from '@/constants/languages/languagePtBr/languageNfeEmission';
import { languageOperationFiscal } from '@/constants/languages/languagePtBr/languageOperationFiscal';
import { DEMO_PROFILES } from '@/services/v2/Auth/dev-demo-profiles';
import { AREA_EDIT_PERMISSION, type ChangeLogEntry } from '@/utils/changeLogRules';
import { todayYmd } from '@/utils/fiscalCodeRules';
import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import { certificateStatus } from '@/utils/issuerActivation';
import {
  certificateNoticeKind,
  type Notice,
  noticeRoutes,
  noticesFor,
  noticeText,
  type NoticeTexts,
} from '@/utils/notificationRouting';

import { demoPendingChanges } from './changeLogDemo';
import { currentDemoActor, DEMO_DEV_USER_UUID, demoProfileUuid } from './demoTenant';
import { demoPendingShipments } from './futureDeliveryDemo';
import { demoVisibleIssuers } from './issuersDemo';
import { demoRejectedNfes } from './nfeDemo';
import { demoPurchasesAwaitingApproval } from './purchaseOrdersDemo';
import { demoCaptureFailures } from './receivedDocumentsDemo';

const TEXTS = languageGovernance.notices as NoticeTexts;
const REJECTION = languageNfeEmission.rejection;
const OP = languageOperationFiscal;

/** Quem responde pela parte fiscal (configura Operações): recebe a nota rejeitada de qualquer pessoa. */
const FISCAL_OWNER_PERMISSION = 'natop_edit';
/** Quem cuida do emissor (certificado e captura). */
const ISSUER_PERMISSION = 'issue_edit';

const fill = (template: string, params: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => (key in params ? params[key] : match));

const dateBr = (ymd: string) => {
  const [y, m, d] = ymd.slice(0, 10).split('-');
  return d && m && y ? `${d}/${m}/${y}` : ymd;
};
const timeOf = (iso: string) => iso.slice(11, 16);

/** Pessoa do histórico pelo nome (os logins de demonstração e o usuário de dev). */
function userUuidByName(name: string | null | undefined): string | null {
  if (!name) return null;
  const profile = DEMO_PROFILES.find((p) => p.name === name);
  if (profile) return demoProfileUuid(profile.key);
  return name === 'Rodrigo Albuquerque' ? DEMO_DEV_USER_UUID : null;
}

function nfeNotices(): Notice[] {
  return demoRejectedNfes().map((note) => {
    const reason = note.rejection.reason as keyof typeof REJECTION.reasons | null;
    // O texto já diz "NF-e {record}": aqui só o número.
    const record = note.number ? String(note.number) : '—';
    const sender = userUuidByName(note.sent_by);
    return {
      id: `nfe:${note.uuid}:${note.rejection.at}`,
      kind: 'nfe_rejected',
      at: note.rejection.at,
      audience: { users: sender ? [sender] : [], anyPermission: [FISCAL_OWNER_PERMISSION] },
      route: noticeRoutes.nfeRejected(note.uuid),
      params: {
        record,
        partner: note.recipient ?? '—',
        value: formatCurrencyBRL(note.total),
        reason:
          reason && REJECTION.reasons[reason]
            ? fill(REJECTION.reasons[reason], note.rejection.params)
            : note.rejection.text,
        next: reason && REJECTION.next[reason] ? REJECTION.next[reason] : REJECTION.support,
      },
    };
  });
}

function approvalNotices(): Notice[] {
  return demoPurchasesAwaitingApproval()
    .filter((purchase) => purchase.turn_uuids.length > 0)
    .map((purchase) => ({
      // A vez muda a cada aprovação: aviso novo para quem passou a estar na vez.
      id: `approval:${purchase.uuid}:${purchase.turn_uuids.join(',')}`,
      kind: 'approval_pending',
      at: purchase.requested_at,
      audience: { users: purchase.turn_uuids },
      route:
        purchase.kind === 'quotation'
          ? noticeRoutes.quotation(purchase.uuid)
          : noticeRoutes.order(purchase.uuid),
      params: {
        record: `${purchase.kind === 'quotation' ? 'Cotação' : 'Ordem de compra'} ${purchase.code}`,
        partner: purchase.partner,
        value: formatCurrencyBRL(purchase.value),
      },
    }));
}

function certificateNotices(): Notice[] {
  const today = todayYmd();
  return demoVisibleIssuers().flatMap((issuer): Notice[] => {
    const validUntil = issuer.certificate?.valid_until;
    if (!issuer.issues_invoice || !validUntil) return [];
    const { days } = certificateStatus(validUntil, today);
    const kind = certificateNoticeKind(days);
    if (!kind) return [];
    return [
      {
        id: `certificate:${issuer.uuid}:${validUntil}:${kind}`,
        kind,
        at: `${today}T06:00:00`,
        audience: { anyPermission: [ISSUER_PERMISSION] },
        route: noticeRoutes.certificate(issuer.uuid),
        params: {
          record: issuer.trade_name || issuer.name,
          days: String(Math.max(days ?? 0, 0)),
          date: dateBr(validUntil),
        },
      },
    ];
  });
}

/** Rótulo de um campo da Operação no aviso (os mesmos rótulos do histórico). */
function operationFieldLabel(field: string): string {
  const { taxField, ufRule, ...base } = OP.historyFields;
  if (field in base) return base[field as keyof typeof base];
  const rule = /^uf_rule\.(\w+)$/.exec(field);
  if (rule) return ufRule.replace('{uf}', rule[1]);
  const tax = /^tax\.(\w+)\.(.+)$/.exec(field);
  if (tax) {
    const label = (OP.taxFields as Record<string, string>)[tax[2]] ?? tax[2];
    return taxField.replace('{uf}', tax[1]).replace('{field}', label);
  }
  return field;
}

function fieldsText(entry: ChangeLogEntry): string {
  const labels = entry.changes.map((c) =>
    entry.area === 'operation' ? operationFieldLabel(c.field) : c.field
  );
  if (labels.length <= 2) return labels.join(' e ');
  return `${labels.slice(0, 2).join(', ')} e mais ${labels.length - 2}`;
}

function secondCheckNotices(): Notice[] {
  return demoPendingChanges().map((entry) => ({
    id: `second-check:${entry.uuid}`,
    kind: 'second_check_pending',
    at: entry.at,
    // Quem pode aprovar: quem pode editar o registro, menos quem alterou (ESP-04, regra 7).
    audience: {
      anyPermission: [AREA_EDIT_PERMISSION[entry.area]],
      except: entry.author.uuid ? [entry.author.uuid] : [],
    },
    route: noticeRoutes.secondCheck(entry.uuid),
    params: { record: entry.record_label, author: entry.author.name, fields: fieldsText(entry) },
  }));
}

function shipmentNotices(): Notice[] {
  return demoPendingShipments().map((shipment) => ({
    id: `shipment:${shipment.document_uuid}`,
    kind: 'shipment_without_future_delivery',
    at: `${shipment.issued_at.slice(0, 10)}T08:00:00`,
    audience: { anyPermission: ['invoicedocument_create', 'dfe_launch'] },
    route: noticeRoutes.shipment(shipment.document_uuid),
    params: {
      record: shipment.label,
      partner: shipment.supplier.name,
      quantity: shipment.quantity.toLocaleString('pt-BR', { maximumFractionDigits: 3 }),
      unit: shipment.unit,
      product: shipment.product,
    },
  }));
}

function captureNotices(): Notice[] {
  const issuers = new Map(demoVisibleIssuers().map((issuer) => [issuer.uuid, issuer]));
  return demoCaptureFailures().map((failure) => {
    const issuer = issuers.get(failure.issuer_uuid);
    return {
      id: `capture:${failure.issuer_uuid}:${failure.failed_at}`,
      kind: 'capture_failed',
      at: failure.failed_at,
      audience: { anyPermission: ['dfe_manifest', ISSUER_PERMISSION] },
      route: noticeRoutes.capture(),
      params: {
        record: issuer?.trade_name || issuer?.name || '',
        time: timeOf(failure.failed_at),
        next: timeOf(failure.next_at),
      },
    };
  });
}

/** Todos os avisos de agora (de todo mundo); o sino filtra por pessoa. */
export function demoNotices(): Notice[] {
  return [
    ...nfeNotices(),
    ...approvalNotices(),
    ...certificateNotices(),
    ...secondCheckNotices(),
    ...shipmentNotices(),
    ...captureNotices(),
  ];
}

/** Lidos por pessoa (`<uuid da pessoa>|<id do aviso>`). */
let read = new Set<string>();

function myNotices(): { notices: Notice[]; user: string } {
  const actor = currentDemoActor();
  const mine = new Set(
    [...read]
      .filter((key) => key.startsWith(`${actor.uuid}|`))
      .map((key) => key.slice(actor.uuid.length + 1))
  );
  return {
    notices: noticesFor(demoNotices(), { uuid: actor.uuid, permissions: actor.permissions }, mine),
    user: actor.uuid,
  };
}

/** O aviso no formato do sino (`NotificationItem`), com o que fazer em `detail`. */
function itemOf(notice: Notice) {
  const text = noticeText(notice, TEXTS);
  return {
    id: notice.id,
    message: text.message,
    detail: text.detail,
    url: notice.route,
    created_at: notice.at,
  };
}

export const notificationsDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/notifications$/,
    handler: () => {
      const { notices } = myNotices();
      return { body: notices.map(itemOf), meta: { unread_count: notices.length } };
    },
  },
  {
    method: 'post',
    pattern: /^\/notifications\/read-all$/,
    handler: () => {
      const { notices, user } = myNotices();
      for (const notice of notices) read.add(`${user}|${notice.id}`);
      return { body: null };
    },
  },
  {
    method: 'post',
    pattern: /^\/notifications\/([^/]+)\/read$/,
    handler: ({ match }) => {
      read.add(`${currentDemoActor().uuid}|${decodeURIComponent(match[1])}`);
      return { body: null };
    },
  },
];

/** Volta ao começo (testes). */
export function resetNotificationsDemo(): void {
  read = new Set();
}
