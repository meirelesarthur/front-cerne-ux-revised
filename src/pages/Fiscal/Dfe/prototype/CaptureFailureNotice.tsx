// src/pages/Fiscal/Dfe/prototype/CaptureFailureNotice.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026, front oficial) — faixa de aviso da falha da captura na lista de documentos recebidos:
// "A captura do emissor X falhou às HH:MM. Próxima tentativa às HH:MM." (um emissor) ou o resumo de vários, cada um com
// a frase da consulta e "Ver emissor" (só com `issue_edit`).
// -----------------------------------------------------------------------------

import { BlockNotice, type BlockNoticeAction } from '@/components/ui/BlockNotice';

import type { ModuleReceivedDocuments } from '@/@types/language/module-received-documents';

import type { CaptureFailingIssuer, ReceivedCapture } from '@/pages/Fiscal/prototype/receivedDocumentsService';

import { dateTimeBr, fill } from '../../NfeEmitidas/prototype/nfeView';

/** Ficha do emissor (configuração da captura e do certificado). No front oficial, o caminho termina em `/detalhe`. */
export const issuerDetailPath = (uuid: string) => `/cadastros-base/emissores/${uuid}`;

/** Hora em `HH:MM`; o dia vai junto quando não é hoje. Vazio sem data. */
export function captureTime(value: string | null, now: Date = new Date()): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const time = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return date.toDateString() === now.toDateString() ? time : dateTimeBr(value);
}

export function CaptureFailureNotice({
  capture,
  canEditIssuer,
  text,
}: {
  capture: ReceivedCapture;
  canEditIssuer: boolean;
  text: ModuleReceivedDocuments;
}) {
  const L = text.list;
  const failing = capture.failing_issuers;
  if (failing.length === 0) return null;
  const next = captureTime(capture.next_at) || L.captureNoNext;
  const actionOf = (issuer: CaptureFailingIssuer): BlockNoticeAction | undefined =>
    canEditIssuer
      ? {
          label: failing.length === 1 ? L.viewIssuer : fill(L.viewIssuerNamed, { issuer: issuer.name }),
          to: issuerDetailPath(issuer.uuid),
        }
      : undefined;

  if (failing.length === 1) {
    const issuer = failing[0];
    return (
      <BlockNotice
        mt={0}
        reason={fill(L.captureIssuerFailed, { issuer: issuer.name, time: captureTime(issuer.last_failure_at) || '—', next })}
        nextStep={issuer.message ?? undefined}
        action={actionOf(issuer)}
      />
    );
  }

  return (
    <BlockNotice
      mt={0}
      reason={fill(L.captureIssuersFailed, {
        count: failing.length,
        time: captureTime(capture.failed_at ?? failing[0].last_failure_at) || '—',
        next,
      })}
      items={failing.map((issuer) => ({
        key: issuer.uuid,
        text: issuer.message ? `${issuer.name}: ${issuer.message}` : issuer.name,
        action: actionOf(issuer),
      }))}
    />
  );
}
