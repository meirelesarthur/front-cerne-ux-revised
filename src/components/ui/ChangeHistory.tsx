// src/components/ui/ChangeHistory.tsx
// C-04 — Histórico do registro (ESP-01 e ESP-04; onda F1 da fila fiscal, 02/12/2026). Linha do tempo das
// alterações de um registro de configuração: por gravação, o antes e o depois de cada campo, quem, quando, a
// vigência e o motivo (ESP-04, regra 1). Mais nova em cima. Vigência futura aparece como "Passa a valer em…".
// O histórico só se acrescenta: a peça não tem ação de editar nem de apagar (regra 6). Portável.
//
// Composição: `EventTimeline` do kit. Estados: com entradas, vazio, carregando.

import type { ReactNode } from 'react';

import { Box, Flex, Skeleton, Stack, Text } from '@chakra-ui/react';
import { format } from 'date-fns';

import { useLanguage } from '@/hooks/useLanguage';

import { type ChangeLogEntry, type ChangeValue } from '@/utils/changeLogRules';
import { todayYmd } from '@/utils/fiscalCodeRules';

import { EventTimeline } from './EventTimeline';

export interface ChangeHistoryProps {
  /** A área não é usada pela peça: cadastros fora do histórico geral (ex.: fornecedor) também servem. */
  entries: (Omit<ChangeLogEntry, 'area'> & Partial<Pick<ChangeLogEntry, 'area'>>)[];
  /** Rótulo do campo na tela (ex.: `name` → "Nome"). */
  fieldLabel: (field: string) => string;
  /** Valor legível (ex.: `true` → "Sim", uuid → nome); padrão: o próprio valor. */
  formatValue?: (field: string, value: ChangeValue) => string;
  /** Data de referência (AAAA-MM-DD) para separar o que já vale do que ainda vai valer. */
  today?: string;
  loading?: boolean;
  /**
   * Campos que registram um ACONTECIMENTO (não uma troca de valor): a linha mostra só "Rótulo: valor", sem o "antes"
   * riscado. Ex.: "Tipo relacionado incluído: 12 – Compra de insumos" (21/12/2026).
   */
  eventFields?: readonly string[];
  /**
   * Ação de uma gravação, embaixo dela (29/12/2026, aditivo; ex.: "Restaurar esta versão", que grava uma versão
   * nova). `null` = sem ação nesta linha.
   */
  renderAction?: (entry: ChangeHistoryProps['entries'][number]) => ReactNode;
}

const ymdToBr = (ymd: string) => ymd.split('-').reverse().join('/');

export function ChangeHistory({
  entries,
  fieldLabel,
  formatValue,
  today = todayYmd(),
  loading,
  eventFields,
  renderAction,
}: ChangeHistoryProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.history;

  if (loading) {
    return (
      <Stack gap={3}>
        <Skeleton height="56px" borderRadius="lg" />
        <Skeleton height="56px" borderRadius="lg" />
      </Stack>
    );
  }
  if (entries.length === 0) {
    return (
      <Text fontSize="sm" color="fg.muted">
        {text.empty}
      </Text>
    );
  }

  const show = (field: string, value: ChangeValue) =>
    value === null ? text.emptyValue : formatValue ? formatValue(field, value) : String(value);

  const items = [...entries]
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((entry) => {
      const scheduled = entry.effective_from > today;
      const when = (scheduled ? text.scheduled : text.effectiveFrom).replace('{date}', ymdToBr(entry.effective_from));
      return {
        key: entry.uuid,
        color: scheduled ? 'feedBack.infoMain' : undefined,
        header: (
          <Stack gap={1}>
            {entry.changes.map((change) =>
              eventFields?.includes(change.field) ? (
                <Flex key={change.field} gap={2} wrap="wrap" fontSize="sm" color="strongText">
                  <Text fontWeight="semibold">{fieldLabel(change.field)}:</Text>
                  <Text fontWeight="medium">{show(change.field, change.after)}</Text>
                </Flex>
              ) : (
                <Flex key={change.field} gap={2} wrap="wrap" fontSize="sm" color="strongText">
                  <Text fontWeight="semibold">{fieldLabel(change.field)}:</Text>
                  <Text color="fg.muted" textDecoration="line-through">
                    {show(change.field, change.before)}
                  </Text>
                  <Text aria-hidden>→</Text>
                  <Text fontWeight="medium">{show(change.field, change.after)}</Text>
                </Flex>
              )
            )}
            {renderAction?.(entry)}
          </Stack>
        ),
        date: format(new Date(entry.at), 'dd/MM/yyyy HH:mm'),
        meta: `${entry.author.name} · ${when}`,
        description: entry.reason ? <Box>{entry.reason}</Box> : undefined,
      };
    });

  return <EventTimeline items={items} ariaLabel={text.ariaLabel} />;
}

export default ChangeHistory;
