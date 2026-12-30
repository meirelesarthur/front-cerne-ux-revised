// src/pages/Fiscal/prototype/RecordHistory.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F2, 02/12/2026; não portar) — aba "Histórico" de um cadastro de configuração: lê o
// registro de alterações de demonstração (`changeLogService`) e mostra na peça C-04 (`ChangeHistory`): antes e
// depois de cada campo, quem, quando, a vigência e o motivo (ESP-04, aceite 2). Os valores já chegam legíveis
// (nomes), então só o rótulo do campo vem da tela.
// -----------------------------------------------------------------------------

import type { ReactNode } from 'react';

import { useQuery } from '@tanstack/react-query';

import { ChangeHistory } from '@/components/ui/ChangeHistory';
import { QueryErrorState } from '@/components/QueryErrorState';

import type { ChangeArea, ChangeLogEntry } from '@/utils/changeLogRules';

import { changeLogQueryKey, listChangeLog } from './changeLogService';

export function RecordHistory({
  area,
  recordUuid,
  fieldLabels,
  eventFields,
  renderAction,
}: {
  area: ChangeArea;
  recordUuid: string;
  fieldLabels: Record<string, string>;
  /** Campos que são um acontecimento, sem "antes" (ex.: "Tipo relacionado incluído: 12 – Nome", 21/12/2026). */
  eventFields?: readonly string[];
  /** Ação de uma gravação (ex.: restaurar a versão, 29/12/2026); recebe também todas as gravações do registro. */
  renderAction?: (entryUuid: string, entries: ChangeLogEntry[]) => ReactNode;
}) {
  const query = useQuery({
    queryKey: [changeLogQueryKey.list, area, recordUuid],
    queryFn: () => listChangeLog({ area, record_uuid: recordUuid }),
    refetchOnWindowFocus: false,
  });
  if (query.isError) {
    return <QueryErrorState error={query.error} onRetry={() => query.refetch()} isRetrying={query.isFetching} />;
  }
  return (
    <ChangeHistory
      entries={query.data ?? []}
      loading={query.isLoading}
      fieldLabel={(field) => fieldLabels[field] ?? field}
      eventFields={eventFields}
      renderAction={renderAction ? (entry) => renderAction(entry.uuid, query.data ?? []) : undefined}
    />
  );
}
