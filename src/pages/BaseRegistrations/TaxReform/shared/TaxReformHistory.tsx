// src/pages/BaseRegistrations/TaxReform/shared/TaxReformHistory.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma (alinhamento ao front oficial, 29/12/2026) — o histórico das tabelas na `EventTimeline` do kit: a
// alteração mais nova em cima, com o que aconteceu, quem, quando, o antes e o depois de cada campo e o motivo. Vale para
// a tabela inteira (aba Histórico; tela com mais de uma tabela ganha o seletor) ou para uma linha (`rowUuid`, pelo menu
// da linha). A atualização do padrão pela GB aparece como um registro por versão, sem restaurar. "Restaurar" só para
// quem tem `tax-reform_edit`, com motivo.
// Estados: carregando, erro (tentar de novo), vazio, com entradas, carregar mais.
// -----------------------------------------------------------------------------

import { type ReactNode, useState } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';
import { format as formatDate } from 'date-fns';

import { Button } from '@/components/Button';
import { Select } from '@/components/Form/Select';
import { QueryErrorState } from '@/components/QueryErrorState';
import { EventTimeline } from '@/components/ui/EventTimeline';

import type { TaxReformHistoryEntry } from '@/@types/v2/TaxReform';

import { TaxReformRestoreDialog } from './TaxReformDialogs';
import type { TaxReformResourceConfig } from './taxReformFields';
import { describeHistoryChange } from './taxReformFormat';
import { useTaxReformHistory } from './useTaxReform';
import { useTaxReformContext } from './useTaxReformContext';

function formatWhen(at: string | null): string | undefined {
  if (!at) return undefined;
  const date = new Date(at);
  return Number.isNaN(date.getTime()) ? undefined : formatDate(date, 'dd/MM/yyyy HH:mm');
}

export interface TaxReformHistoryProps {
  /** Tabelas da tela. Mais de uma: aparece o seletor de tabela. */
  configs: TaxReformResourceConfig[];
  /** Histórico de uma linha só. */
  rowUuid?: string | null;
}

export function TaxReformHistory({ configs, rowUuid = null }: TaxReformHistoryProps) {
  const { text, canEdit, format } = useTaxReformContext();
  const [selected, setSelected] = useState<string>(configs[0].resource);
  const [restoring, setRestoring] = useState<TaxReformHistoryEntry | null>(null);
  const config = configs.find((item) => item.resource === selected) ?? configs[0];
  const history = useTaxReformHistory(config.resource, rowUuid);
  const entries = (history.data?.pages ?? []).flatMap((page) => page.items);
  const events = text.history.events as Record<string, string>;

  function eventLabel(entry: TaxReformHistoryEntry): string {
    if (entry.isDefaultUpdate) return text.history.defaultUpdate;
    return (entry.event ? events[entry.event] : undefined) ?? entry.eventLabel ?? entry.event ?? '';
  }

  function changeLines(entry: TaxReformHistoryEntry): ReactNode {
    return (
      <Stack gap={1}>
        {entry.changes.length === 0 ? (
          <Text fontSize="inherit" color="fg.muted">
            {text.history.noChanges}
          </Text>
        ) : (
          entry.changes.map((change) => {
            const shown = describeHistoryChange(
              config.fields,
              change,
              { statusLabel: text.columns.status, status: text.status },
              format
            );
            return (
              <Text key={change.field} fontSize="inherit">
                <Text as="span" fontSize="inherit" fontWeight="semibold">
                  {`${shown.label}: `}
                </Text>
                {`${shown.before} → ${shown.after}`}
              </Text>
            );
          })
        )}
        {entry.reason && (
          <Text fontSize="inherit" color="fg.muted">
            {text.history.reason.replace('{reason}', entry.reason)}
          </Text>
        )}
        {canEdit && entry.restorable && !entry.isDefaultUpdate && entry.uuid && (
          <Box pt={1}>
            <Button
              title={text.history.restore}
              variant="outline"
              size="sm"
              type="button"
              onClick={() => setRestoring(entry)}
              data-testid={`tax-reform-history-restore-${entry.uuid}`}
            />
          </Box>
        )}
      </Stack>
    );
  }

  let body: ReactNode;
  if (history.isLoading) {
    body = (
      <Flex justify="center" py={10} aria-busy="true" data-testid="tax-reform-history-loading">
        <Spinner />
      </Flex>
    );
  } else if (history.isError) {
    body = (
      <Box data-testid="tax-reform-history-error">
        <QueryErrorState
          message={text.history.error}
          onRetry={() => history.refetch()}
          isRetrying={history.isFetching}
          retryLabel={text.retry}
        />
      </Box>
    );
  } else if (entries.length === 0) {
    body = (
      <Flex justify="center" py={8} data-testid="tax-reform-history-empty">
        <Text fontWeight="medium">{text.history.empty}</Text>
      </Flex>
    );
  } else {
    body = (
      <Stack gap={3}>
        <EventTimeline
          ariaLabel={text.history.ariaLabel}
          items={entries.map((entry, index) => ({
            key: entry.uuid ?? `${entry.createdAt}-${index}`,
            color: entry.isDefaultUpdate ? 'feedBack.infoMain' : undefined,
            header: (
              <Text fontSize="md" fontWeight="semibold" color="strongText">
                {eventLabel(entry)}
              </Text>
            ),
            date: formatWhen(entry.createdAt),
            meta: text.history.by.replace('{name}', entry.author ?? text.history.unknownAuthor),
            description: changeLines(entry),
          }))}
        />
        {history.hasNextPage && (
          <Flex justify="center">
            <Button
              title={text.history.loadMore}
              variant="outline"
              size="sm"
              type="button"
              onClick={() => history.fetchNextPage()}
              loading={history.isFetchingNextPage}
              data-testid="tax-reform-history-more"
            />
          </Flex>
        )}
      </Stack>
    );
  }

  const options = configs.map((item) => ({ value: item.resource as string, label: item.tableName }));

  return (
    <Stack gap={4} data-testid="tax-reform-history">
      {configs.length > 1 && (
        <Box maxW="320px" data-testid="tax-reform-history-resource">
          <Select
            name="tax-reform-history-resource"
            label={text.history.resourceLabel}
            options={options}
            value={options.find((option) => option.value === config.resource) ?? options[0]}
            onChange={(option) => setSelected(option?.value ?? configs[0].resource)}
            noClearable
          />
        </Box>
      )}
      {body}
      <TaxReformRestoreDialog isOpen={!!restoring} onClose={() => setRestoring(null)} config={config} entry={restoring} />
    </Stack>
  );
}

export default TaxReformHistory;
