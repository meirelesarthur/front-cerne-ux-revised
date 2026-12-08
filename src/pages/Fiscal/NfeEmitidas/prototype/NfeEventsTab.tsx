// src/pages/Fiscal/NfeEmitidas/prototype/NfeEventsTab.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F6, 03/12/2026; não portar enquanto a API não existir) — abas "Eventos e comprovantes" e
// "Histórico" da NF-e (T-11, ESP-17 regras 1, 2 e 5; ESP-04 aceite 1):
//   - eventos da nota (autorização, cancelamento, cartas de correção) com o protocolo, o texto e o comprovante a
//     um clique; o código da SEFAZ fica no comprovante; DANFE e XML da nota autorizada;
//   - cancelar e carta de correção para quem emite (`nfe_edit`: Faturista e Responsável fiscal; decisão do dono,
//     04/12/2026, presunção 14); quem só consulta vê a ajuda;
//   - histórico: quem fez o quê e quando (criação, gravações, valores alterados com o motivo, transmissões,
//     respostas da SEFAZ e eventos).
// -----------------------------------------------------------------------------

import { Box, Flex, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { EventTimeline } from '@/components/ui/EventTimeline';
import { HintIcon } from '@/components/ui/HintIcon';
import { StatusTag } from '@/components/ui/StatusTag';

import { useLanguage } from '@/hooks/useLanguage';

import type { NfeDetail, NfeHistoryEntry } from '@/pages/Fiscal/prototype/nfeService';

import { downloadDanfe, downloadEventReceipt, downloadXml } from './nfeFiles';
import { dateTimeBr, fill } from './nfeView';

const EVENT_COLOR = {
  authorization: 'green.600',
  cancellation: 'red.600',
  correction: 'blue.600',
  voiding: 'semanticNeutral.500',
} as const;

export interface NfeEventsPanelProps {
  detail: NfeDetail;
  canEvents: boolean;
  onCancel: () => void;
  onCorrection: () => void;
}

export function NfeEventsPanel({ detail, canEvents, onCancel, onCorrection }: NfeEventsPanelProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.nfeEmission;
  const E = text.events;
  const authorized = detail.status === 'authorized';
  const hasFiles = authorized || detail.status === 'cancelled';
  const fileLabels = {
    taxField: languageGB.operationFiscal.taxFields as Record<string, string>,
    homologation: languageGB.fiscalKit.environment.homologation,
  };

  const items = [...detail.events]
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((event) => ({
      key: event.uuid,
      color: EVENT_COLOR[event.kind],
      header: (
        <StatusTag
          size="sm"
          label={
            event.kind === 'correction' && event.sequence
              ? fill(E.correctionNumber, { sequence: event.sequence })
              : E.kinds[event.kind]
          }
          color={EVENT_COLOR[event.kind]}
        />
      ),
      date: dateTimeBr(event.at),
      meta: (
        <Flex as="span" gap={3} align="center" wrap="wrap">
          <Text as="span">{`${fill(E.protocol, { protocol: event.protocol })} · ${event.author}`}</Text>
          <Button
            title={text.actions.receipt}
            action="download"
            variant="ghost"
            size="sm"
            type="button"
            onClick={() => downloadEventReceipt(detail, event, text)}
          />
        </Flex>
      ),
      description: event.text ?? undefined,
    }));

  return (
    <Stack gap={4}>
      <Flex gap={3} wrap="wrap" align="center">
        {hasFiles && (
          <Button
            title={text.actions.danfe}
            action="download"
            variant="secondary"
            type="button"
            onClick={() => downloadDanfe(detail, text, fileLabels)}
          />
        )}
        {hasFiles && (
          <Button
            title={text.actions.xml}
            action="download"
            variant="secondary"
            type="button"
            onClick={() => downloadXml(detail)}
          />
        )}
        {authorized && canEvents && (
          <Button
            title={text.actions.correctionLetter}
            variant="secondary"
            type="button"
            onClick={onCorrection}
          />
        )}
        {authorized && canEvents && (
          <Button
            title={text.actions.cancelNote}
            variant="outline_danger"
            type="button"
            onClick={onCancel}
          />
        )}
        {/* Sem a permissão, o porquê fica na ajuda (alta fidelidade: nada de regra escrita na tela). */}
        {authorized && !canEvents && <HintIcon label={E.noPermission} />}
      </Flex>
      {items.length ? (
        <EventTimeline ariaLabel={E.title} items={items} />
      ) : (
        <Text color="fg.muted">{E.empty}</Text>
      )}
    </Stack>
  );
}

export function NfeHistoryPanel({
  detail,
  fieldLabel,
}: {
  detail: NfeDetail;
  fieldLabel: (field: string) => string;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.nfeEmission;
  const H = text.history;

  const line = (entry: NfeHistoryEntry) => {
    const params: Record<string, string> = { ...entry.params };
    if (params.field) params.field = fieldLabel(params.field);
    if (entry.kind === 'financial_changed')
      params.after = params.after === 'yes' ? text.financial.yes : text.financial.no;
    return fill(H.kinds[entry.kind], params);
  };

  const items = [...detail.history]
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((entry) => ({
      key: entry.uuid,
      header: (
        <Text as="span" fontWeight="medium">
          {line(entry)}
        </Text>
      ),
      date: dateTimeBr(entry.at),
      meta: entry.author,
      description: entry.reason ? fill(H.reason, { reason: entry.reason }) : undefined,
    }));

  return items.length ? (
    <Box>
      <EventTimeline ariaLabel={H.title} items={items} />
    </Box>
  ) : (
    <Text color="fg.muted">{H.empty}</Text>
  );
}
