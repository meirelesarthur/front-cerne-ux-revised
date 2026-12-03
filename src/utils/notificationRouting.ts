// src/utils/notificationRouting.ts
// -----------------------------------------------------------------------------
// Regras PURAS dos AVISOS do sino (ESP-27; fluxos F-07 e F-11). Onda F10 da fila fiscal (03/12/2026; protótipo, não
// portar enquanto a API não existir). Usadas pelo simulador (`mocks/dev-api/handlers/notificationsDemo.ts`), que
// monta os avisos a partir dos dados das ondas F4 a F8; o sino (`components/NotificationPanel`) só mostra.
//
//   - regra 1: todo aviso traz o que aconteceu, qual registro (número, parceiro e valor), o que fazer e o link
//     direto para a tela e o registro (`noticeText`, `noticeRoutes`);
//   - regra 2: vai só a quem pode agir (`isRecipient`): quem emitiu a nota e o responsável fiscal; os aprovadores
//     que estão na vez; quem cuida do emissor, no certificado;
//   - regra 3: o aviso resolvido some sozinho — os avisos são calculados do estado de agora (nota reemitida e
//     autorizada, aprovação dada, certificado renovado não geram mais aviso);
//   - regra 4: nenhum aviso é genérico (`isGenericNotice` recusa aviso sem registro ou sem destino);
//   - regra 5: certificado com antecedência e no vencimento (`certificateNoticeKind`; a antecedência é do produto,
//     premissa PF10-9).
// -----------------------------------------------------------------------------

import { CERTIFICATE_WARNING_DAYS } from './issuerActivation';

export type NoticeKind =
  | 'nfe_rejected'
  | 'approval_pending'
  | 'certificate_expiring'
  | 'certificate_expired'
  | 'second_check_pending'
  | 'shipment_without_future_delivery'
  | 'capture_failed';

/** Para quem vai o aviso (regra 2). */
export interface NoticeAudience {
  /** Pessoas certas (quem emitiu a nota, quem está na vez de aprovar). */
  users?: readonly string[];
  /** Quem tem alguma destas permissões. */
  anyPermission?: readonly string[];
  /** Nunca estas pessoas (ex.: quem alterou não aprova a própria mudança). */
  except?: readonly string[];
}

export interface Notice {
  /** Estável enquanto o caso existir (lido = some do sino até um caso novo). */
  id: string;
  kind: NoticeKind;
  at: string;
  audience: NoticeAudience;
  /** Caminho interno da tela e do registro. */
  route: string;
  /** O registro e os dados do texto (`record` é obrigatório: aviso sem registro é genérico). */
  params: Record<string, string>;
}

export interface NoticeUser {
  uuid: string;
  permissions: readonly string[];
}

/** O aviso é para esta pessoa? (regra 2). */
export function isRecipient(notice: Notice, user: NoticeUser): boolean {
  const { users = [], anyPermission = [], except = [] } = notice.audience;
  if (except.includes(user.uuid)) return false;
  return (
    users.includes(user.uuid) ||
    anyPermission.some((permission) => user.permissions.includes(permission))
  );
}

/** Aviso sem registro ou sem destino é genérico e não sai (regra 4). */
export const isGenericNotice = (notice: Notice): boolean => !notice.route || !notice.params.record;

/** Os avisos da pessoa, sem os lidos e sem os genéricos, o mais novo primeiro. */
export function noticesFor(
  notices: readonly Notice[],
  user: NoticeUser,
  read: ReadonlySet<string> = new Set()
): Notice[] {
  return notices
    .filter(
      (notice) => !isGenericNotice(notice) && !read.has(notice.id) && isRecipient(notice, user)
    )
    .sort((a, b) => b.at.localeCompare(a.at));
}

/** Destino de cada aviso: a tela e o registro (regra 1). */
export const noticeRoutes = {
  /** A nota aberta no campo a corrigir (ESP-27, aceite 1). */
  nfeRejected: (uuid: string) => `/fiscal/nfe-emitidas/${uuid}?campo=rejeicao`,
  quotation: (uuid: string) => `/administrativo/ordens-de-compra/cotacoes/${uuid}`,
  order: (uuid: string) => `/administrativo/ordens-de-compra/ordens/${uuid}`,
  certificate: (issuerUuid: string) => `/cadastros-base/emissores/${issuerUuid}/certificado`,
  /** O histórico de alterações abre com a fila "Aguardando aprovação" no topo. */
  secondCheck: (changeUuid: string) =>
    `/administrativo/historico-de-alteracoes?alteracao=${changeUuid}`,
  /** A nota de entrada da remessa (a tela que liga a remessa à entrega futura). */
  shipment: (documentUuid: string) => `/administrativo/doc-fiscal/novo?documento=${documentUuid}`,
  capture: () => '/fiscal/dfes',
} as const;

/**
 * Antecedência do aviso de certificado (ESP-27, regra 5: definida pelo produto). Premissa PF10-9: a mesma do aviso
 * do cadastro do emissor (PF4-8), fonte única.
 */
export const CERTIFICATE_NOTICE_DAYS = CERTIFICATE_WARNING_DAYS;

/** Aviso de certificado: vencido, perto de vencer ou nenhum. */
export function certificateNoticeKind(
  daysLeft: number | null | undefined
): 'certificate_expiring' | 'certificate_expired' | null {
  if (daysLeft === null || daysLeft === undefined) return null;
  if (daysLeft < 0) return 'certificate_expired';
  return daysLeft <= CERTIFICATE_NOTICE_DAYS ? 'certificate_expiring' : null;
}

/** Textos de cada tipo: o que aconteceu (com o registro) e o que fazer. Marcadores `{nome}` vêm de `params`. */
export type NoticeTexts = Record<NoticeKind, { message: string; detail: string }>;

const fillText = (template: string, params: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => (key in params ? params[key] : match));

/** O texto do aviso no sino (regra 1). */
export function noticeText(
  notice: Notice,
  texts: NoticeTexts
): { message: string; detail: string } {
  const text = texts[notice.kind];
  return {
    message: fillText(text.message, notice.params),
    detail: fillText(text.detail, notice.params),
  };
}
