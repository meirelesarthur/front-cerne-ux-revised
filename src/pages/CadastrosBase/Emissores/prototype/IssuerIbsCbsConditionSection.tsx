// src/pages/CadastrosBase/Emissores/prototype/IssuerIbsCbsConditionSection.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026; não portar) — condição IBS/CBS do emissor na aba Padrões, igual ao front oficial: em vigor
// (com a base legal e desde quando), agendada e "Registrar condição" ou "Alterar condição". Recolhida com o selo "Ainda
// não obrigatório para você"; abre sozinha com o aviso enquanto nenhuma condição cobre 2027.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Spinner, Stack } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { QueryErrorState } from '@/components/QueryErrorState';
import { AdvancedSection } from '@/components/ui/AdvancedSection';
import { BlockNotice } from '@/components/ui/BlockNotice';

import { useLanguage } from '@/hooks/useLanguage';

import type { IbsCbsConditionRow } from '@/utils/issuerIbsCbsCondition';

import { getIssuerIbsCbs, issuerQueryKey } from '@/pages/Fiscal/prototype/issuerService';

import { IssuerIbsCbsConditionDialog } from './IssuerIbsCbsConditionDialog';
import { ymdToBr } from './issuerView';

export function IssuerIbsCbsConditionSection({ issuerUuid, issuerName, canEdit }: { issuerUuid: string; issuerName: string; canEdit: boolean }) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalIssuers.ibsCbs;
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const query = useQuery({
    queryKey: [issuerQueryKey.ibsCbs, issuerUuid],
    queryFn: () => getIssuerIbsCbs(issuerUuid),
    refetchOnWindowFocus: false,
  });
  const state = query.data;
  const row = state?.current.row ?? null;

  const since = (item: IbsCbsConditionRow) =>
    item.basis
      ? text.basisSince.replace('{basis}', text.bases[item.basis]).replace('{date}', ymdToBr(item.valid_from))
      : text.since.replace('{date}', ymdToBr(item.valid_from));

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: [issuerQueryKey.ibsCbs] });
    await queryClient.invalidateQueries({ queryKey: ['prototype-change-log'] });
  }

  return (
    <Box id="ibs-cbs" data-testid="issuer-ibs-cbs-condition">
      <AdvancedSection
        title={text.title}
        hint={text.hint}
        badge={state && !state.mandatory ? text.notMandatoryBadge : undefined}
        forceOpen={!!state?.requires_declaration}
      >
        {query.isLoading && <Spinner size="sm" />}
        {query.isError && <QueryErrorState error={query.error} onRetry={() => query.refetch()} isRetrying={query.isFetching} />}
        {state && (
          <Stack gap={4}>
            {state.requires_declaration && (
              <BlockNotice tone="warn" title={text.undeclaredAlert.title} reason={text.undeclaredAlert.reason} mt={0} />
            )}
            <DetailGrid
              columns={{ base: 1, md: 2 }}
              items={[
                {
                  label: text.current,
                  value: row ? `${text.conditions[row.condition]} (${since(row)})` : text.undeclared,
                  hint: row ? undefined : text.defaultSource.replace('{label}', text.conditions[state.current.condition]),
                },
                {
                  label: text.scheduled,
                  value: state.scheduled
                    ? text.scheduledFrom
                        .replace('{label}', text.conditions[state.scheduled.condition])
                        .replace('{date}', ymdToBr(state.scheduled.valid_from))
                    : text.noScheduled,
                },
              ]}
            />
            {canEdit && (
              <Box>
                <Button
                  title={row ? text.change : text.register}
                  variant={state.requires_declaration ? undefined : 'secondary'}
                  type="button"
                  onClick={() => setOpen(true)}
                />
              </Box>
            )}
          </Stack>
        )}
      </AdvancedSection>
      {canEdit && state && (
        <IssuerIbsCbsConditionDialog
          issuerUuid={issuerUuid}
          issuerName={issuerName}
          state={state}
          isOpen={open}
          onClose={() => setOpen(false)}
          onSaved={refresh}
        />
      )}
    </Box>
  );
}

export default IssuerIbsCbsConditionSection;
